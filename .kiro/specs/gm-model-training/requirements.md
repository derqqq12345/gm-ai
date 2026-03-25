# 요구사항 문서

## 소개

GM 1.0 모델 학습 파이프라인은 오픈소스 LLM(Llama 3 / Mistral / Mixtral)을 기반으로 GM AI의 자체 모델을 파인튜닝하고, 평가하고, 서빙하는 전체 ML 파이프라인을 구축하는 프로젝트이다. 학습은 3단계(기본 파인튜닝 → 사고방식 학습 → 자기진화 학습)로 구성되며, LoRA 기법을 사용하여 개인 개발자 수준의 GPU(RTX 4090 1장 또는 클라우드 A100)에서도 실행 가능해야 한다. 학습된 모델은 vLLM/TGI 기반으로 Cloud Run GPU에서 서빙되어 GM AI 플랫폼(gm-ai-overhaul)과 연동된다.

## 용어 정의

- **Base_Model**: 파인튜닝의 기반이 되는 오픈소스 LLM (Llama 3, Mistral, Mixtral 중 하나)
- **LoRA_Adapter**: Low-Rank Adaptation 기법으로 생성된 경량 어댑터 가중치 파일
- **Training_Pipeline**: 데이터 준비 → 파인튜닝 → 평가 → 서빙의 전체 학습 워크플로우
- **Stage_1_Personality**: GM 성격과 고급 사고형 답변 스타일을 주입하는 1단계 파인튜닝
- **Stage_2_CoT**: Chain-of-Thought 사고 구조([분석] → [추론] → [결론])를 학습하는 2단계 파인튜닝
- **Stage_3_SelfEvolution**: 모델이 자기 답변을 평가하고 개선하는 자기진화 학습 3단계 파인튜닝
- **Synthetic_Data_Generator**: GPT API를 활용하여 학습용 합성 데이터를 생성하는 모듈
- **Training_Config**: 학습 하이퍼파라미터, 데이터 경로, 모델 설정을 정의하는 YAML 설정 파일
- **Model_Registry**: 학습된 모델 버전, 메타데이터, 평가 결과를 관리하는 저장소
- **Evaluation_Suite**: 모델 품질을 측정하는 벤치마크 및 평가 스크립트 모음
- **Serving_Server**: vLLM 또는 TGI를 사용하여 모델을 OpenAI 호환 API로 서빙하는 추론 서버
- **Training_Dataset**: instruction, input, output 필드로 구성된 JSONL 형식의 학습 데이터셋

## 요구사항

### 요구사항 1: 학습 데이터 준비 파이프라인

**사용자 스토리:** 개발자로서, GPT API를 활용하여 GM 모델 학습에 필요한 고품질 합성 데이터를 체계적으로 생성하고 관리하고 싶다. 이를 통해 3단계 학습에 필요한 데이터를 효율적으로 확보할 수 있다.

#### 수용 기준

1. WHEN Synthetic_Data_Generator가 Stage_1_Personality용 데이터 생성 요청을 받으면, THE Synthetic_Data_Generator SHALL 시스템 프롬프트와 주제 목록을 입력받아 GM 성격이 반영된 고급 사고형 답변 데이터를 JSONL 형식으로 생성한다
2. WHEN Synthetic_Data_Generator가 Stage_2_CoT용 데이터 생성 요청을 받으면, THE Synthetic_Data_Generator SHALL [분석] → [추론] → [결론] 구조를 포함하는 Chain-of-Thought 형식의 답변 데이터를 JSONL 형식으로 생성한다
3. WHEN Synthetic_Data_Generator가 Stage_3_SelfEvolution용 데이터 생성 요청을 받으면, THE Synthetic_Data_Generator SHALL 기존답 → 문제점 → 개선답 형식의 자기 개선 데이터를 JSONL 형식으로 생성한다
4. THE Training_Dataset SHALL 각 데이터 항목에 instruction, input, output 필드를 포함하며, 선택적으로 system 필드를 포함한다
5. WHEN 데이터 생성이 완료되면, THE Synthetic_Data_Generator SHALL 생성된 데이터의 총 건수, 평균 토큰 수, 형식 유효성 검증 결과를 포함하는 통계 리포트를 출력한다
6. WHEN Training_Dataset에 형식이 잘못된 항목이 포함되면, THE Synthetic_Data_Generator SHALL 해당 항목을 식별하고 오류 내용을 리포트에 포함한다
7. THE Synthetic_Data_Generator SHALL 생성된 데이터를 학습 단계별로 분리된 디렉토리(data/stage1/, data/stage2/, data/stage3/)에 저장한다

### 요구사항 2: 3단계 LoRA 파인튜닝 파이프라인

**사용자 스토리:** 개발자로서, Base_Model을 3단계에 걸쳐 LoRA 파인튜닝하여 GM 성격, 사고 구조, 자기진화 능력을 갖춘 GM 1.0 모델을 생성하고 싶다.

#### 수용 기준

