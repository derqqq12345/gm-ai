export interface User {
  uid: string
  email: string
  displayName: string | null
  photoURL: string | null
  createdAt: Date
  updatedAt: Date
  lastLoginAt: Date
  preferences: UserPreferences
  stats: UserStats
  profile: UserProfile
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system'
  language: 'ko' | 'en'
  defaultModel: string
  defaultSettings: ModelSettings
}

export interface UserStats {
  totalConversations: number
  totalMessages: number
  tokensUsed: number
}

export interface UserProfile {
  bio: string | null
  location: string | null
}

export interface ModelSettings {
  temperature: number
  maxTokens: number
  topP: number
  systemPrompt: string
}

