/**
 * Plugin Store - 플러그인 상태 관리
 * 
 * Zustand 기반으로 플러그인의 설치, 활성화, 설정을 관리합니다.
 */

import { create } from 'zustand'
import {
  Plugin,
  PluginSettings,
  InstalledPlugin,
  PluginStats,
  PluginDocument,
} from '@/types/plugin'
import { auth, db } from '@/lib/firebase'
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'

interface PluginState {
  // 상태
  installedPlugins: InstalledPlugin[]
  availablePlugins: Plugin[]
  isLoading: boolean
  error: string | null
  stats: Record<string, PluginStats>
  
  // 액션
  loadInstalledPlugins: () => Promise<void>
  loadAvailablePlugins: () => Promise<void>
  installPlugin: (plugin: Plugin, settings?: PluginSettings) => Promise<void>
  uninstallPlugin: (pluginId: string) => Promise<void>
  activatePlugin: (pluginId: string) => Promise<void>
  deactivatePlugin: (pluginId: string) => Promise<void>
  updatePluginSettings: (pluginId: string, settings: PluginSettings) => Promise<void>
  getPluginSettings: (pluginId: string) => PluginSettings | undefined
  isPluginInstalled: (pluginId: string) => boolean
  isPluginActive: (pluginId: string) => boolean
  getInstalledPlugin: (pluginId: string) => InstalledPlugin | undefined
  clearError: () => void
  
  // 통계
  incrementPluginUsage: (pluginId: string, success: boolean, executionTime: number) => void
}

