# GM Bot - 프로젝트 요약

> **빠르게 프로젝트를 파악하고 싶으신가요? 이 문서를 읽어보세요!**

---

## 🎯 한 줄 요약

**Ollama + Llama 3.1 기반의 오픈소스 AI 챗봇 플랫폼 (ChatGPT 스타일)**

---

## 📊 프로젝트 개요

| 항목 | 내용 |
|------|------|
| **프로젝트명** | GM Bot (General Model Bot) |
| **버전** | 1.0 (MVP) |
| **목표** | ChatGPT/DeepSeek/Gemini와 같은 AI 챗봇 서비스 |
| **차별점** | 오픈소스 모델 + 완전한 커스터마이징 + 무료 |
| **기간** | 4주 (MVP), 12주 (Full) |
| **난이도** | 중급 ~ 고급 |

---

## 🏗️ 기술 스택 (한눈에)

```
Frontend:  Next.js 14 + TypeScript + Tailwind CSS
Backend:   Next.js API Routes
AI:        Ollama (Llama 3.1 8B)
Database:  Firebase (Firestore + Auth)
Hosting:   Vercel (Frontend) + 자체 서버 (Ollama)
```

---

## ✨ 핵심 기능 (MVP)

### 1. 사용자 인증
- ✅ 이메일/비밀번호 회원가입
- ✅ Google 소셜 로그인
- ✅ 프로필 관리

### 2. AI 채팅
- ✅ 실시간 스트리밍 응답
- ✅ 마크다운 렌더링
- ✅ 코드 하이라이팅
- ✅ 복사/재생성 기능

### 3. 대화 관리
- ✅ 대화 목록 (날짜별 그룹)
- ✅ 대화 검색
- ✅ 대화 저장/불러오기
- ✅ 대화 삭제

### 4. 커스터마이징
- ✅ Temperature, Max Tokens, Top P 조정
- ✅ 시스템 프롬프트 설정
- ✅ 다크모드

---

## 📁 프로젝트 구조

```
gm-bot/
├── 📄 README.md              # 프로젝트 개요
├── 🚀 GETTING_STARTED.md     # 시작 가이드 ⭐
├── 📝 PROJECT_SUMMARY.md     # 이 문서
│
├── 📚 docs/                   # 상세 문서
│   ├── FEATURES.md           # 기능 명세
│   ├── TECH_STACK.md         # 기술 상세
│   ├── ARCHITECTURE.md       # 시스템 설계
│   ├── DATABASE.md           # DB 스키마
│   ├── API.md                # API 명세
│   ├── UI_UX.md              # 디자인 가이드
│   └── ROADMAP.md            # 개발 계획 ⭐
│
└── src/                       # 소스 코드 (개발 시 생성)
```

---

## 🗓️ 개발 일정 (요약)

### Phase 1: MVP (4주) 🎯

| 주차 | 목표 | 산출물 |
|------|------|--------|
| **Week 1** | 프로젝트 설정 & 인증 | 로그인/회원가입 작동 |
| **Week 2** | Ollama 연동 & 채팅 UI | 기본 채팅 기능 작동 |
| **Week 3** | 대화 관리 & Firestore | 대화 저장/불러오기 작동 |
| **Week 4** | 스트리밍 & 폴리싱 | **MVP 완성! 🎉** |

### Phase 2: 핵심 기능 (4주)
- 설정 패널
- 다크모드
- 대화 검색
- 키보드 단축키

### Phase 3: 고급 기능 (4주)
- 다중 모델 지원
- 대화 공유
- 통계 대시보드

---

## 💻 화면 구성

### Desktop Layout
```
┌─────────────────────────────────────────────────────────┐
│  Header                                  [Profile] [⚙️]  │
├───────────┬─────────────────────────┬───────────────────┤
│ Sidebar   │    Chat Messages        │  Settings Panel   │
│           │                         │                   │
│ + New     │  [User Message]         │  Model: GM 1.0    │
│           │                         │                   │
│ 🔍 Search │  [AI Response]          │  Temperature: 0.7 │
│           │                         │                   │
│ Today     │  [User Message]         │  Max Tokens: 2000 │
│ • Chat 1  │                         │                   │
│ • Chat 2  │  ▊ Typing...            │  System Prompt:   │
│           │                         │  [____________]   │
│ Yesterday │  ┌──────────────────┐   │                   │
│ • Chat 3  │  │ Input message    │   │                   │
│           │  └──────────────────┘   │                   │
└───────────┴─────────────────────────┴───────────────────┘
```

---

