# 디자인 문서: GM AI 대개편

## 개요

GM AI 대개편은 기존 Ollama 로컬 모델 연동 구조를 자체 GM 모델 서버(Cloud Run GPU) 기반으로 전환하고, GM Core 엔진(Memory, Reasoning, Reflection, Knowledge, User Model)을 구현하여 "기억 + 사고 + 진화하는 AI" 플랫폼을 구축하는 프로젝트이다.

핵심 설계 원칙:
- 기존 Next.js + Firebase 인프라를 최대한 활용
- GM Core 엔진은 Next.js API 라우트 내에서 서버사이드 모듈로 동작
- 자체 모델은 Cloud Run GPU에서 vLLM/TGI로 서빙하여 OpenAI 호환 API 제공
- 모든 엔진 모듈은 독립적이며 JSON 기반으로 통신

## 아키텍처

```mermaid
graph TB
    subgraph "프론트엔드 (Next.js)"
        UI[채팅 UI + 사고 과정 시각화]
        Store[Zustand Store]
    end

    subgraph "GM Core (Next.js API Routes)"
        API["/api/chat/stream"]
        RE[Reasoning Engine]
        ME[Memory Engine]
        RFE[Reflection Engine]
        KE[Knowledge Engine]
        UME[User Model Engine]
    end

    subgraph "데이터 레이어 (Firebase)"
        FS[(Firestore)]
        AUTH[Firebase Auth]
    end

    subgraph "모델 서빙 (Cloud Run GPU)"
        MS[GM Model Server<br/>vLLM + Llama/Mistral]
    end

    UI --> API
    API --> RE
    RE --> ME
    RE --> KE
    RE --> UME
    RE --> MS
    RE --> RFE
    ME --> FS
    KE --> FS
    UME --> FS
    RFE --> FS
    UI --> AUTH
    Store --> UI
```

### 요청 흐름

```mermaid
sequenceDiagram
    participant U as 사용자
    participant FE as 프론트엔드
    participant API as API Route
    participant RE as Reasoning Engine
    participant ME as Memory Engine
    participant KE as Knowledge Engine
    participant UME as User Model Engine
    participant MS as GM Model Server
    participant RFE as Reflection Engine
    participant FS as Firestore

    U->>FE: 메시지 입력
    FE->>API: POST /api/chat/stream
    API->>RE: processMessage()
    
    Note over RE: 1단계: 질문 분석
    RE->>MS: 질문 구조 분석 요청
    MS-->>RE: 분석 결과 (주제, 복잡도)
    
    Note over RE: 2단계: 의도 파악
    RE->>MS: 의도 분류 요청
    MS-->>RE: 의도 (정보요청/문제해결/의견)
    
    Note over RE: 3단계: 기억 검색
    RE->>ME: searchMemories(userId, query)
    ME->>FS: memories 컬렉션 조회
    FS-->>ME: 관련 기억 목록
    ME-->>RE: 기억 결과
    
    RE->>KE: searchKnowledge(userId, query)
    KE->>FS: knowledge 컬렉션 조회
    FS-->>KE: 관련 지식 목록
    KE-->>RE: 지식 결과
    
    Note over RE: 4단계: 논리 생성
    RE->>UME: getUserProfile(userId)
    UME->>FS: users 컬렉션 조회
    FS-->>UME: 사용자 모델
    UME-->>RE: 개인화 가이드
    
    Note over RE: 5단계: 답 생성
    RE->>MS: 최종 프롬프트 (기억+지식+개인화)
    MS-->>RE: 스트리밍 응답
    RE-->>API: SSE 스트리밍
    API-->>FE: SSE 스트리밍
    
    Note over RE: 6단계: 자기 평가
    RE->>RFE: evaluate(answer, context)
    RFE->>FS: evolution_logs 저장
    RFE->>ME: 기억 업데이트
    RFE->>KE: 지식 업데이트
    RFE->>UME: 사용자 모델 업데이트
```

## 컴포넌트 및 인터페이스

### 1. GM Model Client (`src/lib/gm-model-client.ts`)

기존 `src/lib/ollama.ts`를 대체하는 모듈. Cloud Run GPU에서 실행되는 GM Model Server와 통신한다.

