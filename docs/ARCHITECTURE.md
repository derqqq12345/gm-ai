# GM Bot - 시스템 아키텍처

## 📋 목차
1. [전체 시스템 구조](#전체-시스템-구조)
2. [컴포넌트 아키텍처](#컴포넌트-아키텍처)
3. [데이터 흐름](#데이터-흐름)
4. [상태 관리](#상태-관리)
5. [API 통신](#api-통신)
6. [보안 아키텍처](#보안-아키텍처)

---

## 전체 시스템 구조

### High-Level Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Browser    │  │    Mobile    │  │   Tablet     │         │
│  │   (Desktop)  │  │              │  │              │         │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘         │
│         │                  │                  │                 │
│         └──────────────────┴──────────────────┘                 │
│                            │                                    │
└────────────────────────────┼────────────────────────────────────┘
                             │
                    HTTPS / WebSocket
                             │
┌────────────────────────────┼────────────────────────────────────┐
│                    Application Layer                            │
│                     (Vercel / Next.js)                          │
│  ┌─────────────────────────────────────────────────────┐       │
│  │              Frontend (React)                        │       │
│  │  • UI Components (shadcn/ui)                         │       │
│  │  • State Management (Zustand)                        │       │
│  │  • Routing (Next.js App Router)                      │       │
│  └───────────────────────┬─────────────────────────────┘       │
│                          │                                      │
│  ┌───────────────────────┴─────────────────────────────┐       │
│  │              Backend (API Routes)                    │       │
│  │  • Authentication Middleware                         │       │
│  │  • Business Logic                                    │       │
│  │  • Request Validation                                │       │
│  └───────┬──────────────────────────┬───────────────────┘       │
└──────────┼──────────────────────────┼─────────────────────────┘
           │                          │
           │                          │
┌──────────┼──────────────┐  ┌────────┼──────────────────────────┐
│   Database Layer        │  │      AI Layer                     │
│   (Firebase)            │  │   (Ollama Server)                 │
│  ┌─────────────────┐    │  │  ┌──────────────────────────┐    │
│  │   Firestore     │    │  │  │   Llama 3.1 8B Model     │    │
│  │   - Users       │    │  │  │   - Text Generation      │    │
│  │   - Convos      │    │  │  │   - Streaming Support    │    │
│  │   - Messages    │    │  │  │   - Custom Parameters    │    │
│  └─────────────────┘    │  │  └──────────────────────────┘    │
│  ┌─────────────────┐    │  │                                   │
│  │   Auth          │    │  │  Runtime: Docker Container        │
│  │   - Email/Pass  │    │  │  Location: Cloud VM / Local       │
│  │   - OAuth       │    │  │                                   │
│  └─────────────────┘    │  │                                   │
│  ┌─────────────────┐    │  │                                   │
│  │   Storage       │    │  │                                   │
│  │   - Avatars     │    │  │                                   │
│  └─────────────────┘    │  │                                   │
└─────────────────────────┘  └───────────────────────────────────┘
```

---

## 컴포넌트 아키텍처

### Frontend 구조

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # 루트 레이아웃
│   ├── page.tsx                  # 홈페이지 (랜딩)
│   ├── (auth)/                   # 인증 그룹
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   └── layout.tsx            # 인증 레이아웃
│   ├── (dashboard)/              # 대시보드 그룹 (인증 필요)
│   │   ├── chat/
│   │   │   ├── page.tsx          # 채팅 메인
│   │   │   └── [id]/
│   │   │       └── page.tsx      # 특정 대화
│   │   ├── settings/
│   │   │   └── page.tsx
│   │   └── layout.tsx            # 대시보드 레이아웃
│   └── api/                      # API Routes
│       ├── auth/
│       ├── chat/
│       ├── conversations/
│       └── user/
│
├── components/                   # 컴포넌트
│   ├── chat/                     # 채팅 관련
│   │   ├── ChatInterface.tsx
│   │   ├── MessageList.tsx
│   │   ├── MessageItem.tsx
│   │   ├── MessageInput.tsx
│   │   ├── StreamingIndicator.tsx
│   │   └── CodeBlock.tsx
│   ├── sidebar/                  # 사이드바
│   │   ├── Sidebar.tsx
│   │   ├── ConversationList.tsx
│   │   ├── ConversationItem.tsx
│   │   └── SearchBar.tsx
│   ├── settings/                 # 설정
│   │   ├── SettingsPanel.tsx
│   │   ├── ModelSelector.tsx
│   │   ├── ParameterSlider.tsx
│   │   └── PromptEditor.tsx
│   ├── auth/                     # 인증
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   └── SocialLogin.tsx
│   ├── ui/                       # shadcn/ui 컴포넌트
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── dialog.tsx
│   │   └── ...
│   └── layout/                   # 레이아웃
│       ├── Header.tsx
│       ├── Footer.tsx
│       └── ThemeProvider.tsx
│
├── lib/                          # 유틸리티
│   ├── firebase.ts               # Firebase 초기화
│   ├── firebase-admin.ts         # Firebase Admin SDK
│   ├── ollama.ts                 # Ollama 클라이언트
│   ├── utils.ts                  # 공통 유틸
│   └── hooks/                    # Custom Hooks
│       ├── useAuth.ts
│       ├── useChat.ts
│       ├── useConversations.ts
│       └── useStreaming.ts
│
├── stores/                       # Zustand 스토어
│   ├── authStore.ts
│   ├── chatStore.ts
│   ├── settingsStore.ts
│   └── uiStore.ts
│
├── types/                        # TypeScript 타입
│   ├── chat.ts
│   ├── user.ts
│   ├── api.ts
│   └── index.ts
│
└── config/                       # 설정
    ├── models.ts                 # AI 모델 설정
    ├── prompts.ts                # 프롬프트 템플릿
    └── constants.ts              # 상수
```

### 주요 컴포넌트 계층

```
App
└── RootLayout
    ├── ThemeProvider
    ├── AuthProvider
    └── ToastProvider
        └── Page
            ├── (Auth Pages)
            │   ├── LoginPage
            │   └── RegisterPage
            │
            └── (Dashboard)
                ├── DashboardLayout
                │   ├── Header
                │   ├── Sidebar
                │   │   ├── NewChatButton
                │   │   ├── SearchBar
                │   │   └── ConversationList
                │   │       └── ConversationItem[]
                │   ├── MainContent
                │   │   └── ChatInterface
                │   │       ├── MessageList
                │   │       │   └── MessageItem[]
                │   │       │       ├── UserMessage
                │   │       │       └── AssistantMessage
                │   │       │           ├── MarkdownContent
                │   │       │           └── CodeBlock
                │   │       ├── StreamingIndicator
                │   │       └── MessageInput
                │   └── SettingsPanel
                │       ├── ModelSelector
                │       ├── ParameterControls
                │       └── PromptEditor
                └── SettingsPage
```

---

## 데이터 흐름

### 1. 사용자 인증 플로우

```
User Action                 Frontend              Backend              Firebase
────────────────────────────────────────────────────────────────────────────────
1. 회원가입 클릭
   ├─> LoginForm.tsx
   │   └─> handleRegister()
   │       └─> Firebase Auth SDK
   │           └─> createUserWithEmailAndPassword() ──────────────> [Auth]
   │                                                                    │
2. 인증 성공                                                            │
   <──────────────────────────────────────────────────────────────────┘
   │                                                                    
   ├─> authStore.setUser()                                             
   │   └─> Save to Zustand                                             
   │                                                                    
   ├─> POST /api/user/create ────────────────────> API Route          
   │                                                   │               
   │                                                   └─> Firestore ───> [users]
   │                                                                    
3. 리다이렉트                                                           
   └─> router.push('/chat')
```

### 2. 메시지 전송 플로우 (스트리밍)

```
User Input                  Frontend                   Backend                  AI
────────────────────────────────────────────────────────────────────────────────────
1. 메시지 입력
   ├─> MessageInput.tsx
   │   └─> onSubmit()
   │       ├─> chatStore.addMessage()     # 사용자 메시지 추가
   │       │   └─> Update UI immediately
   │       │
   │       └─> POST /api/chat/stream ────────────> API Route
   │           {                                       │
   │             message: "...",                       │
   │             conversationId: "...",                │
   │             settings: {...}                       │
   │           }                                       │
   │                                                   │
2. 스트리밍 시작                                        │
   │                                                   ├─> Verify Auth
   │                                                   │
   │                                                   ├─> Load Conversation
   │                                                   │   from Firestore
   │                                                   │
   │                                                   └─> Ollama Client
   │                                                       └─> generate() ────> Llama 3.1
   │                                                           { stream: true }     │
3. 청크 수신                                                                        │
   <─────────────────────── SSE: "data: {...}\n\n" <──────────────────────────────┘
   │                                                   │
   ├─> useStreaming hook                              │
   │   ├─> chunk 1: "안"                              │
   │   ├─> chunk 2: "녕하"                            │
   │   └─> chunk 3: "세요"                            │
   │                                                   │
   ├─> chatStore.updateStreamingMessage()             │
   │   └─> Update UI in real-time                     │
   │                                                   │
4. 완료                                                │
   │                                                   │
   ├─> chatStore.finalizeMessage()                    │
   │   └─> Set isStreaming = false                    │
   │                                                   │
   └──────────────────────────────────────────────────┴─> Save to Firestore
                                                           - User message
                                                           - Assistant message
```

### 3. 대화 목록 로드 플로우

```
Page Load               Frontend                 Backend              Firebase
────────────────────────────────────────────────────────────────────────────────
1. 채팅 페이지 접속
   ├─> ChatPage.tsx
   │   └─> useEffect()
   │       └─> loadConversations()
   │           └─> GET /api/conversations ──────────> API Route
   │               + Authorization Header                │
   │                                                     │
2. 데이터 조회                                           │
   │                                                     ├─> Verify Auth
   │                                                     │
   │                                                     └─> Firestore
   │                                                         ├─> Query conversations
   │                                                         │   WHERE userId = uid
   │                                                         │   ORDER BY updatedAt DESC
   │                                                         │   LIMIT 50
   │                                                         │
   <─────────────────────────── JSON Response ─────────────┘
   {
     conversations: [...]
   }
   │
   ├─> chatStore.setConversations()
   │   └─> Update UI
   │
3. 실시간 동기화 (선택적)
   │
   └─> onSnapshot listener ───────────────────────────> Firestore
       └─> Real-time updates                               │
           whenever data changes ─────────────────────────┘
```

---

## 상태 관리

### Zustand 스토어 구조

#### 1. Auth Store
```typescript
// stores/authStore.ts
interface AuthStore {
  // State
  user: User | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  
  // Derived
  isAuthenticated: boolean;
}
```

#### 2. Chat Store
```typescript
// stores/chatStore.ts
interface ChatStore {
  // State
  conversations: Conversation[];
  currentConversationId: string | null;
  messages: Record<string, Message[]>;  // conversationId -> messages
  isStreaming: boolean;
  streamingMessageId: string | null;
  
  // Actions
  loadConversations: () => Promise<void>;
  createConversation: () => Promise<string>;
  deleteConversation: (id: string) => Promise<void>;
  setCurrentConversation: (id: string) => void;
  
  loadMessages: (conversationId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  addMessage: (message: Message) => void;
  updateStreamingMessage: (chunk: string) => void;
  finalizeMessage: () => void;
  
  // Derived
  currentMessages: Message[];
  currentConversation: Conversation | null;
}
```

#### 3. Settings Store
```typescript
// stores/settingsStore.ts
interface SettingsStore {
  // State
  theme: 'light' | 'dark' | 'system';
  modelSettings: ModelSettings;
  uiPreferences: {
    sidebarCollapsed: boolean;
    settingsPanelCollapsed: boolean;
    codeTheme: string;
  };
  
  // Actions
  setTheme: (theme: ThemeMode) => void;
  updateModelSettings: (settings: Partial<ModelSettings>) => void;
  toggleSidebar: () => void;
  toggleSettingsPanel: () => void;
  
  // Persistence
  loadFromLocalStorage: () => void;
  saveToLocalStorage: () => void;
}
```

#### 4. UI Store
```typescript
// stores/uiStore.ts
interface UIStore {
  // State
  isSidebarOpen: boolean;
  isSettingsPanelOpen: boolean;
  activeModal: string | null;
  toasts: Toast[];
  
  // Actions
  toggleSidebar: () => void;
  toggleSettingsPanel: () => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
  addToast: (toast: Toast) => void;
  removeToast: (id: string) => void;
}
```

### 데이터 흐름 다이어그램

```
┌──────────────────────────────────────────────────────────────┐
│                     React Components                          │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐             │
│  │ ChatPage   │  │ Sidebar    │  │ Settings   │             │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘             │
│        │                │                │                    │
│        └────────────────┴────────────────┘                    │
│                         │                                     │
└─────────────────────────┼─────────────────────────────────────┘
                          │ useStore hooks
                          │
┌─────────────────────────┼─────────────────────────────────────┐
│                  Zustand Stores                               │
│  ┌─────────────────────────────────────────────────────┐     │
│  │  authStore    chatStore    settingsStore   uiStore  │     │
│  └─────┬──────────────┬──────────────┬──────────┬──────┘     │
│        │              │              │          │            │
└────────┼──────────────┼──────────────┼──────────┼────────────┘
         │              │              │          │
         │              │              │          │
┌────────┼──────────────┼──────────────┼──────────┼────────────┐
│     Firebase       API Routes    LocalStorage  Window        │
│     (Remote)       (Server)      (Client)      (Client)      │
└───────────────────────────────────────────────────────────────┘
```

---

## API 통신

### HTTP Client 설정

```typescript
// lib/api-client.ts
import { auth } from './firebase';

class ApiClient {
  private baseURL = process.env.NEXT_PUBLIC_API_URL || '';
  
  private async getAuthToken(): Promise<string | null> {
    const user = auth.currentUser;
    if (!user) return null;
    return await user.getIdToken();
  }
  
  async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await this.getAuthToken();
    
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }
    
    return await response.json();
  }
  
  async streamRequest(
    endpoint: string,
    body: any,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    const token = await this.getAuthToken();
    
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
    
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    
    while (true) {
      const { done, value } = await reader!.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6));
          onChunk(data.content);
        }
      }
    }
  }
}

export const apiClient = new ApiClient();
```

---

## 보안 아키텍처

### 1. 인증 플로우

```
┌─────────────┐                                  ┌──────────────┐
│   Client    │                                  │   Firebase   │
│             │                                  │     Auth     │
└──────┬──────┘                                  └──────┬───────┘
       │                                                │
       │  1. Login Request                             │
       │  (email, password)                            │
       ├──────────────────────────────────────────────>│
       │                                                │
       │  2. Verify Credentials                        │
       │     & Generate ID Token                       │
       │<──────────────────────────────────────────────┤
       │  { idToken, refreshToken }                    │
       │                                                │
       │  3. Store Tokens                              │
       │  (Memory + HttpOnly Cookie)                   │
       │                                                │
       │  4. API Request with Token                    │
       │  Authorization: Bearer <idToken>              │
       ├──────────────────────────────────────────────>│
       │                                           ┌────┴────┐
       │  5. Verify Token                          │ Backend │
       │<──────────────────────────────────────────┤   API   │
       │  { userId, email }                        └─────────┘
```

### 2. API 보안 미들웨어

```typescript
// middleware/auth.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/firebase-admin';

export async function authMiddleware(request: NextRequest) {
  const token = request.headers.get('authorization')?.split('Bearer ')[1];
  
  if (!token) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }
  
  try {
    const decodedToken = await auth.verifyIdToken(token);
    
    // Add user info to request
    const requestWithUser = new NextRequest(request);
    requestWithUser.headers.set('x-user-id', decodedToken.uid);
    requestWithUser.headers.set('x-user-email', decodedToken.email!);
    
    return requestWithUser;
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Invalid token' },
      { status: 401 }
    );
  }
}
```

### 3. Firebase Security Rules

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    // Users collection
    match /users/{userId} {
      allow read: if isAuthenticated() && isOwner(userId);
      allow write: if isAuthenticated() && isOwner(userId);
    }
    
    // Conversations collection
    match /conversations/{conversationId} {
      allow read: if isAuthenticated() && 
                    resource.data.userId == request.auth.uid;
      allow create: if isAuthenticated() && 
                      request.resource.data.userId == request.auth.uid;
      allow update, delete: if isAuthenticated() && 
                              resource.data.userId == request.auth.uid;
    }
    
    // Messages subcollection
    match /conversations/{conversationId}/messages/{messageId} {
      allow read: if isAuthenticated() && 
                    get(/databases/$(database)/documents/conversations/$(conversationId)).data.userId == request.auth.uid;
      allow write: if isAuthenticated() && 
                     get(/databases/$(database)/documents/conversations/$(conversationId)).data.userId == request.auth.uid;
    }
  }
}
```

---

**Version**: 1.0.0  
**Last Updated**: 2025-11-18

