# GM Bot - API 명세서

## 📋 목차
1. [API 개요](#api-개요)
2. [인증](#인증)
3. [엔드포인트](#엔드포인트)
4. [에러 처리](#에러-처리)
5. [Rate Limiting](#rate-limiting)

---

## API 개요

### Base URL
```
Development: http://localhost:3000/api
Production:  https://gm-bot.vercel.app/api
```

### 응답 형식
모든 API 응답은 JSON 형식입니다.

**성공 응답:**
```json
{
  "success": true,
  "data": { ... }
}
```

**에러 응답:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": { ... }
  }
}
```

### HTTP 상태 코드
| 코드 | 의미 |
|------|------|
| 200 | 성공 |
| 201 | 생성 성공 |
| 400 | 잘못된 요청 |
| 401 | 인증 필요 |
| 403 | 권한 없음 |
| 404 | 리소스 없음 |
| 429 | Rate Limit 초과 |
| 500 | 서버 에러 |

---

## 인증

### Firebase ID Token

모든 보호된 엔드포인트는 Authorization 헤더에 Firebase ID Token이 필요합니다.

```http
Authorization: Bearer <firebase_id_token>
```

### 토큰 획득 예시

```typescript
// Frontend
import { auth } from '@/lib/firebase';

const token = await auth.currentUser?.getIdToken();

const response = await fetch('/api/conversations', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

---

## 엔드포인트

### 1. Authentication

#### POST `/api/auth/register`
신규 사용자 등록 (Firebase Auth 이후 호출)

**Request Body:**
```json
{
  "uid": "firebase_uid",
  "email": "user@example.com",
  "displayName": "김개발"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "user": {
      "uid": "firebase_uid",
      "email": "user@example.com",
      "displayName": "김개발",
      "createdAt": "2025-11-18T10:00:00Z"
    }
  }
}
```

#### POST `/api/auth/login`
로그인 (Firebase Auth 이후 사용자 정보 동기화)

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "user": {
      "uid": "...",
      "email": "...",
      "lastLoginAt": "2025-11-18T10:00:00Z"
    }
  }
}
```

---

### 2. User Management

#### GET `/api/user/profile`
현재 사용자 프로필 조회

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "user": {
      "uid": "abc123",
      "email": "user@example.com",
      "displayName": "김개발",
      "photoURL": "https://...",
      "preferences": {
        "theme": "dark",
        "language": "ko",
        "defaultModel": "gm-1.0"
      },
      "stats": {
        "totalConversations": 15,
        "totalMessages": 234
      }
    }
  }
}
```

#### PUT `/api/user/profile`
프로필 수정

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "displayName": "김개발자",
  "profile": {
    "bio": "AI 개발자입니다."
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "user": { ... }
  }
}
```

#### GET `/api/user/settings`
사용자 설정 조회

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "preferences": {
      "theme": "dark",
      "language": "ko",
      "defaultModel": "gm-1.0",
      "defaultSettings": {
        "temperature": 0.7,
        "maxTokens": 2000,
        "topP": 0.9,
        "systemPrompt": "..."
      }
    }
  }
}
```

#### PUT `/api/user/settings`
사용자 설정 수정

**Request Body:**
```json
{
  "preferences": {
    "theme": "light",
    "defaultSettings": {
      "temperature": 0.8
    }
  }
}
```

**Response:** `200 OK`

---

### 3. Conversations

#### GET `/api/conversations`
대화 목록 조회

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
| 파라미터 | 타입 | 기본값 | 설명 |
|---------|------|--------|------|
| `limit` | number | 50 | 조회할 대화 수 |
| `offset` | number | 0 | 페이지네이션 오프셋 |
| `archived` | boolean | false | 보관된 대화 포함 여부 |
| `search` | string | - | 제목 검색 |

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "id": "conv_123",
        "title": "React 훅 사용법",
        "createdAt": "2025-11-18T10:00:00Z",
        "updatedAt": "2025-11-18T10:15:00Z",
        "model": "gm-1.0",
        "isPinned": false,
        "messageCount": 8,
        "lastMessagePreview": "useState와 useEffect를..."
      },
      ...
    ],
    "total": 15,
    "hasMore": true
  }
}
```

#### POST `/api/conversations`
새 대화 생성

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "New Chat",
  "model": "gm-1.0",
  "settings": {
    "temperature": 0.7,
    "maxTokens": 2000,
    "topP": 0.9,
    "systemPrompt": "당신은 친절한 AI 어시스턴트입니다."
  }
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "conv_new_123",
      "title": "New Chat",
      "createdAt": "2025-11-18T10:00:00Z",
      "model": "gm-1.0",
      "settings": { ... }
    }
  }
}
```

