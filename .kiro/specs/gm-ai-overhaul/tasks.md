# 구현 계획: GM AI 대개편

## 개요

기존 Ollama 기반 AI 사이트를 자체 GM 모델 서버(Cloud Run GPU) 기반의 "능동형 AI" 플랫폼으로 전환한다. GM Core 엔진 모듈을 구현하고, 기존 UI/API/인증/플러그인 시스템과 통합한다.

## Tasks

- [x] 1. GM Core 타입 정의 및 직렬화 모듈 구현
  - [x] 1.1 GM Core 공통 타입 정의 (`src/types/gm-core.ts`)
    - Memory, KnowledgeItem, EvolutionLog, UserModel, ThinkingStep, ThinkingPipelineResult, QuestionAnalysis, IntentClassification, PersonalizationGuide 인터페이스 정의
    - MemoryType, KnowledgeType 타입 정의
    - _Requirements: 2.3, 4.4, 5.4, 6.4, 3.2, 3.3_
  - [x] 1.2 GM Core 직렬화/역직렬화 유틸리티 구현 (`src/lib/gm-core/serialization.ts`)
    - 각 엔진 모듈 데이터 객체의 JSON 직렬화/역직렬화 함수 구현
    - Date ↔ Firestore Timestamp 변환 처리
    - _Requirements: 10.1, 10.2, 10.3_
  - [ ]* 1.3 직렬화 라운드트립 속성 테스트 작성
    - **Property 1: 엔진 데이터 직렬화 라운드트립**
    - **Validates: Requirements 10.3**

- [ ] 2. GM Model Client 구현 및 모델 레지스트리 전환
  - [ ] 2.1 GM Model Client 구현 (`src/lib/gm-model-client.ts`)
    - Cloud Run GPU 서버와 통신하는 클라이언트 클래스 구현
    - generate(), generateStream() 메서드 구현
    - 타임아웃, 오류 처리, 재시도 로직 구현
    - _Requirements: 1.1, 1.2, 1.3, 1.6_
  - [ ] 2.2 모델 레지스트리 전환 (`src/config/models.ts`)
    - 기존 ollamaModel 필드를 endpoint 필드로 교체
    - GM 1.0 모델 설정 (Cloud Run 엔드포인트)
    - 추후 모델 추가 가능한 확장 구조 유지
    - _Requirements: 1.4, 1.5_
  - [ ]* 2.3 모델 레지스트리 조회 일관성 속성 테스트 작성
    - **Property 14: 모델 레지스트리 조회 일관성**
    - **Validates: Requirements 1.4**

- [ ] 3. Memory Engine 구현
  - [ ] 3.1 Memory Engine 핵심 로직 구현 (`src/lib/gm-core/memory-engine.ts`)
    - storeMemory(), searchMemories(), updateMemory(), extractMemories() 메서드 구현
    - Firestore memories 컬렉션 CRUD 연동
    - relevanceScore 기반 검색 정렬 구현
    - access_count, last_accessed_at 자동 갱신 구현
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  - [ ]* 3.2 Memory Engine 속성 테스트 작성
    - **Property 2: 검색 결과 relevance 정렬** (Memory 부분)
    - **Property 3: 데이터 객체 필수 필드 포함** (Memory 부분)
    - **Property 8: 기억 접근 시 access_count 증가**
    - **Property 9: 기억 추출 시 유효한 Memory_Type 분류**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.5**

- [ ] 4. Knowledge Engine 구현
  - [ ] 4.1 Knowledge Engine 핵심 로직 구현 (`src/lib/gm-core/knowledge-engine.ts`)
    - storeKnowledge(), searchKnowledge(), updateKnowledge(), resolveConflict() 메서드 구현
    - Firestore knowledge 컬렉션 CRUD 연동
    - related_concepts 자동 설정 로직 구현
    - confidenceScore 재계산 및 충돌 이력 기록 구현
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_
  - [ ]* 4.2 Knowledge Engine 속성 테스트 작성
    - **Property 2: 검색 결과 relevance 정렬** (Knowledge 부분)
    - **Property 3: 데이터 객체 필수 필드 포함** (Knowledge 부분)
    - **Property 13: 지식 저장 시 유효한 타입 분류**
    - **Validates: Requirements 5.1, 5.3, 5.4**

