#!/usr/bin/env python3
"""학습 실행 CLI 스크립트

사용 예시:
    # 전체 3단계 파이프라인 실행
    python scripts/train.py --config configs/training_config.yaml

    # 개별 단계 실행
    python scripts/train.py --config configs/training_config.yaml --stage stage1
    python scripts/train.py --config configs/training_config.yaml --stage stage2 --resume outputs/stage1/adapter
    python scripts/train.py --config configs/training_config.yaml --stage stage3 --resume outputs/stage2/adapter
"""

from __future__ import annotations

import argparse
import logging
import os
import sys

# 프로젝트 루트를 sys.path에 추가
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from gm_training.config import TrainingConfig
from gm_training.trainer import GMTrainer

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)

VALID_STAGES = ("stage1", "stage2", "stage3")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="GM 1.0 모델 3단계 LoRA 파인튜닝 실행",
    )
    parser.add_argument(
        "--config",
        type=str,
        default="configs/training_config.yaml",
        help="Training Config YAML 파일 경로 (기본값: configs/training_config.yaml)",
    )
    parser.add_argument(
        "--stage",
        type=str,
        default=None,
        choices=VALID_STAGES,
        help="실행할 학습 단계 (미지정 시 전체 파이프라인 실행)",
    )
    parser.add_argument(
        "--resume",
        type=str,
        default=None,
        help="이전 단계 어댑터 경로 (Stage 2, 3 개별 실행 시 사용)",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    # 설정 로드
    if not os.path.exists(args.config):
        logger.error("설정 파일을 찾을 수 없습니다: %s", args.config)
        sys.exit(1)

    config = TrainingConfig.from_yaml(args.config)

    # 유효성 검증
    errors = config.validate()
    if errors:
        logger.error("설정 유효성 검증 실패:")
        for err in errors:
            logger.error("  - %s", err)
        sys.exit(1)

    trainer = GMTrainer(config)

    if args.stage is None:
        # 전체 파이프라인 실행
        logger.info("전체 3단계 파이프라인 실행")
        results = trainer.run_full_pipeline()
        print("\n" + "=" * 60)
        print("  전체 파이프라인 결과 요약")
        print("=" * 60)
        for r in results:
            print(f"  {r.stage_name}: loss={r.final_train_loss:.4f}, "
                  f"{r.num_samples}샘플, {r.duration_seconds:.1f}초")
        print("=" * 60)
    else:
        # 개별 단계 실행
        stage_config = getattr(config, args.stage)
        adapter_path = args.resume

        # Stage 2, 3에서 resume 없이 실행 시 경고
        if args.stage in ("stage2", "stage3") and adapter_path is None:
            logger.warning(
                "%s를 이전 어댑터 없이 실행합니다. "
                "--resume 옵션으로 이전 단계 어댑터를 지정하는 것을 권장합니다.",
                args.stage,
            )

        result = trainer.train_stage(
            stage_name=args.stage,
            stage_config=stage_config,
            base_adapter_path=adapter_path,
        )
        print(f"\n{args.stage} 학습 완료:")
        print(f"  Loss: {result.final_train_loss:.4f}")
        print(f"  샘플 수: {result.num_samples}")
        print(f"  소요 시간: {result.duration_seconds:.1f}초")
        print(f"  어댑터 경로: {result.adapter_path}")


if __name__ == "__main__":
    main()
