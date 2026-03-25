'use client'

/**
 * Plugin List - 플러그인 목록 컴포넌트
 */

import { useEffect, useState } from 'react'
import { usePluginStore } from '@/stores/pluginStore'
import { pluginManager } from '@/lib/plugin-manager'
import { Plugin, PluginType } from '@/types/plugin'
import { PluginCard } from './PluginCard'
import { PluginSettingsDialog } from './PluginSettingsDialog'
import { PluginDetailDialog } from './PluginDetailDialog'
import { toast } from 'react-hot-toast'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Search, RefreshCw, Filter } from 'lucide-react'

export function PluginList() {
  const {
    installedPlugins,
    availablePlugins,
    isLoading,
    loadAvailablePlugins,
    loadInstalledPlugins,
    installPlugin,
    uninstallPlugin,
    activatePlugin,
    deactivatePlugin,
  } = usePluginStore()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPlugin, setSelectedPlugin] = useState<Plugin | null>(null)
  const [detailPlugin, setDetailPlugin] = useState<Plugin | null>(null)
  const [loadingPluginId, setLoadingPluginId] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<PluginType | 'all'>('all')
  
  // 필터링된 플러그인
  const filteredPlugins = availablePlugins.filter((plugin) => {
    const matchesSearch = plugin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      plugin.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = typeFilter === 'all' || plugin.type === typeFilter
    return matchesSearch && matchesType
  })
  
  // 초기 로드 (availablePlugins를 먼저 로드한 후 installedPlugins 로드)
  useEffect(() => {
    const loadPlugins = async () => {
      await loadAvailablePlugins() // 먼저 사용 가능한 플러그인 로드
      await loadInstalledPlugins() // 그 다음 설치된 플러그인 로드
      
      // 활성화된 플러그인들을 Plugin Manager에 등록
      const state = usePluginStore.getState()
      for (const installed of state.installedPlugins) {
        if (installed.isActive) {
          try {
            await pluginManager.activate(installed.plugin.id, installed.settings)
            console.log(`[PluginList] ✅ ${installed.plugin.name} 활성화 완료`)
          } catch (error) {
            console.error(`[PluginList] ❌ ${installed.plugin.name} 활성화 실패:`, error)
          }
        }
      }
    }
    loadPlugins()
  }, [loadAvailablePlugins, loadInstalledPlugins])
  
  // 플러그인 설치
  const handleInstall = async (plugin: Plugin) => {
    try {
      setLoadingPluginId(plugin.id)
      
      // 플러그인 설치 (기본적으로 활성화됨)
      await installPlugin(plugin, {})
      
      // Plugin Manager에서 활성화
      await pluginManager.activate(plugin.id, {})
      
      toast.success(`${plugin.name} 플러그인이 설치 및 활성화되었습니다`)
    } catch (error: any) {
      console.error('Plugin install error:', error)
      toast.error(error.message || '플러그인 설치에 실패했습니다')
    } finally {
      setLoadingPluginId(null)
    }
  }
  
  // 플러그인 제거
  const handleUninstall = async (plugin: Plugin) => {
    if (!confirm(`정말 ${plugin.name} 플러그인을 제거하시겠습니까?`)) {
      return
    }
    
    try {
      setLoadingPluginId(plugin.id)
      
      // Plugin Manager에서 먼저 제거
      await pluginManager.unregister(plugin.id)
      
      // Store에서 제거
      await uninstallPlugin(plugin.id)
      
      toast.success(`${plugin.name} 플러그인이 제거되었습니다`)
    } catch (error: any) {
      console.error('Plugin uninstall error:', error)
      toast.error(error.message || '플러그인 제거에 실패했습니다')
    } finally {
      setLoadingPluginId(null)
    }
  }
  
  // 플러그인 활성화/비활성화 토글
  const handleToggleActive = async (plugin: Plugin, isActive: boolean) => {
    try {
      setLoadingPluginId(plugin.id)
      
      if (isActive) {
        // 비활성화
        await pluginManager.deactivate(plugin.id)
        await deactivatePlugin(plugin.id)
        toast.success(`${plugin.name} 플러그인이 비활성화되었습니다`)
      } else {
        // 활성화
        const settings = installedPlugins.find(p => p.plugin.id === plugin.id)?.settings || {}
        await pluginManager.activate(plugin.id, settings)
        await activatePlugin(plugin.id)
        toast.success(`${plugin.name} 플러그인이 활성화되었습니다`)
      }
    } catch (error: any) {
      console.error('Plugin toggle error:', error)
      toast.error(error.message || '플러그인 상태 변경에 실패했습니다')
    } finally {
      setLoadingPluginId(null)
    }
  }
  
  // 플러그인 설정
  const handleSettings = (plugin: Plugin) => {
    setSelectedPlugin(plugin)
  }
  
  // 플러그인 상세
  const handleDetail = (plugin: Plugin) => {
    setDetailPlugin(plugin)
  }
  
  // 새로고침
  const handleRefresh = async () => {
    await loadAvailablePlugins()
    await loadInstalledPlugins()
    toast.success('플러그인 목록이 새로고침되었습니다')
  }
  
  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">플러그인</h2>
          <p className="text-muted-foreground">
            AI의 기능을 확장하는 플러그인을 관리하세요
          </p>
        </div>
        
        <Button variant="outline" size="sm" onClick={handleRefresh}>
          <RefreshCw className="w-4 h-4 mr-2" />
          새로고침
        </Button>
      </div>
      
      {/* 검색 및 필터 */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="플러그인 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        {/* 타입 필터 */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as PluginType | 'all')}
            className="px-3 py-2 border rounded-md bg-background"
          >
            <option value="all">모든 타입</option>
            <option value="tool">도구형</option>
            <option value="data-source">데이터 소스</option>
            <option value="renderer">렌더러</option>
            <option value="middleware">미들웨어</option>
            <option value="integration">통합</option>
          </select>
        </div>
      </div>
      
      {/* 탭 */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all">
            모두 ({availablePlugins.length})
          </TabsTrigger>
          <TabsTrigger value="installed">
            설치됨 ({installedPlugins.length})
          </TabsTrigger>
          <TabsTrigger value="active">
            활성화 ({installedPlugins.filter(p => p.isActive).length})
          </TabsTrigger>
        </TabsList>
        
        {/* 모든 플러그인 */}
        <TabsContent value="all" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlugins.map((plugin) => {
              const installed = installedPlugins.find(p => p.plugin.id === plugin.id)
              return (
                <PluginCard
                  key={plugin.id}
                  plugin={plugin}
                  isInstalled={!!installed}
                  isActive={installed?.isActive || false}
                  isLoading={loadingPluginId === plugin.id}
                  onInstall={() => handleInstall(plugin)}
                  onUninstall={() => handleUninstall(plugin)}
                  onToggleActive={() => handleToggleActive(plugin, installed?.isActive || false)}
                  onSettings={() => handleSettings(plugin)}
                  onDetail={() => handleDetail(plugin)}
                />
              )
            })}
          </div>
          
          {filteredPlugins.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              검색 결과가 없습니다
            </div>
          )}
        </TabsContent>
        
        {/* 설치된 플러그인 */}
        <TabsContent value="installed" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {installedPlugins.map((installed) => (
              <PluginCard
                key={installed.plugin.id}
                plugin={installed.plugin}
                isInstalled={true}
                isActive={installed.isActive}
                isLoading={loadingPluginId === installed.plugin.id}
                onInstall={() => {}}
                onUninstall={() => handleUninstall(installed.plugin)}
                onToggleActive={() => handleToggleActive(installed.plugin, installed.isActive)}
                onSettings={() => handleSettings(installed.plugin)}
                onDetail={() => handleDetail(installed.plugin)}
              />
            ))}
          </div>
          
          {installedPlugins.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              설치된 플러그인이 없습니다
            </div>
          )}
        </TabsContent>
        
        {/* 활성화된 플러그인 */}
        <TabsContent value="active" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {installedPlugins
              .filter(p => p.isActive)
              .map((installed) => (
                <PluginCard
                  key={installed.plugin.id}
                  plugin={installed.plugin}
                  isInstalled={true}
                  isActive={true}
                  isLoading={loadingPluginId === installed.plugin.id}
                  onInstall={() => {}}
                  onUninstall={() => handleUninstall(installed.plugin)}
                  onToggleActive={() => handleToggleActive(installed.plugin, true)}
                  onSettings={() => handleSettings(installed.plugin)}
                  onDetail={() => handleDetail(installed.plugin)}
                />
              ))}
          </div>
          
          {installedPlugins.filter(p => p.isActive).length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              활성화된 플러그인이 없습니다
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      {/* 설정 대화상자 */}
      <PluginSettingsDialog
        plugin={selectedPlugin}
        isOpen={!!selectedPlugin}
        onClose={() => setSelectedPlugin(null)}
      />
      
      {/* 상세 정보 대화상자 */}
      <PluginDetailDialog
        plugin={detailPlugin}
        isOpen={!!detailPlugin}
        onClose={() => setDetailPlugin(null)}
        onInstall={() => detailPlugin && handleInstall(detailPlugin)}
        isInstalled={!!detailPlugin && installedPlugins.some(p => p.plugin.id === detailPlugin.id)}
      />
    </div>
  )
}

