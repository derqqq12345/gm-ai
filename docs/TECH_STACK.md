# GM Bot - 기술 스택 상세

## 📋 목차
1. [전체 아키텍처](#전체-아키텍처)
2. [Frontend 스택](#frontend-스택)
3. [Backend 스택](#backend-스택)
4. [AI 인프라](#ai-인프라)
5. [Database & Storage](#database--storage)
6. [DevOps & Deployment](#devops--deployment)
7. [개발 도구](#개발-도구)

---

## 전체 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                        사용자 브라우저                         │
│                     (React/Next.js)                          │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    Vercel (Frontend Host)                    │
│                   Next.js API Routes                         │
└───────────┬────────────────────────────┬────────────────────┘
            │                            │
            ▼                            ▼
┌───────────────────────┐    ┌──────────────────────────────┐
│   Firebase            │    │   Ollama Server              │
│   - Auth              │    │   - Llama 3.1 8B             │
│   - Firestore         │    │   - Streaming API            │
│   - Storage           │    │   (로컬 또는 클라우드 서버)    │
└───────────────────────┘    └──────────────────────────────┘
```

---

## Frontend 스택

### 1. Next.js 14 (App Router)

**선택 이유:**
- ✅ 서버 컴포넌트로 성능 최적화
- ✅ API Routes로 백엔드 로직 통합
- ✅ 뛰어난 SEO 지원
- ✅ Vercel 무료 배포
- ✅ 타입스크립트 완벽 지원

**주요 기능 활용:**
```typescript
// app/layout.tsx - 루트 레이아웃
// app/page.tsx - 홈페이지
// app/chat/page.tsx - 채팅 화면
// app/api/chat/route.ts - API 엔드포인트
```

**설정:**
```json
{
  "experimental": {
    "serverActions": true
  }
}
```

### 2. TypeScript

**선택 이유:**
- ✅ 타입 안정성
- ✅ 코드 자동완성
- ✅ 리팩토링 안전성
- ✅ 개발 생산성 향상

**주요 타입 정의:**
```typescript
// types/chat.ts
export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  model: string;
  metadata?: MessageMetadata;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  isPinned: boolean;
  messageCount: number;
}

export interface ModelSettings {
  temperature: number;
  maxTokens: number;
  topP: number;
  systemPrompt: string;
}
```

### 3. Tailwind CSS

**선택 이유:**
- ✅ 유틸리티 퍼스트 접근
- ✅ 빠른 프로토타이핑
- ✅ 반응형 디자인 간편
- ✅ 다크모드 내장 지원

**커스텀 설정:**
```javascript
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#EEF2FF',
          500: '#6366F1',
          900: '#312E81',
        },
        secondary: {
          500: '#8B5CF6',
        }
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'typing': {
          '0%, 100%': { opacity: '0.2' },
          '50%': { opacity: '1' },
        }
      }
    }
  }
}
```

### 4. shadcn/ui

**선택 이유:**
- ✅ 고품질 컴포넌트
- ✅ 완전한 커스터마이징
- ✅ 접근성 기본 지원
- ✅ Radix UI 기반

**사용 컴포넌트:**
- Button, Input, Textarea
- Dialog, Dropdown Menu
- Toast (알림)
- Tooltip
- Scroll Area
- Separator
- Avatar

### 5. Zustand (상태 관리)

**선택 이유:**
- ✅ 간단한 API
- ✅ Redux보다 가벼움
- ✅ TypeScript 지원 우수
- ✅ 보일러플레이트 최소화

**스토어 구조:**
```typescript
// stores/chatStore.ts
interface ChatStore {
  // 상태
  conversations: Conversation[];
  currentConversationId: string | null;
  messages: Message[];
  isStreaming: boolean;
  
  // 액션
  setCurrentConversation: (id: string) => void;
  addMessage: (message: Message) => void;
  createConversation: () => void;
  deleteConversation: (id: string) => void;
  updateMessage: (id: string, content: string) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  conversations: [],
  currentConversationId: null,
  messages: [],
  isStreaming: false,
  
  // 액션 구현...
}));
```

```typescript
// stores/settingsStore.ts
interface SettingsStore {
  theme: 'light' | 'dark' | 'system';
  modelSettings: ModelSettings;
  
