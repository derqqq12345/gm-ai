# 구현 계획: GM 1.0 모델 학습 파이프라인

## 개요

오픈소스 LLM 기반 3단계 LoRA 파인튜닝 파이프라인을 Python으로 구현한다. 데이터 생성, 학습, 평가, 서빙, 버전 관리의 전체 ML 라이프사이클을 자동화하며, Hypothesis를 사용한 속성 기반 테스트로 정확성을 검증한다.

## Tasks

- [x] 1. 프로젝트 구조 및 데이터 모델 구현
  - [x] 1.1 프로젝트 초기 설정
    - `pyproject.toml` 생성 (의존성: transformers, peft, datasets, accelerate, bitsandbytes, openai, pyyaml, vllm, hypothesis, pytest)
    - 디렉토리 구조 생성 (`gm_training/`, `scripts/`, `serving/`, `tests/`, `configs/`, `data/stage1/`, `data/stage2/`, `data/stage3/`, `data/eval/`)
    - _Requirements: 1.7_
  - [x] 1.2 데이터 모델 정의 (`gm_training/data_models.py`)
    - TrainingSample, ValidationReport, ValidationError, TrainingResult, EvaluationResult, ModelVersion dataclass 구현
    - 각 데이터 모델의 `to_dict()`, `from_dict()` 메서드 구현
    - _Requirements: 1.4, 3.2, 3.5, 5.1_
  - [ ]* 1.3 데이터 모델 필수 필드 속성 테스트 작성 (`tests/test_data_models.py`)
    - **Property 3: 데이터 모델 필수 필드 포함**
    - **Validates: Requirements 1.4, 3.2, 3.5, 5.1**

- [x] 2. Training Config 파서 구현
  - [x] 2.1 Training Config 파서 구현 (`gm_training/config.py`)
    - LoRAConfig, StageConfig, TrainingConfig dataclass 구현
    - `from_yaml()`, `to_yaml()`, `validate()` 메서드 구현
    - 필수 필드 누락 시 오류 목록 반환 로직 구현
    - _Requirements: 2.4, 2.5, 2.9_
  - [x] 2.2 기본 Training Config YAML 작성 (`configs/training_config.yaml`)
    - base_model, output_dir, stage1/stage2/stage3 하이퍼파라미터, LoRA 설정 포함
    - _Requirements: 2.4_
  - [ ]* 2.3 Training Config YAML 라운드트립 속성 테스트 작성 (`tests/test_config.py`)
    - **Property 1: Training Config YAML 라운드트립**
    - **Validates: Requirements 2.4, 2.5**
  - [ ]* 2.4 Training Config 유효성 검증 속성 테스트 작성 (`tests/test_config.py`)
    - **Property 2: Training Config 필수 필드 유효성 검증**
    - **Validates: Requirements 2.9**

- [x] 3. Checkpoint - 기반 모듈 검증
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. 합성 데이터 생성기 구현
  - [x] 4.1 Synthetic Data Generator 구현 (`gm_training/data_generator.py`)
    - SyntheticDataGenerator 클래스 구현
    - `generate_stage1_data()`, `generate_stage2_data()`, `generate_stage3_data()` 메서드 구현
    - `validate_dataset()` 메서드 구현 (총 건수, 유효/무효 건수, 평균 토큰 수, 오류 목록)
    - `save_dataset()` 메서드 구현 (JSONL 형식, 단계별 디렉토리 저장)
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.6, 1.7_
  - [x] 4.2 데이터 생성 CLI 스크립트 구현 (`scripts/generate_data.py`)
    - argparse 기반 CLI (--stage, --topics, --count, --output-dir 인자)
    - 생성 완료 후 통계 리포트 콘솔 출력
    - _Requirements: 1.5_
  - [ ]* 4.3 데이터셋 검증 정확성 속성 테스트 작성 (`tests/test_data_generator.py`)
    - **Property 4: 데이터셋 검증 정확성**
    - **Validates: Requirements 1.5, 1.6**

- [x] 5. 학습 파이프라인 구현
  - [x] 5.1 GMTrainer 구현 (`gm_training/trainer.py`)
    - GMTrainer 클래스 구현
    - `_setup_model_and_tokenizer()` 메서드 구현 (LoRA 설정 적용, 이전 어댑터 로드)
    - `_load_dataset()` 메서드 구현 (JSONL 로드 및 토크나이즈)
    - `train_stage()` 메서드 구현 (단일 단계 학습, 에폭별 loss 로깅, 어댑터 저장, 메타데이터 기록)
    - `run_full_pipeline()` 메서드 구현 (3단계 순차 실행)
    - OOM 오류 처리 (batch_size 축소 권장 메시지)
    - _Requirements: 2.1, 2.2, 2.3, 2.6, 2.7, 2.8_
  - [x] 5.2 학습 실행 CLI 스크립트 구현 (`scripts/train.py`)
    - argparse 기반 CLI (--config, --stage, --resume 인자)
    - 전체 파이프라인 또는 개별 단계 실행 지원
    - _Requirements: 2.1, 2.2, 2.3_

