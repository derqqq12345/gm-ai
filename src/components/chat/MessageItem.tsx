'use client'

import { Message } from '@/types'
import { cn, formatTime } from '@/lib/utils'
import { Copy, Check, User, Bot } from 'lucide-react'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { useTheme } from '@/components/layout/ThemeProvider'
import toast from 'react-hot-toast'

interface MessageItemProps {
  message: Message
}

export function MessageItem({ message }: MessageItemProps) {
  const { theme } = useTheme()
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content)
    setCopied(true)
    toast.success('복사되었습니다', {
      duration: 2000,
      position: 'bottom-center',
    })
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCodeCopy = (code: string) => {
    navigator.clipboard.writeText(code)
    toast.success('코드가 복사되었습니다', {
      duration: 2000,
      position: 'bottom-center',
    })
  }

  const isDarkMode = theme === 'dark' || (theme === 'system' && 
    typeof window !== 'undefined' && 
    window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <div
      className={cn(
        'group flex gap-4 px-6 py-6 transition-all duration-300 hover:bg-muted/30 animate-fade-in-up',
        isUser ? 'bg-background/50' : 'bg-muted/20 backdrop-blur-sm'
      )}
    >
      {/* Avatar */}
      <div className="relative">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-lg transition-transform duration-300 group-hover:scale-110',
            isUser
              ? 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground'
              : 'bg-gradient-to-br from-secondary to-secondary/80 text-secondary-foreground'
          )}
        >
          {isUser ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
        </div>
        {/* Online indicator for bot */}
        {!isUser && (
          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 space-y-2 overflow-hidden">
        <div className="flex items-center gap-2">
          <span className={cn(
            "font-bold text-sm",
            isUser ? "text-foreground" : "bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent"
          )}>
            {isUser ? '사용자' : 'GM Bot'}
          </span>
          <span className="text-xs text-muted-foreground font-medium px-2 py-0.5 bg-muted/50 rounded-md">
            {formatTime(message.timestamp)}
          </span>
        </div>

        {/* 이미지 표시 */}
        {message.images && message.images.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {message.images.map((image, index) => (
              <img
                key={index}
                src={image}
                alt={`업로드 이미지 ${index + 1}`}
                className="max-w-sm rounded-xl border-2 border-border shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                onClick={() => window.open(image, '_blank')}
              />
            ))}
          </div>
        )}

        {isUser ? (
          <p className="whitespace-pre-wrap break-words text-foreground leading-relaxed">
            {message.content}
          </p>
        ) : message.content ? (
          <div className="prose prose-sm dark:prose-invert max-w-none prose-a:text-primary prose-a:underline prose-a:decoration-primary/50 hover:prose-a:decoration-primary prose-a:font-medium prose-p:leading-relaxed">
            <ReactMarkdown
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '')
                  const language = match ? match[1] : ''
                  const codeString = String(children).replace(/\n$/, '')

                  return language ? (
                    <div className="relative my-4 overflow-hidden rounded-xl border-2 border-border shadow-lg">
                      <div className="flex items-center justify-between bg-muted/80 backdrop-blur-sm px-4 py-2.5 border-b">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-red-500"></div>
                          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                          <span className="ml-2 text-xs font-bold text-foreground uppercase">
                            {language}
                          </span>
                        </div>
                        <button
                          onClick={() => handleCodeCopy(codeString)}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-1 rounded-md hover:bg-muted"
                        >
                          복사
                        </button>
                      </div>
                      <SyntaxHighlighter
                        style={(isDarkMode ? vscDarkPlus : vs) as any}
                        language={language}
                        PreTag="div"
                        className="!m-0 !rounded-none !bg-muted/50"
                      >
                        {codeString}
                      </SyntaxHighlighter>
                    </div>
                  ) : (
                    <code
                      className="rounded-md bg-muted/70 px-2 py-1 font-mono text-sm border"
                      {...props}
                    >
                      {children}
                    </code>
                  )
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-muted-foreground">
            <div className="flex gap-1">
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
            </div>
            <span className="text-sm">생각 중...</span>
          </div>
        )}

        {/* Actions */}
        {!isUser && message.content && (
          <div className="flex items-center gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100">
            <button
              onClick={handleCopy}
              className={cn(
                "rounded-lg p-2 transition-all duration-300 border",
                copied 
                  ? "bg-green-500/10 text-green-500 border-green-500/20" 
                  : "text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/20 border-transparent"
              )}
              title="복사"
            >
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

