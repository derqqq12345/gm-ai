# 요구사항 문서

## 소개

GM AI 프로젝트는 기존 외부 AI API(Ollama/GPT/Gemini) 기반 생성형 AI 사이트를 자체 모델(GM 1.0) 기반의 "능동형 AI" 플랫폼으로 대개편하는 프로젝트이다. 핵심 차별화는 장기 기억, 사고 엔진, 자기 진화, 개인화 지능, 지식 축적 시스템을 통해 "대화할수록 성장하는 AI"를 구현하는 것이다. 인프라는 Firebase 기반이며, 자체 모델은 클라우드에서 서빙되어 다수 사용자가 접근 가능해야 한다.

## 용어 정의

- **GM_Core**: 사고 엔진, 기억 엔진, 반성 엔진, 지식 엔진, 사용자 모델 엔진으로 구성된 GM AI의 핵심 서버 모듈
- **GM_Model_Server**: 자체 파인튜닝된 LLM(Llama/Mistral 기반)을 클라우드에서 서빙하는 추론 서버
- **Memory_Engine**: 사용자별 장기 기억을 저장, 검색, 업데이트하는 모듈
- **Reasoning_Engine**: 질문 분석 → 의도 파악 → 기억 검색 → 논리 생성 → 답 생성 → 자기 평가 파이프라인을 실행하는 사고 엔진 모듈
- **Reflection_Engine**: 매 대화 후 답변 품질을 평가하고 개선 포인트를 기록하는 자기 진화 모듈
- **Knowledge_Engine**: 지식 그래프, 개념 기억, 논리 패턴을 누적 관리하는 지식 축적 모듈
- **User_Model_Engine**: 사용자의 성향, 직업, 선호 스타일을 학습하여 개인화된 응답을 생성하는 모듈
- **Memory_Type**: user_trait, conversation_pattern, important_fact, mistake, insight 중 하나의 기억 분류
- **Thinking_Pipeline**: Reasoning_Engine이 실행하는 6단계 사고 과정 (질문분석 → 의도파악 → 기억검색 → 논리생성 → 답생성 → 자기평가)
- **Evolution_Log**: Reflection_Engine이 생성하는 자기 진화 기록 (평가 점수, 부족 지식, 개선 포인트 포함)
- **Firebase_Firestore**: GM AI의 데이터 저장소로 사용되는 Firebase의 NoSQL 문서 데이터베이스

## 요구사항

### 요구사항 1: 자체 모델 서빙 인프라 전환

**사용자 스토리:** 개발자로서, 외부 AI API(Ollama, GPT, Gemini) 의존을 제거하고 자체 GM 모델 서버로 전환하고 싶다. 이를 통해 모델 제어권을 확보하고 다수 사용자에게 클라우드 기반 서비스를 제공할 수 있다.

#### 수용 기준

1. WHEN GM_Core가 추론 요청을 전송하면, THE GM_Model_Server SHALL 클라우드 환경(Cloud Run 또는 Cloud Functions)에서 해당 요청을 처리하고 응답을 반환한다
2. WHEN GM_Model_Server에 요청이 도착하면, THE GM_Model_Server SHALL 요청 본문의 프롬프트와 설정 파라미터(temperature, max_tokens, top_p)를 사용하여 추론을 실행한다
3. WHEN 스트리밍 모드로 요청이 전송되면, THE GM_Model_Server SHALL Server-Sent Events 형식으로 토큰 단위 스트리밍 응답을 반환한다
4. THE GM_Core SHALL 모델 설정을 모델 레지스트리에서 관리하여, 초기에는 GM 1.0만 지원하되 추후 모델 추가가 가능한 구조를 유지한다
5. WHEN 기존 Ollama 연동 코드가 존재하면, THE GM_Core SHALL 해당 코드를 GM_Model_Server 클라이언트로 교체한다
6. IF GM_Model_Server가 응답하지 않으면, THEN THE GM_Core SHALL 타임아웃 후 사용자에게 오류 메시지를 반환하고 해당 오류를 로깅한다