#### GET `/api/conversations/{conversationId}`
특정 대화 조회

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "conv_123",
      "title": "React 훅 사용법",
      "model": "gm-1.0",
      "settings": { ... },
      "messageCount": 8
    }
  }
}
```

#### PUT `/api/conversations/{conversationId}`
대화 수정 (제목, 설정 등)

**Request Body:**
```json
{
  "title": "React Hooks 완전정복",
  "isPinned": true
}
```

**Response:** `200 OK`

#### DELETE `/api/conversations/{conversationId}`
대화 삭제

**Response:** `204 No Content`

---

### 4. Messages

#### GET `/api/conversations/{conversationId}/messages`
대화의 메시지 목록 조회

**Query Parameters:**
| 파라미터 | 타입 | 설명 |
|---------|------|------|
| `limit` | number | 조회할 메시지 수 (기본: 100) |
| `before` | string | 이 메시지 ID 이전 메시지들 |

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "msg_001",
        "role": "user",
        "content": "React에서 useState 훅이 뭔가요?",
        "timestamp": "2025-11-18T10:00:00Z"
      },
      {
        "id": "msg_002",
        "role": "assistant",
        "content": "useState는 React의 가장 기본적인 훅입니다...",
        "timestamp": "2025-11-18T10:00:03Z",
        "model": "gm-1.0",
        "metadata": {
          "tokenCount": 523,
          "generationTime": 2850
        }
      },
      ...
    ],
    "hasMore": false
  }
}
```

#### POST `/api/conversations/{conversationId}/messages`
새 메시지 추가 (사용자 메시지만, AI 응답은 `/api/chat` 사용)

**Request Body:**
```json
{
  "content": "React에서 useState 훅이 뭔가요?"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "message": {
      "id": "msg_new_001",
      "role": "user",
      "content": "...",
      "timestamp": "2025-11-18T10:00:00Z"
    }
  }
}
```

---

### 5. Chat (AI 응답)

#### POST `/api/chat`
AI에게 메시지 전송 (일반 응답)

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "conversationId": "conv_123",
  "message": "React에서 useState 훅이 뭔가요?",
  "settings": {
    "temperature": 0.7,
    "maxTokens": 2000,
    "topP": 0.9,
    "systemPrompt": "당신은 친절한 AI 어시스턴트입니다."
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "userMessage": {
      "id": "msg_user_001",
      "role": "user",
      "content": "...",
      "timestamp": "2025-11-18T10:00:00Z"
    },
    "assistantMessage": {
      "id": "msg_ai_001",
      "role": "assistant",
      "content": "useState는 React의 가장 기본적인 훅입니다...",
      "timestamp": "2025-11-18T10:00:03Z",
      "model": "gm-1.0",
      "metadata": {
        "tokenCount": 523,
        "generationTime": 2850,
        "finishReason": "stop"
      }
    }
  }
}
```

#### POST `/api/chat/stream`
AI에게 메시지 전송 (스트리밍 응답)

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:** (동일)

**Response:** `200 OK` (Server-Sent Events)
```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive

data: {"type":"start","messageId":"msg_ai_001"}

data: {"type":"chunk","content":"useState"}

data: {"type":"chunk","content":"는 React"}

data: {"type":"chunk","content":"의 가장"}

