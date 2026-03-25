"""GM 1.0 모델 학습 파이프라인 데이터 모델 정의"""

from __future__ import annotations

from dataclasses import dataclass, field, asdict
from typing import Any


@dataclass
class TrainingSample:
    """학습 데이터 항목"""

    instruction: str
    input: str
    output: str
    system: str | None = None

    def to_dict(self) -> dict[str, Any]:
        d: dict[str, Any] = {
            "instruction": self.instruction,
            "input": self.input,
            "output": self.output,
        }
        if self.system is not None:
            d["system"] = self.system
        return d

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> TrainingSample:
        return cls(
            instruction=data["instruction"],
            input=data["input"],
            output=data["output"],
            system=data.get("system"),
        )


@dataclass
class ValidationError:
    """데이터 유효성 검증 오류"""

    index: int
    field: str
    message: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> ValidationError:
        return cls(
            index=data["index"],
            field=data["field"],
            message=data["message"],
        )


@dataclass
class ValidationReport:
    """데이터 유효성 리포트"""

    total_count: int
    valid_count: int
    invalid_count: int
    avg_token_count: float
    errors: list[ValidationError] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "total_count": self.total_count,
            "valid_count": self.valid_count,
            "invalid_count": self.invalid_count,
            "avg_token_count": self.avg_token_count,
            "errors": [e.to_dict() for e in self.errors],
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> ValidationReport:
        return cls(
            total_count=data["total_count"],
            valid_count=data["valid_count"],
            invalid_count=data["invalid_count"],
            avg_token_count=data["avg_token_count"],
            errors=[ValidationError.from_dict(e) for e in data.get("errors", [])],
        )


@dataclass
class TrainingResult:
    """학습 결과"""

    stage_name: str
    adapter_path: str
    final_train_loss: float
    final_val_loss: float
    num_samples: int
    duration_seconds: float
    completed_at: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> TrainingResult:
        return cls(
            stage_name=data["stage_name"],
            adapter_path=data["adapter_path"],
            final_train_loss=data["final_train_loss"],
            final_val_loss=data["final_val_loss"],
            num_samples=data["num_samples"],
            duration_seconds=data["duration_seconds"],
            completed_at=data["completed_at"],
        )


@dataclass
class EvaluationResult:
    """평가 결과"""

    model_name: str
    adapter_path: str
    dataset_name: str
    perplexity: float
    bleu_score: float
    evaluated_at: str
    cot_compliance: float | None = None
    self_improvement_score: float | None = None

    def to_dict(self) -> dict[str, Any]:
        d: dict[str, Any] = {
            "model_name": self.model_name,
            "adapter_path": self.adapter_path,
            "dataset_name": self.dataset_name,
            "perplexity": self.perplexity,
            "bleu_score": self.bleu_score,
            "evaluated_at": self.evaluated_at,
        }
        if self.cot_compliance is not None:
            d["cot_compliance"] = self.cot_compliance
        if self.self_improvement_score is not None:
            d["self_improvement_score"] = self.self_improvement_score
        return d

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> EvaluationResult:
        return cls(
            model_name=data["model_name"],
            adapter_path=data["adapter_path"],
            dataset_name=data["dataset_name"],
            perplexity=data["perplexity"],
            bleu_score=data["bleu_score"],
            evaluated_at=data["evaluated_at"],
            cot_compliance=data.get("cot_compliance"),
            self_improvement_score=data.get("self_improvement_score"),
        )


@dataclass
class ModelVersion:
    """모델 버전"""

    version: str
    base_model: str
    stage: str
    adapter_path: str
    created_at: str
    evaluation: EvaluationResult | None = None
    training_config_hash: str = ""

    def to_dict(self) -> dict[str, Any]:
        d: dict[str, Any] = {
            "version": self.version,
            "base_model": self.base_model,
            "stage": self.stage,
            "adapter_path": self.adapter_path,
            "created_at": self.created_at,
            "training_config_hash": self.training_config_hash,
        }
        if self.evaluation is not None:
            d["evaluation"] = self.evaluation.to_dict()
        else:
            d["evaluation"] = None
        return d

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> ModelVersion:
        eval_data = data.get("evaluation")
        return cls(
            version=data["version"],
            base_model=data["base_model"],
            stage=data["stage"],
            adapter_path=data["adapter_path"],
            created_at=data["created_at"],
            evaluation=EvaluationResult.from_dict(eval_data) if eval_data else None,
            training_config_hash=data.get("training_config_hash", ""),
        )
