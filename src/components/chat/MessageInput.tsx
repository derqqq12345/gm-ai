'use client'

import { useState, useRef, KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Send, Square, Image as ImageIcon, X } from 'lucide-react'
import TextareaAutosize from 'react-textarea-autosize'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface MessageInputProps {
  onSend: (message: string, images?: string[]) => void
  disabled?: boolean
  placeholder?: string
  supportsImages?: boolean // 2.5 이상 모델에서만 true
  externalImages?: string[] // 외부에서 관리되는 이미지 (드래그 앤 드롭)
  onImagesChange?: (images: string[]) => void // 이미지 변경 콜백
}

export function MessageInput({
  onSend,
  disabled = false,
  placeholder = '메시지를 입력하세요...',
  supportsImages = false,
  externalImages = [],
  onImagesChange,
}: MessageInputProps) {
  const [message, setMessage] = useState('')
  const [localImages, setLocalImages] = useState<string[]>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // 외부 이미지와 로컬 이미지 통합
  const images = [...externalImages, ...localImages]
  
  // 이미지 상태 업데이트 헬퍼
  const updateImages = (newImages: string[]) => {
    if (onImagesChange) {
      // 외부 관리: externalImages에 추가
      onImagesChange([...externalImages, ...newImages])
    } else {
      // 로컬 관리
      setLocalImages([...localImages, ...newImages])
    }
  }
  
  const clearImages = () => {
    if (onImagesChange) {
      onImagesChange([])
    }
    setLocalImages([])
  }


  const handleSubmit = () => {
    const trimmedMessage = message.trim()
    if ((!trimmedMessage && images.length === 0) || disabled) return

    console.log('[MessageInput] 전송:', { message: trimmedMessage, imageCount: images.length })
    onSend(trimmedMessage || '이 이미지를 분석해주세요', images.length > 0 ? images : undefined)
    setMessage('')
    clearImages()

    // Focus back on textarea
    setTimeout(() => {
      textareaRef.current?.focus()
    }, 0)
  }

  // 파일을 base64로 변환하는 함수 (Promise 기반)
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        // data:image/png;base64,... 형식으로 전체 반환
        resolve(reader.result as string)
      }
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  // 파일 처리 함수
  const processFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    
    // 이미지 파일만 필터링
    const imageFiles = fileArray.filter(file => file.type.startsWith('image/'))
    
    if (imageFiles.length === 0) {
      toast.error('이미지 파일만 업로드할 수 있습니다')
      return
    }

    // 최대 4개 이미지
    if (images.length + imageFiles.length > 4) {
      toast.error('이미지는 최대 4개까지 업로드할 수 있습니다')
      return
    }

    // 파일 크기 체크 (각 10MB 이하)
    for (const file of imageFiles) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}이(가) 너무 큽니다 (최대 10MB)`)
        return
      }
    }

    try {
      // 모든 파일을 base64로 변환
      const base64Images = await Promise.all(
        imageFiles.map(file => fileToBase64(file))
      )
      
      console.log('[MessageInput] 이미지 변환 완료:', base64Images.length)
      updateImages(base64Images)
      toast.success(`${base64Images.length}개의 이미지가 추가되었습니다`)
    } catch (error) {
      console.error('[MessageInput] 이미지 로드 실패:', error)
      toast.error('이미지 로드에 실패했습니다')
    }
  }

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    await processFiles(files)

    // 파일 입력 초기화
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index)
    if (onImagesChange) {
      // 외부 이미지 개수 계산
      const externalCount = externalImages.length
      if (index < externalCount) {
        // 외부 이미지 제거
        onImagesChange(externalImages.filter((_, i) => i !== index))
      } else {
        // 로컬 이미지 제거
        setLocalImages(localImages.filter((_, i) => i !== (index - externalCount)))
      }
    } else {
      setLocalImages(newImages)
    }
    toast.success('이미지가 제거되었습니다')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const charCount = message.length
  const showCharCount = charCount > 1900

  return (
    <div className="relative border-t bg-gradient-to-b from-background to-muted/30 p-6">
      {/* 이미지 미리보기 - 입력창 위에 absolute로 띄움 */}
      {images.length > 0 && (
        <div className="absolute bottom-full left-0 right-0 pb-2 animate-fade-in">
          <div className="mx-auto max-w-4xl px-6">
            <div className="p-4 bg-card/95 backdrop-blur-md rounded-xl border-2 border-primary/30 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-primary/10 rounded-lg">
                    <ImageIcon className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-sm font-semibold">업로드된 이미지 ({images.length}/4)</span>
                </div>
                <button
                  onClick={clearImages}
                  className="text-xs font-medium text-muted-foreground hover:text-destructive transition-colors px-3 py-1.5 rounded-lg hover:bg-destructive/10"
                >
                  모두 제거
                </button>
              </div>
              <div className="flex flex-wrap gap-3">
                {images.map((image, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={image}
                      alt={`업로드 이미지 ${index + 1}`}
                      className="h-24 w-24 object-cover rounded-lg border-2 border-border shadow-md hover:shadow-xl transition-all hover:scale-105"
                    />
                    <button
                      onClick={() => removeImage(index)}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-all shadow-lg hover:scale-110"
                      title="이미지 제거"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <div className="absolute bottom-1 right-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                      {index + 1}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-4xl">
        <div className="relative flex items-end gap-3">
          <div className="relative flex-1">
            <div className="relative">
              {/* Gradient border effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-xl blur-sm"></div>
              
              <TextareaAutosize
                ref={textareaRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                disabled={disabled}
                minRows={1}
                maxRows={10}
                className={cn(
                  'relative w-full resize-none rounded-xl border-2 border-border bg-background/80 backdrop-blur-sm px-5 py-4 text-sm',
                  'focus:outline-none focus:border-primary/50 focus:bg-background transition-all duration-300',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                  'placeholder:text-muted-foreground shadow-lg',
                  supportsImages && 'pr-12'
                )}
              />
              
              {/* 이미지 업로드 버튼 (2.5 이상에서만 표시) */}
              {supportsImages && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled || images.length >= 4}
                    className={cn(
                      "absolute right-3 bottom-3 p-2 rounded-lg transition-all",
                      disabled || images.length >= 4
                        ? "text-muted-foreground cursor-not-allowed opacity-50"
                        : "text-primary hover:bg-primary/10 hover:scale-110"
                    )}
                    title={images.length >= 4 ? "최대 4개까지 업로드 가능" : "이미지 추가"}
                  >
                    <ImageIcon className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
            {showCharCount && (
              <div
                className={cn(
                  'absolute bottom-3 text-xs font-medium px-2 py-1 rounded-md backdrop-blur-sm',
                  supportsImages ? 'right-14' : 'right-3',
                  charCount > 2000 
                    ? 'text-destructive bg-destructive/10' 
                    : 'text-muted-foreground bg-muted/50'
                )}
              >
                {charCount}/2000
              </div>
            )}
          </div>

          <Button
            onClick={handleSubmit}
            disabled={disabled || (!message.trim() && images.length === 0) || charCount > 2000}
            size="icon"
            className={cn(
              "h-14 w-14 shrink-0 rounded-xl shadow-lg transition-all duration-300",
              !disabled && (message.trim() || images.length > 0) && charCount <= 2000
                ? "bg-gradient-to-r from-primary to-secondary hover:opacity-90 hover:scale-105 hover:shadow-xl"
                : ""
            )}
          >
            {disabled ? (
              <Square className="h-5 w-5" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </div>

        <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <kbd className="px-2 py-0.5 bg-muted rounded border text-[10px] font-mono">Enter</kbd>
            <span>전송</span>
          </div>
          <div className="w-px h-3 bg-border"></div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-2 py-0.5 bg-muted rounded border text-[10px] font-mono">Shift</kbd>
            <span>+</span>
            <kbd className="px-2 py-0.5 bg-muted rounded border text-[10px] font-mono">Enter</kbd>
            <span>줄바꿈</span>
          </div>
          {supportsImages && (
            <>
              <div className="w-px h-3 bg-border"></div>
              <div className="flex items-center gap-1.5">
                <ImageIcon className="h-3 w-3" />
                <span>이미지 {images.length}/4</span>
              </div>
              <div className="w-px h-3 bg-border"></div>
              <div className="flex items-center gap-1.5">
                <span>🖼️ 화면 어디든 이미지 드래그 가능</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

