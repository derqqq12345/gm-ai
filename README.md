# GM Bot - 커스텀 생성형 AI 플랫폼

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Status](https://img.shields.io/badge/status-planning-yellow.svg)

## 📌 프로젝트 개요

GM Bot은 Ollama + Llama 3.1 기반의 커스텀 생성형 AI 챗봇 플랫폼입니다. ChatGPT, DeepSeek, Gemini와 같은 사용자 경험을 제공하면서도, 오픈소스 모델을 활용한 완전히 커스터마이징 가능한 솔루션을 목표로 합니다.

## 🎯 핵심 목표

- **사용자 친화적**: 직관적이고 깔끔한 UI/UX
- **성능 최적화**: 빠른 응답 속도와 스트리밍 지원
- **확장 가능**: 다양한 AI 모델 버전 지원
- **데이터 관리**: Firebase 기반 사용자 데이터 및 대화 이력 관리
- **커스터마이징**: 프롬프트, 페르소나, 설정 등 자유로운 커스터마이징

## 🚀 주요 기능

### Phase 1: GM Bot 1.0 (MVP)
- ✅ 실시간 AI 챗봇 대화
- ✅ 스트리밍 응답
- ✅ 대화 이력 저장 및 관리
- ✅ 사용자 인증 (Firebase Auth)
- ✅ 다크모드 지원
- ✅ 반응형 디자인

### Phase 2: 확장 기능
- ✅ 다중 모델 선택 (GM 1.0, GM 2.0)
- ✅ 대화 아카이브
- ✅ 무한 스크롤
- ✅ AI 응답 재생성
- 🔄 플러그인 시스템
- 🔄 대화 공유 기능
- 🔄 커스텀 프롬프트 템플릿
- 🔄 음성 입력/출력

## 🛠 기술 스택

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Library**: shadcn/ui
- **State Management**: Zustand

### Backend
- **API**: Next.js API Routes
- **AI Model**: Ollama (Llama 3.1 8B)
- **Database**: Firebase (Firestore)
- **Authentication**: Firebase Auth

### DevOps
- **Hosting**: Vercel (Frontend)
- **AI Server**: 로컬/클라우드 서버 (Ollama)

## 📁 프로젝트 구조

```
gm-bot/
├── docs/                   # 📚 프로젝트 문서
│   ├── FEATURES.md        # 기능 명세서
│   ├── TECH_STACK.md      # 기술 스택 상세
│   ├── ARCHITECTURE.md    # 아키텍처 설계
│   ├── DATABASE.md        # 데이터베이스 설계
│   ├── API.md             # API 명세서
│   ├── UI_UX.md           # UI/UX 기획
│   └── ROADMAP.md         # 개발 로드맵
├── src/
│   ├── app/               # Next.js App Router
│   ├── components/        # React 컴포넌트
│   ├── lib/               # 유틸리티 함수
│   ├── hooks/             # Custom Hooks
│   ├── types/             # TypeScript 타입
│   └── config/            # 설정 파일
├── public/                # 정적 파일
├── README.md              # 👈 여기부터 시작!
└── GETTING_STARTED.md     # 🚀 시작 가이드
```

## 🎨 브랜딩

- **이름**: GM Bot (General Model Bot)
- **슬로건**: "당신만의 AI, 무한한 가능성"
- **컬러 스킴**:
  - Primary: #6366F1 (Indigo)
  - Secondary: #8B5CF6 (Purple)
  - Dark Mode: #0F172A (Slate)

## 📖 문서 가이드

### 🚀 시작하기
**처음이신가요?** → [GETTING_STARTED.md](./GETTING_STARTED.md)를 먼저 읽어보세요!

### 📚 상세 문서
각 기획 문서는 `docs/` 폴더에 모듈화되어 있습니다:

1. **[기능 명세서](./docs/FEATURES.md)** - 상세 기능 목록 및 사용자 스토리
2. **[기술 스택](./docs/TECH_STACK.md)** - 각 기술 선택 이유 및 상세 정보
3. **[아키텍처](./docs/ARCHITECTURE.md)** - 시스템 아키텍처 및 데이터 흐름
4. **[데이터베이스](./docs/DATABASE.md)** - Firebase 스키마 설계
5. **[API 명세](./docs/API.md)** - REST API 엔드포인트 정의
6. **[UI/UX](./docs/UI_UX.md)** - 화면 설계 및 사용자 경험
7. **[로드맵](./docs/ROADMAP.md)** - 단계별 개발 계획
8. **[플러그인 시스템](./docs/PLUGIN_SYSTEM.md)** - 플러그인 아키텍처 및 개발 가이드 🔌

## 👥 대상 사용자

- 개인 사용자: 프라이빗한 AI 어시스턴트를 원하는 사용자
- 개발자: 커스터마이징 가능한 AI 솔루션 필요
- 스타트업: 자체 AI 서비스 구축을 원하는 팀

## 🔐 보안 및 프라이버시

- 사용자 인증을 통한 데이터 보호
- Firebase Security Rules 적용
- API 키 및 민감 정보 환경 변수 관리
- HTTPS 통신

## 📞 지원 및 기여

- 이슈 트래킹: GitHub Issues
- 버전 관리: Semantic Versioning
- 라이선스: MIT

## 🔥 시작하기

**개발을 시작하려면:**

1. **[GETTING_STARTED.md](./GETTING_STARTED.md)** 문서를 따라하세요
2. **[ROADMAP.md](./docs/ROADMAP.md)** Week 1부터 시작하세요

**빠른 시작:**
```bash
# 프로젝트 생성
npx create-next-app@latest gm-bot

# Ollama 설치 및 모델 다운로드
ollama pull llama3.1:8b

# 개발 서버 실행
npm run dev
```

👉 **자세한 가이드는 [GETTING_STARTED.md](./GETTING_STARTED.md)를 확인하세요!**

---

**Version**: 2.0.0  
**Last Updated**: 2025-11-19  
**Status**: Active Development  
**Powered by GM Studio** 🚀