- [ ] 5. User Model Engine 구현
  - [ ] 5.1 User Model Engine 핵심 로직 구현 (`src/lib/gm-core/user-model-engine.ts`)
    - getUserModel(), updateUserModel(), getPersonalizationGuide() 메서드 구현
    - Firestore users 컬렉션의 userModel 서브필드 CRUD 연동
    - 대화 내용 기반 사용자 프로필 추론 로직 구현
    - confidence_score 재계산 및 변경 이력 기록 구현
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [ ]* 5.2 User Model Engine 속성 테스트 작성
    - **Property 3: 데이터 객체 필수 필드 포함** (UserModel 부분)
    - **Property 11: 사용자 모델 업데이트 시 유효한 구조 반환**
    - **Validates: Requirements 6.1, 6.2, 6.4**

- [ ] 6. Reflection Engine 구현
  - [ ] 6.1 Reflection Engine 핵심 로직 구현 (`src/lib/gm-core/reflection-engine.ts`)
    - evaluate(), getEvolutionTrend() 메서드 구현
    - Firestore evolution_logs 컬렉션 CRUD 연동
    - 부족 지식 항목을 Knowledge Engine에 전달하는 로직 구현
    - 동일 주제 3건 이상 누적 시 진화 리포트 생성 로직 구현
    - _Requirements: 4.1, 4.2, 4.3, 4.4_
  - [ ]* 6.2 Reflection Engine 속성 테스트 작성
    - **Property 3: 데이터 객체 필수 필드 포함** (EvolutionLog 부분)
    - **Property 12: Evolution_Log 생성 시 유효한 구조**
    - **Validates: Requirements 4.1, 4.4**

- [ ] 7. Checkpoint - 엔진 모듈 검증
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Reasoning Engine (사고 엔진) 구현
  - [ ] 8.1 Reasoning Engine 핵심 로직 구현 (`src/lib/gm-core/reasoning-engine.ts`)
    - processMessage() AsyncGenerator 메서드 구현
    - 6단계 Thinking Pipeline 순차 실행 로직 구현 (질문분석 → 의도파악 → 기억검색 → 논리생성 → 답생성 → 자기평가)
    - 각 단계별 GM Model Server 호출 및 결과 처리
    - 단계별 오류 처리 (실패 시 건너뛰기) 구현
    - 단계별 소요 시간 측정 및 메타데이터 기록
    - onStepUpdate 콜백을 통한 실시간 단계 상태 전달
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_
  - [ ]* 8.2 Reasoning Engine 속성 테스트 작성
    - **Property 4: Thinking Pipeline 6단계 순차 실행**
    - **Property 5: 파이프라인 단계 출력 형식 유효성**
    - **Property 6: 파이프라인 오류 복원력**
    - **Property 7: 파이프라인 시간 메타데이터 기록**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.7, 3.8, 3.9**

- [ ] 9. Firebase 데이터 구조 확장 및 보안 규칙
  - [ ] 9.1 Firestore 보안 규칙 업데이트 (`firestore.rules`)
    - memories, knowledge, evolution_logs 컬렉션에 대한 userId 기반 보안 규칙 추가
    - 기존 users, conversations 규칙 유지
    - _Requirements: 7.5_
  - [ ] 9.2 Firestore 인덱스 설정 (`firestore.indexes.json`)
    - memories 컬렉션: userId + relevanceScore 복합 인덱스
    - knowledge 컬렉션: userId + confidenceScore 복합 인덱스
    - evolution_logs 컬렉션: userId + createdAt 복합 인덱스
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 10. API 라우트 전환 (기존 API 유지하며 내부 구현 교체)
  - [ ] 10.1 스트리밍 채팅 API 전환 (`src/app/api/chat/stream/route.ts`)
    - 기존 Ollama 호출을 Reasoning Engine processMessage() 호출로 교체
    - SSE 스트림에 'step' 이벤트 타입 추가 (사고 과정 실시간 전달)
    - 기존 인증, 대화 소유권 검증, 메시지 저장 로직 유지
    - thinkingMetadata를 conversations 컬렉션에 저장
    - _Requirements: 9.4, 8.1, 9.1_
  - [ ] 10.2 비스트리밍 채팅 API 전환 (`src/app/api/chat/route.ts`)
    - 기존 Ollama 호출을 Reasoning Engine 호출로 교체
    - 응답에 thinkingMetadata 추가
    - 기존 인증, 메시지 저장 로직 유지
    - _Requirements: 9.4_
  - [ ]* 10.3 SSE 이벤트 형식 속성 테스트 작성
    - **Property 10: 사고 과정 SSE 이벤트 형식**
    - **Validates: Requirements 8.1**

