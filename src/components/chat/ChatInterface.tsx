'use client'

import { useState } from 'react'
import { useChatStore } from '@/stores/chatStore'
import { MessageList } from './MessageList'
import { MessageInput } from './MessageInput'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { PluginToolsPanel } from '@/components/plugins/PluginToolsPanel'
import { Settings, RefreshCw, Sparkles, Image as ImageIcon } from 'lucide-react'
import { ModelSettings } from '@/types'
import { Button } from '@/components/ui/button'
import { ModelSelector } from './ModelSelector'
import { getModel } from '@/config/models'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

export function ChatInterface() {
  const {
    currentConversationId,
    conversations,
    messages,
    isLoading,
    isStreaming,
    sendStreamingMessage,
    regenerateLastResponse,
    updateConversationModel,
  } = useChatStore()

  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [tempSettings, setTempSettings] = useState<ModelSettings>({
    temperature: 0.7,
    maxTokens: 2000,
    topP: 0.9,
    systemPrompt: '당신은 친절하고 도움이 되는 AI 어시스턴트입니다.',
  })
  const [showModelSelector, setShowModelSelector] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [draggedImages, setDraggedImages] = useState<string[]>([])

  const currentMessages = currentConversationId
    ? messages[currentConversationId] || []
    : []

  const currentConversation = conversations.find(
    (c) => c.id === currentConversationId
  )

  // 2.5 이상 모델인지 확인 (이미지 지원)
  const supportsImages = currentConversation && 
    parseFloat(currentConversation.model.replace('gm-', '')) >= 2.5

  // 파일을 base64로 변환
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  // 드래그 앤 드롭 핸들러
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (supportsImages && !isLoading && !isStreaming) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    // 실제로 컨테이너를 벗어났는지 확인
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX
    const y = e.clientY
    if (x <= rect.left || x >= rect.right || y <= rect.top || y >= rect.bottom) {
      setIsDragging(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    if (!supportsImages || isLoading || isStreaming) return

    const files = e.dataTransfer.files
    if (!files || files.length === 0) return

    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'))
    
    if (imageFiles.length === 0) {
      toast.error('이미지 파일만 업로드할 수 있습니다')
      return
    }

    if (imageFiles.length > 4) {
      toast.error('이미지는 최대 4개까지 업로드할 수 있습니다')
      return
    }

    // 파일 크기 체크
    for (const file of imageFiles) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}이(가) 너무 큽니다 (최대 10MB)`)
        return
      }
    }

    try {
      const base64Images = await Promise.all(imageFiles.map(file => fileToBase64(file)))
      setDraggedImages(base64Images)
      toast.success(`${base64Images.length}개의 이미지가 추가되었습니다`)
    } catch (error) {
      console.error('이미지 로드 실패:', error)
      toast.error('이미지 로드에 실패했습니다')
    }
  }

  const handleSendMessage = async (content: string, images?: string[]) => {
    if (!currentConversationId) return
    await sendStreamingMessage(content, tempSettings, images)
    setDraggedImages([]) // 전송 후 이미지 초기화
  }

  const handleRegenerate = async () => {
    await regenerateLastResponse()
  }

  const handleModelChange = async (modelId: string) => {
    if (currentConversationId) {
      await updateConversationModel(currentConversationId, modelId)
      setShowModelSelector(false)
    }
  }

  const canRegenerate = currentMessages.length > 0 && 
    currentMessages[currentMessages.length - 1]?.role === 'assistant' &&
    !isLoading && !isStreaming

  return (
    <div 
      className={cn(
        "flex h-full flex-col bg-gradient-to-b from-background to-muted/20 relative",
        isDragging && supportsImages && "bg-primary/5"
      )}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* 드래그 오버레이 - 전체 화면 */}
      {isDragging && supportsImages && (
        <div className="absolute inset-0 bg-primary/10 backdrop-blur-md flex items-center justify-center z-[100] border-8 border-dashed border-primary/50 m-4 rounded-2xl pointer-events-none">
          <div className="text-center animate-fade-in-up">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl animate-pulse"></div>
              <ImageIcon className="relative h-32 w-32 mx-auto mb-6 text-primary animate-bounce drop-shadow-2xl" />
            </div>
            <p className="text-3xl font-bold text-primary mb-3 drop-shadow-lg">이미지를 여기에 놓으세요</p>
            <p className="text-lg text-muted-foreground font-medium">
              최대 4개 이미지, 각 10MB 이하
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <div className="w-3 h-3 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-3 h-3 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-3 h-3 rounded-full bg-primary animate-bounce"></div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="relative border-b bg-card/50 backdrop-blur-sm">
        {/* Decorative gradient line */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary opacity-50"></div>
        
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex-1 flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center shadow-lg">
                <span className="text-xl">🤖</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background animate-pulse"></div>
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                {currentConversation?.title || 'GM Bot'}
              </h1>
              <div className="flex items-center gap-2">
                {currentConversation ? (
                  <>
                    <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                      <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                      {getModel(currentConversation.model).name} • 온라인
                    </p>
                    <button
                      onClick={() => setShowModelSelector(!showModelSelector)}
                      className="text-xs px-2 py-0.5 rounded-md border border-border hover:border-primary/50 hover:bg-primary/5 transition-all flex items-center gap-1"
                      title="모델 변경"
                    >
                      <Sparkles className="h-3 w-3" />
                      변경
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground font-medium">대화를 시작하세요</p>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canRegenerate && (
              <Button
                onClick={handleRegenerate}
                variant="ghost"
                size="sm"
                className="gap-2 hover:bg-primary/10 hover:text-primary transition-all group"
              >
                <RefreshCw className="h-4 w-4 group-hover:rotate-180 transition-transform duration-500" />
                <span className="font-medium">재생성</span>
              </Button>
            )}
            <PluginToolsPanel />
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="rounded-lg p-2.5 hover:bg-primary/10 hover:text-primary transition-all group"
              title="설정"
            >
              <Settings className="h-5 w-5 group-hover:rotate-90 transition-transform duration-300" />
            </button>
          </div>
        </div>
      </div>

      {/* Model Selector Dropdown */}
      {showModelSelector && currentConversation && (
        <ModelSelector
          currentModel={currentConversation.model}
          onSelect={handleModelChange}
          onClose={() => setShowModelSelector(false)}
        />
      )}

      <MessageList 
        messages={currentMessages} 
        isLoading={isLoading || isStreaming}
        currentModel={currentConversation?.model}
      />
      <MessageInput
        onSend={handleSendMessage}
        disabled={isLoading || isStreaming || !currentConversationId}
        placeholder={
          !currentConversationId
            ? '먼저 새 대화를 시작하세요...'
            : supportsImages
            ? '메시지를 입력하거나 이미지를 드래그하세요...'
            : '메시지를 입력하세요...'
        }
        supportsImages={supportsImages}
        externalImages={draggedImages}
        onImagesChange={setDraggedImages}
      />

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentSettings={tempSettings}
        onSettingsChange={setTempSettings}
      />
    </div>
  )
}

