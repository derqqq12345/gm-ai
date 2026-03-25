/**
 * GM Core 엔진 공통 타입 정의
 *
 * Memory Engine, Knowledge Engine, Reflection Engine,
 * User Model Engine, Reasoning Engine에서 사용하는 인터페이스와 타입.
 */

// ============================================
// Memory Engine 타입
// ============================================

export type MemoryType =
  | 'user_trait'
  | 'conversation_pattern'
  | 'important_fact'
  | 'mistake'
  | 'insight'

export interface Memory {
  id: string
  userId: string
  type: MemoryType
  content: string
  relevanceScore: number // 0.0 ~ 1.0
  createdAt: Date
  lastAccessedAt: Date
  accessCount: number
}

export interface MemorySearchResult {
  memories: Memory[]
  totalCount: number
}

// ============================================
// Knowledge Engine 타입
// ============================================

export type KnowledgeType = 'concept' | 'fact' | 'logic_pattern' | 'relationship'

export interface KnowledgeItem {
  id: string
  userId: string
  type: KnowledgeType
  title: string
  content: string
  tags: string[]
  relatedConcepts: string[]
  confidenceScore: number // 0.0 ~ 1.0
  createdAt: Date
  updatedAt: Date
}

// ============================================
// Reflection Engine 타입
// ============================================

export interface EvolutionLog {
  id: string
  userId: string
  conversationId: string
  qualityScore: number // 0 ~ 100
  weakAreas: string[]
  improvements: string[]
  createdAt: Date
}

// ============================================
// User Model Engine 타입
// ============================================

export interface UserModel {
  occupation: string | null
  interests: string[]
  expertiseLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  preferredStyle: 'concise' | 'detailed' | 'structured' | 'casual'
  communicationTone: 'formal' | 'friendly' | 'technical'
  confidenceScore: number
  updatedAt: Date
}

export interface PersonalizationGuide {
  techLevel: string
  explanationDepth: string
  tone: string
  focusAreas: string[]
}

// ============================================
// Reasoning Engine 타입
// ============================================

export interface ThinkingStep {
  name: string
  status: 'pending' | 'running' | 'completed' | 'skipped' | 'error'
  result?: unknown
  duration?: number
  error?: string
}

export interface ThinkingPipelineResult {
  steps: ThinkingStep[]
  finalAnswer: string
  totalDuration: number
  qualityScore: number // 0 ~ 100
  memoriesUsed: number
  knowledgeUsed: number
}

export interface QuestionAnalysis {
  topic: string
  complexity: 'low' | 'medium' | 'high'
  knowledgeAreas: string[]
}

export interface IntentClassification {
  intent:
    | 'information_request'
    | 'problem_solving'
    | 'opinion_request'
    | 'creative'
    | 'casual'
  confidence: number // 0.0 ~ 1.0
}
