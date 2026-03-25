import { Timestamp } from 'firebase/firestore'

export interface FirestoreUser {
  uid: string
  email: string
  displayName: string | null
  photoURL: string | null
  createdAt: Timestamp
  updatedAt: Timestamp
  lastLoginAt: Timestamp
  preferences: {
    theme: 'light' | 'dark' | 'system'
    language: 'ko' | 'en'
    defaultModel: string
    defaultSettings: {
      temperature: number
      maxTokens: number
      topP: number
      systemPrompt: string
    }
  }
  stats: {
    totalConversations: number
    totalMessages: number
    tokensUsed: number
  }
  profile: {
    bio: string | null
    location: string | null
  }
}

export interface FirestoreConversation {
  id: string
  userId: string
  title: string
  createdAt: Timestamp
  updatedAt: Timestamp
  model: string
  settings: {
    temperature: number
    maxTokens: number
    topP: number
    systemPrompt: string
  }
  isPinned: boolean
  isArchived: boolean
  messageCount: number
  lastMessagePreview: string
  tags: string[]
}

export interface FirestoreMessage {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Timestamp
  model: string
  metadata?: {
    tokenCount: number
    generationTime: number
    temperature: number
    finishReason: 'stop' | 'length' | 'error'
  }
  feedback?: {
    rating: 'positive' | 'negative' | null
    comment: string | null
  }
}