export const usePluginStore = create<PluginState>((set, get) => ({
  // 초기 상태
  installedPlugins: [],
  availablePlugins: [],
  isLoading: false,
  error: null,
  stats: {},
  
  // 설치된 플러그인 로드
  loadInstalledPlugins: async () => {
    try {
      set({ isLoading: true, error: null })
      
      const user = auth.currentUser
      if (!user) {
        set({ installedPlugins: [], isLoading: false })
        return
      }
      
      // availablePlugins가 로드되어 있는지 확인
      const state = get()
      if (state.availablePlugins.length === 0) {
        console.warn('[PluginStore] availablePlugins가 비어있습니다. 먼저 loadAvailablePlugins를 호출하세요.')
        // 직접 로드
        const { BUILTIN_PLUGINS } = await import('@/lib/plugins-registry')
        set({ availablePlugins: BUILTIN_PLUGINS })
      }
      
      console.log('[PluginStore] 설치된 플러그인 로드 중...')
      
      // Firestore에서 사용자의 플러그인 문서 가져오기
      const pluginsRef = collection(db, 'plugins')
      const q = query(
        pluginsRef,
        where('userId', '==', user.uid)
      )
      
      const snapshot = await getDocs(q)
      console.log(`[PluginStore] Firestore에서 ${snapshot.size}개의 플러그인 문서를 찾았습니다.`)
      
      const plugins: InstalledPlugin[] = []
      const currentAvailablePlugins = get().availablePlugins
      
      for (const docSnap of snapshot.docs) {
        const data = docSnap.data() as PluginDocument
        console.log(`[PluginStore] 문서 처리 중: ${data.pluginId}`, data)
        
        // 플러그인 정의를 availablePlugins에서 찾기
        const pluginDef = currentAvailablePlugins.find(p => p.id === data.pluginId)
        
        if (pluginDef) {
          plugins.push({
            plugin: pluginDef,
            isActive: data.isActive,
            settings: data.settings || {},
            tools: [],
            installedAt: data.installedAt.toDate(),
            updatedAt: data.updatedAt.toDate(),
          })
          console.log(`[PluginStore] ✅ ${pluginDef.name} (${data.pluginId}) 로드 완료`)
        } else {
          console.warn(`[PluginStore] ⚠️ 플러그인 정의를 찾을 수 없습니다: ${data.pluginId}`)
        }
      }
      
      console.log(`[PluginStore] 총 ${plugins.length}개의 설치된 플러그인 로드 완료`)
      set({ installedPlugins: plugins, isLoading: false })
    } catch (error) {
      console.error('[PluginStore] 플러그인 로드 실패:', error)
      set({
        error: '플러그인을 불러오는 중 오류가 발생했습니다.',
        isLoading: false,
      })
    }
  },
  
  // 사용 가능한 플러그인 로드 (내장 + 공개 레지스트리)
  loadAvailablePlugins: async () => {
    try {
      set({ isLoading: true, error: null })
      
      // 내장 플러그인 로드
      const { BUILTIN_PLUGINS } = await import('@/lib/plugins-registry')
      
      // 나중에 Firestore의 plugin_registry 컬렉션에서 추가로 가져올 예정
      
      set({ availablePlugins: BUILTIN_PLUGINS, isLoading: false })
    } catch (error) {
      console.error('Failed to load available plugins:', error)
      set({
        error: '사용 가능한 플러그인을 불러오는 중 오류가 발생했습니다.',
        isLoading: false,
      })
    }
  },
  
  // 플러그인 설치
  installPlugin: async (plugin: Plugin, settings: PluginSettings = {}) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('로그인이 필요합니다.')
      
      // 이미 설치되어 있는지 확인
      if (get().isPluginInstalled(plugin.id)) {
        console.log(`[PluginStore] 플러그인이 이미 설치되어 있습니다: ${plugin.id}`)
        throw new Error('이미 설치된 플러그인입니다.')
      }
      
      set({ isLoading: true, error: null })
      
      console.log(`[PluginStore] 플러그인 설치 중: ${plugin.name} (${plugin.id})`)
      
      // Firestore에 저장
      const pluginDocRef = doc(db, 'plugins', `${user.uid}_${plugin.id}`)
      
      const pluginDoc: Omit<PluginDocument, 'installedAt' | 'updatedAt'> & {
        installedAt: any
        updatedAt: any
      } = {
        id: pluginDocRef.id,
        userId: user.uid,
        pluginId: plugin.id,
        version: plugin.version,
        isActive: true, // 설치 시 기본적으로 활성화
        settings: settings,
        installedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
      
      await setDoc(pluginDocRef, pluginDoc)
      console.log(`[PluginStore] ✅ Firestore에 저장 완료: ${plugin.id}`)
      
      // 로컬 상태 업데이트
      const installedPlugin: InstalledPlugin = {
        plugin,
        isActive: true, // 설치 시 기본적으로 활성화
        settings,
        tools: [],
        installedAt: new Date(),
        updatedAt: new Date(),
      }
      
      set((state) => ({
        installedPlugins: [...state.installedPlugins, installedPlugin],
        isLoading: false,
      }))
      
      console.log(`[PluginStore] ✅ 로컬 상태 업데이트 완료: ${plugin.id}`)
      
      // onInstall 훅 호출은 pluginManager에서 처리
    } catch (error: any) {
      console.error('[PluginStore] 플러그인 설치 실패:', error)
      set({
        error: error.message || '플러그인 설치 중 오류가 발생했습니다.',
        isLoading: false,
      })
      throw error
    }
  },
  
  // 플러그인 제거
  uninstallPlugin: async (pluginId: string) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('로그인이 필요합니다.')
      
      set({ isLoading: true, error: null })
      
      // Firestore에서 삭제
      const pluginDocRef = doc(db, 'plugins', `${user.uid}_${pluginId}`)
      await deleteDoc(pluginDocRef)
      
      // 로컬 상태 업데이트
      set((state) => ({
        installedPlugins: state.installedPlugins.filter(
          (p) => p.plugin.id !== pluginId
        ),
        isLoading: false,
      }))
      
      // onUninstall 훅 호출은 pluginManager에서 처리
    } catch (error: any) {
      console.error('Failed to uninstall plugin:', error)
      set({
        error: error.message || '플러그인 제거 중 오류가 발생했습니다.',
        isLoading: false,
      })
      throw error
    }
  },
  
  // 플러그인 활성화
  activatePlugin: async (pluginId: string) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('로그인이 필요합니다.')
      
      const installed = get().getInstalledPlugin(pluginId)
      if (!installed) throw new Error('설치되지 않은 플러그인입니다.')
      
      if (installed.isActive) return // 이미 활성화됨
      
      set({ isLoading: true, error: null })
      
      // Firestore 업데이트
      const pluginDocRef = doc(db, 'plugins', `${user.uid}_${pluginId}`)
      await updateDoc(pluginDocRef, {
        isActive: true,
        updatedAt: serverTimestamp(),
      })
      
      // 로컬 상태 업데이트
      set((state) => ({
        installedPlugins: state.installedPlugins.map((p) =>
          p.plugin.id === pluginId
            ? { ...p, isActive: true, updatedAt: new Date() }
            : p
        ),
        isLoading: false,
      }))
      
      // onActivate 훅 호출은 pluginManager에서 처리
    } catch (error: any) {
      console.error('Failed to activate plugin:', error)
      set({
        error: error.message || '플러그인 활성화 중 오류가 발생했습니다.',
        isLoading: false,
      })
      throw error
    }
  },
  
  // 플러그인 비활성화
  deactivatePlugin: async (pluginId: string) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('로그인이 필요합니다.')
      
      const installed = get().getInstalledPlugin(pluginId)
      if (!installed) throw new Error('설치되지 않은 플러그인입니다.')
      
      if (!installed.isActive) return // 이미 비활성화됨
      
      set({ isLoading: true, error: null })
      
      // Firestore 업데이트
      const pluginDocRef = doc(db, 'plugins', `${user.uid}_${pluginId}`)
      await updateDoc(pluginDocRef, {
        isActive: false,
        updatedAt: serverTimestamp(),
      })
      
      // 로컬 상태 업데이트
      set((state) => ({
        installedPlugins: state.installedPlugins.map((p) =>
          p.plugin.id === pluginId
            ? { ...p, isActive: false, updatedAt: new Date() }
            : p
        ),
        isLoading: false,
      }))
      
      // onDeactivate 훅 호출은 pluginManager에서 처리
    } catch (error: any) {
      console.error('Failed to deactivate plugin:', error)
      set({
        error: error.message || '플러그인 비활성화 중 오류가 발생했습니다.',
        isLoading: false,
      })
      throw error
    }
  },
  
  // 플러그인 설정 업데이트
  updatePluginSettings: async (pluginId: string, settings: PluginSettings) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('로그인이 필요합니다.')
      
      const installed = get().getInstalledPlugin(pluginId)
      if (!installed) throw new Error('설치되지 않은 플러그인입니다.')
      
      set({ isLoading: true, error: null })
      
      // Firestore 업데이트
      const pluginDocRef = doc(db, 'plugins', `${user.uid}_${pluginId}`)
      await updateDoc(pluginDocRef, {
        settings,
        updatedAt: serverTimestamp(),
      })
      
      // 로컬 상태 업데이트
      set((state) => ({
        installedPlugins: state.installedPlugins.map((p) =>
          p.plugin.id === pluginId
            ? { ...p, settings, updatedAt: new Date() }
            : p
        ),
        isLoading: false,
      }))
    } catch (error: any) {
      console.error('Failed to update plugin settings:', error)
      set({
        error: error.message || '플러그인 설정 업데이트 중 오류가 발생했습니다.',
        isLoading: false,
      })
      throw error
    }
  },
  
  // 플러그인 설정 가져오기
  getPluginSettings: (pluginId: string) => {
    const installed = get().getInstalledPlugin(pluginId)
    return installed?.settings
  },
  
  // 플러그인 설치 여부 확인
  isPluginInstalled: (pluginId: string) => {
    return get().installedPlugins.some((p) => p.plugin.id === pluginId)
  },
  
  // 플러그인 활성화 여부 확인
  isPluginActive: (pluginId: string) => {
    const installed = get().getInstalledPlugin(pluginId)
    return installed?.isActive || false
  },
  
  // 설치된 플러그인 가져오기
  getInstalledPlugin: (pluginId: string) => {
    return get().installedPlugins.find((p) => p.plugin.id === pluginId)
  },
  
  // 에러 초기화
  clearError: () => {
    set({ error: null })
  },
  
  // 플러그인 사용 통계 업데이트
  incrementPluginUsage: (pluginId: string, success: boolean, executionTime: number) => {
    set((state) => {
      const currentStats = state.stats[pluginId] || {
        pluginId,
        totalCalls: 0,
        successCalls: 0,
        failedCalls: 0,
        averageExecutionTime: 0,
        lastUsed: new Date(),
      }
      
      const totalCalls = currentStats.totalCalls + 1
      const successCalls = success
        ? currentStats.successCalls + 1
        : currentStats.successCalls
      const failedCalls = success
        ? currentStats.failedCalls
        : currentStats.failedCalls + 1
      
      // 평균 실행 시간 계산
      const averageExecutionTime =
        (currentStats.averageExecutionTime * currentStats.totalCalls + executionTime) /
        totalCalls
      
      return {
        stats: {
          ...state.stats,
          [pluginId]: {
            pluginId,
            totalCalls,
            successCalls,
            failedCalls,
            averageExecutionTime,
            lastUsed: new Date(),
          },
        },
      }
    })
  },
}))