1. WHEN Stage_1_Personality 학습이 시작되면, THE Training_Pipeline SHALL Base_Model에 LoRA 어댑터를 적용하고 Stage_1_Personality 데이터셋으로 파인튜닝을 실행한다
2. WHEN Stage_2_CoT 학습이 시작되면, THE Training_Pipeline SHALL Stage_1_Personality의 결과 어댑터 위에 Stage_2_CoT 데이터셋으로 추가 파인튜닝을 실행한다
3. WHEN Stage_3_SelfEvolution 학습이 시작되면, THE Training_Pipeline SHALL Stage_2_CoT의 결과 어댑터 위에 Stage_3_SelfEvolution 데이터셋으로 추가 파인튜닝을 실행한다
4. THE Training_Pipeline SHALL 각 학습 단계의 하이퍼파라미터(learning_rate, batch_size, num_epochs, lora_rank, lora_alpha, lora_dropout)를 Training_Config YAML 파일에서 읽어온다
5. THE Training_Config SHALL YAML 형식으로 작성되며, 파싱 후 다시 직렬화하면 동등한 설정 객체가 복원되어야 한다 (라운드트립 속성)
6. WHEN 학습이 진행되면, THE Training_Pipeline SHALL 매 에폭마다 training_loss, validation_loss, learning_rate를 로그 파일과 콘솔에 기록한다
7. WHEN 학습이 완료되면, THE Training_Pipeline SHALL LoRA_Adapter 가중치를 지정된 출력 디렉토리에 저장하고 학습 메타데이터(소요 시간, 최종 loss, 사용 데이터 건수)를 JSON 파일로 기록한다
8. IF 학습 중 GPU 메모리 부족 오류가 발생하면, THEN THE Training_Pipeline SHALL 오류 메시지와 함께 batch_size 축소 또는 gradient_accumulation_steps 증가를 권장하는 안내를 출력한다
9. IF Training_Config에 필수 필드가 누락되면, THEN THE Training_Pipeline SHALL 누락된 필드 목록과 함께 유효성 검증 오류를 반환한다

### 요구사항 3: 모델 평가 및 벤치마크

**사용자 스토리:** 개발자로서, 각 학습 단계 완료 후 모델의 품질을 객관적으로 측정하여 학습 효과를 검증하고 배포 가능 여부를 판단하고 싶다.

#### 수용 기준

1. WHEN 평가가 요청되면, THE Evaluation_Suite SHALL 지정된 모델과 LoRA_Adapter를 로드하여 평가 데이터셋에 대해 추론을 실행한다
2. THE Evaluation_Suite SHALL 각 평가 결과에 perplexity, BLEU 점수, 사고 구조 준수율(Stage_2_CoT 평가 시), 자기 개선 품질 점수(Stage_3_SelfEvolution 평가 시)를 포함한다
3. WHEN 사고 구조 준수율을 평가하면, THE Evaluation_Suite SHALL 모델 출력에 [분석], [추론], [결론] 섹션이 모두 포함되어 있는지 검증한다
4. WHEN 평가가 완료되면, THE Evaluation_Suite SHALL 평가 결과를 JSON 파일로 저장하고 이전 버전과의 비교 요약을 출력한다
5. THE Evaluation_Suite SHALL 평가 결과에 model_name, adapter_path, dataset_name, metrics, evaluated_at 필드를 포함한다

### 요구사항 4: vLLM/TGI 기반 모델 서빙

**사용자 스토리:** 개발자로서, 학습된 GM 1.0 모델을 vLLM 또는 TGI를 사용하여 OpenAI 호환 API로 서빙하고, Cloud Run GPU에 배포하여 GM AI 플랫폼에서 접근 가능하게 하고 싶다.

#### 수용 기준

1. THE Serving_Server SHALL vLLM 또는 TGI를 사용하여 Base_Model과 LoRA_Adapter를 로드하고 OpenAI 호환 API(/v1/chat/completions, /v1/completions)를 제공한다
2. WHEN 추론 요청이 도착하면, THE Serving_Server SHALL 요청의 temperature, max_tokens, top_p, stream 파라미터를 적용하여 응답을 생성한다
3. WHEN stream 파라미터가 true이면, THE Serving_Server SHALL Server-Sent Events 형식으로 토큰 단위 스트리밍 응답을 반환한다
4. THE Serving_Server SHALL Docker 이미지로 패키징되어 Cloud Run GPU에 배포 가능해야 한다
5. WHEN Serving_Server가 시작되면, THE Serving_Server SHALL 헬스체크 엔드포인트(/health)를 제공하여 모델 로드 완료 상태를 반환한다
6. IF 추론 중 오류가 발생하면, THEN THE Serving_Server SHALL HTTP 상태 코드와 오류 메시지를 포함하는 JSON 응답을 반환한다

### 요구사항 5: 모델 버전 관리 및 배포 자동화

**사용자 스토리:** 개발자로서, 학습된 모델의 버전을 체계적으로 관리하고, 새 버전 배포를 자동화하여 모델 업데이트를 안전하고 효율적으로 수행하고 싶다.

#### 수용 기준

1. WHEN 학습이 완료되면, THE Model_Registry SHALL 모델 버전(시맨틱 버저닝), 학습 단계, 평가 결과, 어댑터 경로, 생성 일시를 포함하는 버전 메타데이터를 등록한다
2. THE Model_Registry SHALL 버전 메타데이터를 JSON 파일로 관리하며, 파싱 후 다시 직렬화하면 동등한 객체가 복원되어야 한다 (라운드트립 속성)
3. WHEN 배포가 요청되면, THE Training_Pipeline SHALL 지정된 모델 버전의 Docker 이미지를 빌드하고 Cloud Run GPU에 배포하는 스크립트를 실행한다
4. WHEN 배포가 완료되면, THE Training_Pipeline SHALL 헬스체크 엔드포인트를 호출하여 서빙 서버의 정상 동작을 확인한다
5. THE Model_Registry SHALL 모든 등록된 버전의 목록을 조회하는 기능을 제공하며, 각 버전의 평가 결과를 비교할 수 있어야 한다
6. IF 배포 중 오류가 발생하면, THEN THE Training_Pipeline SHALL 오류 내용을 로깅하고 이전 안정 버전으로의 롤백 안내를 출력한다