```typescript
interface GMModelClientConfig {
  baseUrl: string        // Cloud Run 서비스 URL
  apiKey?: string        // 인증 키
  timeout: number        // 요청 타임아웃 (ms)
}

interface GenerateRequest {
  prompt: string
  systemPrompt?: string
  temperature?: number
  maxTokens?: number
  topP?: number
  stream?: boolean
}

interface GenerateResponse {
  content: string
  tokenCount: number
  finishReason: 'stop' | 'length' | 'error'
}

class GMModelClient {
  constructor(config: GMModelClientConfig)
  generate(request: GenerateRequest): Promise<GenerateResponse>
  generateStream(request: GenerateRequest): AsyncGenerator<string>
}
```

### 2. Model Registry (`src/config/models.ts`)

기존 모델 설정을 확장하여 GM Model Server 연동 정보를 포함한다.

```typescript
interface ModelConfig {
  id: string
  name: string
  description: string
  endpoint: string       // Cloud Run 서비스 URL
  contextLength: number
  defaultSettings: ModelSettings
  isActive: boolean
}
```

### 3. Memory Engine (`src/lib/gm-core/memory-engine.ts`)

```typescript
interface Memory {
  id: string
  userId: string
  type: MemoryType
  content: string
  relevanceScore: number
  createdAt: Date
  lastAccessedAt: Date
  accessCount: number
}

type MemoryType = 'user_trait' | 'conversation_pattern' | 'important_fact' | 'mistake' | 'insight'

interface MemorySearchResult {
  memories: Memory[]
  totalCount: number
}

class MemoryEngine {
  constructor(db: Firestore)
  storeMemory(userId: string, type: MemoryType, content: string): Promise<Memory>
  searchMemories(userId: string, query: string, limit?: number): Promise<MemorySearchResult>
  updateMemory(memoryId: string, updates: Partial<Memory>): Promise<Memory>
  extractMemories(userId: string, conversationContent: string): Promise<Memory[]>
}
```

### 4. Reasoning Engine (`src/lib/gm-core/reasoning-engine.ts`)

```typescript
interface ThinkingStep {
  name: string
  status: 'pending' | 'running' | 'completed' | 'skipped' | 'error'
  result?: unknown
  duration?: number
  error?: string
}

interface ThinkingPipelineResult {
  steps: ThinkingStep[]
  finalAnswer: string
  totalDuration: number
  qualityScore: number
  memoriesUsed: number
  knowledgeUsed: number
}

interface QuestionAnalysis {
  topic: string
  complexity: 'low' | 'medium' | 'high'
  knowledgeAreas: string[]
}

interface IntentClassification {
  intent: 'information_request' | 'problem_solving' | 'opinion_request' | 'creative' | 'casual'
  confidence: number
}

class ReasoningEngine {
  constructor(
    modelClient: GMModelClient,
    memoryEngine: MemoryEngine,
    knowledgeEngine: KnowledgeEngine,
    userModelEngine: UserModelEngine,
    reflectionEngine: ReflectionEngine
  )
  
  processMessage(
    userId: string,
    message: string,
    conversationHistory: ChatMessage[],
    onStepUpdate: (step: ThinkingStep) => void
  ): AsyncGenerator<{ type: 'step' | 'chunk' | 'done'; data: unknown }>
}
```

### 5. Reflection Engine (`src/lib/gm-core/reflection-engine.ts`)

```typescript
interface EvolutionLog {
  id: string
  userId: string
  conversationId: string
  qualityScore: number
  weakAreas: string[]
  improvements: string[]
  createdAt: Date
}

class ReflectionEngine {
  constructor(db: Firestore)
  evaluate(
    userId: string,
    conversationId: string,
    answer: string,
    context: { question: string; memories: Memory[]; knowledge: KnowledgeItem[] }
  ): Promise<EvolutionLog>
  getEvolutionTrend(userId: string, topic?: string): Promise<EvolutionLog[]>
}
```

### 6. Knowledge Engine (`src/lib/gm-core/knowledge-engine.ts`)

