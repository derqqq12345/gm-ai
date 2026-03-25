"""Checkpoint 3: 기반 모듈 검증 테스트

Tasks 1, 2에서 구현된 데이터 모델과 Training Config 파서의 기본 동작을 검증한다.
"""

import os
import pytest
import yaml

from gm_training.data_models import (
    TrainingSample,
    ValidationError,
    ValidationReport,
    TrainingResult,
    EvaluationResult,
    ModelVersion,
)
from gm_training.config import LoRAConfig, StageConfig, TrainingConfig


# ── 데이터 모델 기본 검증 ──


class TestTrainingSample:
    def test_roundtrip(self):
        sample = TrainingSample(
            instruction="질문", input="입력", output="출력", system="시스템"
        )
        restored = TrainingSample.from_dict(sample.to_dict())
        assert restored == sample

    def test_optional_system_none(self):
        sample = TrainingSample(instruction="q", input="i", output="o")
        d = sample.to_dict()
        assert "system" not in d
        assert TrainingSample.from_dict(d).system is None


class TestValidationReport:
    def test_roundtrip(self):
        report = ValidationReport(
            total_count=10,
            valid_count=8,
            invalid_count=2,
            avg_token_count=150.5,
            errors=[ValidationError(index=0, field="output", message="empty")],
        )
        restored = ValidationReport.from_dict(report.to_dict())
        assert restored.total_count == report.total_count
        assert restored.valid_count == report.valid_count
        assert len(restored.errors) == 1


class TestTrainingResult:
    def test_roundtrip(self):
        result = TrainingResult(
            stage_name="stage1",
            adapter_path="/out/adapter",
            final_train_loss=0.5,
            final_val_loss=0.6,
            num_samples=1000,
            duration_seconds=3600.0,
            completed_at="2025-01-01T00:00:00",
        )
        restored = TrainingResult.from_dict(result.to_dict())
        assert restored == result


class TestEvaluationResult:
    def test_roundtrip(self):
        result = EvaluationResult(
            model_name="llama3",
            adapter_path="/adapter",
            dataset_name="eval",
            perplexity=5.2,
            bleu_score=0.45,
            evaluated_at="2025-01-01T00:00:00",
            cot_compliance=0.85,
        )
        restored = EvaluationResult.from_dict(result.to_dict())
        assert restored == result

    def test_required_fields_in_dict(self):
        result = EvaluationResult(
            model_name="m",
            adapter_path="a",
            dataset_name="d",
            perplexity=1.0,
            bleu_score=0.5,
            evaluated_at="2025-01-01",
        )
        d = result.to_dict()
        for key in ("model_name", "adapter_path", "dataset_name", "perplexity", "bleu_score", "evaluated_at"):
            assert key in d


class TestModelVersion:
    def test_roundtrip_with_evaluation(self):
        ev = EvaluationResult(
            model_name="m",
            adapter_path="a",
            dataset_name="d",
            perplexity=3.0,
            bleu_score=0.6,
            evaluated_at="2025-01-01",
        )
        mv = ModelVersion(
            version="1.0.0",
            base_model="llama3",
            stage="stage1",
            adapter_path="/adapter",
            created_at="2025-01-01",
            evaluation=ev,
            training_config_hash="abc123",
        )
        restored = ModelVersion.from_dict(mv.to_dict())
        assert restored.version == mv.version
        assert restored.evaluation is not None
        assert restored.evaluation.perplexity == ev.perplexity

    def test_roundtrip_without_evaluation(self):
        mv = ModelVersion(
            version="0.1.0",
            base_model="mistral",
            stage="stage2",
            adapter_path="/a",
            created_at="2025-01-01",
        )
        restored = ModelVersion.from_dict(mv.to_dict())
        assert restored.evaluation is None


# ── Training Config 기본 검증 ──


def _make_stage_dict(**overrides):
    base = {
        "dataset_path": "data/stage1/train.jsonl",
        "num_epochs": 3,
        "learning_rate": 2e-4,
        "batch_size": 4,
        "gradient_accumulation_steps": 4,
        "warmup_steps": 100,
        "lora": {
            "rank": 16,
            "alpha": 32,
            "dropout": 0.05,
            "target_modules": ["q_proj", "v_proj"],
        },
    }
    base.update(overrides)
    return base


def _make_config_dict(**overrides):
    base = {
        "base_model": "meta-llama/Meta-Llama-3-8B-Instruct",
        "output_dir": "outputs",
        "max_seq_length": 2048,
        "bf16": True,
        "logging_steps": 10,
        "stage1": _make_stage_dict(),
        "stage2": _make_stage_dict(dataset_path="data/stage2/train.jsonl"),
        "stage3": _make_stage_dict(dataset_path="data/stage3/train.jsonl"),
    }
    base.update(overrides)
    return base


class TestTrainingConfig:
    def test_from_dict_roundtrip(self):
        data = _make_config_dict()
        config = TrainingConfig.from_dict(data)
        assert config.base_model == data["base_model"]
        assert config.stage1.lora.rank == 16

    def test_yaml_roundtrip(self):
        config = TrainingConfig.from_dict(_make_config_dict())
        yaml_str = config.to_yaml()
        restored = TrainingConfig.from_yaml_string(yaml_str)
        assert restored.base_model == config.base_model
        assert restored.stage1.learning_rate == config.stage1.learning_rate
        assert restored.stage3.lora.alpha == config.stage3.lora.alpha

    def test_validate_valid_config(self):
        config = TrainingConfig.from_dict(_make_config_dict())
        errors = config.validate()
        assert errors == []

    def test_validate_missing_base_model(self):
        config = TrainingConfig.from_dict(_make_config_dict(base_model=""))
        errors = config.validate()
        assert "base_model" in errors

    def test_validate_invalid_stage_fields(self):
        data = _make_config_dict()
        data["stage1"]["num_epochs"] = 0
        data["stage1"]["lora"]["rank"] = -1
        config = TrainingConfig.from_dict(data)
        errors = config.validate()
        assert "stage1.num_epochs" in errors
        assert "stage1.lora.rank" in errors

    def test_from_yaml_file(self):
        config_path = os.path.join("configs", "training_config.yaml")
        if os.path.exists(config_path):
            config = TrainingConfig.from_yaml(config_path)
            assert config.base_model == "meta-llama/Meta-Llama-3-8B-Instruct"
            assert config.stage1.num_epochs == 3