### 요구사항 2: 장기 기억 시스템

**사용자 스토리:** 사용자로서, AI가 이전 대화에서 파악한 나의 성향, 중요 사실, 실수 기록을 기억하여 점점 나를 더 잘 이해하는 응답을 제공받고 싶다.

#### 수용 기준

1. WHEN 대화가 완료되면, THE Memory_Engine SHALL 대화 내용을 분석하여 user_trait, conversation_pattern, important_fact, mistake, insight 중 해당하는 Memory_Type으로 분류하고 Firebase_Firestore의 memories 컬렉션에 저장한다
2. WHEN Reasoning_Engine이 기억 검색을 요청하면, THE Memory_Engine SHALL 현재 질문과 관련된 기억을 relevance 점수 기준으로 정렬하여 반환한다
3. THE Memory_Engine SHALL 각 기억 항목에 userId, type, content, relevance_score, created_at, last_accessed_at, access_count 필드를 포함한다
4. WHEN 동일한 주제의 기억이 이미 존재하면, THE Memory_Engine SHALL 기존 기억을 업데이트하고 relevance_score를 재계산한다
5. WHEN 기억 검색 결과가 반환되면, THE Memory_Engine SHALL 해당 기억의 last_accessed_at과 access_count를 갱신한다

### 요구사항 3: 사고 엔진 파이프라인

**사용자 스토리:** 사용자로서, AI가 단순히 텍스트를 생성하는 것이 아니라 질문을 분석하고 의도를 파악한 후 논리적으로 구성된 답변을 받고 싶다.

#### 수용 기준

1. WHEN 사용자 메시지가 수신되면, THE Reasoning_Engine SHALL Thinking_Pipeline의 6단계(질문분석 → 의도파악 → 기억검색 → 논리생성 → 답생성 → 자기평가)를 순차적으로 실행한다
2. WHEN 질문분석 단계가 실행되면, THE Reasoning_Engine SHALL 질문의 주제, 복잡도, 필요 지식 영역을 구조화된 JSON 형식으로 추출한다
3. WHEN 의도파악 단계가 실행되면, THE Reasoning_Engine SHALL 사용자의 실제 의도(정보 요청, 문제 해결, 의견 요청 등)를 분류한다
4. WHEN 기억검색 단계가 실행되면, THE Reasoning_Engine SHALL Memory_Engine과 Knowledge_Engine에 관련 정보를 요청하고 결과를 수집한다
5. WHEN 논리생성 단계가 실행되면, THE Reasoning_Engine SHALL 수집된 정보를 기반으로 답변의 논리 구조를 생성한다
6. WHEN 답생성 단계가 실행되면, THE Reasoning_Engine SHALL 논리 구조와 User_Model_Engine의 개인화 정보를 결합하여 GM_Model_Server에 최종 프롬프트를 전송한다
7. WHEN 자기평가 단계가 실행되면, THE Reasoning_Engine SHALL 생성된 답변의 품질 점수(0-100)를 산출하고 Reflection_Engine에 평가 결과를 전달한다
8. WHEN Thinking_Pipeline 실행 중 특정 단계에서 오류가 발생하면, THE Reasoning_Engine SHALL 해당 단계를 건너뛰고 다음 단계를 계속 실행하며 오류를 로깅한다
9. THE Reasoning_Engine SHALL 각 Thinking_Pipeline 실행의 전체 소요 시간과 단계별 소요 시간을 메타데이터로 기록한다

### 요구사항 4: 자기 진화 시스템

**사용자 스토리:** 개발자로서, AI가 매 대화 후 자신의 답변을 평가하고 부족한 점을 기록하여 시간이 지남에 따라 응답 품질이 향상되는 시스템을 구축하고 싶다.

#### 수용 기준