  setTheme: (theme: ThemeMode) => void;
  updateModelSettings: (settings: Partial<ModelSettings>) => void;
}
```

### 6. 추가 라이브러리

| 라이브러리 | 용도 | 버전 |
|-----------|------|------|
| `react-markdown` | 마크다운 렌더링 | ^9.0.0 |
| `react-syntax-highlighter` | 코드 하이라이팅 | ^15.5.0 |
| `date-fns` | 날짜 포맷팅 | ^3.0.0 |
| `react-hot-toast` | 토스트 알림 | ^2.4.1 |
| `framer-motion` | 애니메이션 | ^11.0.0 |
| `react-textarea-autosize` | 자동 높이 조절 | ^8.5.3 |
| `nanoid` | 고유 ID 생성 | ^5.0.0 |

---

## Backend 스택

### 1. Next.js API Routes

**구조:**
```
app/api/
├── auth/
│   ├── login/route.ts
│   ├── register/route.ts
│   └── logout/route.ts
├── chat/
│   ├── route.ts              # POST: 메시지 전송
│   └── stream/route.ts       # GET: 스트리밍 응답
├── conversations/
│   ├── route.ts              # GET, POST: 대화 목록, 생성
│   └── [id]/route.ts         # GET, PUT, DELETE: 대화 조회/수정/삭제
└── user/
    ├── profile/route.ts      # GET, PUT: 프로필 조회/수정
    └── settings/route.ts     # GET, PUT: 설정
```

### 2. API 구현 예시

**메시지 전송 API:**
```typescript
// app/api/chat/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/firebase-admin';
import { ollamaClient } from '@/lib/ollama';