## 🎨 디자인 컨셉

### 색상
- **Primary**: Indigo (#6366F1)
- **Secondary**: Purple (#8B5CF6)
- **Dark Background**: Slate (#0F172A)

### 영감
- ChatGPT: 깔끔한 레이아웃
- Claude: 심플한 입력창
- Linear: 모던한 UI, 다크모드

---

## 🔥 시작하는 방법

### 1️⃣ 문서 읽기 (1시간)
```
README.md → FEATURES.md → ROADMAP.md
```

### 2️⃣ 환경 설정 (2시간)
```bash
# Ollama 설치
ollama pull llama3.1:8b

# Firebase 프로젝트 생성
# https://console.firebase.google.com/

# Next.js 프로젝트 생성
npx create-next-app@latest gm-bot
```

### 3️⃣ 개발 시작! (4주)
```bash
# ROADMAP.md Week 1 Day 1부터 시작!
npm run dev
```

👉 **[GETTING_STARTED.md](./GETTING_STARTED.md)에 자세한 가이드가 있습니다!**

---

## 📈 성공 지표

### MVP 완료 기준
- ✅ 회원가입/로그인 작동
- ✅ AI와 대화 가능
- ✅ 스트리밍 응답 작동
- ✅ 대화 저장/불러오기
- ✅ 모바일 반응형

### Phase 2 완료 기준
- ✅ 설정 패널 작동
- ✅ 다크모드 작동
- ✅ 대화 검색 작동

---

## 🚧 알려진 제약사항

### 기술적 제약
- Ollama는 로컬 또는 클라우드 서버 필요 (무료 호스팅 불가)
- Firebase 무료 티어 제한 (Firestore: 1GB, 50K reads/day)
- Vercel 무료 티어 제한 (100GB bandwidth/month)

### 기능적 제약 (MVP)
- 파일 업로드 미지원
- 음성 입력/출력 미지원
- 이미지 생성 미지원
- 대화 공유 미지원 (Phase 3에서 추가)

---

## 💡 핵심 개발 포인트

### 1. 스트리밍 구현
```typescript
// Server-Sent Events 사용
const response = await fetch('/api/chat/stream', {
  method: 'POST',
  body: JSON.stringify({ message })
});

const reader = response.body.getReader();
// 청크 단위로 읽어서 실시간 표시
```

### 2. Firebase Security Rules
```javascript
// 사용자는 자신의 대화만 읽기/쓰기 가능
match /conversations/{conversationId} {
  allow read, write: if request.auth.uid == resource.data.userId;
}
```

### 3. Ollama API 호출
```typescript
const response = await ollama.generate({
  model: 'llama3.1:8b',
  prompt: userMessage,
  stream: true
});
```

---

## 🎯 차별화 포인트

| 항목 | ChatGPT | GM Bot |
|------|---------|--------|
| 비용 | $20/월 | 무료 (서버 비용만) |
| 커스터마이징 | 제한적 | 완전 자유 |
| 데이터 프라이버시 | 클라우드 | 로컬 가능 |
| 모델 선택 | 고정 | 자유롭게 변경 |
| 오픈소스 | ❌ | ✅ |

---

## 📚 학습 리소스

### 필수 공부
1. **Next.js 14** (App Router)
2. **Firebase** (Auth, Firestore)
3. **Ollama** (AI 모델 실행)
4. **TypeScript** (타입 시스템)
5. **Tailwind CSS** (스타일링)

### 추천 튜토리얼
- [Next.js Learn](https://nextjs.org/learn)
- [Firebase Auth Guide](https://firebase.google.com/docs/auth)
- [Ollama Documentation](https://ollama.ai/docs)

---

## 🤝 기여 방법

1. 이슈 등록
2. Fork & Pull Request
3. 코드 리뷰
4. 문서 개선

---

## 📞 연락처

- GitHub Issues: 버그 제보 및 기능 제안
- Discussions: 질문 및 토론

---

## 🎊 다음 단계

### ✅ 프로젝트를 이해했다면:
👉 [GETTING_STARTED.md](./GETTING_STARTED.md)로 이동하여 개발을 시작하세요!

### ✅ 더 자세히 알고 싶다면:
👉 [docs/](./docs/) 폴더의 각 문서를 읽어보세요!

### ✅ 바로 개발하고 싶다면:
👉 [ROADMAP.md](./docs/ROADMAP.md) Week 1 Day 1부터 시작!

---

**행운을 빕니다! 🚀**

**Version**: 1.0.0  
**Last Updated**: 2025-11-18