```typescript
interface KnowledgeItem {
  id: string
  userId: string
  type: KnowledgeType
  title: string
  content: string
  tags: string[]
  relatedConcepts: string[]
  confidenceScore: number
  createdAt: Date
  updatedAt: Date
}

type KnowledgeType = 'concept' | 'fact' | 'logic_pattern' | 'relationship'

class KnowledgeEngine {
  constructor(db: Firestore)
  storeKnowledge(userId: string, item: Omit<KnowledgeItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<KnowledgeItem>
  searchKnowledge(userId: string, query: string, limit?: number): Promise<KnowledgeItem[]>
  updateKnowledge(itemId: string, updates: Partial<KnowledgeItem>): Promise<KnowledgeItem>
  resolveConflict(existingId: string, newContent: string): Promise<KnowledgeItem>
}
```

### 7. User Model Engine (`src/lib/gm-core/user-model-engine.ts`)

```typescript
interface UserModel {
  occupation: string | null
  interests: string[]
  expertiseLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  preferredStyle: 'concise' | 'detailed' | 'structured' | 'casual'
  communicationTone: 'formal' | 'friendly' | 'technical'
  confidenceScore: number
  updatedAt: Date
}

interface PersonalizationGuide {
  techLevel: string
  explanationDepth: string
  tone: string
  focusAreas: string[]
}

class UserModelEngine {
  constructor(db: Firestore)
  getUserModel(userId: string): Promise<UserModel>
  updateUserModel(userId: string, conversationContent: string): Promise<UserModel>
  getPersonalizationGuide(userId: string): Promise<PersonalizationGuide>
}
```

### 8. 프론트엔드 컴포넌트 (기존 UI 연동)

기존 컴포넌트를 최대한 유지하면서 GM Core 기능을 통합한다.

#### 기존 컴포넌트 수정 사항

**ChatInterface.tsx (수정)**
- 기존 `sendStreamingMessage` 로직 유지
- SSE 스트림에서 `type: 'step'` 이벤트를 추가로 처리하여 ThinkingIndicator에 전달
- 기존 모델 선택, 드래그앤드롭, 설정 패널 기능 모두 유지
- `streamingContent` 외에 `thinkingSteps` 상태 추가

**MessageItem.tsx (수정)**
- 기존 메시지 렌더링 로직 유지 (마크다운, 코드 하이라이팅, 이미지 표시)
- assistant 메시지에 ThinkingSummary 컴포넌트를 조건부 렌더링 추가
- 기존 복사 버튼, 아바타, 타임스탬프 UI 유지

**ModelSelector.tsx (수정)**
- 기존 모델 선택 UI 유지
- ModelConfig의 `ollamaModel` 필드를 `endpoint` 필드로 교체
- 모델 아이콘/그라디언트 로직 유지

**chatStore.ts (수정)**
- 기존 모든 액션(loadConversations, createConversation, deleteConversation 등) 유지
- `sendStreamingMessage`에서 SSE 'step' 이벤트 처리 로직 추가
- `thinkingSteps` 상태 추가
- 기존 `messages`, `conversations`, `isStreaming` 등 상태 구조 유지

#### 신규 컴포넌트

**ThinkingIndicator (`src/components/chat/ThinkingIndicator.tsx`)**

사고 과정을 실시간으로 표시하는 컴포넌트. 기존 MessageItem의 "생각 중..." 로딩 인디케이터를 대체.

```typescript
interface ThinkingIndicatorProps {
  steps: ThinkingStep[]
  isActive: boolean
}
```

**ThinkingSummary (`src/components/chat/ThinkingSummary.tsx`)**

답변 완료 후 사고 과정 요약을 접을 수 있는 패널로 표시. MessageItem 내부에 렌더링.

```typescript
interface ThinkingSummaryProps {
  steps: ThinkingStep[]
  memoriesUsed: number
  knowledgeUsed: number
  totalDuration: number
}
```

#### 기존 시스템 연동 상세

**API 라우트 호환성**
- `/api/chat/stream` (POST): 기존 요청/응답 형식 유지, SSE에 'step' 이벤트 타입 추가
- `/api/chat` (POST): 기존 비스트리밍 API 유지, 응답에 thinkingMetadata 추가
- `/api/conversations` (GET/POST): 변경 없음
- `/api/conversations/[id]` (GET/PATCH/DELETE): 변경 없음
- `/api/conversations/[id]/messages` (GET): 변경 없음

