#!/usr/bin/env python3
"""합성 데이터 생성 CLI 스크립트

사용 예시:
    python scripts/generate_data.py --stage 1 --topics "수학,과학,철학" --count 10
    python scripts/generate_data.py --stage 2 --topics "논리,윤리" --count 5 --output-dir data/stage2
    python scripts/generate_data.py --stage 3 --count 20
"""

from __future__ import annotations

import argparse
import logging
import os
import sys

# 프로젝트 루트를 sys.path에 추가
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from gm_training.data_generator import SyntheticDataGenerator

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)

DEFAULT_SYSTEM_PROMPT = (
    "당신은 GM AI입니다. 깊이 있는 사고와 통찰력을 바탕으로 "
    "고급 수준의 답변을 제공하는 AI 어시스턴트입니다."
)

STAGE_OUTPUT_DIRS = {
    1: "data/stage1",
    2: "data/stage2",
    3: "data/stage3",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="GM 1.0 모델 학습용 합성 데이터 생성",
    )
    parser.add_argument(
        "--stage",
        type=int,
        required=True,
        choices=[1, 2, 3],
        help="학습 단계 (1: 성격, 2: CoT, 3: 자기진화)",
    )
    parser.add_argument(
        "--topics",
        type=str,
        default="일반",
        help="쉼표로 구분된 주제 목록 (Stage 1, 2에서 사용)",
    )
    parser.add_argument(
        "--count",
        type=int,
        default=10,
        help="주제당 생성할 데이터 수 (Stage 3에서는 총 생성 수)",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default=None,
        help="출력 디렉토리 (기본값: data/stage{N})",
    )
    return parser.parse_args()


def print_report(report) -> None:
    """통계 리포트 콘솔 출력"""
    print("\n" + "=" * 50)
    print("  데이터 생성 통계 리포트")
    print("=" * 50)
    print(f"  총 데이터 건수:     {report.total_count}")
    print(f"  유효 데이터 건수:   {report.valid_count}")
    print(f"  무효 데이터 건수:   {report.invalid_count}")
    print(f"  평균 토큰 수:       {report.avg_token_count:.1f}")

    if report.errors:
        print(f"\n  오류 목록 ({len(report.errors)}건):")
        for err in report.errors:
            print(f"    [{err.index}] {err.field}: {err.message}")

    print("=" * 50 + "\n")


def main() -> None:
    args = parse_args()
    topics = [t.strip() for t in args.topics.split(",")]
    output_dir = args.output_dir or STAGE_OUTPUT_DIRS[args.stage]

    api_key = os.environ.get("OPENAI_API_KEY", "")
    if not api_key:
        logger.error("OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.")
        sys.exit(1)

    generator = SyntheticDataGenerator(api_key=api_key)

    logger.info("Stage %d 데이터 생성 시작 (주제: %s, 건수: %d)", args.stage, topics, args.count)

    if args.stage == 1:
        samples = generator.generate_stage1_data(
            system_prompt=DEFAULT_SYSTEM_PROMPT,
            topics=topics,
            count_per_topic=args.count,
        )
    elif args.stage == 2:
        samples = generator.generate_stage2_data(
            topics=topics,
            count_per_topic=args.count,
        )
    elif args.stage == 3:
        # Stage 3은 기존 답변 기반이므로 placeholder 응답 사용
        base_responses = [
            "이 문제는 단순히 A라고 할 수 있습니다.",
            "결론적으로 B가 정답입니다.",
            "이에 대한 답은 C입니다.",
        ]
        samples = generator.generate_stage3_data(
            base_responses=base_responses,
            count=args.count,
        )
    else:
        logger.error("지원하지 않는 단계: %d", args.stage)
        sys.exit(1)

    # 검증 및 리포트
    report = generator.validate_dataset(samples)
    print_report(report)

    # 저장
    generator.save_dataset(samples, output_dir)
    logger.info("데이터 저장 완료: %s", output_dir)


if __name__ == "__main__":
    main()