- [ ] 11. 프론트엔드 연동 (기존 UI 수정 및 신규 컴포넌트 추가)
  - [ ] 11.1 chatStore 확장 (`src/stores/chatStore.ts`)
    - thinkingSteps 상태 추가
    - sendStreamingMessage에서 SSE 'step' 이벤트 처리 로직 추가
    - 기존 모든 액션(loadConversations, createConversation 등) 유지
    - _Requirements: 8.1, 9.1_
  - [ ] 11.2 ThinkingIndicator 컴포넌트 구현 (`src/components/chat/ThinkingIndicator.tsx`)
    - 사고 과정 6단계를 실시간으로 표시하는 UI 구현
    - 현재 실행 중인 단계 하이라이트, 완료/오류 상태 표시
    - _Requirements: 8.2_
  - [ ] 11.3 ThinkingSummary 컴포넌트 구현 (`src/components/chat/ThinkingSummary.tsx`)
    - 답변 완료 후 사고 과정 요약을 접을 수 있는 패널로 구현
    - 실행된 단계, 검색된 기억 수, 활용된 지식 수, 총 소요 시간 표시
    - _Requirements: 8.3_
  - [ ] 11.4 ChatInterface 수정 (`src/components/chat/ChatInterface.tsx`)
    - ThinkingIndicator를 스트리밍 중 표시하도록 통합
    - 기존 모델 선택, 드래그앤드롭, 설정 패널 기능 유지
    - _Requirements: 8.2, 9.3_
  - [ ] 11.5 MessageItem 수정 (`src/components/chat/MessageItem.tsx`)
    - assistant 메시지에 ThinkingSummary 조건부 렌더링 추가
    - 기존 마크다운, 코드 하이라이팅, 이미지 표시, 복사 기능 유지
    - _Requirements: 8.3_
  - [ ] 11.6 ModelSelector 수정 (`src/components/chat/ModelSelector.tsx`)
    - ModelConfig의 ollamaModel 필드를 endpoint 필드로 교체 반영
    - 기존 모델 선택 UI, 아이콘, 그라디언트 유지
    - _Requirements: 1.4_

- [ ] 12. 브랜딩 및 랜딩 페이지 업데이트
  - [ ] 12.1 랜딩 페이지 업데이트 (`src/app/page.tsx`)
    - "GM Bot" → "GM AI" 브랜딩 변경
    - 기능 소개에 "장기 기억", "사고 엔진", "자기 진화" 추가
    - 기술 스택에 "GM 1.0 자체 모델" 추가
    - _Requirements: 8.4_
  - [ ] 12.2 레이아웃 메타데이터 업데이트 (`src/app/layout.tsx`)
    - title, description을 GM AI로 변경
    - _Requirements: 8.4_

- [ ] 13. 기존 Ollama 코드 제거 및 정리
  - [ ] 13.1 Ollama 관련 코드 제거
    - `src/lib/ollama.ts` 파일 삭제
    - ollama 패키지 의존성 제거 (package.json)
    - 기존 코드에서 ollama import 참조 제거
    - _Requirements: 1.5_

- [ ] 14. 플러그인 시스템 통합
  - [ ] 14.1 Reasoning Engine에 플러그인 결과 통합
    - 논리생성 단계에서 활성화된 플러그인 결과를 컨텍스트에 포함
    - 기존 plugin-manager.ts, plugins-registry.ts 인터페이스 유지
    - _Requirements: 9.3_

- [ ] 15. Final Checkpoint - 전체 통합 검증
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- 각 태스크는 특정 요구사항을 참조하여 추적 가능
- 체크포인트에서 점진적 검증 수행
- 속성 테스트는 보편적 정확성 속성을 검증하고, 단위 테스트는 구체적 예시와 엣지 케이스를 검증
