# GM Bot - 설치 및 실행 가이드

## 🎉 축하합니다!

GM Bot의 모든 코드 구현이 완료되었습니다!

---

## 📋 사전 요구사항

### 필수 설치
1. **Node.js 18+**
2. **Ollama** (AI 모델 실행)
3. **Firebase 프로젝트** (인증 및 데이터베이스)

---

## 🚀 설치 및 실행 단계

### 1단계: Ollama 설치 및 모델 다운로드

```bash
# Ollama 설치 (Windows)
# https://ollama.com/download 에서 다운로드 후 설치

# 또는 PowerShell에서:
# winget install Ollama.Ollama

# Llama 3.1 8B 모델 다운로드
ollama pull llama3.1:8b

# Ollama 서버 실행 (새 터미널에서)
ollama serve
```

### 2단계: Firebase 프로젝트 설정

1. [Firebase Console](https://console.firebase.google.com/) 접속
2. 새 프로젝트 생성: "gm-bot"
3. **Authentication 설정**:
   - Build > Authentication > Get Started
   - Sign-in method에서 활성화:
     - Email/Password
     - Google
4. **Firestore Database 생성**:
   - Build > Firestore Database > Create database
   - 위치: asia-northeast3 (Seoul) 권장
   - 시작 모드: 테스트 모드 (나중에 프로덕션 모드로 변경)
5. **웹 앱 추가**:
   - Project Overview > 앱 추가 > 웹 (</>) 클릭
   - 앱 닉네임: "GM Bot Web"
   - Firebase SDK 설정 키 복사

### 3단계: Firebase Admin 서비스 계정 생성

1. Firebase Console > Project Settings > Service accounts
2. "Generate new private key" 클릭
3. JSON 파일 다운로드 (안전하게 보관)

### 4단계: 환경 변수 설정

루트 디렉토리에 `.env.local` 파일 생성:

```bash
# Firebase Web (Public)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin (Private - 다운로드한 JSON 파일에서 복사)
FIREBASE_ADMIN_PROJECT_ID=your_project_id
FIREBASE_ADMIN_CLIENT_EMAIL=your_service_account_email
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"

# Ollama
OLLAMA_HOST=http://localhost:11434

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**⚠️ 중요**: 
- `FIREBASE_ADMIN_PRIVATE_KEY`는 반드시 따옴표로 감싸야 합니다
- `\n`은 실제 줄바꿈으로 변환하지 말고 그대로 `\n`으로 입력

### 5단계: Firebase Security Rules 배포

Firebase Console에서:

**Firestore Rules** (Firestore Database > Rules):
```
프로젝트 루트의 firestore.rules 내용을 복사하여 붙여넣고 "게시" 클릭
```

**Storage Rules** (Storage > Rules):
```
프로젝트 루트의 storage.rules 내용을 복사하여 붙여넣고 "게시" 클릭
```

### 6단계: 패키지 설치

```bash
npm install
```

### 7단계: 개발 서버 실행

**2개의 터미널을 사용**:

**터미널 1 - Ollama 서버**:
```bash
ollama serve
```

**터미널 2 - Next.js 개발 서버**:
```bash
npm run dev
```

### 8단계: 브라우저에서 접속

```
http://localhost:3000
```

---

## 🎯 첫 사용 가이드

### 1. 회원가입
1. 홈페이지에서 "시작하기" 클릭
2. 이메일/비밀번호 입력 또는 Google 로그인
3. 자동으로 채팅 페이지로 이동

### 2. 첫 대화 시작
1. 자동으로 첫 대화가 생성됩니다
2. 메시지 입력창에 질문 입력
3. Enter로 전송 (Shift+Enter는 줄바꿈)
4. 실시간 스트리밍 응답 확인!

### 3. 새 대화 만들기
1. 왼쪽 사이드바에서 "새 대화" 버튼 클릭
2. 여러 주제별로 대화 관리 가능

---

## 🔧 문제 해결

### 문제: Ollama 연결 실패
```
❌ AI 응답 생성 중 오류가 발생했습니다.
```

**해결방법**:
1. Ollama 서버가 실행 중인지 확인:
```bash
# 새 터미널에서
ollama list
```

2. 모델이 다운로드되었는지 확인:
```bash
ollama pull llama3.1:8b
```

3. 포트 확인:
```bash
# Windows PowerShell
netstat -ano | findstr :11434
```

### 문제: Firebase 인증 실패
```
❌ Failed to verify ID token
```

**해결방법**:
1. `.env.local` 파일의 Firebase 설정 확인
2. Firebase Console에서 도메인 승인:
   - Authentication > Settings > Authorized domains
   - `localhost` 추가 (기본으로 있어야 함)

### 문제: Firestore 권한 오류
```
❌ Missing or insufficient permissions
```

**해결방법**:
1. Firestore Rules 재배포:
   - Firebase Console > Firestore Database > Rules
   - `firestore.rules` 파일 내용 복사 & 게시

2. 테스트 모드 확인:
```javascript
// 임시로 테스트 (개발용)
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 문제: 빌드 오류
```
❌ Type error: Cannot find module
```

**해결방법**:
```bash
# node_modules 삭제 후 재설치
rm -rf node_modules package-lock.json
npm install

# 타입 체크
npm run type-check
```

---

## 📊 성능 최적화 팁

### Ollama 성능 향상
1. **GPU 사용 (NVIDIA)**:
```bash
# CUDA 설치 후 Ollama 자동 인식
ollama list
```

2. **더 작은 모델 사용 (빠른 응답)**:
```bash
ollama pull gemma:7b
```

3. **모델 로드 시간 단축**:
```bash
# 모델 미리 로드
ollama run llama3.1:8b ""
```

---

## 🚀 프로덕션 배포

### Vercel에 배포 (Frontend)

1. **GitHub에 푸시**:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/gm-bot.git
git push -u origin main
```

2. **Vercel 연동**:
   - [Vercel](https://vercel.com) 접속
   - "Import Project" 클릭
   - GitHub 저장소 선택
   - 환경 변수 설정 (`.env.local` 내용)
   - 배포!

3. **Ollama 서버 별도 호스팅 필요**:
   - AWS EC2 / GCP Compute Engine / Azure VM
   - Docker 컨테이너로 배포 권장
   - 공개 IP 또는 도메인 연결
   - `.env.local`의 `OLLAMA_HOST` 업데이트

### Firebase 프로덕션 설정

1. **Firestore Rules 강화**:
   - 테스트 모드 → 프로덕션 모드
   - 제공된 `firestore.rules` 사용

2. **Security Rules 검증**:
```bash
# Firebase CLI 설치
npm install -g firebase-tools

# 로그인
firebase login

# Rules 배포
firebase deploy --only firestore:rules
firebase deploy --only storage:rules
```

---

## 📚 추가 자료

- [Next.js 공식 문서](https://nextjs.org/docs)
- [Firebase 공식 문서](https://firebase.google.com/docs)
- [Ollama 공식 문서](https://ollama.ai/docs)
- [Llama 3.1 모델 가이드](https://ollama.ai/library/llama3.1)

---

## 🎊 완료!

모든 설정이 완료되면 http://localhost:3000에서 GM Bot을 사용할 수 있습니다!

문제가 발생하면:
1. Ollama 서버 실행 확인
2. Firebase 설정 확인
3. 환경 변수 확인
4. 콘솔 로그 확인

**즐거운 코딩 되세요! 🚀**

