#!/usr/bin/env python3
"""평가 실행 CLI 스크립트

사용 예시:
    # 기본 평가
    python scripts/evaluate.py --model meta-llama/Meta-Llama-3-8B-Instruct --eval-data data/eval/eval.jsonl

    # 어댑터 포함 평가 + 결과 저장
    python scripts/evaluate.py --model meta-llama/Meta-Llama-3-8B-Instruct \
        --adapter outputs/stage2/adapter \
        --eval-data data/eval/eval.jsonl \
        --output results/eval_stage2.json

    # 이전 버전과 비교
    python scripts/evaluate.py --model meta-llama/Meta-Llama-3-8B-Instruct \
        --adapter outputs/stage3/adapter \
        --eval-data data/eval/eval.jsonl \
        --output results/eval_stage3.json \
        --previous results/eval_stage2.json

Requirements: 3.1, 3.4
"""

from __future__ import annotations

import argparse
import logging
import os
import sys

# 프로젝트 루트를 sys.path에 추가
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from gm_training.evaluator import GMEvaluator

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="GM 1.0 모델 평가 실행",
    )
    parser.add_argument(
        "--model",
        type=str,
        required=True,
        help="베이스 모델 이름 또는 경로",
    )
    parser.add_argument(
        "--adapter",
        type=str,
        default=None,
        help="LoRA 어댑터 경로 (미지정 시 베이스 모델만 평가)",
    )
    parser.add_argument(
        "--eval-data",
        type=str,
        required=True,
        help="평가 데이터셋 JSONL 파일 경로",
    )
    parser.add_argument(
        "--output",
        type=str,
        default=None,
        help="평가 결과 JSON 저장 경로",
    )
    parser.add_argument(
        "--previous",
        type=str,
        default=None,
        help="이전 버전 평가 결과 JSON 경로 (비교용)",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    if not os.path.exists(args.eval_data):
        logger.error("평가 데이터셋을 찾을 수 없습니다: %s", args.eval_data)
        sys.exit(1)

    evaluator = GMEvaluator(
        base_model=args.model,
        adapter_path=args.adapter,
    )

    result = evaluator.evaluate(
        eval_dataset_path=args.eval_data,
        output_path=args.output,
        previous_result_path=args.previous,
    )

    print("\n" + "=" * 50)
    print("  평가 결과")
    print("=" * 50)
    print(f"  모델:        {result.model_name}")
    print(f"  어댑터:      {result.adapter_path or '없음'}")
    print(f"  데이터셋:    {result.dataset_name}")
    print(f"  Perplexity:  {result.perplexity:.2f}")
    print(f"  BLEU:        {result.bleu_score:.4f}")
    if result.cot_compliance is not None:
        print(f"  CoT 준수율:  {result.cot_compliance:.4f}")
    if result.self_improvement_score is not None:
        print(f"  자기 개선:   {result.self_improvement_score:.4f}")
    print(f"  평가 시각:   {result.evaluated_at}")
    print("=" * 50 + "\n")

    if args.output:
        print(f"결과 저장 완료: {args.output}")


if __name__ == "__main__":
    main()