1. WHEN Reasoning_Engine으로부터 자기평가 결과를 수신하면, THE Reflection_Engine SHALL 평가 점수, 부족 지식 목록, 논리 오류 목록, 개선 포인트를 포함하는 Evolution_Log를 생성하여 Firebase_Firestore의 evolution_logs 컬렉션에 저장한다
2. WHEN Evolution_Log가 저장되면, THE Reflection_Engine SHALL 부족 지식 항목을 Knowledge_Engine에 전달하여 학습 대상으로 등록한다
3. WHEN 동일 주제에 대한 Evolution_Log가 3건 이상 누적되면, THE Reflection_Engine SHALL 해당 주제의 개선 추이를 요약한 진화 리포트를 생성한다
4. THE Reflection_Engine SHALL 각 Evolution_Log에 userId, conversationId, quality_score, weak_areas, improvements, created_at 필드를 포함한다

### 요구사항 5: 지식 축적 시스템

**사용자 스토리:** 사용자로서, AI가 이전 대화에서 학습한 지식을 누적하여 동일한 주제에 대해 점점 더 깊이 있는 답변을 제공받고 싶다.

#### 수용 기준

1. WHEN 대화에서 새로운 개념이나 사실이 발견되면, THE Knowledge_Engine SHALL 해당 정보를 Firebase_Firestore의 knowledge 컬렉션에 concept, fact, logic_pattern, relationship 중 해당하는 타입으로 저장한다
2. WHEN 지식 항목이 저장되면, THE Knowledge_Engine SHALL 기존 지식과의 연관 관계(related_concepts 배열)를 자동으로 설정한다
3. WHEN Reasoning_Engine이 지식 검색을 요청하면, THE Knowledge_Engine SHALL 질문 키워드와 관련된 지식 항목을 relevance 기준으로 정렬하여 반환한다
4. THE Knowledge_Engine SHALL 각 지식 항목에 userId, type, title, content, tags, related_concepts, confidence_score, created_at, updated_at 필드를 포함한다
5. WHEN 기존 지식과 충돌하는 새로운 정보가 발견되면, THE Knowledge_Engine SHALL 기존 지식의 confidence_score를 재계산하고 충돌 이력을 기록한다

### 요구사항 6: 개인화 지능 시스템

**사용자 스토리:** 사용자로서, AI가 나의 직업, 관심사, 선호하는 설명 방식을 학습하여 나에게 맞춤화된 답변을 제공받고 싶다.

#### 수용 기준

1. WHEN 대화가 진행되면, THE User_Model_Engine SHALL 사용자의 직업, 관심 분야, 전문 수준, 선호 응답 스타일을 추론하여 Firebase_Firestore의 users 컬렉션 내 user_model 서브필드에 저장한다
2. WHEN Reasoning_Engine이 답생성 단계를 실행하면, THE User_Model_Engine SHALL 해당 사용자의 프로필 정보를 기반으로 응답 스타일 가이드(기술 수준, 설명 깊이, 어조)를 반환한다
3. WHEN 사용자 모델이 업데이트되면, THE User_Model_Engine SHALL 이전 모델과의 변경 사항을 기록하고 confidence_score를 재계산한다
4. THE User_Model_Engine SHALL 사용자 모델에 occupation, interests, expertise_level, preferred_style, communication_tone, confidence_score, updated_at 필드를 포함한다

### 요구사항 7: Firebase 데이터 구조 확장

**사용자 스토리:** 개발자로서, 기존 Firebase Firestore 구조에 memories, knowledge, evolution_logs 컬렉션을 추가하여 GM Core 엔진이 필요로 하는 데이터를 체계적으로 관리하고 싶다.

#### 수용 기준

