"""3단계 LoRA 파인튜닝 학습 파이프라인

GMTrainer 클래스는 Base Model에 LoRA 어댑터를 적용하여
3단계(성격 → CoT → 자기진화) 순차 파인튜닝을 실행한다.
"""

from __future__ import annotations

import json
import logging
import os
import time
from datetime import datetime, timezone
from typing import Any

import torch
from datasets import Dataset
from peft import LoraConfig, TaskType, get_peft_model, PeftModel
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    DataCollatorForLanguageModeling,
    Trainer,
    TrainingArguments,
)

from gm_training.config import StageConfig, TrainingConfig
from gm_training.data_models import TrainingResult

logger = logging.getLogger(__name__)


class GMTrainer:
    """3단계 LoRA 파인튜닝 학습 파이프라인"""

    def __init__(self, config: TrainingConfig) -> None:
        """학습 설정 초기화

        Args:
            config: TrainingConfig 객체 (YAML에서 로드)
        """
        self.config = config
        self.tokenizer = None
        self.model = None

    # ── 공개 API ──

    def train_stage(
        self,
        stage_name: str,
        stage_config: StageConfig,
        base_adapter_path: str | None = None,
    ) -> TrainingResult:
        """단일 학습 단계 실행

        Args:
            stage_name: 학습 단계명 (stage1, stage2, stage3)
            stage_config: 해당 단계의 StageConfig
            base_adapter_path: 이전 단계 어댑터 경로 (Stage 2, 3에서 사용)

        Returns:
            TrainingResult: 학습 결과 메타데이터
        """
        logger.info("=== %s 학습 시작 ===", stage_name)
        start_time = time.time()

        # 모델 및 토크나이저 설정
        model, tokenizer = self._setup_model_and_tokenizer(
            stage_config, base_adapter_path
        )
        self.model = model
        self.tokenizer = tokenizer

        # 데이터셋 로드
        dataset = self._load_dataset(stage_config.dataset_path, tokenizer)
        num_samples = len(dataset)
        logger.info("%s 데이터셋 로드 완료: %d 샘플", stage_name, num_samples)

        # 출력 디렉토리
        output_dir = os.path.join(self.config.output_dir, stage_name)
        os.makedirs(output_dir, exist_ok=True)

        # TrainingArguments 설정
        training_args = TrainingArguments(
            output_dir=output_dir,
            num_train_epochs=stage_config.num_epochs,
            per_device_train_batch_size=stage_config.batch_size,
            gradient_accumulation_steps=stage_config.gradient_accumulation_steps,
            learning_rate=stage_config.learning_rate,
            warmup_steps=stage_config.warmup_steps,
            logging_steps=self.config.logging_steps,
            save_strategy="epoch",
            bf16=self.config.bf16,
            report_to="none",
            remove_unused_columns=False,
            max_grad_norm=1.0,
        )

        # 데이터 콜레이터
        data_collator = DataCollatorForLanguageModeling(
            tokenizer=tokenizer, mlm=False
        )

        # Trainer 생성 및 학습 실행
        trainer = Trainer(
            model=model,
            args=training_args,
            train_dataset=dataset,
            data_collator=data_collator,
        )

        try:
            train_output = trainer.train()
        except RuntimeError as e:
            if "out of memory" in str(e).lower() or "CUDA" in str(e):
                logger.error(
                    "GPU 메모리 부족 오류가 발생했습니다.\n"
                    "다음 조치를 권장합니다:\n"
                    "  1. batch_size를 %d에서 %d로 축소\n"
                    "  2. gradient_accumulation_steps를 %d에서 %d로 증가\n"
                    "  3. max_seq_length를 %d에서 줄이기",
                    stage_config.batch_size,
                    max(1, stage_config.batch_size // 2),
                    stage_config.gradient_accumulation_steps,
                    stage_config.gradient_accumulation_steps * 2,
                    self.config.max_seq_length,
                )
            raise

        # 최종 loss 추출
        final_train_loss = train_output.training_loss

        # 어댑터 저장
        adapter_save_path = os.path.join(output_dir, "adapter")
        model.save_pretrained(adapter_save_path)
        tokenizer.save_pretrained(adapter_save_path)
        logger.info("%s 어댑터 저장 완료: %s", stage_name, adapter_save_path)

        duration = time.time() - start_time
        completed_at = datetime.now(timezone.utc).isoformat()

        result = TrainingResult(
            stage_name=stage_name,
            adapter_path=adapter_save_path,
            final_train_loss=final_train_loss,
            final_val_loss=0.0,  # validation 미사용 시 0.0
            num_samples=num_samples,
            duration_seconds=duration,
            completed_at=completed_at,
        )

        # 메타데이터 JSON 저장
        metadata_path = os.path.join(output_dir, "training_metadata.json")
        with open(metadata_path, "w", encoding="utf-8") as f:
            json.dump(result.to_dict(), f, ensure_ascii=False, indent=2)
        logger.info("%s 메타데이터 저장: %s", stage_name, metadata_path)

        # 메모리 정리
        del trainer
        del model
        self.model = None
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

        logger.info(
            "=== %s 학습 완료 (loss=%.4f, %d샘플, %.1f초) ===",
            stage_name, final_train_loss, num_samples, duration,
        )
        return result

    def run_full_pipeline(self) -> list[TrainingResult]:
        """3단계 전체 파이프라인 순차 실행

        Stage 1 → Stage 2 → Stage 3 순서로 실행하며,
        각 단계의 어댑터를 다음 단계의 base_adapter_path로 전달한다.

        Returns:
            list[TrainingResult]: 각 단계의 학습 결과 목록
        """
        logger.info("=== 전체 파이프라인 시작 ===")
        results: list[TrainingResult] = []

        # Stage 1: 성격 파인튜닝 (base model에서 시작)
        stage1_result = self.train_stage(
            stage_name="stage1",
            stage_config=self.config.stage1,
            base_adapter_path=None,
        )
        results.append(stage1_result)

        # Stage 2: CoT 학습 (Stage 1 어댑터 위에)
        stage2_result = self.train_stage(
            stage_name="stage2",
            stage_config=self.config.stage2,
            base_adapter_path=stage1_result.adapter_path,
        )
        results.append(stage2_result)

        # Stage 3: 자기진화 학습 (Stage 2 어댑터 위에)
        stage3_result = self.train_stage(
            stage_name="stage3",
            stage_config=self.config.stage3,
            base_adapter_path=stage2_result.adapter_path,
        )
        results.append(stage3_result)

        logger.info("=== 전체 파이프라인 완료 ===")
        for r in results:
            logger.info(
                "  %s: loss=%.4f, %d샘플, %.1f초",
                r.stage_name, r.final_train_loss, r.num_samples, r.duration_seconds,
            )
        return results

    # ── 내부 헬퍼 ──

    def _setup_model_and_tokenizer(
        self,
        stage_config: StageConfig,
        adapter_path: str | None = None,
    ) -> tuple[Any, Any]:
        """모델, 토크나이저, LoRA 설정 초기화

        Args:
            stage_config: 현재 단계의 StageConfig (LoRA 설정 포함)
            adapter_path: 이전 단계 어댑터 경로 (None이면 base model에서 시작)

        Returns:
            tuple: (model, tokenizer)
        """
        logger.info("모델 로드 중: %s", self.config.base_model)

        # 토크나이저 로드
        tokenizer = AutoTokenizer.from_pretrained(
            self.config.base_model,
            trust_remote_code=True,
        )
        if tokenizer.pad_token is None:
            tokenizer.pad_token = tokenizer.eos_token

        # 모델 로드
        model_kwargs: dict[str, Any] = {
            "trust_remote_code": True,
        }
        if self.config.bf16 and torch.cuda.is_available():
            model_kwargs["torch_dtype"] = torch.bfloat16
        if torch.cuda.is_available():
            model_kwargs["device_map"] = "auto"

        base_model = AutoModelForCausalLM.from_pretrained(
            self.config.base_model,
            **model_kwargs,
        )

        if adapter_path is not None:
            # 이전 단계 어댑터 로드 후 병합, 새 LoRA 적용
            logger.info("이전 어댑터 로드: %s", adapter_path)
            model = PeftModel.from_pretrained(base_model, adapter_path)
            model = model.merge_and_unload()
        else:
            model = base_model

        # 새 LoRA 설정 적용
        lora_config = LoraConfig(
            r=stage_config.lora.rank,
            lora_alpha=stage_config.lora.alpha,
            lora_dropout=stage_config.lora.dropout,
            target_modules=stage_config.lora.target_modules,
            task_type=TaskType.CAUSAL_LM,
            bias="none",
        )
        model = get_peft_model(model, lora_config)
        model.print_trainable_parameters()

        logger.info("모델 및 LoRA 설정 완료")
        return model, tokenizer

    def _load_dataset(self, path: str, tokenizer: Any) -> Dataset:
        """JSONL 데이터셋 로드 및 토크나이즈

        Args:
            path: JSONL 파일 경로
            tokenizer: 토크나이저

        Returns:
            Dataset: 토크나이즈된 HuggingFace Dataset
        """
        if not os.path.exists(path):
            raise FileNotFoundError(f"데이터셋 파일을 찾을 수 없습니다: {path}")

        # JSONL 로드
        samples: list[dict[str, Any]] = []
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    samples.append(json.loads(line))

        if not samples:
            raise ValueError(f"데이터셋이 비어있습니다: {path}")

        # 텍스트 포맷팅
        texts: list[str] = []
        for sample in samples:
            text = self._format_training_text(sample)
            texts.append(text)

        # 토크나이즈
        max_length = self.config.max_seq_length

        def tokenize_fn(examples: dict[str, list]) -> dict[str, list]:
            tokenized = tokenizer(
                examples["text"],
                truncation=True,
                max_length=max_length,
                padding="max_length",
            )
            tokenized["labels"] = tokenized["input_ids"].copy()
            return tokenized

        dataset = Dataset.from_dict({"text": texts})
        dataset = dataset.map(
            tokenize_fn,
            batched=True,
            remove_columns=["text"],
        )
        return dataset

    @staticmethod
    def _format_training_text(sample: dict[str, Any]) -> str:
        """학습 데이터 항목을 텍스트로 포맷팅

        Args:
            sample: instruction, input, output 필드를 포함하는 dict

        Returns:
            str: 포맷팅된 학습 텍스트
        """
        parts: list[str] = []

        system = sample.get("system")
        if system:
            parts.append(f"### System:\n{system}")

        instruction = sample.get("instruction", "")
        parts.append(f"### Instruction:\n{instruction}")

        input_text = sample.get("input", "")
        if input_text:
            parts.append(f"### Input:\n{input_text}")

        output_text = sample.get("output", "")
        parts.append(f"### Response:\n{output_text}")

        return "\n\n".join(parts)
