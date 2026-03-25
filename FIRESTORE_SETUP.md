# 🔥 Firestore Rules 설정 가이드

## 문제: Permission Denied 오류

```
PERMISSION_DENIED: Missing or insufficient permissions
```

## 해결 방법 (2가지 옵션)

---

## 옵션 1: 개발 모드 Rules (빠른 해결) ⚡

**개발 중에만 사용! 프로덕션에서는 사용 금지!**

### 1. Firebase Console 접속
https://console.firebase.google.com/

### 2. Firestore Rules 변경
1. Firestore Database 선택
2. **Rules** 탭 클릭
3. 아래 코드로 교체:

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

4. **게시** 클릭

### 3. 즉시 테스트 가능 ✅

---

## 옵션 2: 프로덕션 Rules (권장) 🔒

**보안이 강화된 규칙 (권장)**

### 1. Firebase Console 접속

### 2. Firestore Rules 설정

프로젝트의 `firestore.rules` 파일 내용을 복사하여 붙여넣기:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper Functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    function isDocumentOwner() {
      return isAuthenticated() && 
             request.auth.uid == resource.data.userId;
    }
    
    function isCreatingOwnDocument() {
      return isAuthenticated() && 
             request.auth.uid == request.resource.data.userId;
    }
    
    function isValidConversation() {
      let data = request.resource.data;
      return data.userId == request.auth.uid &&
             data.title is string &&
             data.title.size() <= 200 &&
             data.messageCount >= 0;
    }
    
    function isValidMessage() {
      let data = request.resource.data;
      return data.role in ['user', 'assistant', 'system'] &&
             data.content is string &&
             data.content.size() <= 10000;
    }
    
    // Users collection
    match /users/{userId} {
      allow read: if isOwner(userId);
      allow create: if isOwner(userId);
      allow update: if isOwner(userId) && 
                      request.resource.data.uid == resource.data.uid &&
                      request.resource.data.email == resource.data.email;
      allow delete: if isOwner(userId);
    }
    
    // Conversations collection
    match /conversations/{conversationId} {
      allow read: if isAuthenticated() && 
                    (resource.data.userId == request.auth.uid);
      
      allow create: if isAuthenticated() && 
                      request.resource.data.userId == request.auth.uid &&
                      isValidConversation();
      
      allow update: if isAuthenticated() &&
                      resource.data.userId == request.auth.uid &&
                      request.resource.data.userId == resource.data.userId;
      
      allow delete: if isAuthenticated() &&
                      resource.data.userId == request.auth.uid;
      
      // Messages subcollection
      match /messages/{messageId} {
        function getConversation() {
          return get(/databases/$(database)/documents/conversations/$(conversationId)).data;
        }
        
        function isConversationOwner() {
          return isAuthenticated() && 
                 getConversation().userId == request.auth.uid;
        }
        
        allow read: if isConversationOwner();
        allow create: if isConversationOwner() && isValidMessage();
        allow update: if isConversationOwner();
        allow delete: if isConversationOwner();
      }
    }
    
    // System settings
    match /systemSettings/{document=**} {
      allow read: if isAuthenticated();
      allow write: if false;
    }
  }
}
```

### 3. 게시 클릭

---

## 빠른 체크리스트

### Firebase Console에서 확인:

- [ ] **Authentication 활성화됨**
  - Build > Authentication
  - 이메일/비밀번호 ✅
  - Google ✅

- [ ] **Firestore 생성됨**
  - Build > Firestore Database
  - 데이터베이스가 존재함

- [ ] **Rules 배포됨**
  - Firestore > Rules 탭
  - 위의 규칙 중 하나가 설정됨
  - "게시" 완료

---

## Rules 테스트

Firebase Console > Firestore Database > Rules > **시뮬레이터**:

### 테스트 1: 대화 읽기
```javascript
// Location: /conversations/test123
// Authenticated: yes
// Auth UID: user123

// Document data
{
  userId: "user123",
  title: "Test"
}

// Should: allow read
```

### 테스트 2: 대화 생성
```javascript
// Location: /conversations/new123
// Authenticated: yes
// Auth UID: user123

// New document data
{
  userId: "user123",
  title: "New Chat",
  messageCount: 0
}

// Should: allow create
```

---

## 현재 에러 해결

### 개발 중이라면:
→ **옵션 1 (개발 모드)** 사용 추천

### 프로덕션 준비 중이라면:
→ **옵션 2 (프로덕션)** 사용

---

## 여전히 에러가 나는 경우

### 1. Rules 배포 확인
Firebase Console > Firestore > Rules > 최근 배포 시간 확인

### 2. 브라우저 새로고침
- Ctrl + Shift + R (하드 리프레시)
- 또는 Incognito 모드

### 3. 사용자 재로그인
- 로그아웃 → 다시 로그인
- 새 토큰 발급

### 4. 개발 서버 재시작
```bash
# 터미널에서
Ctrl + C
npm run dev
```

---

## 개발 완료 후

**배포 전 반드시**:
1. 개발 모드 Rules → 프로덕션 Rules로 변경
2. Rules 테스트 실행
3. 보안 검토

---

**이제 대화 생성이 정상 작동할 것입니다!** ✅

