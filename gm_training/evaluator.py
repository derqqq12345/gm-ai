"""평가 모듈 - 학습된 모델의 품질을 평가하는 GMEvaluator

Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
"""

from __future__ import annotations

import json
import logging
import math
import os
from collections import Counter
from datetime import datetime, timezone
from typing import Any

from gm_training.data_models import EvaluationResult

logger = logging.getLogger(__name__)

# CoT 구조 섹션 마커
COT_SECTIONS = ["[분석]", "[추론]", "[결론]"]


class GMEvaluator:
    """학습된 모델의 품질을 평가하는 클래스

    perplexity, BLEU, CoT 구조 준수율, 자기 개선 점수를 계산하고
    결과를 JSON으로 저장한다.
    """

    def __init__(self, base_model: str, adapter_path: str | None = None) -> None:
        """평가 대상 모델 로드

        Args:
            base_model: 베이스 모델 이름 또는 경로
            adapter_path: LoRA 어댑터 경로 (None이면 베이스 모델만 사용)
        """
        self.base_model_name = base_model
        self.adapter_path = adapter_path or ""
        self.model = None
        self.tokenizer = None
        self._loaded = False

    def _ensure_loaded(self) -> None:
        """모델과 토크나이저가 로드되지 않았으면 로드"""
        if self._loaded:
            return

        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer
        from peft import PeftModel

        logger.info("모델 로드 중: %s", self.base_model_name)
        model_kwargs: dict[str, Any] = {"trust_remote_code": True}
        if torch.cuda.is_available():
            model_kwargs["torch_dtype"] = torch.bfloat16
            model_kwargs["device_map"] = "auto"

        self.tokenizer = AutoTokenizer.from_pretrained(
            self.base_model_name, trust_remote_code=True
        )
        if self.tokenizer.pad_token is None:
            self.tokenizer.pad_token = self.tokenizer.eos_token

        base = AutoModelForCausalLM.from_pretrained(
            self.base_model_name, **model_kwargs
        )

        if self.adapter_path:
            logger.info("어댑터 로드: %s", self.adapter_path)
            self.model = PeftModel.from_pretrained(base, self.adapter_path)
        else:
            self.model = base

        self.model.eval()
        self._loaded = True
        logger.info("모델 로드 완료")


    # ── 공개 API ──

    def evaluate(
        self,
        eval_dataset_path: str,
        output_path: str | None = None,
        previous_result_path: str | None = None,
    ) -> EvaluationResult:
        """전체 평가 실행

        Args:
            eval_dataset_path: 평가 데이터셋 JSONL 경로
            output_path: 결과 JSON 저장 경로 (None이면 저장하지 않음)
            previous_result_path: 이전 버전 평가 결과 JSON 경로 (비교용)

        Returns:
            EvaluationResult
        """
        self._ensure_loaded()

        samples = self._load_eval_data(eval_dataset_path)
        dataset_name = os.path.basename(eval_dataset_path)

        if not samples:
            logger.warning("평가 데이터셋이 비어있습니다. 기본값으로 결과를 반환합니다.")
            result = EvaluationResult(
                model_name=self.base_model_name,
                adapter_path=self.adapter_path,
                dataset_name=dataset_name,
                perplexity=0.0,
                bleu_score=0.0,
                evaluated_at=datetime.now(timezone.utc).isoformat(),
            )
        else:
            # 텍스트 추출
            references = [s.get("output", "") for s in samples]
            inputs = [self._format_prompt(s) for s in samples]

            # 추론 실행
            predictions = self._generate_responses(inputs)

            # 메트릭 계산
            perplexity = self.compute_perplexity(references)
            bleu = self.compute_bleu(predictions, references)

            # CoT 준수율 (출력에 CoT 마커가 있는 경우에만)
            cot_compliance: float | None = None
            if any(any(sec in ref for sec in COT_SECTIONS) for ref in references):
                cot_compliance = self.compute_cot_compliance(predictions)

            # 자기 개선 점수 (Stage 3 데이터인 경우)
            self_improvement: float | None = None
            if any("[기존답]" in ref for ref in references):
                originals = [s.get("input", "") for s in samples]
                self_improvement = self.compute_self_improvement_score(
                    originals, predictions
                )

            result = EvaluationResult(
                model_name=self.base_model_name,
                adapter_path=self.adapter_path,
                dataset_name=dataset_name,
                perplexity=perplexity,
                bleu_score=bleu,
                evaluated_at=datetime.now(timezone.utc).isoformat(),
                cot_compliance=cot_compliance,
                self_improvement_score=self_improvement,
            )

        # 결과 저장
        if output_path:
            os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
            with open(output_path, "w", encoding="utf-8") as f:
                json.dump(result.to_dict(), f, ensure_ascii=False, indent=2)
            logger.info("평가 결과 저장: %s", output_path)

        # 이전 버전 비교
        if previous_result_path and os.path.exists(previous_result_path):
            self._print_comparison(result, previous_result_path)

        return result

    def compute_perplexity(self, texts: list[str]) -> float:
        """Perplexity 계산

        Args:
            texts: 평가 대상 텍스트 리스트

        Returns:
            float: 평균 perplexity
        """
        self._ensure_loaded()

        if not texts:
            return 0.0

        import torch

        total_loss = 0.0
        total_tokens = 0

        device = next(self.model.parameters()).device

        with torch.no_grad():
            for text in texts:
                encodings = self.tokenizer(
                    text,
                    return_tensors="pt",
                    truncation=True,
                    max_length=2048,
                )
                input_ids = encodings["input_ids"].to(device)

                if input_ids.size(1) < 2:
                    continue

                outputs = self.model(input_ids, labels=input_ids)
                loss = outputs.loss.item()
                num_tokens = input_ids.size(1) - 1

                total_loss += loss * num_tokens
                total_tokens += num_tokens

        if total_tokens == 0:
            return 0.0

        avg_loss = total_loss / total_tokens
        return math.exp(avg_loss)

    @staticmethod
    def compute_bleu(predictions: list[str], references: list[str]) -> float:
        """BLEU 점수 계산 (간이 구현, 4-gram까지)

        Args:
            predictions: 모델 출력 리스트
            references: 참조 텍스트 리스트

        Returns:
            float: 평균 BLEU 점수 (0.0 ~ 1.0)
        """
        if not predictions or not references:
            return 0.0

        scores: list[float] = []
        for pred, ref in zip(predictions, references):
            score = _sentence_bleu(pred, ref)
            scores.append(score)

        return sum(scores) / len(scores) if scores else 0.0

    @staticmethod
    def compute_cot_compliance(outputs: list[str]) -> float:
        """CoT 구조 준수율 계산

        [분석], [추론], [결론] 세 섹션이 모두 포함된 텍스트의 비율을 반환한다.

        Args:
            outputs: 모델 출력 텍스트 리스트

        Returns:
            float: 준수율 (0.0 ~ 1.0)
        """
        if not outputs:
            return 0.0

        compliant = 0
        for text in outputs:
            if all(section in text for section in COT_SECTIONS):
                compliant += 1

        return compliant / len(outputs)

    @staticmethod
    def compute_self_improvement_score(
        original_responses: list[str],
        improved_responses: list[str],
    ) -> float:
        """자기 개선 품질 점수 계산

        개선된 응답이 원본보다 길이가 길고 다양한 어휘를 사용하는지 측정한다.

        Args:
            original_responses: 원본 응답 리스트
            improved_responses: 개선된 응답 리스트

        Returns:
            float: 자기 개선 점수 (0.0 ~ 1.0)
        """
        if not original_responses or not improved_responses:
            return 0.0

        scores: list[float] = []
        for orig, improved in zip(original_responses, improved_responses):
            score = _improvement_score(orig, improved)
            scores.append(score)

        return sum(scores) / len(scores) if scores else 0.0

    # ── 내부 헬퍼 ──

    @staticmethod
    def _load_eval_data(path: str) -> list[dict[str, Any]]:
        """JSONL 평가 데이터 로드"""
        if not os.path.exists(path):
            raise FileNotFoundError(f"평가 데이터셋을 찾을 수 없습니다: {path}")

        samples: list[dict[str, Any]] = []
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    samples.append(json.loads(line))
        return samples

    @staticmethod
    def _format_prompt(sample: dict[str, Any]) -> str:
        """평가 데이터 항목을 프롬프트로 포맷팅"""
        parts: list[str] = []
        system = sample.get("system")
        if system:
            parts.append(f"### System:\n{system}")
        parts.append(f"### Instruction:\n{sample.get('instruction', '')}")
        input_text = sample.get("input", "")
        if input_text:
            parts.append(f"### Input:\n{input_text}")
        parts.append("### Response:\n")
        return "\n\n".join(parts)

    def _generate_responses(self, prompts: list[str]) -> list[str]:
        """모델로 응답 생성"""
        import torch

        responses: list[str] = []
        device = next(self.model.parameters()).device

        for prompt in prompts:
            inputs = self.tokenizer(
                prompt,
                return_tensors="pt",
                truncation=True,
                max_length=1024,
            )
            input_ids = inputs["input_ids"].to(device)

            with torch.no_grad():
                output_ids = self.model.generate(
                    input_ids,
                    max_new_tokens=512,
                    do_sample=False,
                    pad_token_id=self.tokenizer.pad_token_id,
                )

            generated = output_ids[0][input_ids.size(1):]
            text = self.tokenizer.decode(generated, skip_special_tokens=True)
            responses.append(text)

        return responses

    @staticmethod
    def _print_comparison(
        current: EvaluationResult, previous_path: str
    ) -> None:
        """이전 버전과 비교 요약 출력"""
        with open(previous_path, "r", encoding="utf-8") as f:
            prev_data = json.load(f)
        prev = EvaluationResult.from_dict(prev_data)

        print("\n" + "=" * 60)
        print("  평가 결과 비교")
        print("=" * 60)
        print(f"  {'메트릭':<25} {'이전':>10} {'현재':>10} {'변화':>10}")
        print("-" * 60)

        ppl_diff = current.perplexity - prev.perplexity
        print(f"  {'Perplexity':<25} {prev.perplexity:>10.2f} {current.perplexity:>10.2f} {ppl_diff:>+10.2f}")

        bleu_diff = current.bleu_score - prev.bleu_score
        print(f"  {'BLEU':<25} {prev.bleu_score:>10.4f} {current.bleu_score:>10.4f} {bleu_diff:>+10.4f}")

        if current.cot_compliance is not None and prev.cot_compliance is not None:
            cot_diff = current.cot_compliance - prev.cot_compliance
            print(f"  {'CoT 준수율':<25} {prev.cot_compliance:>10.4f} {current.cot_compliance:>10.4f} {cot_diff:>+10.4f}")

        if current.self_improvement_score is not None and prev.self_improvement_score is not None:
            si_diff = current.self_improvement_score - prev.self_improvement_score
            print(f"  {'자기 개선 점수':<25} {prev.self_improvement_score:>10.4f} {current.self_improvement_score:>10.4f} {si_diff:>+10.4f}")

        print("=" * 60 + "\n")


