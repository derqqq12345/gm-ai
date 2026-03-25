/**
 * GM Bot 플러그인 시스템 타입 정의
 * 
 * 플러그인은 AI의 기능을 확장하는 모듈입니다.
 * 각 플러그인은 독립적으로 작동하며 권한 시스템으로 보호됩니다.
 */

import { Timestamp } from 'firebase/firestore'

// ============================================
// 플러그인 권한
// ============================================

/**
 * 플러그인이 요청할 수 있는 권한 목록
 */
export enum PluginPermission {
  // 네트워크
  NETWORK = 'network',              // 외부 API 호출
  
  // 파일 시스템
  FILE_READ = 'file:read',          // 파일 읽기
  FILE_WRITE = 'file:write',        // 파일 쓰기
  
  // 사용자 데이터
  USER_MESSAGES = 'user:messages',  // 대화 내역 접근
  USER_PROFILE = 'user:profile',    // 사용자 프로필 접근
  
  // 시스템
  NOTIFICATIONS = 'notifications',   // 알림 표시
  CLIPBOARD = 'clipboard',          // 클립보드 접근
  
  // 위험 권한
  EXECUTE_CODE = 'execute:code',    // 코드 실행
  ADMIN = 'admin',                  // 관리자 권한
}

// ============================================
// 플러그인 타입
// ============================================

/**
 * 플러그인의 종류
 */
export type PluginType = 
  | 'tool'          // 도구형: AI가 사용할 수 있는 도구
  | 'data-source'   // 데이터 소스형: 외부 데이터 제공
  | 'renderer'      // 렌더러형: 특수 콘텐츠 렌더링
  | 'middleware'    // 미들웨어형: 입출력 가로채기
  | 'integration'   // 통합형: 외부 서비스 연동

// ============================================
// 플러그인 설정
// ============================================

/**
 * 플러그인 설정 필드 타입
 */
export type PluginSettingType = 'string' | 'number' | 'boolean' | 'select'

/**
 * 플러그인 설정 스키마
 */
export interface PluginSettingSchema {
  type: PluginSettingType
  label: string
  description?: string
  required?: boolean
  secret?: boolean          // 비밀번호처럼 숨겨야 하는 값
  default?: any
  options?: string[]        // select 타입인 경우 선택지
  min?: number             // number 타입인 경우 최소값
  max?: number             // number 타입인 경우 최대값
}

/**
 * 플러그인 설정 값
 */
export type PluginSettings = Record<string, any>

// ============================================
// 플러그인 도구 (Tool)
// ============================================

/**
 * 도구 파라미터 정의
 */
export interface ToolParameter {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array'
  description: string
  required?: boolean
  default?: any
  enum?: any[]
}

/**
 * AI가 사용할 수 있는 도구 정의
 */
export interface PluginTool {
  name: string
  description: string
  parameters: Record<string, ToolParameter>
  execute: (params: any) => Promise<any>
}

/**
 * AI가 도구를 호출할 때의 요청
 */
export interface ToolCall {
  id: string
  name: string
  parameters: Record<string, any>
}

/**
 * 도구 실행 결과
 */
export interface ToolResult {
  id: string          // ToolCall의 id와 매칭
  name: string
  result: any
  error?: string
}

// ============================================
// 플러그인 Context
// ============================================

/**
 * 플러그인이 시스템과 상호작용하는 Context
 */
export interface PluginContext {
  pluginId: string
  
  // 도구 등록
  registerTool: (tool: PluginTool) => void
  unregisterTool: (toolName: string) => void
  
  // 설정 관리
  getSetting: <T = any>(key: string) => T | undefined
  setSetting: (key: string, value: any) => Promise<void>
  
  // 이벤트 시스템
  emit: (event: string, data?: any) => void
  on: (event: string, handler: (data: any) => void) => void
  off: (event: string, handler: (data: any) => void) => void
  
  // 로깅
  log: (...args: any[]) => void
  error: (...args: any[]) => void
}

// ============================================
// 플러그인 정의
// ============================================

/**
 * 플러그인 메타데이터
 */
export interface PluginMetadata {
  id: string
  name: string
  description: string
  version: string
  author: string
  icon?: string           // emoji 또는 URL
  homepage?: string
  repository?: string
  license?: string
}

/**
 * 플러그인 인터페이스
 */
export interface Plugin extends PluginMetadata {
  type: PluginType
  permissions: PluginPermission[]
  settings?: Record<string, PluginSettingSchema>
  
  // 생명주기 훅
  onInstall?: (context: PluginContext) => Promise<void>
  onActivate?: (context: PluginContext) => Promise<void>
  onDeactivate?: (context: PluginContext) => Promise<void>
  onUninstall?: (context: PluginContext) => Promise<void>
}

// ============================================
// Firestore 스키마
// ============================================

/**
 * Firestore에 저장되는 플러그인 문서
 */
export interface PluginDocument {
  id: string
  userId: string
  pluginId: string
  version: string
  isActive: boolean
  settings: PluginSettings
  installedAt: Timestamp
  updatedAt: Timestamp
}

/**
 * 공개 플러그인 레지스트리
 */
export interface PluginRegistryDocument {
  id: string
  name: string
  description: string
  author: string
  version: string
  type: PluginType
  icon: string
  downloadUrl: string
  homepage?: string
  repository?: string
  downloads: number
  rating: number
  reviews: number
  permissions: PluginPermission[]
  createdAt: Timestamp
  updatedAt: Timestamp
}

// ============================================
// 플러그인 상태
// ============================================

/**
 * 설치된 플러그인의 런타임 상태
 */
export interface InstalledPlugin {
  plugin: Plugin
  isActive: boolean
  settings: PluginSettings
  tools: PluginTool[]
  installedAt: Date
  updatedAt: Date
}

/**
 * 플러그인 실행 통계
 */
export interface PluginStats {
  pluginId: string
  totalCalls: number
  successCalls: number
  failedCalls: number
  averageExecutionTime: number
  lastUsed: Date
}

// ============================================
// 에러 타입
// ============================================

export class PluginError extends Error {
  constructor(
    message: string,
    public pluginId: string,
    public code: PluginErrorCode
  ) {
    super(message)
    this.name = 'PluginError'
  }
}

export enum PluginErrorCode {
  NOT_FOUND = 'NOT_FOUND',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  ALREADY_INSTALLED = 'ALREADY_INSTALLED',
  ALREADY_ACTIVE = 'ALREADY_ACTIVE',
  NOT_ACTIVE = 'NOT_ACTIVE',
  INVALID_SETTINGS = 'INVALID_SETTINGS',
  EXECUTION_ERROR = 'EXECUTION_ERROR',
  TIMEOUT = 'TIMEOUT',
}