data: {"type":"done","metadata":{"tokenCount":523,"generationTime":2850}}
```

**스트리밍 이벤트 타입:**
| 타입 | 설명 |
|------|------|
| `start` | 응답 시작, messageId 포함 |
| `chunk` | 텍스트 청크 |
| `done` | 응답 완료, 메타데이터 포함 |
| `error` | 에러 발생 |

**Frontend 사용 예시:**
```typescript
async function streamChat(message: string) {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ message, conversationId, settings })
  });
  
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');
    
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        
        if (data.type === 'start') {
          // 새 메시지 시작
          setMessageId(data.messageId);
        } else if (data.type === 'chunk') {
          // 텍스트 추가
          appendToMessage(data.content);
        } else if (data.type === 'done') {
          // 완료
          finalizeMessage(data.metadata);
        } else if (data.type === 'error') {
          // 에러 처리
          handleError(data.error);
        }
      }
    }
  }
}
```

#### POST `/api/chat/regenerate`
마지막 AI 응답 재생성

**Request Body:**
```json
{
  "conversationId": "conv_123",
  "messageId": "msg_ai_001",
  "settings": { ... }
}
```

**Response:** 스트리밍 또는 일반 응답

---

### 6. Models

#### GET `/api/models`
사용 가능한 AI 모델 목록 조회

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "models": [
      {
        "id": "gm-1.0",
        "name": "GM 1.0",
        "description": "범용 대화 모델 (Llama 3.1 8B 기반)",
        "contextLength": 8192,
        "isActive": true,
        "defaultSettings": {
          "temperature": 0.7,
          "maxTokens": 2000,
          "topP": 0.9
        }
      }
    ]
  }
}
```

---

## 에러 처리

### 에러 코드

| 코드 | 설명 | HTTP 상태 |
|------|------|-----------|
| `AUTH_REQUIRED` | 인증 필요 | 401 |
| `INVALID_TOKEN` | 유효하지 않은 토큰 | 401 |
| `FORBIDDEN` | 권한 없음 | 403 |
| `NOT_FOUND` | 리소스 없음 | 404 |
| `VALIDATION_ERROR` | 입력값 검증 실패 | 400 |
| `RATE_LIMIT_EXCEEDED` | Rate Limit 초과 | 429 |
| `OLLAMA_ERROR` | AI 모델 오류 | 500 |
| `DATABASE_ERROR` | 데이터베이스 오류 | 500 |
| `INTERNAL_ERROR` | 내부 서버 오류 | 500 |

### 에러 응답 예시

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request body",
    "details": {
      "fields": {
        "message": "Message is required",
        "settings.temperature": "Must be between 0.1 and 2.0"
      }
    }
  }
}
```

### Frontend 에러 처리

```typescript
// lib/api-client.ts
async function handleApiError(response: Response) {
  const error = await response.json();
  
  switch (error.error.code) {
    case 'AUTH_REQUIRED':
    case 'INVALID_TOKEN':
      // 로그인 페이지로 리다이렉트
      router.push('/login');
      break;
      
    case 'RATE_LIMIT_EXCEEDED':
      // 사용자에게 알림
      toast.error('너무 많은 요청을 보냈습니다. 잠시 후 다시 시도해주세요.');
      break;
      
    case 'VALIDATION_ERROR':
      // 입력 필드 에러 표시
      showValidationErrors(error.error.details.fields);
      break;
      
    default:
      // 일반 에러 메시지
      toast.error('오류가 발생했습니다. 다시 시도해주세요.');
  }
}
```

---

## Rate Limiting

### 제한 규칙

| 엔드포인트 | 제한 |
|-----------|------|
| `/api/chat` | 20 requests/minute |
| `/api/chat/stream` | 20 requests/minute |
| `/api/conversations` | 60 requests/minute |
| 기타 | 100 requests/minute |

### Rate Limit 헤더

```http
X-RateLimit-Limit: 20
X-RateLimit-Remaining: 15
X-RateLimit-Reset: 1700308800
```

### Rate Limit 초과 시

**Response:** `429 Too Many Requests`
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "details": {
      "retryAfter": 30
    }
  }
}
```

---

## Webhook (추후 예정)

### POST `/api/webhooks/conversation-updated`
대화 업데이트 웹훅 (외부 시스템 연동용)

---

## API 변경 이력

### v1.0.0 (2025-11-18)
- 초기 API 설계
- 기본 인증, 대화, 메시지, 채팅 엔드포인트

---

**Version**: 1.0.0  
**Last Updated**: 2025-11-18