- [x] 6. 평가 모듈 구현
  - [x] 6.1 GMEvaluator 구현 (`gm_training/evaluator.py`)
    - GMEvaluator 클래스 구현
    - `compute_perplexity()`, `compute_bleu()` 메서드 구현
    - `compute_cot_compliance()` 메서드 구현 ([분석], [추론], [결론] 섹션 포함 비율 계산)
    - `compute_self_improvement_score()` 메서드 구현
    - `evaluate()` 메서드 구현 (전체 평가 실행, 결과 JSON 저장, 이전 버전 비교)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  - [x] 6.2 평가 실행 CLI 스크립트 구현 (`scripts/evaluate.py`)
    - argparse 기반 CLI (--model, --adapter, --eval-data, --output 인자)
    - _Requirements: 3.1, 3.4_
  - [ ]* 6.3 CoT 구조 준수율 속성 테스트 작성 (`tests/test_evaluator.py`)
    - **Property 5: CoT 구조 준수율 판정**
    - **Validates: Requirements 3.3**

- [ ] 7. Model Registry 구현
  - [ ] 7.1 ModelRegistry 구현 (`gm_training/registry.py`)
    - ModelRegistry 클래스 구현
    - `register()`, `get_version()`, `list_versions()`, `compare_versions()` 메서드 구현
    - `save()`, `load()` 메서드 구현 (JSON 직렬화/역직렬화)
    - 중복 버전 등록 방지 로직 구현
    - _Requirements: 5.1, 5.2, 5.5_
  - [ ] 7.2 모델 등록 CLI 스크립트 구현 (`scripts/register.py`)
    - argparse 기반 CLI (--version, --adapter, --eval-result 인자)
    - _Requirements: 5.1_
  - [ ]* 7.3 Model Registry JSON 라운드트립 속성 테스트 작성 (`tests/test_registry.py`)
    - **Property 6: Model Registry JSON 라운드트립**
    - **Validates: Requirements 3.4, 5.2**
  - [ ]* 7.4 Model Registry 등록/조회 일관성 속성 테스트 작성 (`tests/test_registry.py`)
    - **Property 7: Model Registry 등록/조회 일관성**
    - **Validates: Requirements 5.1, 5.5**

- [ ] 8. Checkpoint - 핵심 모듈 검증
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. 서빙 및 배포 설정
  - [ ] 9.1 vLLM 서빙 Dockerfile 작성 (`serving/Dockerfile`)
    - vLLM 기반 이미지, 모델 및 LoRA 어댑터 복사, 헬스체크 설정
    - _Requirements: 4.1, 4.4, 4.5_
  - [ ] 9.2 서버 시작 스크립트 작성 (`serving/entrypoint.sh`)
    - vLLM OpenAI 호환 서버 시작 (temperature, max_tokens, top_p, stream 지원)
    - _Requirements: 4.1, 4.2, 4.3_
  - [ ] 9.3 헬스체크 유틸리티 구현 (`serving/healthcheck.py`)
    - /health 엔드포인트 호출 및 상태 확인
    - _Requirements: 4.5_
  - [ ] 9.4 Cloud Run GPU 배포 스크립트 구현 (`serving/deploy.py`)
    - CloudRunDeployer 클래스 구현
    - `build_image()`, `deploy()`, `health_check()`, `rollback()` 메서드 구현
    - 배포 실패 시 오류 로깅 및 롤백 안내
    - _Requirements: 5.3, 5.4, 5.6, 4.6_

- [ ] 10. 전체 파이프라인 통합
  - [ ] 10.1 전체 파이프라인 오케스트레이션 스크립트 (`scripts/run_pipeline.py`)
    - 데이터 생성 → 학습 → 평가 → 등록 → 배포 전체 워크플로우 실행
    - 각 단계 성공/실패 상태 로깅
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 5.1, 5.3_
  - [ ] 10.2 README.md 작성
    - 프로젝트 개요, 설치 방법, 사용법 (각 CLI 스크립트), 설정 가이드
    - _Requirements: 전체_

- [ ] 11. Final Checkpoint - 전체 통합 검증
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- 구현 언어: Python 3.10+
- 속성 기반 테스트 라이브러리: Hypothesis
- 각 태스크는 특정 요구사항을 참조하여 추적 가능
- 서빙 관련 태스크(9번)는 실제 GPU 환경에서 검증 필요
- 학습 파이프라인(5번)은 GPU 환경에서만 전체 실행 가능하나, 설정 파싱 및 데이터 로드 로직은 CPU에서 테스트 가능
