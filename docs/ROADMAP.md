# GM Bot - 개발 로드맵

## 📋 목차
1. [Phase 1: MVP (4주)](#phase-1-mvp-4주)
2. [Phase 2: 핵심 기능 (4주)](#phase-2-핵심-기능-4주)
3. [Phase 3: 고급 기능 (4주)](#phase-3-고급-기능-4주)
4. [Phase 4: 확장 (진행중)](#phase-4-확장-진행중)
5. [장기 비전](#장기-비전)

---

## Phase 1: MVP (4주)

**목표**: 기본적인 채팅 기능을 갖춘 작동하는 프로토타입

### Week 1: 프로젝트 설정 & 기본 구조

#### Day 1-2: 환경 설정
- [ ] Next.js 14 프로젝트 초기화
- [ ] TypeScript 설정
- [ ] Tailwind CSS 설정
- [ ] shadcn/ui 설치 및 테마 커스터마이징
- [ ] Git 저장소 설정
- [ ] ESLint, Prettier 설정

**산출물:**
```
gm-bot/
├── src/
│   ├── app/
│   ├── components/
│   ├── lib/
│   └── types/
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── README.md
```

#### Day 3-4: Firebase 설정
- [ ] Firebase 프로젝트 생성
- [ ] Firebase SDK 설치 및 초기화
- [ ] Firebase Authentication 설정
  - Email/Password Provider
  - Google OAuth Provider
- [ ] Firestore 데이터베이스 생성
- [ ] Security Rules 작성 및 배포

**산출물:**
- `lib/firebase.ts` - Firebase 클라이언트 초기화
- `lib/firebase-admin.ts` - Firebase Admin SDK
- `firestore.rules` - 보안 규칙

#### Day 5-7: 인증 시스템
- [ ] 로그인 페이지 UI
- [ ] 회원가입 페이지 UI
- [ ] 인증 상태 관리 (Zustand)
- [ ] 보호된 라우트 설정
- [ ] 프로필 페이지 (기본)

**체크리스트:**
- ✅ 이메일/비밀번호 회원가입 작동
- ✅ Google 소셜 로그인 작동
- ✅ 로그인/로그아웃 작동
- ✅ 인증 없이 채팅 페이지 접근 시 리다이렉트

---

### Week 2: Ollama 연동 & 채팅 기본 기능

#### Day 1-2: Ollama 설정
- [ ] Ollama 설치 및 Llama 3.1 8B 다운로드
- [ ] Ollama 클라이언트 라이브러리 설치
- [ ] API 엔드포인트 생성 (`/api/chat`)
- [ ] 기본 프롬프트 작성

**테스트:**
```bash
# Ollama 서버 실행 확인
ollama list

# 테스트 요청
curl http://localhost:11434/api/generate -d '{
  "model": "llama3.1:8b",
  "prompt": "Hello, world!"
}'
```

#### Day 3-5: 채팅 UI
- [ ] 채팅 레이아웃 구조
- [ ] 메시지 입력창 컴포넌트
- [ ] 메시지 리스트 컴포넌트
- [ ] 사용자/AI 메시지 컴포넌트
- [ ] 기본 마크다운 렌더링

**컴포넌트:**
- `ChatInterface.tsx`
- `MessageList.tsx`
- `MessageItem.tsx`
- `MessageInput.tsx`

#### Day 6-7: 채팅 상태 관리
- [ ] Zustand 스토어 생성 (`chatStore`)
- [ ] 메시지 전송 로직
- [ ] 로딩 상태 처리
- [ ] 에러 처리

**체크리스트:**
- ✅ 메시지 입력 후 전송 작동
- ✅ AI 응답 받기 작동
- ✅ 메시지가 화면에 표시됨
- ✅ 로딩 중 인디케이터 표시

---

### Week 3: 대화 관리 & Firestore 연동

#### Day 1-3: Firestore 스키마 구현
- [ ] Users 컬렉션 CRUD
- [ ] Conversations 컬렉션 CRUD
- [ ] Messages 서브컬렉션 CRUD
- [ ] Firestore 헬퍼 함수 작성

**파일:**
- `lib/firestore-helpers.ts`
- `types/database.ts`

#### Day 4-5: 대화 목록 사이드바
- [ ] 사이드바 레이아웃
- [ ] 새 대화 시작 버튼
- [ ] 대화 목록 표시
- [ ] 대화 선택 기능
- [ ] 날짜별 그룹핑

**컴포넌트:**
- `Sidebar.tsx`
- `ConversationList.tsx`
- `ConversationItem.tsx`

#### Day 6-7: 대화 저장 & 불러오기
- [ ] 메시지 자동 저장
- [ ] 대화 전환 시 메시지 로드
- [ ] 대화 제목 자동 생성
- [ ] 대화 삭제 기능

**체크리스트:**
- ✅ 새 대화 생성 작동
- ✅ 메시지가 Firestore에 저장됨
- ✅ 대화 목록이 표시됨
- ✅ 대화 전환 시 이전 메시지 로드됨

---

### Week 4: 스트리밍 & 폴리싱

#### Day 1-3: 스트리밍 구현
- [ ] Server-Sent Events (SSE) 설정
- [ ] `/api/chat/stream` 엔드포인트
- [ ] 프론트엔드 스트리밍 처리
- [ ] 타이핑 효과 애니메이션

**체크리스트:**
- ✅ AI 응답이 실시간으로 출력됨
- ✅ 응답 중단 기능 작동
- ✅ 스트리밍 중에도 UI 반응함

#### Day 4-5: 코드 하이라이팅 & 마크다운
- [ ] react-markdown 설정
- [ ] react-syntax-highlighter 통합
- [ ] 코드 블록 스타일링
- [ ] 복사 버튼 추가

#### Day 6-7: 테스트 & 버그 수정
- [ ] 전체 플로우 테스트
- [ ] 버그 수정
- [ ] 성능 최적화
- [ ] 에러 처리 개선

**MVP 완료 체크리스트:**
- ✅ 회원가입/로그인 작동
- ✅ 채팅 기능 작동
- ✅ 스트리밍 응답 작동
- ✅ 대화 저장/불러오기 작동
- ✅ 마크다운 렌더링 작동
- ✅ 코드 하이라이팅 작동
- ✅ 모바일 반응형 작동

---

## Phase 2: 핵심 기능 (4주)

**목표**: 사용성 개선 및 핵심 기능 추가

### Week 5: 설정 패널 & 모델 파라미터

- [ ] 설정 패널 UI
- [ ] 모델 선택기 (GM 1.0 기본)
- [ ] Temperature 슬라이더
- [ ] Max Tokens 슬라이더
- [ ] Top P 슬라이더
- [ ] 프리셋 버튼 (Precise, Balanced, Creative)
- [ ] 설정 저장 (Firestore)

**산출물:**
- `components/settings/SettingsPanel.tsx`
- `components/settings/ParameterSlider.tsx`
- `components/settings/ModelSelector.tsx`

---

### Week 6: 시스템 프롬프트 & 다크모드

#### 시스템 프롬프트
- [ ] 프롬프트 에디터 UI
- [ ] 프롬프트 템플릿 목록
- [ ] 커스텀 프롬프트 저장
- [ ] 프롬프트 미리보기

#### 다크모드
- [ ] 테마 전환 버튼
- [ ] 다크모드 스타일 적용
- [ ] 시스템 설정 따르기 옵션
- [ ] 테마 저장 (LocalStorage)

---

### Week 7: 대화 검색 & 관리

- [ ] 검색 입력창
- [ ] 대화 제목 검색 기능
- [ ] 대화 내용 검색 (Firestore Query)
- [ ] 검색 결과 하이라이팅
- [ ] 대화 핀 고정 기능
- [ ] 대화 제목 수정 기능
- [ ] 대화 아카이브 기능

---

### Week 8: 키보드 단축키 & UX 개선

#### 키보드 단축키
- [ ] 단축키 시스템 구현
- [ ] `Ctrl+K`: 새 대화
- [ ] `Ctrl+Shift+L`: 사이드바 토글
- [ ] `Ctrl+/`: 설정 패널 토글
- [ ] `Esc`: 응답 중단
- [ ] 단축키 가이드 모달

#### UX 개선
- [ ] 메시지 복사 버튼
- [ ] AI 응답 재생성 버튼
- [ ] 무한 스크롤 (대화 목록)
- [ ] 토스트 알림 시스템
- [ ] 로딩 스켈레톤
- [ ] 애니메이션 개선

---

## Phase 3: 고급 기능 (4주)

**목표**: 차별화 기능 추가

### Week 9-10: 다중 모델 지원

- [ ] 모델 설정 시스템 구축
- [ ] Llama 3.1 70B 추가 (GM 2.0)
- [ ] Gemma 7B 추가 (GM Fast)
- [ ] 모델 선택 UI 개선
- [ ] 모델별 기본 설정
- [ ] 모델 비교 기능 (추후)

**모델 라인업:**
| 모델 | 크기 | 속도 | 품질 | 용도 |
|------|------|------|------|------|
| GM 1.0 | 8B | ⚡⚡ | ⭐⭐⭐⭐ | 일반 대화 |
| GM 2.0 | 70B | ⚡ | ⭐⭐⭐⭐⭐ | 전문적 답변 |
| GM Fast | 7B | ⚡⚡⚡ | ⭐⭐⭐ | 빠른 답변 |

---

### Week 11: 대화 공유 기능

- [ ] 공유 링크 생성
- [ ] 공유 페이지 UI
- [ ] 공개/비공개 설정
- [ ] 공유 링크 복사
- [ ] 공유 통계 (조회수 등)
- [ ] 공유 취소 기능

**예시 URL:**
```
https://gm-bot.app/share/abc123xyz
```

---

### Week 12: 프로필 & 통계

#### 프로필 페이지
- [ ] 프로필 정보 수정
- [ ] 아바타 업로드 (Firebase Storage)
- [ ] 비밀번호 변경
- [ ] 계정 삭제

#### 통계 대시보드
- [ ] 총 대화 수
- [ ] 총 메시지 수
- [ ] 토큰 사용량
- [ ] 자주 사용하는 모델
- [ ] 활동 그래프 (Chart.js)

---

## Phase 4: 확장 (진행중)

### 분기별 계획

#### Q1 2026: 성능 & 안정성
- [ ] 응답 속도 최적화
- [ ] 에러 모니터링 (Sentry)
- [ ] 성능 모니터링 (Vercel Analytics)
- [ ] E2E 테스트 (Playwright)
- [ ] 로드 테스트

#### Q2 2026: 협업 기능
- [ ] 팀 워크스페이스
- [ ] 대화 공동 편집
- [ ] 멤버 초대
- [ ] 역할 및 권한 관리

#### Q3 2026: 멀티모달
- [ ] 이미지 업로드 (Vision 모델)
- [ ] 파일 업로드 (PDF, DOCX 분석)
- [ ] 음성 입력 (STT)
- [ ] 음성 출력 (TTS)

#### Q4 2026: API & 플러그인
- [ ] REST API 공개
- [ ] API 키 관리
- [ ] 플러그인 시스템
- [ ] 마켓플레이스

---

## 장기 비전

### 2027년 목표

#### 기술적 목표
- ✨ 10만 명 이상의 활성 사용자
- ⚡ 99.9% 업타임
- 🚀 평균 응답 시간 < 2초
- 🔒 SOC 2 Type II 인증

#### 제품 비전
1. **AI 비서 생태계**
  - 개인화된 AI 어시스턴트
  - 업무별 특화 봇
  - 자동화 워크플로우

2. **개발자 플랫폼**
  - 오픈 API
  - SDK (Python, JavaScript, Go)
  - 커뮤니티 플러그인

3. **엔터프라이즈 솔루션**
  - On-Premise 배포 옵션
  - SSO 통합
  - 감사 로그
  - SLA 보장

---

## 마일스톤

### 🎯 Phase 1: MVP (Week 1-4)
**예상 완료**: 2025년 12월 중순  
**핵심 지표**: 기본 채팅 기능 작동

### 🎯 Phase 2: 핵심 기능 (Week 5-8)
**예상 완료**: 2026년 1월 중순  
**핵심 지표**: 사용자 만족도 향상

### 🎯 Phase 3: 고급 기능 (Week 9-12)
**예상 완료**: 2026년 2월 중순  
**핵심 지표**: 차별화 기능 완성

### 🎯 Phase 4: 확장
**진행중**: 2026년 Q1 이후  
**핵심 지표**: 사용자 성장 & 수익화

---

## 우선순위 매트릭스

### Critical (지금 당장)
- ✅ 사용자 인증
- ✅ 기본 채팅 기능
- ✅ 대화 저장
- ✅ 스트리밍 응답

### High (다음 스프린트)
- 🔄 다크모드
- 🔄 코드 하이라이팅
- 🔄 대화 검색
- 🔄 키보드 단축키

### Medium (1-2개월 내)
- ⏳ 다중 모델
- ⏳ 대화 공유
- ⏳ 통계 대시보드

### Low (3개월 이후)
- 💭 음성 입력/출력
- 💭 파일 업로드
- 💭 플러그인 시스템

---

## 리스크 관리

### 기술적 리스크

| 리스크 | 영향 | 확률 | 대응 방안 |
|--------|------|------|----------|
| Ollama 서버 다운 | 높음 | 중간 | 백업 API (OpenAI), 헬스체크 |
| Firebase 무료 티어 초과 | 중간 | 낮음 | 비용 모니터링, 최적화 |
| 성능 저하 | 높음 | 중간 | 캐싱, CDN, 최적화 |
| 보안 취약점 | 높음 | 낮음 | 정기 감사, 패치 |

### 비즈니스 리스크

| 리스크 | 영향 | 확률 | 대응 방안 |
|--------|------|------|----------|
| 경쟁사 출현 | 중간 | 높음 | 차별화, 빠른 실행 |
| 사용자 확보 실패 | 높음 | 중간 | 마케팅, 커뮤니티 |
| 수익화 어려움 | 중간 | 중간 | 다양한 수익 모델 |

---

## 성공 지표 (KPI)

### 제품 지표
- **DAU/MAU**: 일일/월간 활성 사용자 수
- **Retention Rate**: 7일/30일 재방문율
- **Avg Session Time**: 평균 세션 시간
- **Messages per User**: 사용자당 메시지 수

### 기술 지표
- **Response Time**: AI 응답 시간 (P50, P95, P99)
- **Error Rate**: 에러 발생률
- **Uptime**: 서비스 가동 시간
- **API Latency**: API 지연 시간

### 비즈니스 지표
- **User Growth**: 사용자 증가율
- **CAC**: 고객 획득 비용
- **LTV**: 고객 생애 가치
- **Churn Rate**: 이탈률

---

## 팀 구성 (이상적)

### MVP 단계 (1-2명)
- 1 Fullstack Developer (당신!)

### 성장 단계 (3-5명)
- 1 Frontend Developer
- 1 Backend Developer
- 1 DevOps Engineer
- 1 UI/UX Designer
- 1 Product Manager

### 확장 단계 (10+명)
- Frontend Team (3명)
- Backend Team (3명)
- AI/ML Team (2명)
- DevOps Team (1명)
- Design Team (1명)
- Product Team (1명)

---

**Version**: 1.0.0  
**Last Updated**: 2025-11-18  
**Next Review**: 2025-12-01

