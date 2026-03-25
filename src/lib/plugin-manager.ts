/**
 * Plugin Manager - 플러그인 시스템의 핵심
 * 
 * 플러그인의 생명주기를 관리하고, 도구를 등록하며,
 * 보안 및 권한을 검증합니다.
 */

import {
  Plugin,
  PluginContext,
  PluginTool,
  PluginPermission,
  PluginError,
  PluginErrorCode,
  PluginSettings,
  ToolCall,
  ToolResult,
} from '@/types/plugin'
import { usePluginStore } from '@/stores/pluginStore'

/**
 * 이벤트 핸들러 타입
 */
type EventHandler = (data: any) => void

/**
 * Plugin Manager 클래스
 * Singleton 패턴으로 구현
 */
class PluginManager {
  private static instance: PluginManager
  
  // 등록된 플러그인
  private plugins: Map<string, Plugin> = new Map()
  
  // 활성화된 플러그인
  private activePlugins: Set<string> = new Set()
  
  // 등록된 도구
  private tools: Map<string, { pluginId: string; tool: PluginTool }> = new Map()
  
  // 플러그인 설정
  private settings: Map<string, PluginSettings> = new Map()
  
  // 이벤트 리스너
  private eventListeners: Map<string, Set<EventHandler>> = new Map()
  
  // 실행 타임아웃 (밀리초)
  private readonly EXECUTION_TIMEOUT = 30000 // 30초
  
  private constructor() {
    // Singleton
  }
  
  /**
   * Plugin Manager 인스턴스 가져오기
   */
  public static getInstance(): PluginManager {
    if (!PluginManager.instance) {
      PluginManager.instance = new PluginManager()
    }
    return PluginManager.instance
  }
  
  // ============================================
  // 플러그인 등록 및 관리
  // ============================================
  
  /**
   * 플러그인 등록
   */
  public register(plugin: Plugin): void {
    if (this.plugins.has(plugin.id)) {
      console.log(`[PluginManager] 플러그인이 이미 등록되어 있습니다: ${plugin.name} (${plugin.id})`)
      return // 이미 등록된 경우 조용히 반환
    }
    
    // 권한 검증
    this.validatePermissions(plugin)
    
    // 등록
    this.plugins.set(plugin.id, plugin)
    
    console.log(`[PluginManager] 플러그인 등록됨: ${plugin.name} (${plugin.id})`)
  }
  
  /**
   * 플러그인 활성화
   */
  public async activate(pluginId: string, settings?: PluginSettings): Promise<void> {
    const plugin = this.plugins.get(pluginId)
    if (!plugin) {
      throw new PluginError(
        `플러그인 ${pluginId}을(를) 찾을 수 없습니다.`,
        pluginId,
        PluginErrorCode.NOT_FOUND
      )
    }
    
    if (this.activePlugins.has(pluginId)) {
      console.log(`[PluginManager] 플러그인이 이미 활성화되어 있습니다: ${pluginId}`)
      return
    }
    
    try {
      // 설정 저장
      if (settings) {
        this.settings.set(pluginId, settings)
      }
      
      // Context 생성
      const context = this.createContext(pluginId)
      
      // onInstall 훅 (처음 설치할 때만)
      if (plugin.onInstall && !this.settings.has(pluginId)) {
        await this.executeWithTimeout(
          () => plugin.onInstall!(context),
          `${pluginId}.onInstall`
        )
      }
      
      // onActivate 훅
      if (plugin.onActivate) {
        await this.executeWithTimeout(
          () => plugin.onActivate!(context),
          `${pluginId}.onActivate`
        )
      }
      
      this.activePlugins.add(pluginId)
      
      console.log(`[PluginManager] 플러그인 활성화됨: ${plugin.name} (${pluginId})`)
      
      // 이벤트 발생
      this.emit('plugin:activated', { pluginId })
    } catch (error) {
      console.error(`[PluginManager] 플러그인 활성화 실패: ${pluginId}`, error)
      throw new PluginError(
        `플러그인 활성화 중 오류가 발생했습니다: ${error}`,
        pluginId,
        PluginErrorCode.EXECUTION_ERROR
      )
    }
  }
  
  /**
   * 플러그인 비활성화
   */
  public async deactivate(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId)
    if (!plugin) {
      throw new PluginError(
        `플러그인 ${pluginId}을(를) 찾을 수 없습니다.`,
        pluginId,
        PluginErrorCode.NOT_FOUND
      )
    }
    
    if (!this.activePlugins.has(pluginId)) {
      console.log(`[PluginManager] 플러그인이 이미 비활성화되어 있습니다: ${pluginId}`)
      return
    }
    
