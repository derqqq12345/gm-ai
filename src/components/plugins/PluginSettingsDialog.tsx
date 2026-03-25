'use client'

/**
 * Plugin Settings Dialog - 플러그인 설정 대화상자
 */

import { useState, useEffect } from 'react'
import { Plugin, PluginSettings } from '@/types/plugin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { usePluginStore } from '@/stores/pluginStore'
import { pluginManager } from '@/lib/plugin-manager'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'

interface PluginSettingsDialogProps {
  plugin: Plugin | null
  isOpen: boolean
  onClose: () => void
}

export function PluginSettingsDialog({
  plugin,
  isOpen,
  onClose,
}: PluginSettingsDialogProps) {
  const { updatePluginSettings, getPluginSettings } = usePluginStore()
  const [settings, setSettings] = useState<PluginSettings>({})
  const [isSaving, setIsSaving] = useState(false)
  
  // 플러그인이 변경되면 설정 로드
  useEffect(() => {
    if (plugin) {
      const currentSettings = getPluginSettings(plugin.id) || {}
      setSettings(currentSettings)
    }
  }, [plugin, getPluginSettings])
  
  if (!plugin) return null
  
  const hasSettings = plugin.settings && Object.keys(plugin.settings).length > 0
  
  // 설정 저장
  const handleSave = async () => {
    if (!plugin) return
    
    try {
      setIsSaving(true)
      
      // Store에 저장
      await updatePluginSettings(plugin.id, settings)
      
      // Plugin Manager에 적용
      const isActive = pluginManager.isActive(plugin.id)
      if (isActive) {
        // 활성화된 플러그인은 재시작 필요
        await pluginManager.deactivate(plugin.id)
        await pluginManager.activate(plugin.id, settings)
      }
      
      toast.success('설정이 저장되었습니다')
      onClose()
    } catch (error: any) {
      console.error('Settings save error:', error)
      toast.error(error.message || '설정 저장에 실패했습니다')
    } finally {
      setIsSaving(false)
    }
  }
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <span className="text-3xl">{plugin.icon || '🔌'}</span>
            <div>
              <DialogTitle>{plugin.name} 설정</DialogTitle>
              <DialogDescription>
                v{plugin.version} • {plugin.author}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="py-4">
          {!hasSettings ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>이 플러그인은 설정이 필요하지 않습니다.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(plugin.settings!).map(([key, schema]) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={key}>
                    {schema.label}
                    {schema.required && (
                      <span className="text-destructive ml-1">*</span>
                    )}
                  </Label>
                  
                  {schema.description && (
                    <p className="text-xs text-muted-foreground">
                      {schema.description}
                    </p>
                  )}
                  
                  {schema.type === 'boolean' ? (
                    <select
                      id={key}
                      value={settings[key]?.toString() || schema.default?.toString() || 'false'}
                      onChange={(e) => setSettings({
                        ...settings,
                        [key]: e.target.value === 'true'
                      })}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                  ) : schema.type === 'select' ? (
                    <select
                      id={key}
                      value={settings[key] || schema.default || ''}
                      onChange={(e) => setSettings({
                        ...settings,
                        [key]: e.target.value
                      })}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="">선택하세요</option>
                      {schema.options?.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : schema.type === 'number' ? (
                    <Input
                      id={key}
                      type="number"
                      value={settings[key] ?? schema.default ?? ''}
                      onChange={(e) => setSettings({
                        ...settings,
                        [key]: Number(e.target.value)
                      })}
                      min={schema.min}
                      max={schema.max}
                    />
                  ) : (
                    <Input
                      id={key}
                      type={schema.secret ? 'password' : 'text'}
                      value={settings[key] || schema.default || ''}
                      onChange={(e) => setSettings({
                        ...settings,
                        [key]: e.target.value
                      })}
                      placeholder={schema.label}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
          >
            취소
          </Button>
          {hasSettings && (
            <Button
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  저장 중...
                </>
              ) : (
                '저장'
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

