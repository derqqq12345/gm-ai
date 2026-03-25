# 설계 문서: GM 1.0 모델 학습 파이프라인

## 개요

GM 1.0 모델 학습 파이프라인은 오픈소스 LLM을 기반으로 3단계 LoRA 파인튜닝을 수행하여 GM AI 플랫폼의 자체 모델을 생성하는 ML 인프라 프로젝트이다. 파이프라인은 Python 기반으로 구현되며, 데이터 생성 → 학습 → 평가 → 서빙 → 버전 관리의 전체 라이프사이클을 자동화한다.

주요 설계 원칙:
- **모듈성**: 각 파이프라인 단계를 독립적으로 실행 가능한 모듈로 분리
- **설정 기반**: 모든 하이퍼파라미터와 경로를 YAML 설정 파일로 관리
- **재현성**: 동일 설정으로 동일 결과를 재현할 수 있는 구조
- **확장성**: 새로운 베이스 모델이나 학습 단계를 쉽게 추가 가능

## 아키텍처

```mermaid
graph TB
    subgraph "데이터 준비"
        SG[Synthetic Data Generator] --> |JSONL| DS[Data Store]
        DS --> |stage1/| S1D[Stage 1 데이터]
        DS --> |stage2/| S2D[Stage 2 데이터]
        DS --> |stage3/| S3D[Stage 3 데이터]
    end

    subgraph "3단계 학습 파이프라인"
        S1D --> S1[Stage 1: 성격 파인튜닝]
        S1 --> |LoRA Adapter| S2[Stage 2: CoT 학습]
        S2D --> S2
        S2 --> |LoRA Adapter| S3[Stage 3: 자기진화 학습]
        S3D --> S3
        S3 --> |최종 Adapter| OUT[학습 결과물]
    end

    subgraph "평가"
        OUT --> EVAL[Evaluation Suite]
        EVAL --> |평가 결과 JSON| MR[Model Registry]
    end

    subgraph "서빙 & 배포"
        MR --> DEPLOY[배포 스크립트]
        DEPLOY --> DOCKER[Docker 이미지 빌드]
        DOCKER --> CR[Cloud Run GPU]
        CR --> VLLM[vLLM/TGI 서빙 서버]
        VLLM --> |OpenAI 호환 API| CLIENT[GM AI 플랫폼]
    end

    BM[Base Model<br/>Llama3/Mistral/Mixtral] --> S1
    CFG[Training Config<br/>YAML] --> S1
    CFG --> S2
    CFG --> S3
```

## 컴포넌트 및 인터페이스

### 1. Synthetic Data Generator (`scripts/generate_data.py`)

GPT API를 활용하여 3단계 학습에 필요한 합성 데이터를 생성하는 CLI 도구.

```python
class SyntheticDataGenerator:
    def __init__(self, api_key: str, model: str = "gpt-4"):
        """GPT API 클라이언트 초기화"""

    def generate_stage1_data(
        self, system_prompt: str, topics: list[str], count_per_topic: int
    ) -> list[TrainingSample]:
        """Stage 1: GM 성격 + 고급 사고형 답변 데이터 생성"""

    def generate_stage2_data(
        self, topics: list[str], count_per_topic: int
    ) -> list[TrainingSample]:
        """Stage 2: [분석] → [추론] → [결론] CoT 데이터 생성"""

    def generate_stage3_data(
        self, base_responses: list[str], count: int
    ) -> list[TrainingSample]:
        """Stage 3: 기존답 → 문제점 → 개선답 자기진화 데이터 생성"""

    def validate_dataset(self, samples: list[TrainingSample]) -> ValidationReport:
        """데이터셋 형식 유효성 검증 및 통계 리포트 생성"""

    def save_dataset(self, samples: list[TrainingSample], output_dir: str) -> None:
        """JSONL 형식으로 데이터셋 저장"""
```

### 2. Training Config Parser (`gm_training/config.py`)

YAML 설정 파일을 파싱하고 유효성을 검증하는 모듈.

