"""Training Config 파서 - YAML 설정 파일 파싱 및 유효성 검증"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Any

import yaml


@dataclass
class LoRAConfig:
    """LoRA 어댑터 설정"""

    rank: int
    alpha: int
    dropout: float
    target_modules: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> LoRAConfig:
        return cls(
            rank=data["rank"],
            alpha=data["alpha"],
            dropout=data["dropout"],
            target_modules=data["target_modules"],
        )


@dataclass
class StageConfig:
    """학습 단계별 설정"""

    dataset_path: str
    num_epochs: int
    learning_rate: float
    batch_size: int
    gradient_accumulation_steps: int
    warmup_steps: int
    lora: LoRAConfig

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        return d

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> StageConfig:
        return cls(
            dataset_path=data["dataset_path"],
            num_epochs=data["num_epochs"],
            learning_rate=data["learning_rate"],
            batch_size=data["batch_size"],
            gradient_accumulation_steps=data["gradient_accumulation_steps"],
            warmup_steps=data["warmup_steps"],
            lora=LoRAConfig.from_dict(data["lora"]),
        )


@dataclass
class TrainingConfig:
    """전체 학습 설정"""

    base_model: str
    output_dir: str
    stage1: StageConfig
    stage2: StageConfig
    stage3: StageConfig
    max_seq_length: int
    bf16: bool
    logging_steps: int

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    def to_yaml(self) -> str:
        """설정을 YAML 문자열로 직렬화"""
        return yaml.dump(self.to_dict(), default_flow_style=False, allow_unicode=True, sort_keys=False)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> TrainingConfig:
        return cls(
            base_model=data["base_model"],
            output_dir=data["output_dir"],
            stage1=StageConfig.from_dict(data["stage1"]),
            stage2=StageConfig.from_dict(data["stage2"]),
            stage3=StageConfig.from_dict(data["stage3"]),
            max_seq_length=data["max_seq_length"],
            bf16=data["bf16"],
            logging_steps=data["logging_steps"],
        )

    @classmethod
    def from_yaml(cls, path: str) -> TrainingConfig:
        """YAML 파일에서 설정 로드"""
        with open(path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)
        return cls.from_dict(data)

    @classmethod
    def from_yaml_string(cls, yaml_str: str) -> TrainingConfig:
        """YAML 문자열에서 설정 로드"""
        data = yaml.safe_load(yaml_str)
        return cls.from_dict(data)

    def validate(self) -> list[str]:
        """필수 필드 유효성 검증, 오류 목록 반환"""
        errors: list[str] = []

        # 최상위 필수 필드
        if not self.base_model:
            errors.append("base_model")
        if not self.output_dir:
            errors.append("output_dir")

        # 각 스테이지 검증
        for stage_name in ("stage1", "stage2", "stage3"):
            stage: StageConfig = getattr(self, stage_name)
            errors.extend(_validate_stage(stage_name, stage))

        return errors


def _validate_stage(stage_name: str, stage: StageConfig) -> list[str]:
    """단일 스테이지 설정 유효성 검증"""
    errors: list[str] = []

    if not stage.dataset_path:
        errors.append(f"{stage_name}.dataset_path")
    if stage.num_epochs <= 0:
        errors.append(f"{stage_name}.num_epochs")
    if stage.learning_rate <= 0:
        errors.append(f"{stage_name}.learning_rate")
    if stage.batch_size <= 0:
        errors.append(f"{stage_name}.batch_size")

    # LoRA 설정 검증
    if stage.lora.rank <= 0:
        errors.append(f"{stage_name}.lora.rank")
    if stage.lora.alpha <= 0:
        errors.append(f"{stage_name}.lora.alpha")

    return errors