export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const token = request.headers.get('authorization')?.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token!);
    const userId = decodedToken.uid;
    
    // 요청 파싱
    const { message, conversationId, settings } = await request.json();
    
    // Ollama 호출
    const response = await ollamaClient.generate({
      model: 'llama3.1:8b',
      prompt: message,
      options: {
        temperature: settings.temperature,
        num_predict: settings.maxTokens,
      }
    });
    
    // Firestore 저장
    await saveMessage(conversationId, {
      role: 'user',
      content: message,
      timestamp: new Date(),
    });
    
    await saveMessage(conversationId, {
      role: 'assistant',
      content: response.response,
      timestamp: new Date(),
    });
    
    return NextResponse.json({ 
      response: response.response 
    });
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
```

**스트리밍 API:**
```typescript
// app/api/chat/stream/route.ts
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder();
  
  const stream = new ReadableStream({
    async start(controller) {
      const ollama = new Ollama();
      const response = await ollama.generate({
        model: 'llama3.1:8b',
        prompt: message,
        stream: true,
      });
      
      for await (const chunk of response) {
        const text = encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`);
        controller.enqueue(text);
      }
      
      controller.close();
    }
  });
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    }
  });
}
```

---

## AI 인프라

### 1. Ollama

**설치 및 설정:**
```bash
# Windows 설치
# https://ollama.com/download

# 모델 다운로드
ollama pull llama3.1:8b

# 서버 실행 (기본 포트: 11434)
ollama serve

# 환경 변수 설정
OLLAMA_HOST=http://localhost:11434
```

**클라이언트 라이브러리:**
```bash
npm install ollama
```

**사용 예시:**
```typescript
// lib/ollama.ts
import { Ollama } from 'ollama';

export const ollamaClient = new Ollama({
  host: process.env.OLLAMA_HOST || 'http://localhost:11434'
});

export async function generateResponse(
  prompt: string,
  settings: ModelSettings
) {
  const response = await ollamaClient.generate({
    model: 'llama3.1:8b',
    prompt: prompt,
    system: settings.systemPrompt,
    options: {
      temperature: settings.temperature,
      num_predict: settings.maxTokens,
      top_p: settings.topP,
    }
  });
  
  return response.response;
}

export async function* generateStreamingResponse(
  prompt: string,
  settings: ModelSettings
): AsyncGenerator<string> {
  const response = await ollamaClient.generate({
    model: 'llama3.1:8b',
    prompt: prompt,
    system: settings.systemPrompt,
    stream: true,
    options: {
      temperature: settings.temperature,
      num_predict: settings.maxTokens,
      top_p: settings.topP,
    }
  });
  
  for await (const chunk of response) {
    yield chunk.response;
  }
}
```

### 2. 모델 관리

**모델 정보:**
```typescript
// config/models.ts
export const MODELS = {
  'gm-1.0': {
    id: 'gm-1.0',
    name: 'GM 1.0',
    description: '범용 대화 모델 (Llama 3.1 8B 기반)',
    ollamaModel: 'llama3.1:8b',
    contextLength: 8192,
    defaultSettings: {
      temperature: 0.7,
      maxTokens: 2000,
      topP: 0.9,
      systemPrompt: '당신은 친절하고 도움이 되는 AI 어시스턴트입니다.',
    }
  },
  // 추후 추가될 모델들...
} as const;
```

---

## Database & Storage

### 1. Firebase Authentication

**설정:**
```typescript
// lib/firebase.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
```

**인증 방법:**
- Email/Password
- Google OAuth
- 이메일 인증

### 2. Firebase Firestore

**컬렉션 구조는** `DATABASE.md` 참조

### 3. Firebase Storage

**사용 목적:**
- 프로필 이미지 저장
- 추후 파일 업로드 기능

---

## DevOps & Deployment

### 1. Vercel (Frontend)

**장점:**
- ✅ Next.js 최적화
- ✅ 자동 배포 (Git 연동)
- ✅ 엣지 네트워크
- ✅ 무료 SSL
- ✅ 환경 변수 관리

**배포 설정:**
```json
// vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "devCommand": "npm run dev",
  "installCommand": "npm install"
}
```

### 2. Ollama 서버 호스팅 옵션

**Option A: 로컬 개발**
```bash
# 개발 중에는 로컬에서 실행
ollama serve
# http://localhost:11434
```

**Option B: 클라우드 서버 (추천)**
- AWS EC2 (t3.xlarge 이상)
- Google Cloud Compute Engine
- Azure VM
- GPU 인스턴스 (선택적, 성능 향상)

**Docker 배포:**
```dockerfile
# Dockerfile.ollama
FROM ollama/ollama:latest

RUN ollama pull llama3.1:8b

EXPOSE 11434

CMD ["ollama", "serve"]
```

### 3. 환경 변수

```bash
# .env.local (개발)
NEXT_PUBLIC_FIREBASE_API_KEY=xxx
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=xxx
NEXT_PUBLIC_FIREBASE_PROJECT_ID=xxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=xxx
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=xxx
NEXT_PUBLIC_FIREBASE_APP_ID=xxx

FIREBASE_ADMIN_PROJECT_ID=xxx
FIREBASE_ADMIN_CLIENT_EMAIL=xxx
FIREBASE_ADMIN_PRIVATE_KEY=xxx

OLLAMA_HOST=http://localhost:11434

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 개발 도구

### 1. 코드 품질

```json
// package.json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit",
    "format": "prettier --write ."
  },
  "devDependencies": {
    "eslint": "^8.57.0",
    "eslint-config-next": "^14.0.0",
    "prettier": "^3.1.0",
    "typescript": "^5.3.0"
  }
}
```

### 2. Git Hooks

```json
// .husky/pre-commit
npm run lint
npm run type-check
```

### 3. VS Code 확장

- ESLint
- Prettier
- Tailwind CSS IntelliSense
- TypeScript Vue Plugin (Volar)

---

**Version**: 1.0.0  
**Last Updated**: 2025-11-18