**인증 시스템**
- 기존 Firebase Auth 기반 인증 그대로 사용
- `adminAuth.verifyIdToken()` 호출 방식 유지
- 클라이언트 `auth.currentUser.getIdToken()` 방식 유지

**플러그인 시스템**
- 기존 `src/lib/plugin-manager.ts`, `src/plugins/` 구조 유지
- `PluginToolsPanel` 컴포넌트 유지
- Reasoning Engine의 논리생성 단계에서 활성화된 플러그인 결과를 컨텍스트에 포함

**랜딩 페이지 (page.tsx)**
- "GM Bot" 브랜딩을 "GM AI"로 변경
- 기능 소개 섹션에 "장기 기억", "사고 엔진", "자기 진화" 추가
- 기술 스택 섹션에 "GM 1.0 자체 모델" 추가
- 기존 레이아웃, 애니메이션, 스타일 유지

**레이아웃 (layout.tsx)**
- 메타데이터 title/description을 GM AI로 변경
- 기존 Providers, Toaster 구조 유지

## 데이터 모델

### Firebase Firestore 컬렉션 구조

#### memories 컬렉션 (신규)
```typescript
{
  userId: string
  type: 'user_trait' | 'conversation_pattern' | 'important_fact' | 'mistake' | 'insight'
  content: string
  relevanceScore: number       // 0.0 ~ 1.0
  createdAt: Timestamp
  lastAccessedAt: Timestamp
  accessCount: number
}
```

#### knowledge 컬렉션 (신규)
```typescript
{
  userId: string
  type: 'concept' | 'fact' | 'logic_pattern' | 'relationship'
  title: string
  content: string
  tags: string[]
  relatedConcepts: string[]    // 다른 knowledge 문서 ID 배열
  confidenceScore: number      // 0.0 ~ 1.0
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

#### evolution_logs 컬렉션 (신규)
```typescript
{
  userId: string
  conversationId: string
  qualityScore: number         // 0 ~ 100
  weakAreas: string[]
  improvements: string[]
  createdAt: Timestamp
}
```

#### users 컬렉션 (확장)
```typescript
{
  // 기존 필드 유지
  uid: string
  email: string
  displayName: string | null
  // ...
  
  // 신규 추가
  userModel: {
    occupation: string | null
    interests: string[]
    expertiseLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert'
    preferredStyle: 'concise' | 'detailed' | 'structured' | 'casual'
    communicationTone: 'formal' | 'friendly' | 'technical'
    confidenceScore: number
    updatedAt: Timestamp
  }
}
```

#### conversations 컬렉션 (확장)
```typescript
{
  // 기존 필드 유지
  id: string
  userId: string
  title: string
  // ...
  
  // 신규 추가
  thinkingMetadata?: {
    totalDuration: number
    stepsCompleted: number
    memoriesUsed: number
    knowledgeUsed: number
    qualityScore: number
  }
}
```

### Firestore 보안 규칙

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /memories/{memoryId} {
      allow read, write: if request.auth != null 
        && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null 
        && request.auth.uid == request.resource.data.userId;
    }
    match /knowledge/{knowledgeId} {
      allow read, write: if request.auth != null 
        && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null 
        && request.auth.uid == request.resource.data.userId;
    }
    match /evolution_logs/{logId} {
      allow read, write: if request.auth != null 
        && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null 
        && request.auth.uid == request.resource.data.userId;
    }
  }
}
```


## 정확성 속성 (Correctness Properties)

*속성(property)이란 시스템의 모든 유효한 실행에서 참이어야 하는 특성 또는 동작이다. 속성은 사람이 읽을 수 있는 명세와 기계가 검증할 수 있는 정확성 보장 사이의 다리 역할을 한다.*

### Property 1: 엔진 데이터 직렬화 라운드트립

*For any* 유효한 GM Core 엔진 모듈 데이터 객체(Memory, KnowledgeItem, EvolutionLog, UserModel, ThinkingPipelineResult), 해당 객체를 JSON으로 직렬화한 후 역직렬화하면 원본과 동등한 객체가 생성되어야 한다.