```python
@dataclass
class LoRAConfig:
    rank: int
    alpha: int
    dropout: float
    target_modules: list[str]

@dataclass
class StageConfig:
    dataset_path: str
    num_epochs: int
    learning_rate: float
    batch_size: int
    gradient_accumulation_steps: int
    warmup_steps: int
    lora: LoRAConfig

@dataclass
class TrainingConfig:
    base_model: str
    output_dir: str
    stage1: StageConfig
    stage2: StageConfig
    stage3: StageConfig
    max_seq_length: int
    bf16: bool
    logging_steps: int

    @staticmethod
    def from_yaml(path: str) -> "TrainingConfig":
        """YAML 파일에서 설정 로드"""

    def to_yaml(self) -> str:
        """설정을 YAML 문자열로 직렬화"""

    def validate(self) -> list[str]:
        """필수 필드 유효성 검증, 오류 목록 반환"""
```

### 3. Training Pipeline (`gm_training/trainer.py`)

3단계 LoRA 파인튜닝을 실행하는 핵심 학습 모듈.

```python
class GMTrainer:
    def __init__(self, config: TrainingConfig):
        """학습 설정 초기화"""

    def train_stage(
        self, stage_name: str, stage_config: StageConfig,
        base_adapter_path: str | None = None
    ) -> TrainingResult:
        """단일 학습 단계 실행
        - base_adapter_path: 이전 단계 어댑터 (Stage 2, 3에서 사용)
        - 반환: 학습 결과 메타데이터
        """

    def run_full_pipeline(self) -> list[TrainingResult]:
        """3단계 전체 파이프라인 순차 실행"""

    def _setup_model_and_tokenizer(
        self, adapter_path: str | None = None
    ) -> tuple:
        """모델, 토크나이저, LoRA 설정 초기화"""

    def _load_dataset(self, path: str) -> Dataset:
        """JSONL 데이터셋 로드 및 토크나이즈"""
```

### 4. Evaluation Suite (`gm_training/evaluator.py`)

학습된 모델의 품질을 평가하는 모듈.

```python
class GMEvaluator:
    def __init__(self, base_model: str, adapter_path: str):
        """평가 대상 모델 로드"""

    def evaluate(self, eval_dataset_path: str) -> EvaluationResult:
        """전체 평가 실행"""

    def compute_perplexity(self, texts: list[str]) -> float:
        """Perplexity 계산"""

    def compute_bleu(
        self, predictions: list[str], references: list[str]
    ) -> float:
        """BLEU 점수 계산"""

    def compute_cot_compliance(self, outputs: list[str]) -> float:
        """CoT 구조 준수율 계산 ([분석], [추론], [결론] 포함 비율)"""

    def compute_self_improvement_score(
        self, original_responses: list[str], improved_responses: list[str]
    ) -> float:
        """자기 개선 품질 점수 계산"""
```

### 5. Model Registry (`gm_training/registry.py`)

모델 버전 메타데이터를 관리하는 모듈.

```python
class ModelRegistry:
    def __init__(self, registry_path: str = "model_registry.json"):
        """레지스트리 파일 로드 또는 초기화"""

    def register(self, version_info: ModelVersion) -> None:
        """새 모델 버전 등록"""

    def get_version(self, version: str) -> ModelVersion | None:
        """특정 버전 조회"""

    def list_versions(self) -> list[ModelVersion]:
        """전체 버전 목록 조회"""

    def compare_versions(
        self, v1: str, v2: str
    ) -> dict:
        """두 버전의 평가 결과 비교"""

    def save(self) -> None:
        """레지스트리를 JSON 파일로 저장"""

    @staticmethod
    def load(path: str) -> "ModelRegistry":
        """JSON 파일에서 레지스트리 로드"""
```

### 6. Serving Server (`serving/`)

vLLM 기반 모델 서빙을 위한 Docker 설정 및 배포 스크립트.