1. THE Firebase_Firestore SHALL memories 컬렉션을 포함하며, 각 문서는 userId, type, content, relevance_score, created_at, last_accessed_at, access_count 필드를 가진다
2. THE Firebase_Firestore SHALL knowledge 컬렉션을 포함하며, 각 문서는 userId, type, title, content, tags, related_concepts, confidence_score, created_at, updated_at 필드를 가진다
3. THE Firebase_Firestore SHALL evolution_logs 컬렉션을 포함하며, 각 문서는 userId, conversationId, quality_score, weak_areas, improvements, created_at 필드를 가진다
4. THE Firebase_Firestore SHALL users 컬렉션의 각 문서에 user_model 서브필드(occupation, interests, expertise_level, preferred_style, communication_tone, confidence_score)를 포함한다
5. WHEN memories, knowledge, evolution_logs 컬렉션에 접근하면, THE Firebase_Firestore SHALL userId 필드를 기준으로 보안 규칙을 적용하여 본인의 데이터만 읽기/쓰기가 가능하도록 한다

### 요구사항 8: 사고 과정 시각화 및 UI 개편

**사용자 스토리:** 사용자로서, AI가 답변을 생성하는 동안 사고 과정(질문분석, 기억검색, 논리생성 등)을 시각적으로 확인하여 AI의 추론 과정을 이해하고 싶다.

#### 수용 기준

1. WHEN Thinking_Pipeline이 실행 중이면, THE GM_Core SHALL 현재 실행 중인 단계명과 진행 상태를 실시간으로 클라이언트에 전송한다
2. WHEN 클라이언트가 사고 과정 데이터를 수신하면, THE 프론트엔드 SHALL 현재 단계를 시각적 인디케이터(단계명, 진행 아이콘)로 표시한다
3. WHEN 답변 생성이 완료되면, THE 프론트엔드 SHALL 사고 과정 요약(실행된 단계, 검색된 기억 수, 활용된 지식 수, 총 소요 시간)을 접을 수 있는 패널로 표시한다
4. THE 프론트엔드 SHALL GM AI 브랜딩(로고, 색상 테마, 타이포그래피)을 적용한다

### 요구사항 9: 기존 시스템 통합 및 호환성

**사용자 스토리:** 개발자로서, 기존 대화 관리, 인증, 플러그인 시스템을 유지하면서 GM Core 엔진과 통합하고 싶다.

#### 수용 기준

1. THE GM_Core SHALL 기존 conversations 컬렉션의 데이터 구조를 유지하면서 Thinking_Pipeline 메타데이터를 추가 필드로 확장한다
2. THE GM_Core SHALL 기존 Firebase Authentication 기반 인증 시스템을 그대로 사용한다
3. WHEN 플러그인이 활성화되면, THE GM_Core SHALL 기존 플러그인 시스템의 인터페이스를 유지하면서 Reasoning_Engine의 논리생성 단계에서 플러그인 결과를 통합한다
4. THE GM_Core SHALL 기존 API 라우트 구조(/api/chat, /api/chat/stream, /api/conversations)를 유지하면서 내부 구현을 GM_Model_Server 연동으로 교체한다

### 요구사항 10: GM Core 엔진 모듈 직렬화

**사용자 스토리:** 개발자로서, GM Core의 각 엔진 모듈(Memory_Engine, Reasoning_Engine, Reflection_Engine, Knowledge_Engine, User_Model_Engine)의 입출력 데이터를 JSON 형식으로 직렬화/역직렬화하여 모듈 간 통신과 Firebase 저장을 일관되게 처리하고 싶다.

#### 수용 기준

1. THE GM_Core SHALL 각 엔진 모듈의 입출력 데이터를 JSON 형식으로 직렬화한다
2. THE GM_Core SHALL JSON으로 직렬화된 데이터를 역직렬화하여 원래의 타입 정보를 복원한다
3. FOR ALL 유효한 엔진 모듈 데이터 객체에 대해, 직렬화 후 역직렬화하면 원본과 동등한 객체가 생성되어야 한다 (라운드트립 속성)