# ── 모듈 레벨 유틸리티 ──


def _ngrams(tokens: list[str], n: int) -> list[tuple[str, ...]]:
    """토큰 리스트에서 n-gram 추출"""
    return [tuple(tokens[i : i + n]) for i in range(len(tokens) - n + 1)]


def _sentence_bleu(prediction: str, reference: str, max_n: int = 4) -> float:
    """단일 문장 BLEU 점수 계산 (간이 구현)"""
    pred_tokens = prediction.split()
    ref_tokens = reference.split()

    if not pred_tokens or not ref_tokens:
        return 0.0

    # Brevity penalty
    bp = min(1.0, math.exp(1 - len(ref_tokens) / len(pred_tokens))) if pred_tokens else 0.0

    precisions: list[float] = []
    for n in range(1, max_n + 1):
        pred_ngrams = _ngrams(pred_tokens, n)
        ref_ngrams = _ngrams(ref_tokens, n)

        if not pred_ngrams:
            precisions.append(0.0)
            continue

        ref_counts = Counter(ref_ngrams)
        matches = 0
        for ng in pred_ngrams:
            if ref_counts.get(ng, 0) > 0:
                matches += 1
                ref_counts[ng] -= 1

        precisions.append(matches / len(pred_ngrams))

    # 기하 평균
    if any(p == 0.0 for p in precisions):
        return 0.0

    log_avg = sum(math.log(p) for p in precisions) / len(precisions)
    return bp * math.exp(log_avg)


