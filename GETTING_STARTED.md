# GM Bot - 시작 가이드

## 🎉 환영합니다!

GM Bot 프로젝트의 상세한 기획 문서를 모두 작성했습니다. 이 가이드는 프로젝트를 시작하는 방법을 안내합니다.

---

## 📚 문서 구조

### 1. 필수 문서
| 문서 | 설명 | 우선순위 |
|------|------|---------|
| [README.md](./README.md) | 프로젝트 개요 및 전체 구조 | ⭐⭐⭐ |
| [ROADMAP.md](./ROADMAP.md) | 개발 계획 및 일정 | ⭐⭐⭐ |
| [FEATURES.md](./FEATURES.md) | 기능 명세서 | ⭐⭐⭐ |

### 2. 기술 문서
| 문서 | 설명 | 언제 읽을까? |
|------|------|-------------|
| [TECH_STACK.md](./TECH_STACK.md) | 기술 스택 상세 | 개발 시작 전 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 시스템 아키텍처 | 구조 설계 시 |
| [DATABASE.md](./DATABASE.md) | 데이터베이스 설계 | DB 구현 시 |
| [API.md](./API.md) | API 명세서 | API 개발 시 |

### 3. 디자인 문서
| 문서 | 설명 | 언제 읽을까? |
|------|------|-------------|
| [UI_UX.md](./UI_UX.md) | UI/UX 기획 | 디자인/개발 시 |

---

## 🚀 프로젝트 시작하기

### Step 1: 문서 읽기 (1-2시간)

**순서대로 읽으세요:**
1. ✅ `README.md` - 전체 프로젝트 이해
2. ✅ `FEATURES.md` - 구현할 기능 파악
3. ✅ `ROADMAP.md` - 개발 계획 확인
4. ✅ `TECH_STACK.md` - 사용할 기술 학습

### Step 2: 환경 설정 (1-2시간)

#### 필수 도구 설치
```bash
# Node.js 18+ 설치 확인
node --version

# Ollama 설치
# Windows: https://ollama.com/download
# macOS: brew install ollama
# Linux: curl https://ollama.ai/install.sh | sh

# Llama 3.1 8B 모델 다운로드
ollama pull llama3.1:8b

# Ollama 서버 실행 (백그라운드)
ollama serve
```

