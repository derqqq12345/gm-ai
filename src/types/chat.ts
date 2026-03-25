export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  images?: string[] // base64 인코딩된 이미지 배열
  timestamp: Date
  model: string
  metadata?: MessageMetadata
  feedback?: MessageFeedback
}

export interface MessageMetadata {
  tokenCount: number
  generationTime: number
  temperature: number
  finishReason: 'stop' | 'length' | 'error'
}

export interface MessageFeedback {
  rating: 'positive' | 'negative' | null
  comment: string | null
}

export interface Conversation {
  id: string
  userId: string
  title: string
  createdAt: Date
  updatedAt: Date
  model: string
  settings: import('./user').ModelSettings
  isPinned: boolean
  isArchived: boolean
  messageCount: number
  lastMessagePreview: string
  tags: string[]
}

export interface StreamChunk {
  type: 'start' | 'chunk' | 'done' | 'error'
  messageId?: string
  content?: string
  metadata?: MessageMetadata
  error?: string
}

