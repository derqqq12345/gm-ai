'use client'

import { getAllActiveModels } from '@/config/models'
import { cn } from '@/lib/utils'
import { Check, Zap, Brain, X, Eye, Sparkles } from 'lucide-react'

interface ModelSelectorProps {
  currentModel: string
  onSelect: (modelId: string) => void
  onClose: () => void
}

export function ModelSelector({ currentModel, onSelect, onClose }: ModelSelectorProps) {
  const models = getAllActiveModels()

  // 모델별 아이콘 결정
  const getModelIcon = (modelId: string) => {
    if (modelId === 'gm-2.5') {
      return <Eye className="h-5 w-5 text-white" />
    } else if (modelId === 'gm-2.0') {
      return <Brain className="h-5 w-5 text-white" />
    } else {
      return <Zap className="h-5 w-5 text-white" />
    }
  }

  // 모델별 그라디언트 색상
  const getModelGradient = (modelId: string) => {
    if (modelId === 'gm-2.5') {
      return "bg-gradient-to-br from-purple-500 to-pink-500"
    } else if (modelId === 'gm-2.0') {
      return "bg-gradient-to-br from-secondary to-primary"
    } else {
      return "bg-gradient-to-br from-primary to-primary/80"
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      
      {/* Dropdown */}
      <div className="absolute top-16 left-6 right-6 md:left-auto md:right-auto md:w-96 bg-card border-2 border-border rounded-xl shadow-2xl z-50 overflow-hidden animate-fade-in-up">
        <div className="bg-gradient-to-r from-primary/10 via-secondary/10 to-primary/10 px-4 py-3 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-foreground">모델 선택</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <div className="p-2 max-h-[60vh] overflow-y-auto">
          {models.map((model) => (
            <button
              key={model.id}
              onClick={() => onSelect(model.id)}
              className={cn(
                "w-full flex items-start gap-3 p-4 rounded-lg transition-all duration-200 group",
                currentModel === model.id
                  ? "bg-primary/10 border-2 border-primary/50"
                  : "hover:bg-muted/50 border-2 border-transparent"
              )}
            >
              {/* Icon */}
              <div className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-110",
                getModelGradient(model.id)
              )}>
                {getModelIcon(model.id)}
              </div>

              {/* Info */}
              <div className="flex-1 text-left">
                <div className="flex items-center gap-2 mb-1">
                  <span className={cn(
                    "font-bold",
                    currentModel === model.id
                      ? "bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
                      : "text-foreground"
                  )}>
                    {model.name}
                  </span>
                  {model.id === 'gm-2.5' && (
                    <span className="text-[10px] px-2 py-0.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full font-bold animate-pulse">
                      LATEST
                    </span>
                  )}
                  {model.id === 'gm-2.0' && (
                    <span className="text-[10px] px-2 py-0.5 bg-gradient-to-r from-secondary to-primary text-white rounded-full font-bold">
                      NEW
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {model.description}
                </p>
                
                {/* Features */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {model.id === 'gm-2.5' ? (
                    <>
                      <span className="text-[10px] px-2 py-0.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-md font-medium">
                        🖼️ 이미지 분석
                      </span>
                      <span className="text-[10px] px-2 py-0.5 bg-pink-500/10 text-pink-600 dark:text-pink-400 rounded-md font-medium">
                        고급 맥락 이해
                      </span>
                      <span className="text-[10px] px-2 py-0.5 bg-primary/10 text-primary rounded-md font-medium">
                        11B 파라미터
                      </span>
                    </>
                  ) : model.id === 'gm-2.0' ? (
                    <>
                      <span className="text-[10px] px-2 py-0.5 bg-secondary/10 text-secondary rounded-md font-medium">
                        대화 맥락 이해
                      </span>
                      <span className="text-[10px] px-2 py-0.5 bg-primary/10 text-primary rounded-md font-medium">
                        9B 파라미터
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] px-2 py-0.5 bg-primary/10 text-primary rounded-md font-medium">
                        빠른 응답
                      </span>
                      <span className="text-[10px] px-2 py-0.5 bg-secondary/10 text-secondary rounded-md font-medium">
                        8B 파라미터
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Check */}
              {currentModel === model.id && (
                <div className="shrink-0">
                  <div className="rounded-full bg-primary p-1">
                    <Check className="h-3 w-3 text-primary-foreground" />
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="bg-muted/30 px-4 py-3 border-t text-xs text-muted-foreground text-center">
          ✨ GM 2.5는 이미지 분석과 고급 대화 이해가 가능합니다
        </div>
      </div>
    </>
  )
}

