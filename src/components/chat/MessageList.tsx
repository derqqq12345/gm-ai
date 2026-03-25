'use client'

import { useEffect, useRef, useState } from 'react'
import { Message } from '@/types'
import { MessageItem } from './MessageItem'
import { MessageSkeleton } from './MessageSkeleton'
import { Loader2, ArrowDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getModel, DEFAULT_MODEL } from '@/config/models'

interface MessageListProps {
  messages: Message[]
  isLoading?: boolean
  showSkeleton?: boolean
  currentModel?: string
}

export function MessageList({ messages, isLoading, showSkeleton, currentModel }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [isUserScrolling, setIsUserScrolling] = useState(false)
  const [showScrollButton, setShowScrollButton] = useState(false)
  const lastMessageCountRef = useRef(messages.length)
  
  // 현재 모델 정보 가져오기
  const modelInfo = getModel(currentModel || DEFAULT_MODEL)

  // 사용자가 맨 아래에 있는지 확인
  const isAtBottom = () => {
    if (!scrollContainerRef.current) return true
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current
    return scrollHeight - scrollTop - clientHeight < 100 // 100px 여유
  }

  // 스크롤 이벤트 핸들러
  useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    const handleScroll = () => {
      const atBottom = isAtBottom()
      setIsUserScrolling(!atBottom)
      setShowScrollButton(!atBottom)
    }

    container.addEventListener('scroll', handleScroll)
    return () => container.removeEventListener('scroll', handleScroll)
  }, [])

  // 메시지가 변경될 때 자동 스크롤 (사용자가 맨 아래에 있을 때만)
  useEffect(() => {
    const isNewMessage = messages.length > lastMessageCountRef.current
    lastMessageCountRef.current = messages.length

    // 새 메시지이고 사용자가 맨 아래에 있거나 로딩 중일 때만 스크롤
    if ((isNewMessage || isLoading) && !isUserScrolling) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length, isLoading, isUserScrolling])

  // 수동으로 맨 아래로 스크롤
  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    setIsUserScrolling(false)
    setShowScrollButton(false)
  }

  if (showSkeleton) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl">
          <MessageSkeleton />
          <MessageSkeleton />
          <MessageSkeleton />
        </div>
      </div>
    )
  }

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 bg-gradient-to-b from-background to-muted/20">
        <div className="text-center max-w-2xl animate-fade-in-up">
          {/* Logo with glow effect */}
          <div className="relative inline-block mb-6">
            <div className="absolute inset-0 bg-gradient-to-r from-primary to-secondary rounded-full blur-2xl opacity-30 animate-pulse"></div>
            <div className="relative w-24 h-24 mx-auto bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center shadow-2xl">
              <span className="text-5xl">🤖</span>
            </div>
          </div>

          <h2 className="mb-3 text-3xl font-black bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent animate-gradient bg-300%">
            {modelInfo.name}
          </h2>
          <p className="text-muted-foreground text-lg mb-2">
            무엇을 도와드릴까요?
          </p>
          <p className="text-xs text-muted-foreground font-medium mb-8">
            by GM Studio
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="group relative rounded-xl border-2 border-border bg-card/50 backdrop-blur-sm p-5 text-left hover:border-primary/50 hover:bg-card transition-all duration-300 cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-1">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <p className="relative text-sm font-bold flex items-center gap-2">
                <span className="text-2xl">💡</span>
                <span>Python 시작하기</span>
              </p>
            </div>
            <div className="group relative rounded-xl border-2 border-border bg-card/50 backdrop-blur-sm p-5 text-left hover:border-secondary/50 hover:bg-card transition-all duration-300 cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-1">
              <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <p className="relative text-sm font-bold flex items-center gap-2">
                <span className="text-2xl">🚀</span>
                <span>React 프로젝트 구조 설계</span>
              </p>
            </div>
            <div className="group relative rounded-xl border-2 border-border bg-card/50 backdrop-blur-sm p-5 text-left hover:border-primary/50 hover:bg-card transition-all duration-300 cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-1">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <p className="relative text-sm font-bold flex items-center gap-2">
                <span className="text-2xl">📊</span>
                <span>SQL 최적화 팁</span>
              </p>
            </div>
            <div className="group relative rounded-xl border-2 border-border bg-card/50 backdrop-blur-sm p-5 text-left hover:border-secondary/50 hover:bg-card transition-all duration-300 cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-1">
              <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <p className="relative text-sm font-bold flex items-center gap-2">
                <span className="text-2xl">🧩</span>
                <span>알고리즘 문제 해결</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Check if there's a temporary AI message (empty content means loading)
  const hasTempAiMessage = messages.some(
    (msg) => msg.id.startsWith('temp-ai-') && msg.role === 'assistant'
  )

  return (
    <div ref={scrollContainerRef} data-scroll-container className="flex-1 overflow-y-auto relative">
      <div className="mx-auto max-w-4xl">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} />
        ))}

        {/* Only show loading indicator if there's no temporary AI message */}
        {isLoading && !hasTempAiMessage && (
          <div className="flex items-center gap-4 px-6 py-6 bg-muted/20 animate-fade-in">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-secondary to-primary rounded-xl blur-sm opacity-50"></div>
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-secondary to-primary text-secondary-foreground shadow-lg">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-bold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">GM Bot</span>
                <span className="text-xs text-muted-foreground font-medium px-2 py-0.5 bg-muted/50 rounded-md">생각 중...</span>
              </div>
              <div className="mt-2 flex gap-1.5">
                <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-gradient-to-r from-primary to-secondary [animation-delay:-0.3s]" />
                <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-gradient-to-r from-secondary to-primary [animation-delay:-0.15s]" />
                <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-gradient-to-r from-primary to-secondary" />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* 새 메시지로 이동 버튼 */}
      {showScrollButton && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 animate-fade-in">
          <Button
            onClick={scrollToBottom}
            size="sm"
            className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white shadow-2xl rounded-full px-4 py-2 gap-2 font-medium"
          >
            <ArrowDown className="h-4 w-4" />
            <span>새 메시지</span>
          </Button>
        </div>
      )}
    </div>
  )
}