```
serving/
├── Dockerfile           # vLLM + 모델 패키징
├── entrypoint.sh        # 서버 시작 스크립트
├── deploy.py            # Cloud Run GPU 배포 스크립트
└── healthcheck.py       # 헬스체크 유틸리티
```

```python
# deploy.py
class CloudRunDeployer:
    def __init__(self, project_id: str, region: str):
        """GCP 프로젝트 설정"""

    def build_image(
        self, model_version: str, adapter_path: str
    ) -> str:
        """Docker 이미지 빌드 및 Artifact Registry 푸시"""

    def deploy(self, image_uri: str, service_name: str) -> str:
        """Cloud Run GPU 서비스 배포, 서비스 URL 반환"""

    def health_check(self, service_url: str, timeout: int = 120) -> bool:
        """헬스체크 엔드포인트 호출로 정상 동작 확인"""

    def rollback(self, service_name: str, revision: str) -> None:
        """이전 리비전으로 롤백"""
```

## 데이터 모델

### TrainingSample (학습 데이터 항목)

```python
@dataclass
class TrainingSample:
    instruction: str        # 지시문
    input: str              # 입력 (빈 문자열 가능)
    output: str             # 기대 출력
    system: str | None      # 시스템 프롬프트 (선택)
```

### ValidationReport (데이터 유효성 리포트)

```python
@dataclass
class ValidationReport:
    total_count: int            # 총 데이터 건수
    valid_count: int            # 유효한 데이터 건수
    invalid_count: int          # 유효하지 않은 데이터 건수
    avg_token_count: float      # 평균 토큰 수
    errors: list[ValidationError]  # 오류 목록

@dataclass
class ValidationError:
    index: int                  # 데이터 인덱스
    field: str                  # 오류 필드
    message: str                # 오류 메시지
```

### TrainingResult (학습 결과)

```python
@dataclass
class TrainingResult:
    stage_name: str             # 학습 단계명
    adapter_path: str           # 저장된 어댑터 경로
    final_train_loss: float     # 최종 학습 손실
    final_val_loss: float       # 최종 검증 손실
    num_samples: int            # 사용 데이터 건수
    duration_seconds: float     # 소요 시간 (초)
    completed_at: str           # 완료 시각 (ISO 8601)
```

### EvaluationResult (평가 결과)

```python
@dataclass
class EvaluationResult:
    model_name: str             # 모델명
    adapter_path: str           # 어댑터 경로
    dataset_name: str           # 평가 데이터셋명
    perplexity: float           # Perplexity
    bleu_score: float           # BLEU 점수
    cot_compliance: float | None  # CoT 구조 준수율 (Stage 2 평가 시)
    self_improvement_score: float | None  # 자기 개선 점수 (Stage 3 평가 시)
    evaluated_at: str           # 평가 시각 (ISO 8601)
```

### ModelVersion (모델 버전)

```python
@dataclass
class ModelVersion:
    version: str                # 시맨틱 버전 (e.g., "1.0.0")
    base_model: str             # 베이스 모델명
    stage: str                  # 학습 단계 (stage1, stage2, stage3, full)
    adapter_path: str           # 어댑터 경로
    evaluation: EvaluationResult | None  # 평가 결과
    training_config_hash: str   # 학습 설정 해시
    created_at: str             # 생성 시각 (ISO 8601)
```

### 프로젝트 디렉토리 구조