#### Firebase 프로젝트 생성
1. [Firebase Console](https://console.firebase.google.com/) 접속
2. 새 프로젝트 생성: "gm-bot"
3. Authentication 활성화:
  - Email/Password Provider
  - Google Provider
4. Firestore Database 생성 (테스트 모드로 시작)
5. 프로젝트 설정 > 웹앱 추가
6. 설정 키 복사 (나중에 사용)

### Step 3: 프로젝트 초기화 (30분)

```bash
# Next.js 프로젝트 생성
npx create-next-app@latest gm-bot
# ✅ TypeScript: Yes
# ✅ ESLint: Yes
# ✅ Tailwind CSS: Yes
# ✅ src/ directory: Yes
# ✅ App Router: Yes
# ✅ Import alias: Yes (@/*)

cd gm-bot

# 필수 패키지 설치
npm install firebase firebase-admin
npm install ollama
npm install zustand
npm install react-markdown react-syntax-highlighter
npm install date-fns nanoid
npm install framer-motion
npm install react-textarea-autosize
npm install react-hot-toast

# shadcn/ui 초기화
npx shadcn-ui@latest init
# ✅ Style: Default
# ✅ Base color: Slate
# ✅ CSS variables: Yes

# 기본 컴포넌트 설치
npx shadcn-ui@latest add button
npx shadcn-ui@latest add input
npx shadcn-ui@latest add textarea
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add avatar
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add scroll-area
```

### Step 4: 환경 변수 설정 (10분)

```bash
# .env.local 파일 생성
touch .env.local
```

**`.env.local` 내용:**
```env
# Firebase (Web)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin (서비스 계정)
FIREBASE_ADMIN_PROJECT_ID=your_project_id
FIREBASE_ADMIN_CLIENT_EMAIL=your_service_account_email
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Ollama
OLLAMA_HOST=http://localhost:11434

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 5: 기본 구조 생성 (30분)

```bash
# 디렉토리 생성
mkdir -p src/components/chat
mkdir -p src/components/sidebar
mkdir -p src/components/settings
mkdir -p src/components/auth
mkdir -p src/components/ui
mkdir -p src/lib
mkdir -p src/stores
mkdir -p src/types
mkdir -p src/config

# Firebase 초기화 파일 생성
touch src/lib/firebase.ts
touch src/lib/firebase-admin.ts
touch src/lib/ollama.ts

# 타입 정의 파일 생성
touch src/types/chat.ts
touch src/types/user.ts
touch src/types/index.ts

# 스토어 생성
touch src/stores/authStore.ts
touch src/stores/chatStore.ts
touch src/stores/settingsStore.ts

# 설정 파일 생성
touch src/config/models.ts
touch src/config/prompts.ts
```

### Step 6: 개발 시작! (4주)

**Week 1 목표를 따라가세요!**

```bash
# 개발 서버 실행
npm run dev

# 브라우저에서 열기
# http://localhost:3000
```

---

## 📋 개발 체크리스트

### Week 1: 프로젝트 설정 & 기본 구조
- [ ] Next.js 프로젝트 초기화 완료
- [ ] Firebase 설정 완료
- [ ] Ollama 설치 및 모델 다운로드 완료
- [ ] 로그인/회원가입 페이지 구현
- [ ] 인증 시스템 작동 확인

### Week 2: Ollama 연동 & 채팅 기본
- [ ] Ollama API 연동 완료
- [ ] 채팅 UI 구현
- [ ] 메시지 전송/수신 작동
- [ ] 기본 마크다운 렌더링

### Week 3: 대화 관리 & Firestore
- [ ] Firestore 스키마 구현
- [ ] 대화 목록 사이드바
- [ ] 대화 저장/불러오기 작동

### Week 4: 스트리밍 & 폴리싱
- [ ] 스트리밍 응답 구현
- [ ] 코드 하이라이팅
- [ ] 버그 수정 및 최적화
- [ ] **MVP 완성! 🎉**

---

## 🆘 도움말

### 자주 묻는 질문

**Q: Ollama 서버가 시작되지 않아요**
```bash
# 포트 확인
netstat -ano | findstr :11434

# Ollama 재시작
taskkill /F /IM ollama.exe
ollama serve
```

**Q: Firebase 연결이 안 돼요**
- `.env.local` 파일이 프로젝트 루트에 있는지 확인
- 개발 서버 재시작 (환경 변수 변경 시 필수)
- Firebase Console에서 도메인이 허용되었는지 확인

**Q: TypeScript 에러가 많이 나요**
- `npm run type-check`로 에러 확인
- `tsconfig.json`의 `strict` 옵션 조정
- 필요 시 `// @ts-ignore` 사용 (임시)

**Q: 스타일이 적용되지 않아요**
- Tailwind 설정 확인: `tailwind.config.js`
- `globals.css`에 Tailwind 디렉티브 있는지 확인
- 브라우저 캐시 삭제

### 유용한 리소스

**공식 문서:**
- [Next.js 공식 문서](https://nextjs.org/docs)
- [Firebase 공식 문서](https://firebase.google.com/docs)
- [Ollama 공식 문서](https://ollama.ai/docs)
- [Tailwind CSS 문서](https://tailwindcss.com/docs)

**튜토리얼:**
- [Next.js App Router Tutorial](https://nextjs.org/learn)
- [Firebase Authentication Guide](https://firebase.google.com/docs/auth/web/start)
- [Zustand Tutorial](https://docs.pmnd.rs/zustand/getting-started/introduction)

**커뮤니티:**
- [Next.js Discord](https://nextjs.org/discord)
- [Firebase Community](https://firebase.google.com/community)
- [Ollama GitHub](https://github.com/ollama/ollama)

---

## 🎯 다음 단계

1. **지금 당장**: [ROADMAP.md](./ROADMAP.md)의 Week 1 Day 1부터 시작하세요!

2. **막히면**: 각 기술 문서를 참고하세요
  - API 구현 시 → [API.md](./API.md)
  - DB 설계 시 → [DATABASE.md](./DATABASE.md)
  - UI 구현 시 → [UI_UX.md](./UI_UX.md)

3. **완료 후**: Phase 2로 진행하세요!

---

## 💡 개발 팁

### 효율적인 개발을 위한 조언

1. **작은 단위로 커밋하기**
```bash
git commit -m "feat: 로그인 페이지 UI 구현"
git commit -m "feat: Firebase 인증 연동"
git commit -m "fix: 로그인 에러 처리 추가"
```

2. **컴포넌트 먼저, 로직 나중에**
- UI를 먼저 만들고 목 데이터로 테스트
- 그 다음 실제 API/DB 연동

3. **개발 도구 활용**
```bash
# 타입 체크
npm run type-check

# 린트
npm run lint

# 빌드 테스트
npm run build
```

4. **Hot Reload 활용**
- 파일 저장 시 자동 새로고침
- 빠른 피드백 루프

5. **브라우저 DevTools**
- React DevTools 확장 프로그램 설치
- Network 탭으로 API 요청 확인
- Console 로그 적극 활용

---

## 🎊 축하합니다!

모든 준비가 완료되었습니다. 이제 GM Bot을 만들어보세요!

**화이팅! 🚀**

---

**Version**: 1.0.0  
**Last Updated**: 2025-11-18  
**Contact**: [이슈를 열어주세요](https://github.com/yourusername/gm-bot/issues)