    try {
      // Context 생성
      const context = this.createContext(pluginId)
      
      // onDeactivate 훅
      if (plugin.onDeactivate) {
        await this.executeWithTimeout(
          () => plugin.onDeactivate!(context),
          `${pluginId}.onDeactivate`
        )
      }
      
      // 등록된 도구 제거
      for (const [toolName, { pluginId: pid }] of this.tools.entries()) {
        if (pid === pluginId) {
          this.tools.delete(toolName)
        }
      }
      
      this.activePlugins.delete(pluginId)
      
      console.log(`[PluginManager] 플러그인 비활성화됨: ${plugin.name} (${pluginId})`)
      
      // 이벤트 발생
      this.emit('plugin:deactivated', { pluginId })
    } catch (error) {
      console.error(`[PluginManager] 플러그인 비활성화 실패: ${pluginId}`, error)
      throw new PluginError(
        `플러그인 비활성화 중 오류가 발생했습니다: ${error}`,
        pluginId,
        PluginErrorCode.EXECUTION_ERROR
      )
    }
  }
  
  /**
   * 플러그인 제거
   */
  public async unregister(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId)
    if (!plugin) {
      throw new PluginError(
        `플러그인 ${pluginId}을(를) 찾을 수 없습니다.`,
        pluginId,
        PluginErrorCode.NOT_FOUND
      )
    }
    
    // 활성화된 경우 먼저 비활성화
    if (this.activePlugins.has(pluginId)) {
      await this.deactivate(pluginId)
    }
    
    try {
      // Context 생성
      const context = this.createContext(pluginId)
      
      // onUninstall 훅
      if (plugin.onUninstall) {
        await this.executeWithTimeout(
          () => plugin.onUninstall!(context),
          `${pluginId}.onUninstall`
        )
      }
      
      // 정리
      this.plugins.delete(pluginId)
      this.settings.delete(pluginId)
      
      console.log(`[PluginManager] 플러그인 제거됨: ${plugin.name} (${pluginId})`)
      
      // 이벤트 발생
      this.emit('plugin:unregistered', { pluginId })
    } catch (error) {
      console.error(`[PluginManager] 플러그인 제거 실패: ${pluginId}`, error)
      throw new PluginError(
        `플러그인 제거 중 오류가 발생했습니다: ${error}`,
        pluginId,
        PluginErrorCode.EXECUTION_ERROR
      )
    }
  }
  
  // ============================================
  // 도구 관리
  // ============================================
  
  /**
   * 도구 등록
   */
  public registerTool(pluginId: string, tool: PluginTool): void {
    if (this.tools.has(tool.name)) {
      const existing = this.tools.get(tool.name)!
      console.warn(
        `[PluginManager] 도구 이름 충돌: ${tool.name} (기존: ${existing.pluginId}, 새로운: ${pluginId})`
      )
      throw new PluginError(
        `도구 이름 ${tool.name}이(가) 이미 사용 중입니다.`,
        pluginId,
        PluginErrorCode.EXECUTION_ERROR
      )
    }
    
    this.tools.set(tool.name, { pluginId, tool })
    console.log(`[PluginManager] 도구 등록됨: ${tool.name} (${pluginId})`)
  }
  
  /**
   * 도구 제거
   */
  public unregisterTool(pluginId: string, toolName: string): void {
    const entry = this.tools.get(toolName)
    
    if (!entry) {
      console.warn(`[PluginManager] 도구를 찾을 수 없습니다: ${toolName}`)
      return
    }
    
    if (entry.pluginId !== pluginId) {
      throw new PluginError(
        `도구 ${toolName}은(는) 다른 플러그인(${entry.pluginId})에 속해 있습니다.`,
        pluginId,
        PluginErrorCode.PERMISSION_DENIED
      )
    }
    
    this.tools.delete(toolName)
    console.log(`[PluginManager] 도구 제거됨: ${toolName} (${pluginId})`)
  }
  
  /**
   * 사용 가능한 모든 도구 가져오기
   */
  public getAvailableTools(): PluginTool[] {
    return Array.from(this.tools.values()).map((entry) => entry.tool)
  }
  
  /**
   * 특정 도구 가져오기
   */
  public getTool(toolName: string): PluginTool | undefined {
    return this.tools.get(toolName)?.tool
  }
  
  /**
   * 도구 실행
   */
  public async executeTool(toolCall: ToolCall): Promise<ToolResult> {
    const entry = this.tools.get(toolCall.name)
    
    if (!entry) {
      return {
        id: toolCall.id,
        name: toolCall.name,
        result: null,
        error: `도구 ${toolCall.name}을(를) 찾을 수 없습니다.`,
      }
    }
    
    const { pluginId, tool } = entry
    const startTime = Date.now()
    
    try {
      console.log(`[PluginManager] 도구 실행 시작: ${toolCall.name}`, toolCall.parameters)
      
      // 도구 실행 (타임아웃 적용)
      const result = await this.executeWithTimeout(
        () => tool.execute(toolCall.parameters),
        `${pluginId}.${toolCall.name}`
      )
      
      const executionTime = Date.now() - startTime
      
      // 통계 업데이트
      usePluginStore.getState().incrementPluginUsage(pluginId, true, executionTime)
      
      console.log(`[PluginManager] 도구 실행 완료: ${toolCall.name} (${executionTime}ms)`)
      
      return {
        id: toolCall.id,
        name: toolCall.name,
        result,
      }
    } catch (error: any) {
      const executionTime = Date.now() - startTime
      
      // 통계 업데이트
      usePluginStore.getState().incrementPluginUsage(pluginId, false, executionTime)
      
      console.error(`[PluginManager] 도구 실행 실패: ${toolCall.name}`, error)
      
      return {
        id: toolCall.id,
        name: toolCall.name,
        result: null,
        error: error.message || '도구 실행 중 오류가 발생했습니다.',
      }
    }
  }
  
  // ============================================
  // Context 및 헬퍼
  // ============================================
  
  /**
   * Plugin Context 생성
   */
  private createContext(pluginId: string): PluginContext {
    return {
      pluginId,
      
      registerTool: (tool: PluginTool) => {
        this.registerTool(pluginId, tool)
      },
      
      unregisterTool: (toolName: string) => {
        this.unregisterTool(pluginId, toolName)
      },
      
      getSetting: <T = any>(key: string): T | undefined => {
        const settings = this.settings.get(pluginId)
        return settings?.[key] as T
      },
      
      setSetting: async (key: string, value: any) => {
        const settings = this.settings.get(pluginId) || {}
        settings[key] = value
        this.settings.set(pluginId, settings)
        
        // Firestore에도 저장
        await usePluginStore.getState().updatePluginSettings(pluginId, settings)
      },
      
      emit: (event: string, data?: any) => {
        this.emit(event, data)
      },
      
      on: (event: string, handler: EventHandler) => {
        this.on(event, handler)
      },
      
      off: (event: string, handler: EventHandler) => {
        this.off(event, handler)
      },
      
      log: (...args: any[]) => {
        console.log(`[Plugin:${pluginId}]`, ...args)
      },
      
      error: (...args: any[]) => {
        console.error(`[Plugin:${pluginId}]`, ...args)
      },
    }
  }
  
  /**
   * 타임아웃을 적용한 실행
   */
  private async executeWithTimeout<T>(
    fn: () => Promise<T>,
    identifier: string
  ): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<T>((_, reject) =>
        setTimeout(
          () => reject(new Error(`실행 시간 초과: ${identifier}`)),
          this.EXECUTION_TIMEOUT
        )
      ),
    ])
  }
  
  /**
   * 권한 검증
   */
  private validatePermissions(plugin: Plugin): void {
    // 위험한 권한 확인
    const dangerousPermissions = [
      PluginPermission.EXECUTE_CODE,
      PluginPermission.ADMIN,
    ]
    
    const hasDangerousPermissions = plugin.permissions.some((p) =>
      dangerousPermissions.includes(p)
    )
    
    if (hasDangerousPermissions) {
      console.warn(
        `[PluginManager] 플러그인 ${plugin.id}이(가) 위험한 권한을 요청합니다:`,
        plugin.permissions
      )
    }
  }
  
  // ============================================
  // 이벤트 시스템
  // ============================================
  
  /**
   * 이벤트 발생
   */
  private emit(event: string, data?: any): void {
    const listeners = this.eventListeners.get(event)
    if (listeners) {
      for (const handler of listeners) {
        try {
          handler(data)
        } catch (error) {
          console.error(`[PluginManager] 이벤트 핸들러 오류: ${event}`, error)
        }
      }
    }
  }
  
  /**
   * 이벤트 리스너 등록
   */
  private on(event: string, handler: EventHandler): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set())
    }
    this.eventListeners.get(event)!.add(handler)
  }
  
  /**
   * 이벤트 리스너 제거
   */
  private off(event: string, handler: EventHandler): void {
    const listeners = this.eventListeners.get(event)
    if (listeners) {
      listeners.delete(handler)
    }
  }
  
  // ============================================
  // 유틸리티
  // ============================================
  
  /**
   * 등록된 플러그인 목록 가져오기
   */
  public getRegisteredPlugins(): Plugin[] {
    return Array.from(this.plugins.values())
  }
  
  /**
   * 활성화된 플러그인 목록 가져오기
   */
  public getActivePlugins(): Plugin[] {
    return Array.from(this.activePlugins)
      .map((id) => this.plugins.get(id))
      .filter((p): p is Plugin => p !== undefined)
  }
  
  /**
   * 플러그인 정보 가져오기
   */
  public getPlugin(pluginId: string): Plugin | undefined {
    return this.plugins.get(pluginId)
  }
  
  /**
   * 플러그인 활성화 여부 확인
   */
  public isActive(pluginId: string): boolean {
    return this.activePlugins.has(pluginId)
  }
}

// Singleton 인스턴스 export
export const pluginManager = PluginManager.getInstance()

