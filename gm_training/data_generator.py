"""합성 데이터 생성기 - GPT API를 활용한 3단계 학습 데이터 생성"""

from __future__ import annotations

import json
import logging
import os
import time
from typing import Any

from openai import OpenAI

from gm_training.data_models import TrainingSample, ValidationError, ValidationReport

logger = logging.getLogger(__name__)

# Stage 2 CoT 섹션 마커
COT_SECTIONS = ["[분석]", "[추론]", "[결론]"]

# Stage 3 자기진화 섹션 마커
SELF_EVOLUTION_SECTIONS = ["[기존답]", "[문제점]", "[개선답]"]


class SyntheticDataGenerator:
    """GPT API를 활용하여 3단계 학습용 합성 데이터를 생성하는 클래스"""

    def __init__(self, api_key: str, model: str = "gpt-4") -> None:
        """GPT API 클라이언트 초기화"""
        self.client = OpenAI(api_key=api_key)
        self.model = model
        self._max_retries = 3

    # ── Stage 1: GM 성격 + 고급 사고형 답변 ──

    def generate_stage1_data(
        self,
        system_prompt: str,
        topics: list[str],
        count_per_topic: int,
    ) -> list[TrainingSample]:
        """Stage 1: GM 성격이 반영된 고급 사고형 답변 데이터 생성"""
        samples: list[TrainingSample] = []
        for topic in topics:
            for i in range(count_per_topic):
                user_msg = (
                    f"주제: {topic}\n"
                    f"이 주제에 대해 깊이 있는 질문과 고급 사고형 답변을 "
                    f"JSON 형식으로 생성해주세요.\n"
                    f'형식: {{"instruction": "질문", "input": "", "output": "답변"}}'
                )
                result = self._call_api(system_prompt, user_msg)
                if result is not None:
                    sample = self._parse_sample(result, system=system_prompt)
                    if sample is not None:
                        samples.append(sample)
                        logger.info("Stage1 [%s] %d/%d 생성 완료", topic, i + 1, count_per_topic)
        return samples

    # ── Stage 2: Chain-of-Thought ──

    def generate_stage2_data(
        self,
        topics: list[str],
        count_per_topic: int,
    ) -> list[TrainingSample]:
        """Stage 2: [분석] → [추론] → [결론] CoT 형식 데이터 생성"""
        cot_system = (
            "당신은 체계적 사고를 하는 AI입니다. "
            "모든 답변은 반드시 [분석], [추론], [결론] 세 섹션으로 구성해야 합니다."
        )
        samples: list[TrainingSample] = []
        for topic in topics:
            for i in range(count_per_topic):
                user_msg = (
                    f"주제: {topic}\n"
                    f"이 주제에 대해 [분석] → [추론] → [결론] 구조의 "
                    f"Chain-of-Thought 답변을 JSON 형식으로 생성해주세요.\n"
                    f'형식: {{"instruction": "질문", "input": "", '
                    f'"output": "[분석] ...\\n[추론] ...\\n[결론] ..."}}'
                )
                result = self._call_api(cot_system, user_msg)
                if result is not None:
                    sample = self._parse_sample(result)
                    if sample is not None:
                        samples.append(sample)
                        logger.info("Stage2 [%s] %d/%d 생성 완료", topic, i + 1, count_per_topic)
        return samples

    # ── Stage 3: 자기진화 학습 ──

    def generate_stage3_data(
        self,
        base_responses: list[str],
        count: int,
    ) -> list[TrainingSample]:
        """Stage 3: 기존답 → 문제점 → 개선답 자기진화 데이터 생성"""
        evolution_system = (
            "당신은 자기 개선 능력을 가진 AI입니다. "
            "주어진 기존 답변의 문제점을 분석하고 개선된 답변을 생성합니다."
        )
        samples: list[TrainingSample] = []
        responses_to_use = (base_responses * ((count // len(base_responses)) + 1))[:count] if base_responses else []

        for i, base_response in enumerate(responses_to_use):
            user_msg = (
                f"다음 기존 답변을 분석하고 개선해주세요:\n\n"
                f"기존 답변: {base_response}\n\n"
                f"JSON 형식으로 출력해주세요.\n"
                f'형식: {{"instruction": "다음 답변을 개선해주세요", '
                f'"input": "기존 답변 내용", '
                f'"output": "[기존답] ...\\n[문제점] ...\\n[개선답] ..."}}'
            )
            result = self._call_api(evolution_system, user_msg)
            if result is not None:
                sample = self._parse_sample(result)
                if sample is not None:
                    samples.append(sample)
                    logger.info("Stage3 %d/%d 생성 완료", i + 1, count)
        return samples

    # ── 데이터셋 검증 ──

    def validate_dataset(self, samples: list[TrainingSample]) -> ValidationReport:
        """데이터셋 형식 유효성 검증 및 통계 리포트 생성"""
        errors: list[ValidationError] = []
        total_tokens = 0
        invalid_indices: set[int] = set()

        for idx, sample in enumerate(samples):
            # instruction 필수 검증
            if not sample.instruction or not sample.instruction.strip():
                errors.append(ValidationError(
                    index=idx,
                    field="instruction",
                    message="instruction 필드가 비어있습니다",
                ))
                invalid_indices.add(idx)

            # output 필수 검증
            if not sample.output or not sample.output.strip():
                errors.append(ValidationError(
                    index=idx,
                    field="output",
                    message="output 필드가 비어있습니다",
                ))
                invalid_indices.add(idx)

            # 토큰 수 추정 (공백 기준 단어 수로 근사)
            text = f"{sample.instruction} {sample.input} {sample.output}"
            total_tokens += len(text.split())

        total_count = len(samples)
        invalid_count = len(invalid_indices)
        valid_count = total_count - invalid_count
        avg_token_count = total_tokens / total_count if total_count > 0 else 0.0

        return ValidationReport(
            total_count=total_count,
            valid_count=valid_count,
            invalid_count=invalid_count,
            avg_token_count=avg_token_count,
            errors=errors,
        )

    # ── 데이터셋 저장 ──

    def save_dataset(self, samples: list[TrainingSample], output_dir: str) -> None:
        """JSONL 형식으로 데이터셋 저장"""
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "train.jsonl")

        with open(output_path, "w", encoding="utf-8") as f:
            for sample in samples:
                line = json.dumps(sample.to_dict(), ensure_ascii=False)
                f.write(line + "\n")

        logger.info("%d개 샘플을 %s에 저장 완료", len(samples), output_path)

    # ── 내부 헬퍼 ──

    def _call_api(self, system_prompt: str, user_message: str) -> str | None:
        """GPT API 호출 (재시도 로직 포함)"""
        for attempt in range(self._max_retries):
            try:
                response = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_message},
                    ],
                    temperature=0.8,
                )
                content = response.choices[0].message.content
                return content
            except Exception as e:
                wait = 2 ** attempt
                logger.warning(
                    "API 호출 실패 (시도 %d/%d): %s. %d초 후 재시도",
                    attempt + 1, self._max_retries, e, wait,
                )
                time.sleep(wait)
        logger.error("API 호출 최대 재시도 횟수 초과")
        return None

    @staticmethod
    def _parse_sample(raw: str, system: str | None = None) -> TrainingSample | None:
        """API 응답에서 TrainingSample 파싱"""
        try:
            # JSON 블록 추출 시도
            text = raw.strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].split("```")[0].strip()

            data = json.loads(text)
            return TrainingSample(
                instruction=data.get("instruction", ""),
                input=data.get("input", ""),
                output=data.get("output", ""),
                system=system,
            )
        except (json.JSONDecodeError, KeyError, IndexError) as e:
            logger.warning("샘플 파싱 실패: %s", e)
            return None
