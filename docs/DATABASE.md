# GM Bot - 데이터베이스 설계

## 📋 목차
1. [Firebase 구조 개요](#firebase-구조-개요)
2. [Firestore 스키마](#firestore-스키마)
3. [데이터 모델](#데이터-모델)
4. [인덱스 설계](#인덱스-설계)
5. [보안 규칙](#보안-규칙)
6. [데이터 흐름](#데이터-흐름)

---

## Firebase 구조 개요

```
GM Bot Firebase Project
├── Authentication
│   ├── Email/Password Provider
│   └── Google Provider
│
├── Firestore Database
│   ├── users/
│   ├── conversations/
│   └── systemSettings/
│
└── Storage
    └── avatars/
```

---

## Firestore 스키마

### 1. Users Collection

**경로**: `/users/{userId}`

```typescript
interface User {
  // 기본 정보
  uid: string;                    // Firebase Auth UID (문서 ID와 동일)
  email: string;
  displayName: string | null;
  photoURL: string | null;
  
  // 메타데이터
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastLoginAt: Timestamp;
  
  // 설정
  preferences: {
    theme: 'light' | 'dark' | 'system';
    language: 'ko' | 'en';
    defaultModel: string;           // "gm-1.0"
    defaultSettings: ModelSettings;
  };
  
  // 통계
  stats: {
    totalConversations: number;
    totalMessages: number;
    tokensUsed: number;             // 추후 사용량 추적
  };
  
  // 프로필
  profile: {
    bio: string | null;
    location: string | null;
  };
}
```

**예시 문서:**
```json
{
  "uid": "abc123def456",
  "email": "user@example.com",
  "displayName": "김개발",
  "photoURL": "https://storage.googleapis.com/...",
  "createdAt": "2025-11-18T10:00:00Z",
  "updatedAt": "2025-11-18T15:30:00Z",
  "lastLoginAt": "2025-11-18T15:30:00Z",
  "preferences": {
    "theme": "dark",
    "language": "ko",
    "defaultModel": "gm-1.0",
    "defaultSettings": {
      "temperature": 0.7,
      "maxTokens": 2000,
      "topP": 0.9,
      "systemPrompt": "당신은 친절한 AI 어시스턴트입니다."
    }
  },
  "stats": {
    "totalConversations": 15,
    "totalMessages": 234,
    "tokensUsed": 45000
  },
  "profile": {
    "bio": "AI 개발에 관심이 많습니다.",
    "location": "Seoul, Korea"
  }
}
```

### 2. Conversations Collection

**경로**: `/conversations/{conversationId}`

```typescript
interface Conversation {
  // 식별자
  id: string;                     // 문서 ID
  userId: string;                 // 소유자 UID
  
  // 메타데이터
  title: string;                  // 대화 제목 (자동 생성 또는 수동)
  createdAt: Timestamp;
  updatedAt: Timestamp;
  
  // 설정
  model: string;                  // "gm-1.0"
  settings: ModelSettings;
  
  // 상태
  isPinned: boolean;
  isArchived: boolean;
  messageCount: number;
  lastMessagePreview: string;     // 마지막 메시지 미리보기 (100자)
  
  // 태그 (추후)
  tags: string[];
}
```

**예시 문서:**
```json
{
  "id": "conv_1234567890",
  "userId": "abc123def456",
  "title": "React 훅 사용법",
  "createdAt": "2025-11-18T10:00:00Z",
  "updatedAt": "2025-11-18T10:15:00Z",
  "model": "gm-1.0",
  "settings": {
    "temperature": 0.7,
    "maxTokens": 2000,
    "topP": 0.9,
    "systemPrompt": "당신은 친절한 AI 어시스턴트입니다."
  },
  "isPinned": false,
  "isArchived": false,
  "messageCount": 8,
  "lastMessagePreview": "useState와 useEffect를 함께 사용할 때는...",
  "tags": ["react", "javascript", "programming"]
}
```

### 3. Messages Subcollection

**경로**: `/conversations/{conversationId}/messages/{messageId}`

```typescript
interface Message {
  // 식별자
  id: string;                     // 문서 ID
  conversationId: string;
  
  // 내용
  role: 'user' | 'assistant' | 'system';
  content: string;
  
  // 메타데이터
  timestamp: Timestamp;
  model: string;                  // 응답 생성에 사용된 모델
  
  // AI 메타데이터 (assistant 메시지만)
  metadata?: {
    tokenCount: number;
    generationTime: number;       // ms
    temperature: number;
    finishReason: 'stop' | 'length' | 'error';
  };
  
  // 사용자 피드백 (추후)
  feedback?: {
    rating: 'positive' | 'negative' | null;
    comment: string | null;
  };
  
  // 편집 이력 (추후)
  editHistory?: {
    editedAt: Timestamp;
    previousContent: string;
  }[];
}
```

**예시 문서 (사용자 메시지):**
```json
{
  "id": "msg_user_001",
  "conversationId": "conv_1234567890",
  "role": "user",
  "content": "React에서 useState 훅이 뭔가요?",
  "timestamp": "2025-11-18T10:00:00Z",
  "model": "gm-1.0"
}
```

**예시 문서 (AI 메시지):**
```json
{
  "id": "msg_ai_001",
  "conversationId": "conv_1234567890",
  "role": "assistant",
  "content": "useState는 React의 가장 기본적인 훅입니다...",
  "timestamp": "2025-11-18T10:00:03Z",
  "model": "gm-1.0",
  "metadata": {
    "tokenCount": 523,
    "generationTime": 2850,
    "temperature": 0.7,
    "finishReason": "stop"
  },
  "feedback": null
}
```

### 4. System Settings (관리자용)

**경로**: `/systemSettings/config`

```typescript
interface SystemSettings {
  // 모델 설정
  availableModels: {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
    version: string;
  }[];
  
  // 제한 설정
  limits: {
    maxConversationsPerUser: number;
    maxMessagesPerConversation: number;
    maxMessageLength: number;
    rateLimiting: {
      requestsPerMinute: number;
      requestsPerHour: number;
    };
  };
  
  // 기능 플래그
  features: {
    voiceInput: boolean;
    imageUpload: boolean;
    conversationSharing: boolean;
    apiAccess: boolean;
  };
  
  // 공지사항
  announcements: {
    id: string;
    title: string;
    content: string;
    type: 'info' | 'warning' | 'update';
    startDate: Timestamp;
    endDate: Timestamp;
    isActive: boolean;
  }[];
}
```

---

## 데이터 모델

### ERD (Entity Relationship Diagram)

```
┌─────────────────────┐
│       Users         │
│                     │
│  PK: uid            │
│      email          │
│      displayName    │
│      preferences    │
│      stats          │
└──────────┬──────────┘
           │
           │ 1:N
           │
           ▼
┌─────────────────────┐
│   Conversations     │
│                     │
│  PK: id             │
│  FK: userId         │
│      title          │
│      settings       │
│      isPinned       │
│      messageCount   │
└──────────┬──────────┘
           │
           │ 1:N
           │
           ▼
┌─────────────────────┐
│     Messages        │
│                     │
│  PK: id             │
│  FK: conversationId │
│      role           │
│      content        │
│      timestamp      │
│      metadata       │
└─────────────────────┘
```

### 관계 설명

1. **User → Conversations (1:N)**
  - 한 사용자는 여러 대화를 가질 수 있음
  - 각 대화는 하나의 사용자에게만 속함

2. **Conversation → Messages (1:N)**
  - 한 대화는 여러 메시지를 포함
  - 각 메시지는 하나의 대화에만 속함

---

## 인덱스 설계

### 복합 인덱스

#### 1. Conversations Collection
```javascript
// conversations
// - userId (ascending) + updatedAt (descending)
// 목적: 사용자의 최신 대화 목록 조회
db.conversations.createIndex(
  { userId: 1, updatedAt: -1 }
)

// - userId (ascending) + isPinned (descending) + updatedAt (descending)
// 목적: 핀 고정된 대화를 우선 표시
db.conversations.createIndex(
  { userId: 1, isPinned: -1, updatedAt: -1 }
)

// - userId (ascending) + isArchived (ascending) + updatedAt (descending)
// 목적: 보관된 대화 필터링
db.conversations.createIndex(
  { userId: 1, isArchived: 1, updatedAt: -1 }
)
```

#### 2. Messages Subcollection
```javascript
// messages
// - conversationId (ascending) + timestamp (ascending)
// 목적: 시간순으로 메시지 조회
db.messages.createIndex(
  { conversationId: 1, timestamp: 1 }
)

// - conversationId (ascending) + role (ascending) + timestamp (descending)
// 목적: 역할별 메시지 필터링
db.messages.createIndex(
  { conversationId: 1, role: 1, timestamp: -1 }
)
```

### 단일 인덱스

```javascript
// users
db.users.createIndex({ email: 1 })
db.users.createIndex({ createdAt: 1 })

// conversations
db.conversations.createIndex({ createdAt: 1 })
db.conversations.createIndex({ title: "text" })  // 텍스트 검색용

// messages
db.messages.createIndex({ timestamp: 1 })
```

---

## 보안 규칙

### Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ===== Helper Functions =====
    
    // 인증 확인
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // 사용자 소유권 확인
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    // 문서 소유자 확인
    function isDocumentOwner() {
      return isAuthenticated() && 
             request.auth.uid == resource.data.userId;
    }
    
    // 데이터 유효성 검증
    function isValidUser() {
      let data = request.resource.data;
      return data.uid == request.auth.uid &&
             data.email == request.auth.token.email &&
             data.keys().hasAll(['uid', 'email', 'createdAt', 'updatedAt']);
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
    
    // ===== Collection Rules =====
    
    // Users collection
    match /users/{userId} {
      // 읽기: 본인만 가능
      allow read: if isOwner(userId);
      
      // 생성: 본인 문서만 생성 가능, 유효성 검증
      allow create: if isOwner(userId) && isValidUser();
      
      // 수정: 본인만 가능, uid/email 변경 불가
      allow update: if isOwner(userId) && 
                      request.resource.data.uid == resource.data.uid &&
                      request.resource.data.email == resource.data.email;
      
      // 삭제: 본인만 가능
      allow delete: if isOwner(userId);
    }
    
    // Conversations collection
    match /conversations/{conversationId} {
      // 읽기: 소유자만 가능
      allow read: if isDocumentOwner();
      
      // 생성: 인증된 사용자, 유효성 검증
      allow create: if isAuthenticated() && 
                      isValidConversation();
      
      // 수정: 소유자만, userId 변경 불가
      allow update: if isDocumentOwner() &&
                      request.resource.data.userId == resource.data.userId;
      
      // 삭제: 소유자만
      allow delete: if isDocumentOwner();
      
      // Messages subcollection
      match /messages/{messageId} {
        // 대화 소유자 가져오기
        function getConversation() {
          return get(/databases/$(database)/documents/conversations/$(conversationId)).data;
        }
        
        // 대화 소유자 확인
        function isConversationOwner() {
          return isAuthenticated() && 
                 getConversation().userId == request.auth.uid;
        }
        
        // 읽기: 대화 소유자만
        allow read: if isConversationOwner();
        
        // 생성: 대화 소유자만, 유효성 검증
        allow create: if isConversationOwner() && 
                        isValidMessage();
        
        // 수정: 대화 소유자만, 메타데이터만 수정 가능
        allow update: if isConversationOwner() &&
                        request.resource.data.content == resource.data.content &&
                        request.resource.data.role == resource.data.role;
        
        // 삭제: 대화 소유자만
        allow delete: if isConversationOwner();
      }
    }
    
    // System settings (관리자 전용)
    match /systemSettings/{document=**} {
      allow read: if isAuthenticated();
      allow write: if false;  // API를 통해서만 수정
    }
  }
}
```

### Storage Security Rules

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Avatars
    match /avatars/{userId}/{fileName} {
      // 읽기: 모두 가능 (공개 프로필)
      allow read: if true;
      
      // 쓰기: 본인만 가능, 이미지 파일만, 5MB 제한
      allow write: if request.auth != null &&
                     request.auth.uid == userId &&
                     request.resource.contentType.matches('image/.*') &&
                     request.resource.size < 5 * 1024 * 1024;
      
      // 삭제: 본인만 가능
      allow delete: if request.auth != null &&
                      request.auth.uid == userId;
    }
  }
}
```

---

## 데이터 흐름

### 1. 신규 대화 생성

```
Client                          Firestore
──────────────────────────────────────────────────

1. createConversation()
   ├─> Generate ID (nanoid)
   │   conversationId = "conv_abc123"
   │
   └─> Create document ───────────> /conversations/conv_abc123
       {                             {
         userId: "user_123",           userId: "user_123",
         title: "New Chat",            title: "New Chat",
         createdAt: now(),             createdAt: Timestamp,
         updatedAt: now(),             updatedAt: Timestamp,
         model: "gm-1.0",              model: "gm-1.0",
         settings: {...},              settings: {...},
         isPinned: false,              isPinned: false,
         isArchived: false,            isArchived: false,
         messageCount: 0               messageCount: 0
       }                             }

2. Update user stats ───────────> /users/user_123
   {
     "stats.totalConversations": increment(1)
   }
```

### 2. 메시지 저장

```
Client                          Firestore
──────────────────────────────────────────────────

1. Save user message ──────────> /conversations/conv_abc123/messages/msg_user_001
   {                              {
     role: "user",                  role: "user",
     content: "...",                content: "...",
     timestamp: now()               timestamp: Timestamp
   }                              }

2. Save AI response ───────────> /conversations/conv_abc123/messages/msg_ai_001
   {                              {
     role: "assistant",             role: "assistant",
     content: "...",                content: "...",
     timestamp: now(),              timestamp: Timestamp,
     metadata: {...}                metadata: {...}
   }                              }

3. Update conversation ────────> /conversations/conv_abc123
   {
     updatedAt: now(),
     messageCount: increment(2),
     lastMessagePreview: "..."
   }

4. Update user stats ──────────> /users/user_123
   {
     "stats.totalMessages": increment(2),
     "stats.tokensUsed": increment(523)
   }
```

### 3. 대화 목록 조회

```
Client                                    Firestore
─────────────────────────────────────────────────────────

1. Query conversations
   ├─> Where: userId == currentUser.uid
   ├─> OrderBy: updatedAt DESC
   └─> Limit: 50
                                 Query ──────────> /conversations
                                                    WHERE userId = "user_123"
                                                    ORDER BY updatedAt DESC
                                                    LIMIT 50
                                 
                                 Result <──────────┤
                                 [
                                   { id: "conv_1", ... },
                                   { id: "conv_2", ... },
                                   ...
                                 ]

2. (Optional) Real-time listener
   onSnapshot(query) ─────────────────────────────> Subscribe
   
   When data changes ←────────────────────────────┤ Update
```

---

## 데이터 마이그레이션 & 백업

### 백업 전략

```typescript
// 자동 백업 (Cloud Functions)
export const dailyBackup = functions.pubsub
  .schedule('0 2 * * *')  // 매일 02:00
  .onRun(async (context) => {
    const firestore = admin.firestore();
    const bucket = admin.storage().bucket();
    
    // Export to Cloud Storage
    const backupName = `backup-${new Date().toISOString()}`;
    await firestore.exportDocuments({
      outputUriPrefix: `gs://${bucket.name}/backups/${backupName}`,
      collectionIds: ['users', 'conversations']
    });
  });
```

### 데이터 정리

```typescript
// 오래된 대화 자동 아카이브
export const archiveOldConversations = functions.pubsub
  .schedule('0 3 * * 0')  // 매주 일요일 03:00
  .onRun(async (context) => {
    const firestore = admin.firestore();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const oldConversations = await firestore
      .collection('conversations')
      .where('updatedAt', '<', sixMonthsAgo)
      .where('isArchived', '==', false)
      .get();
    
    const batch = firestore.batch();
    oldConversations.forEach(doc => {
      batch.update(doc.ref, { isArchived: true });
    });
    
    await batch.commit();
  });
```

---

## 쿼리 예시

### TypeScript 쿼리 헬퍼

```typescript
// lib/firestore-helpers.ts
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';

// 사용자의 대화 목록 조회
export async function getConversations(userId: string, limitCount = 50) {
  const q = query(
    collection(db, 'conversations'),
    where('userId', '==', userId),
    where('isArchived', '==', false),
    orderBy('isPinned', 'desc'),
    orderBy('updatedAt', 'desc'),
    limit(limitCount)
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Conversation[];
}

// 특정 대화의 메시지 조회
export async function getMessages(conversationId: string) {
  const q = query(
    collection(db, `conversations/${conversationId}/messages`),
    orderBy('timestamp', 'asc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Message[];
}

// 새 대화 생성
export async function createConversation(
  userId: string,
  settings: ModelSettings
): Promise<string> {
  const docRef = await addDoc(collection(db, 'conversations'), {
    userId,
    title: 'New Chat',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    model: 'gm-1.0',
    settings,
    isPinned: false,
    isArchived: false,
    messageCount: 0,
    lastMessagePreview: '',
    tags: []
  });
  
  return docRef.id;
}

// 메시지 추가
export async function addMessage(
  conversationId: string,
  message: Omit<Message, 'id'>
): Promise<string> {
  const docRef = await addDoc(
    collection(db, `conversations/${conversationId}/messages`),
    {
      ...message,
      timestamp: Timestamp.now()
    }
  );
  
  // 대화 메타데이터 업데이트
  await updateDoc(doc(db, 'conversations', conversationId), {
    updatedAt: Timestamp.now(),
    messageCount: increment(1),
    lastMessagePreview: message.content.substring(0, 100)
  });
  
  return docRef.id;
}
```

---

**Version**: 1.0.0  
**Last Updated**: 2025-11-18