```
gm-model-training/
├── configs/
│   └── training_config.yaml       # 학습 설정
├── data/
│   ├── stage1/                    # Stage 1 학습 데이터
│   ├── stage2/                    # Stage 2 학습 데이터
│   ├── stage3/                    # Stage 3 학습 데이터
│   └── eval/                      # 평가 데이터
├── gm_training/
│   ├── __init__.py
│   ├── config.py                  # Training Config 파서
│   ├── trainer.py                 # 학습 파이프라인
│   ├── evaluator.py               # 평가 모듈
│   ├── registry.py                # 모델 레지스트리
│   └── data_models.py             # 데이터 모델 정의
├── scripts/
│   ├── generate_data.py           # 합성 데이터 생성 CLI
│   ├── train.py                   # 학습 실행 CLI
│   ├── evaluate.py                # 평가 실행 CLI
│   └── register.py                # 모델 등록 CLI
├── serving/
│   ├── Dockerfile                 # 서빙 Docker 이미지
│   ├── entrypoint.sh              # 서버 시작 스크립트
│   ├── deploy.py                  # Cloud Run 배포 스크립트
│   └── healthcheck.py             # 헬스체크 유틸리티
├── tests/
│   ├── __init__.py
│   ├── test_config.py             # 설정 파서 테스트
│   ├── test_data_models.py        # 데이터 모델 테스트
│   ├── test_evaluator.py          # 평가 모듈 테스트
│   ├── test_registry.py           # 레지스트리 테스트
│   └── conftest.py                # 테스트 픽스처
├── model_registry.json            # 모델 버전 레지스트리
├── pyproject.toml                 # Python 프로젝트 설정
└── README.md
```


## 정확성 속성 (Correctness Properties)

*정확성 속성(Correctness Property)은 시스템의 모든 유효한 실행에서 참이어야 하는 특성 또는 동작이다. 속성은 사람이 읽을 수 있는 명세와 기계가 검증할 수 있는 정확성 보장 사이의 다리 역할을 한다.*

### Property 1: Training Config YAML 라운드트립

*For any* 유효한 TrainingConfig 객체에 대해, `to_yaml()`로 직렬화한 후 `from_yaml()`로 역직렬화하면 원본과 동등한 TrainingConfig 객체가 복원되어야 한다.

**Validates: Requirements 2.4, 2.5**

### Property 2: Training Config 필수 필드 유효성 검증

*For any* TrainingConfig에서 필수 필드(base_model, output_dir, stage1.dataset_path, stage1.num_epochs, stage1.learning_rate, stage1.batch_size, stage1.lora.rank, stage1.lora.alpha 등)를 하나 이상 제거한 경우, `validate()`는 빈 리스트가 아닌 오류 목록을 반환해야 하며, 제거된 필드명이 오류 목록에 포함되어야 한다.

**Validates: Requirements 2.9**

### Property 3: 데이터 모델 필수 필드 포함

*For any* 유효한 TrainingSample, EvaluationResult, ModelVersion 객체에 대해, JSON으로 직렬화하면 각 데이터 모델의 필수 필드(TrainingSample: instruction, input, output / EvaluationResult: model_name, adapter_path, dataset_name, perplexity, bleu_score, evaluated_at / ModelVersion: version, base_model, stage, adapter_path, created_at)가 모두 포함되어야 한다.

**Validates: Requirements 1.4, 3.2, 3.5, 5.1**

### Property 4: 데이터셋 검증 정확성

*For any* TrainingSample 리스트에 대해, `validate_dataset()`이 반환하는 ValidationReport의 `total_count`는 입력 리스트의 길이와 같아야 하고, `valid_count + invalid_count`는 `total_count`와 같아야 하며, 필수 필드(instruction, output)가 비어있는 항목은 `invalid_count`에 포함되어야 한다.

**Validates: Requirements 1.5, 1.6**

### Property 5: CoT 구조 준수율 판정

*For any* 텍스트 리스트에 대해, `compute_cot_compliance()`가 반환하는 준수율은 [분석], [추론], [결론] 세 섹션이 모두 포함된 텍스트의 비율과 일치해야 한다. 세 섹션이 모두 포함된 텍스트만 준수로 판정되어야 한다.

**Validates: Requirements 3.3**

### Property 6: Model Registry JSON 라운드트립

*For any* 유효한 ModelRegistry 상태(등록된 ModelVersion 목록 포함)에 대해, `save()`로 JSON 파일에 저장한 후 `load()`로 다시 로드하면 원본과 동등한 ModelRegistry 상태가 복원되어야 한다.

**Validates: Requirements 3.4, 5.2**

### Property 7: Model Registry 등록/조회 일관성