**Validates: Requirements 10.3**

### Property 2: 검색 결과 relevance 정렬

*For any* 기억 또는 지식 검색 요청에 대해, 반환된 결과 목록은 relevanceScore(또는 confidenceScore) 기준 내림차순으로 정렬되어 있어야 한다.

**Validates: Requirements 2.2, 5.3**

### Property 3: 데이터 객체 필수 필드 포함

*For any* GM Core 엔진이 생성하는 데이터 객체(Memory, KnowledgeItem, EvolutionLog, UserModel)에 대해, 해당 객체는 스키마에 정의된 모든 필수 필드를 포함해야 한다.

**Validates: Requirements 2.3, 4.4, 5.4, 6.4**

### Property 4: Thinking Pipeline 6단계 순차 실행

*For any* 사용자 메시지에 대해, Reasoning_Engine이 반환하는 ThinkingPipelineResult의 steps 배열은 정확히 6개의 단계를 포함하며, 각 단계의 순서는 [질문분석, 의도파악, 기억검색, 논리생성, 답생성, 자기평가] 순서와 일치해야 한다.

**Validates: Requirements 3.1**

### Property 5: 파이프라인 단계 출력 형식 유효성

*For any* Thinking Pipeline 실행에서, 질문분석 단계의 결과는 유효한 QuestionAnalysis 구조(topic: string, complexity: 'low'|'medium'|'high', knowledgeAreas: string[])를 가져야 하고, 의도파악 단계의 결과는 유효한 IntentClassification 구조(intent: 정의된 카테고리 중 하나, confidence: 0~1)를 가져야 하며, 자기평가 단계의 품질 점수는 0~100 범위 내여야 한다.

**Validates: Requirements 3.2, 3.3, 3.7**

### Property 6: 파이프라인 오류 복원력

*For any* Thinking Pipeline 실행에서 임의의 단계에 오류가 주입되면, 해당 단계의 status는 'error' 또는 'skipped'이어야 하고, 나머지 단계들은 정상적으로 실행(status가 'completed')되어야 한다.

**Validates: Requirements 3.8**

### Property 7: 파이프라인 시간 메타데이터 기록

*For any* Thinking Pipeline 실행 결과에 대해, totalDuration은 0보다 크고, 각 단계의 duration 합계는 totalDuration 이하여야 한다.

**Validates: Requirements 3.9**

### Property 8: 기억 접근 시 access_count 증가

*For any* 기억 항목에 대해, searchMemories 호출로 해당 기억이 반환된 후의 access_count는 호출 전보다 정확히 1 증가해야 한다.

**Validates: Requirements 2.5**

### Property 9: 기억 추출 시 유효한 Memory_Type 분류

*For any* 대화 내용에서 Memory_Engine이 추출한 기억 항목에 대해, 해당 항목의 type은 반드시 'user_trait', 'conversation_pattern', 'important_fact', 'mistake', 'insight' 중 하나여야 한다.

**Validates: Requirements 2.1**

### Property 10: 사고 과정 SSE 이벤트 형식

*For any* Thinking Pipeline 실행 중 클라이언트에 전송되는 SSE 이벤트에 대해, 각 이벤트는 유효한 JSON이어야 하고 type 필드('step', 'chunk', 'done' 중 하나)를 포함해야 한다.

**Validates: Requirements 8.1**

### Property 11: 사용자 모델 업데이트 시 유효한 구조 반환

*For any* 사용자 모델 업데이트 요청에 대해, User_Model_Engine이 반환하는 UserModel 객체는 유효한 expertise_level('beginner'|'intermediate'|'advanced'|'expert')과 유효한 preferred_style('concise'|'detailed'|'structured'|'casual')을 포함해야 하며, getPersonalizationGuide가 반환하는 PersonalizationGuide는 techLevel, explanationDepth, tone, focusAreas 필드를 모두 포함해야 한다.

**Validates: Requirements 6.1, 6.2**

### Property 12: Evolution_Log 생성 시 유효한 구조