def _improvement_score(original: str, improved: str) -> float:
    """단일 응답 쌍의 개선 점수 계산

    길이 증가, 어휘 다양성 증가, 구조 마커 포함 여부를 종합 평가한다.
    """
    if not improved:
        return 0.0

    score = 0.0

    # 길이 증가 (최대 0.4점)
    orig_len = len(original.split()) if original else 0
    imp_len = len(improved.split())
    if orig_len > 0 and imp_len > orig_len:
        length_ratio = min(imp_len / orig_len, 3.0)
        score += 0.4 * min(1.0, (length_ratio - 1.0) / 2.0)
    elif orig_len == 0 and imp_len > 0:
        score += 0.4

    # 어휘 다양성 (최대 0.3점)
    orig_vocab = set(original.split()) if original else set()
    imp_vocab = set(improved.split())
    new_words = imp_vocab - orig_vocab
    if imp_vocab:
        diversity = len(new_words) / len(imp_vocab)
        score += 0.3 * min(1.0, diversity)

    # 구조 마커 포함 (최대 0.3점)
    structure_markers = ["[기존답]", "[문제점]", "[개선답]"]
    marker_count = sum(1 for m in structure_markers if m in improved)
    score += 0.3 * (marker_count / len(structure_markers))

    return min(1.0, score)
