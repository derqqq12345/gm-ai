/**
 * GM Core 직렬화/역직렬화 유틸리티
 *
 * 엔진 모듈 데이터 객체의 JSON 직렬화/역직렬화 및
 * Date ↔ Firestore Timestamp 변환을 처리한다.
 */

import type {
  Memory,
  KnowledgeItem,
  EvolutionLog,
  UserModel,
  ThinkingPipelineResult,
} from '@/types/gm-core'

// ============================================
// JSON 직렬화 타입 (Date → ISO string)
// ============================================

/** Date 필드를 string으로 변환한 타입 */
type Serialized<T> = {
  [K in keyof T]: T[K] extends Date ? string : T[K]
}

export type SerializedMemory = Serialized<Memory>
export type SerializedKnowledgeItem = Serialized<KnowledgeItem>
export type SerializedEvolutionLog = Serialized<EvolutionLog>
export type SerializedUserModel = Serialized<UserModel>
// ThinkingPipelineResult에는 Date 필드가 없으므로 그대로 사용
export type SerializedThinkingPipelineResult = ThinkingPipelineResult

// ============================================
// Firestore Timestamp 호환 인터페이스
// ============================================

/** firebase/firestore 및 firebase-admin/firestore Timestamp 공통 인터페이스 */
interface FirestoreTimestampLike {
  toDate(): Date
}

/** Firestore Timestamp 여부 판별 */
function isFirestoreTimestamp(value: unknown): value is FirestoreTimestampLike {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as FirestoreTimestampLike).toDate === 'function'
  )
}

// ============================================
// Date 변환 헬퍼
// ============================================

/** 값을 Date로 변환 (Date, ISO string, Firestore Timestamp 지원) */
function toDate(value: unknown): Date {
  if (value instanceof Date) return value
  if (typeof value === 'string') return new Date(value)
  if (isFirestoreTimestamp(value)) return value.toDate()
  throw new Error(`Cannot convert to Date: ${String(value)}`)
}

/** Date를 ISO string으로 변환 */
function dateToString(date: Date): string {
  return date.toISOString()
}

// ============================================
// Memory 직렬화/역직렬화
// ============================================

export function serializeMemory(memory: Memory): SerializedMemory {
  return {
    ...memory,
    createdAt: dateToString(memory.createdAt),
    lastAccessedAt: dateToString(memory.lastAccessedAt),
  }
}

export function deserializeMemory(data: SerializedMemory): Memory {
  return {
    ...data,
    createdAt: toDate(data.createdAt),
    lastAccessedAt: toDate(data.lastAccessedAt),
  }
}

// ============================================
// KnowledgeItem 직렬화/역직렬화
// ============================================

export function serializeKnowledgeItem(
  item: KnowledgeItem
): SerializedKnowledgeItem {
  return {
    ...item,
    createdAt: dateToString(item.createdAt),
    updatedAt: dateToString(item.updatedAt),
  }
}

export function deserializeKnowledgeItem(
  data: SerializedKnowledgeItem
): KnowledgeItem {
  return {
    ...data,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  }
}

// ============================================
// EvolutionLog 직렬화/역직렬화
// ============================================

export function serializeEvolutionLog(
  log: EvolutionLog
): SerializedEvolutionLog {
  return {
    ...log,
    createdAt: dateToString(log.createdAt),
  }
}

export function deserializeEvolutionLog(
  data: SerializedEvolutionLog
): EvolutionLog {
  return {
    ...data,
    createdAt: toDate(data.createdAt),
  }
}

// ============================================
// UserModel 직렬화/역직렬화
// ============================================

export function serializeUserModel(model: UserModel): SerializedUserModel {
  return {
    ...model,
    updatedAt: dateToString(model.updatedAt),
  }
}

export function deserializeUserModel(data: SerializedUserModel): UserModel {
  return {
    ...data,
    updatedAt: toDate(data.updatedAt),
  }
}

// ============================================
// ThinkingPipelineResult 직렬화/역직렬화
// ============================================

export function serializeThinkingPipelineResult(
  result: ThinkingPipelineResult
): SerializedThinkingPipelineResult {
  return { ...result }
}

export function deserializeThinkingPipelineResult(
  data: SerializedThinkingPipelineResult
): ThinkingPipelineResult {
  return { ...data }
}

// ============================================
// Firestore 문서 변환 헬퍼
// ============================================

/** Firestore 문서 데이터를 Memory로 변환 */
export function firestoreToMemory(
  id: string,
  data: Record<string, unknown>
): Memory {
  return {
    id,
    userId: data.userId as string,
    type: data.type as Memory['type'],
    content: data.content as string,
    relevanceScore: data.relevanceScore as number,
    createdAt: toDate(data.createdAt),
    lastAccessedAt: toDate(data.lastAccessedAt),
    accessCount: data.accessCount as number,
  }
}

/** Firestore 문서 데이터를 KnowledgeItem으로 변환 */
export function firestoreToKnowledgeItem(
  id: string,
  data: Record<string, unknown>
): KnowledgeItem {
  return {
    id,
    userId: data.userId as string,
    type: data.type as KnowledgeItem['type'],
    title: data.title as string,
    content: data.content as string,
    tags: (data.tags as string[]) ?? [],
    relatedConcepts: (data.relatedConcepts as string[]) ?? [],
    confidenceScore: data.confidenceScore as number,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  }
}

/** Firestore 문서 데이터를 EvolutionLog로 변환 */
export function firestoreToEvolutionLog(
  id: string,
  data: Record<string, unknown>
): EvolutionLog {
  return {
    id,
    userId: data.userId as string,
    conversationId: data.conversationId as string,
    qualityScore: data.qualityScore as number,
    weakAreas: (data.weakAreas as string[]) ?? [],
    improvements: (data.improvements as string[]) ?? [],
    createdAt: toDate(data.createdAt),
  }
}

/** Firestore 문서 데이터를 UserModel로 변환 */
export function firestoreToUserModel(
  data: Record<string, unknown>
): UserModel {
  return {
    occupation: (data.occupation as string) ?? null,
    interests: (data.interests as string[]) ?? [],
    expertiseLevel: (data.expertiseLevel as UserModel['expertiseLevel']) ?? 'beginner',
    preferredStyle: (data.preferredStyle as UserModel['preferredStyle']) ?? 'detailed',
    communicationTone: (data.communicationTone as UserModel['communicationTone']) ?? 'friendly',
    confidenceScore: (data.confidenceScore as number) ?? 0,
    updatedAt: toDate(data.updatedAt),
  }
}
