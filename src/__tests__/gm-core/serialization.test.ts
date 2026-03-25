import { describe, it, expect } from 'vitest'
import {
  serializeMemory,
  deserializeMemory,
  serializeKnowledgeItem,
  deserializeKnowledgeItem,
  serializeEvolutionLog,
  deserializeEvolutionLog,
  serializeUserModel,
  deserializeUserModel,
  serializeThinkingPipelineResult,
  deserializeThinkingPipelineResult,
  firestoreToMemory,
  firestoreToKnowledgeItem,
  firestoreToEvolutionLog,
  firestoreToUserModel,
} from '@/lib/gm-core/serialization'
import type {
  Memory,
  KnowledgeItem,
  EvolutionLog,
  UserModel,
  ThinkingPipelineResult,
} from '@/types/gm-core'

// ============================================
// Unit Tests
// ============================================

describe('Memory serialization', () => {
  const memory: Memory = {
    id: 'mem-1',
    userId: 'user-1',
    type: 'important_fact',
    content: 'User is a software engineer',
    relevanceScore: 0.85,
    createdAt: new Date('2025-01-15T10:00:00.000Z'),
    lastAccessedAt: new Date('2025-02-01T14:30:00.000Z'),
    accessCount: 5,
  }

  it('serializes Date fields to ISO strings', () => {
    const serialized = serializeMemory(memory)
    expect(serialized.createdAt).toBe('2025-01-15T10:00:00.000Z')
    expect(serialized.lastAccessedAt).toBe('2025-02-01T14:30:00.000Z')
    expect(serialized.id).toBe('mem-1')
  })

  it('roundtrips correctly', () => {
    const result = deserializeMemory(serializeMemory(memory))
    expect(result).toEqual(memory)
  })
})

describe('KnowledgeItem serialization', () => {
  const item: KnowledgeItem = {
    id: 'know-1',
    userId: 'user-1',
    type: 'concept',
    title: 'TypeScript Generics',
    content: 'Generics allow creating reusable components',
    tags: ['typescript', 'generics'],
    relatedConcepts: ['know-2'],
    confidenceScore: 0.9,
    createdAt: new Date('2025-01-10T08:00:00.000Z'),
    updatedAt: new Date('2025-01-20T12:00:00.000Z'),
  }

  it('serializes Date fields to ISO strings', () => {
    const serialized = serializeKnowledgeItem(item)
    expect(serialized.createdAt).toBe('2025-01-10T08:00:00.000Z')
    expect(serialized.updatedAt).toBe('2025-01-20T12:00:00.000Z')
  })

  it('roundtrips correctly', () => {
    const result = deserializeKnowledgeItem(serializeKnowledgeItem(item))
    expect(result).toEqual(item)
  })
})

describe('EvolutionLog serialization', () => {
  const log: EvolutionLog = {
    id: 'evo-1',
    userId: 'user-1',
    conversationId: 'conv-1',
    qualityScore: 78,
    weakAreas: ['math reasoning'],
    improvements: ['better examples'],
    createdAt: new Date('2025-02-05T16:00:00.000Z'),
  }

  it('roundtrips correctly', () => {
    const result = deserializeEvolutionLog(serializeEvolutionLog(log))
    expect(result).toEqual(log)
  })
})

describe('UserModel serialization', () => {
  const model: UserModel = {
    occupation: 'developer',
    interests: ['AI', 'web'],
    expertiseLevel: 'advanced',
    preferredStyle: 'structured',
    communicationTone: 'technical',
    confidenceScore: 0.75,
    updatedAt: new Date('2025-02-10T09:00:00.000Z'),
  }

  it('roundtrips correctly', () => {
    const result = deserializeUserModel(serializeUserModel(model))
    expect(result).toEqual(model)
  })
})

describe('ThinkingPipelineResult serialization', () => {
  const result: ThinkingPipelineResult = {
    steps: [
      { name: '질문분석', status: 'completed', duration: 120 },
      { name: '의도파악', status: 'completed', duration: 80 },
      { name: '기억검색', status: 'completed', duration: 200 },
      { name: '논리생성', status: 'completed', duration: 150 },
      { name: '답생성', status: 'completed', duration: 500 },
      { name: '자기평가', status: 'completed', duration: 100 },
    ],
    finalAnswer: 'Test answer',
    totalDuration: 1150,
    qualityScore: 85,
    memoriesUsed: 3,
    knowledgeUsed: 2,
  }

  it('roundtrips correctly', () => {
    const deserialized = deserializeThinkingPipelineResult(
      serializeThinkingPipelineResult(result)
    )
    expect(deserialized).toEqual(result)
  })
})

// ============================================
// Firestore conversion tests
// ============================================

describe('Firestore document conversion', () => {
  // Mock Firestore Timestamp-like object
  const mockTimestamp = (date: Date) => ({ toDate: () => date })

  it('firestoreToMemory converts Timestamp fields', () => {
    const created = new Date('2025-01-15T10:00:00.000Z')
    const accessed = new Date('2025-02-01T14:30:00.000Z')
    const result = firestoreToMemory('mem-1', {
      userId: 'user-1',
      type: 'insight',
      content: 'test',
      relevanceScore: 0.5,
      createdAt: mockTimestamp(created),
      lastAccessedAt: mockTimestamp(accessed),
      accessCount: 2,
    })
    expect(result.createdAt).toEqual(created)
    expect(result.lastAccessedAt).toEqual(accessed)
    expect(result.id).toBe('mem-1')
  })

  it('firestoreToKnowledgeItem handles missing arrays', () => {
    const now = new Date()
    const result = firestoreToKnowledgeItem('k-1', {
      userId: 'u-1',
      type: 'fact',
      title: 'Test',
      content: 'content',
      confidenceScore: 0.8,
      createdAt: mockTimestamp(now),
      updatedAt: mockTimestamp(now),
      // tags and relatedConcepts intentionally omitted
    })
    expect(result.tags).toEqual([])
    expect(result.relatedConcepts).toEqual([])
  })

  it('firestoreToEvolutionLog converts correctly', () => {
    const now = new Date()
    const result = firestoreToEvolutionLog('e-1', {
      userId: 'u-1',
      conversationId: 'c-1',
      qualityScore: 90,
      weakAreas: ['area1'],
      improvements: ['imp1'],
      createdAt: mockTimestamp(now),
    })
    expect(result.qualityScore).toBe(90)
    expect(result.createdAt).toEqual(now)
  })

  it('firestoreToUserModel applies defaults for missing fields', () => {
    const now = new Date()
    const result = firestoreToUserModel({
      updatedAt: mockTimestamp(now),
    })
    expect(result.occupation).toBeNull()
    expect(result.interests).toEqual([])
    expect(result.expertiseLevel).toBe('beginner')
    expect(result.preferredStyle).toBe('detailed')
    expect(result.communicationTone).toBe('friendly')
    expect(result.confidenceScore).toBe(0)
  })
})
