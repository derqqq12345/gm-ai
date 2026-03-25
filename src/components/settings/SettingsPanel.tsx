'use client'

import { useState, useEffect } from 'react'
import { X, Zap, Scale, Sparkles } from 'lucide-react'
import { ModelSettings } from '@/types'
import { ParameterSlider } from './ParameterSlider'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SettingsPanelProps {
  isOpen: boolean
  onClose: () => void
  currentSettings: ModelSettings
  onSettingsChange: (settings: ModelSettings) => void
}

const presets = {
  precise: {
    name: '정확',
    icon: Scale,
    description: '정확하고 일관된 응답',
    settings: {
      temperature: 0.3,
      maxTokens: 2000,
      topP: 0.9,
    },
  },
  balanced: {
    name: '균형',
    icon: Zap,
    description: '균형잡힌 응답',
    settings: {
      temperature: 0.7,
      maxTokens: 2000,
      topP: 0.9,
    },
  },
  creative: {
    name: '창의적',
    icon: Sparkles,
    description: '창의적이고 다양한 응답',
    settings: {
      temperature: 1.0,
      maxTokens: 2000,
      topP: 0.95,
    },
  },
}

export function SettingsPanel({
  isOpen,
  onClose,
  currentSettings,
  onSettingsChange,
}: SettingsPanelProps) {
  const [settings, setSettings] = useState<ModelSettings>(currentSettings)

  useEffect(() => {
    setSettings(currentSettings)
  }, [currentSettings])

  const handlePreset = (presetKey: keyof typeof presets) => {
    const preset = presets[presetKey]
    const newSettings = {
      ...settings,
      ...preset.settings,
    }
    setSettings(newSettings)
    onSettingsChange(newSettings)
  }

  const handleChange = (key: keyof ModelSettings, value: any) => {
    const newSettings = { ...settings, [key]: value }
    setSettings(newSettings)
    onSettingsChange(newSettings)
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-background border-l z-50 overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">설정</h2>
            <button
              onClick={onClose}
              className="rounded-md p-2 hover:bg-muted transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Presets */}
          <div>
            <h3 className="text-sm font-medium mb-3">프리셋</h3>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(presets).map(([key, preset]) => {
                const Icon = preset.icon
                return (
                  <button
                    key={key}
                    onClick={() => handlePreset(key as keyof typeof presets)}
                    className={cn(
                      'flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all',
                      'hover:border-primary hover:bg-muted/50'
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-xs font-medium">{preset.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Parameters */}
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium mb-4">파라미터</h3>
              <div className="space-y-6">
                <ParameterSlider
                  label="Temperature"
                  value={settings.temperature}
                  min={0}
                  max={2}
                  step={0.1}
                  onChange={(value) => handleChange('temperature', value)}
                  description="응답의 창의성을 조절합니다 (낮을수록 일관적, 높을수록 창의적)"
                />

                <ParameterSlider
                  label="Max Tokens"
                  value={settings.maxTokens}
                  min={100}
                  max={4000}
                  step={100}
                  onChange={(value) => handleChange('maxTokens', value)}
                  description="생성할 최대 토큰 수 (응답 길이)"
                />

                <ParameterSlider
                  label="Top P"
                  value={settings.topP}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(value) => handleChange('topP', value)}
                  description="단어 선택의 다양성을 조절합니다"
                />
              </div>
            </div>

            {/* System Prompt */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                시스템 프롬프트
              </label>
              <textarea
                value={settings.systemPrompt}
                onChange={(e) => handleChange('systemPrompt', e.target.value)}
                placeholder="AI의 역할과 행동 방식을 정의하세요..."
                className={cn(
                  'w-full min-h-[120px] p-3 rounded-lg border bg-background',
                  'text-sm resize-none',
                  'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                  'placeholder:text-muted-foreground'
                )}
              />
              <p className="text-xs text-muted-foreground mt-2">
                AI가 어떻게 응답할지 지시합니다
              </p>
            </div>
          </div>

          {/* Reset Button */}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => handlePreset('balanced')}
          >
            기본값으로 재설정
          </Button>
        </div>
      </div>
    </>
  )
}