*For any* ModelVersion 목록에 대해, 각 버전을 `register()`로 등록한 후 `list_versions()`를 호출하면 등록된 모든 버전이 목록에 포함되어야 하며, `get_version()`으로 개별 조회 시 등록한 데이터와 동일한 결과가 반환되어야 한다.

**Validates: Requirements 5.1, 5.5**

## 오류 처리

### 데이터 생성 오류
- GPT API 호출 실패 시: 재시도 로직 (최대 3회, 지수 백오프) 적용 후 실패 시 해당 항목 건너뛰기 및 로깅
- 데이터 형식 오류: ValidationReport에 오류 항목 기록, 유효한 데이터만 저장

### 학습 오류
- GPU 메모리 부족 (OOM): batch_size 축소 또는 gradient_accumulation_steps 증가 권장 메시지 출력 후 종료
- 설정 파일 오류: 누락 필드 목록과 함께 유효성 검증 오류 반환, 학습 시작 전 차단
- 데이터셋 로드 실패: 파일 경로 및 형식 오류 메시지 출력 후 종료
- 학습 중 NaN loss 발생: 학습 중단 및 learning_rate 조정 권장 메시지 출력

### 평가 오류
- 모델/어댑터 로드 실패: 경로 확인 메시지와 함께 오류 반환
- 평가 데이터셋 비어있음: 빈 데이터셋 경고 후 기본값(0.0) 반환

### 서빙 오류
- 모델 로드 실패: 헬스체크 엔드포인트에서 unhealthy 상태 반환, 로그에 상세 오류 기록
- 추론 오류: HTTP 500 + JSON 오류 메시지 반환
- 배포 실패: 오류 로깅 및 이전 안정 버전 롤백 안내 출력

### 레지스트리 오류
- JSON 파싱 실패: 백업 파일에서 복원 시도, 실패 시 빈 레지스트리로 초기화
- 중복 버전 등록: 기존 버전 덮어쓰기 방지, 오류 메시지 반환

## 테스팅 전략

### 이중 테스팅 접근법

단위 테스트와 속성 기반 테스트를 병행하여 포괄적인 검증을 수행한다.

**단위 테스트 (pytest)**:
- 구체적인 예시와 엣지 케이스 검증
- 특정 입력에 대한 기대 출력 확인
- 오류 조건 및 경계값 테스트
- 통합 포인트 검증

**속성 기반 테스트 (Hypothesis)**:
- 보편적 속성을 임의 입력으로 검증
- 각 속성 테스트는 최소 100회 반복 실행
- 각 테스트에 설계 문서의 속성 번호를 태그로 기록
- 태그 형식: `Feature: gm-model-training, Property {번호}: {속성 제목}`

### 테스트 라이브러리

- **pytest**: 테스트 프레임워크
- **hypothesis**: 속성 기반 테스트 라이브러리 (Python)
- **pytest-cov**: 코드 커버리지 측정

### 테스트 범위

| 컴포넌트 | 단위 테스트 | 속성 테스트 |
|---------|-----------|-----------|
| Training Config | YAML 파싱 예시, 오류 케이스 | Property 1 (라운드트립), Property 2 (유효성 검증) |
| Data Models | 직렬화 예시, 엣지 케이스 | Property 3 (필수 필드) |
| Data Generator | 형식 검증 예시 | Property 4 (검증 정확성) |
| Evaluator | CoT 판정 예시 | Property 5 (CoT 준수율) |
| Model Registry | CRUD 예시, 오류 케이스 | Property 6 (라운드트립), Property 7 (등록/조회 일관성) |
| Serving | Dockerfile 빌드 검증 | - (인프라 테스트) |

### 속성 테스트 구현 규칙

- 각 정확성 속성은 하나의 독립적인 속성 기반 테스트로 구현
- Hypothesis의 `@given` 데코레이터와 커스텀 전략(strategy)을 사용하여 임의 입력 생성
- `@settings(max_examples=100)` 이상으로 설정
- 테스트 함수 docstring에 속성 태그 기록