*For any* Reflection_Engine의 evaluate 호출에 대해, 반환되는 EvolutionLog의 qualityScore는 0~100 범위 내여야 하고, weakAreas와 improvements는 배열이어야 한다.

**Validates: Requirements 4.1**

### Property 13: 지식 저장 시 유효한 타입 분류

*For any* Knowledge_Engine이 저장하는 지식 항목에 대해, 해당 항목의 type은 반드시 'concept', 'fact', 'logic_pattern', 'relationship' 중 하나여야 하고, confidenceScore는 0.0~1.0 범위 내여야 한다.

**Validates: Requirements 5.1**

### Property 14: 모델 레지스트리 조회 일관성

*For any* 모델 레지스트리에 등록된 모델 설정에 대해, getModel(modelId)로 조회한 결과는 등록 시 제공한 설정과 동등해야 한다.

**Validates: Requirements 1.4**

## 오류 처리

### GM Model Server 오류
- 타임아웃: 설정된 시간(기본 30초) 내 응답이 없으면 타임아웃 오류를 반환하고 로깅
- 연결 실패: 서버 연결 불가 시 사용자에게 "AI 서버에 연결할 수 없습니다" 메시지 반환
- 모델 오류: 추론 중 모델 오류 발생 시 오류 내용을 로깅하고 사용자에게 일반 오류 메시지 반환

### Thinking Pipeline 오류
- 개별 단계 오류: 특정 단계 실패 시 해당 단계를 'skipped'로 표시하고 다음 단계 계속 실행
- 전체 파이프라인 오류: 답생성 단계가 실패하면 전체 파이프라인을 실패로 처리하고 사용자에게 오류 메시지 반환
- 기억/지식 검색 오류: 검색 실패 시 빈 결과로 대체하고 답생성 계속 진행

### Firebase 오류
- Firestore 쓰기 실패: 기억/지식/진화 로그 저장 실패 시 로깅하되 사용자 응답에는 영향 없음 (비동기 저장)
- 인증 오류: 토큰 만료 시 401 반환, 클라이언트에서 토큰 갱신 후 재시도

### 데이터 유효성 오류
- 잘못된 Memory_Type: 정의되지 않은 타입이면 'insight'로 기본 분류
- 잘못된 점수 범위: qualityScore가 0~100 범위를 벗어나면 클램핑 처리
- 잘못된 JSON: 직렬화/역직렬화 실패 시 오류 로깅 후 기본값 반환

## 테스팅 전략

### 이중 테스팅 접근법

GM AI 대개편은 단위 테스트와 속성 기반 테스트를 병행하여 포괄적인 검증을 수행한다.

### 단위 테스트 (Unit Tests)
- 각 엔진 모듈의 개별 메서드에 대한 구체적 예시 테스트
- Firebase 에뮬레이터를 사용한 Firestore 보안 규칙 테스트
- API 라우트의 인증/권한 검증 테스트
- 오류 시나리오 (타임아웃, 연결 실패, 잘못된 입력) 테스트
- UI 컴포넌트 렌더링 테스트 (ThinkingIndicator, ThinkingSummary)

### 속성 기반 테스트 (Property-Based Tests)
- 라이브러리: `fast-check` (TypeScript용 속성 기반 테스트 라이브러리)
- 각 속성 테스트는 최소 100회 반복 실행
- 각 테스트에 디자인 문서의 속성 번호를 태그로 포함
- 태그 형식: **Feature: gm-ai-overhaul, Property {number}: {property_text}**
- 각 정확성 속성은 하나의 속성 기반 테스트로 구현

### 테스트 구조
```
src/
  __tests__/
    gm-core/
      memory-engine.test.ts          # 단위 + 속성 테스트
      reasoning-engine.test.ts       # 단위 + 속성 테스트
      reflection-engine.test.ts      # 단위 + 속성 테스트
      knowledge-engine.test.ts       # 단위 + 속성 테스트
      user-model-engine.test.ts      # 단위 + 속성 테스트
      serialization.test.ts          # 라운드트립 속성 테스트
    lib/
      gm-model-client.test.ts        # 단위 테스트
    api/
      chat-stream.test.ts            # 통합 테스트
    components/
      thinking-indicator.test.tsx    # 컴포넌트 테스트
```
