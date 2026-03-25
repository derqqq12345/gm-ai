# 🔧 Firebase 인증 오류 해결 방법

## 문제: 로그인/회원가입 시 CORS 에러

### 1단계: 환경 변수 설정 확인

**`.env.local` 파일이 있는지 확인:**
```bash
# 프로젝트 루트에 .env.local 파일이 있어야 합니다
```

**만약 없다면 생성:**
```bash
# .env.local 파일 생성
# 아래 내용을 복사하여 실제 값으로 변경
```

```env
# Firebase Web 설정 (Firebase Console에서 복사)
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123

# Firebase Admin (Service Account JSON에서 복사)
FIREBASE_ADMIN_PROJECT_ID=your-project-id
FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...실제키...=\n-----END PRIVATE KEY-----\n"

# Ollama
OLLAMA_HOST=http://localhost:11434

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2단계: Firebase Console 설정

#### A. Firebase 프로젝트 생성 (아직 안했다면)
1. https://console.firebase.google.com/ 접속
2. "프로젝트 추가" 클릭
3. 프로젝트 이름: "gm-bot" (원하는 이름)
4. Google Analytics 비활성화 (선택)

#### B. Authentication 설정
1. Firebase Console > Build > Authentication
2. "시작하기" 클릭
3. **Sign-in method** 탭에서 활성화:
   - ✅ **이메일/비밀번호**: 사용 설정
   - ✅ **Google**: 사용 설정 (프로젝트 지원 이메일 입력)

#### C. 승인된 도메인 확인
1. Authentication > Settings > Authorized domains
2. 다음 도메인들이 있는지 확인:
   - ✅ `localhost`
   - ✅ `your-project-id.firebaseapp.com`

#### D. 웹 앱 추가
1. Firebase Console > Project Overview (⚙️ 옆)
2. "앱 추가" > 웹 (</>) 선택
3. 앱 닉네임: "GM Bot Web"
4. Firebase Hosting 설정 체크 안함
5. **SDK 설정 및 구성** 화면에서 `firebaseConfig` 복사
6. → `.env.local` 파일에 붙여넣기

#### E. Firestore Database 생성
1. Firebase Console > Build > Firestore Database
2. "데이터베이스 만들기" 클릭
3. 위치: `asia-northeast3 (Seoul)` 권장
4. **시작 모드**: "테스트 모드"로 시작 (임시)
5. "사용 설정" 클릭

#### F. Security Rules 설정
1. Firestore > Rules 탭
2. 프로젝트의 `firestore.rules` 파일 내용 복사
3. Firebase Console에 붙여넣기
4. "게시" 클릭

### 3단계: Service Account 설정 (Admin SDK용)

1. Firebase Console > Project Settings (⚙️)
2. **Service accounts** 탭
3. "새 비공개 키 생성" 클릭
4. JSON 파일 다운로드
5. JSON 파일 열기:
```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com",
  ...
}
```
6. → `.env.local`에 복사:
```env
FIREBASE_ADMIN_PROJECT_ID=위의 project_id
FIREBASE_ADMIN_CLIENT_EMAIL=위의 client_email
FIREBASE_ADMIN_PRIVATE_KEY="위의 private_key (따옴표 필수!)"
```

### 4단계: 개발 서버 재시작

```bash
# 개발 서버 중단 (Ctrl+C)
# 재시작
npm run dev
```

### 5단계: 브라우저 캐시 삭제

```
Chrome: Ctrl + Shift + Delete
- 쿠키 및 사이트 데이터
- 캐시된 이미지 및 파일
→ 데이터 삭제
```

### 6단계: 테스트

1. http://localhost:3000 접속
2. "시작하기" 클릭
3. 회원가입 시도:
   - 이메일: test@example.com
   - 비밀번호: test1234
   - 이름: 테스트

**성공 시**: 자동으로 채팅 페이지로 이동 ✅

---

## 여전히 에러가 나는 경우

### 에러 1: "Firebase configuration is missing"
→ `.env.local` 파일이 프로젝트 루트에 있는지 확인
→ 환경 변수 이름이 `NEXT_PUBLIC_`로 시작하는지 확인

### 에러 2: "auth/invalid-api-key"
→ `NEXT_PUBLIC_FIREBASE_API_KEY`가 올바른지 확인
→ Firebase Console에서 다시 복사

### 에러 3: "auth/unauthorized-domain"
→ Firebase Console > Authentication > Settings > Authorized domains
→ `localhost` 추가

### 에러 4: "Missing or insufficient permissions"
→ Firestore Rules가 배포되었는지 확인
→ 임시로 테스트 모드 사용:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 에러 5: "CORS policy error"
→ Google OAuth가 활성화되었는지 확인
→ 브라우저 캐시 삭제
→ Incognito/Private 모드에서 테스트

---

## 확인 체크리스트

- [ ] `.env.local` 파일이 프로젝트 루트에 있음
- [ ] Firebase 프로젝트가 생성됨
- [ ] Authentication이 활성화됨 (이메일/비밀번호, Google)
- [ ] Firestore Database가 생성됨
- [ ] 웹 앱이 추가됨 (firebaseConfig 복사함)
- [ ] Service Account JSON을 다운로드함
- [ ] `.env.local`에 모든 값이 입력됨
- [ ] 개발 서버를 재시작함
- [ ] 브라우저 캐시를 삭제함

---

## 빠른 테스트

개발자 콘솔에서 Firebase 설정 확인:
```javascript
// 브라우저 콘솔 (F12)에서 실행
console.log('Firebase Config:', {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
})
```

**출력이 `undefined`면**: 환경 변수가 설정되지 않음 → `.env.local` 확인

---

**문제가 해결되지 않으면 Firebase Console의 설정 스크린샷과 함께 질문해주세요!**

