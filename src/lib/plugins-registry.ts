/**
 * Plugins Registry - 내장 플러그인 등록
 * 
 * 앱 시작 시 내장 플러그인을 자동으로 등록합니다.
 */

import { pluginManager } from './plugin-manager'
import { CalculatorPlugin } from '@/plugins/calculator.plugin'
import { WebSearchPlugin } from '@/plugins/web-search.plugin'
import { WeatherPlugin } from '@/plugins/weather.plugin'
import { TranslationPlugin } from '@/plugins/translation.plugin'
import { Plugin } from '@/types/plugin'

/**
 * 내장 플러그인 목록
 */
export const BUILTIN_PLUGINS: Plugin[] = [
  CalculatorPlugin,
  WebSearchPlugin,
  WeatherPlugin,
  TranslationPlugin,
]

/**
 * 초기화 상태 플래그
 */
let isInitialized = false

/**
 * 내장 플러그인 초기화
 * 
 * 이 함수는 앱이 시작할 때 한 번 호출되어야 합니다.
 * 여러 번 호출되어도 한 번만 실행됩니다.
 */
export function initializeBuiltinPlugins(): void {
  // 이미 초기화되었으면 스킵
  if (isInitialized) {
    console.log('[PluginsRegistry] 이미 초기화되어 있습니다.')
    return
  }
  
  console.log('[PluginsRegistry] 내장 플러그인 초기화 시작...')
  
  for (const plugin of BUILTIN_PLUGINS) {
    try {
      pluginManager.register(plugin)
      console.log(`[PluginsRegistry] ✅ ${plugin.name} (${plugin.id}) 등록 완료`)
    } catch (error) {
      console.error(`[PluginsRegistry] ❌ ${plugin.name} (${plugin.id}) 등록 실패:`, error)
    }
  }
  
  isInitialized = true
  console.log(`[PluginsRegistry] 총 ${BUILTIN_PLUGINS.length}개의 내장 플러그인 등록 완료`)
}

/**
 * 초기화 상태 확인
 */
export function isPluginsInitialized(): boolean {
  return isInitialized
}

/**
 * 내장 플러그인인지 확인
 */
export function isBuiltinPlugin(pluginId: string): boolean {
  return BUILTIN_PLUGINS.some(p => p.id === pluginId)
}

/**
 * 내장 플러그인 가져오기
 */
export function getBuiltinPlugin(pluginId: string): Plugin | undefined {
  return BUILTIN_PLUGINS.find(p => p.id === pluginId)
}

