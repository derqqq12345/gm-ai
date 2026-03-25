'use client'

import { Button } from '@/components/ui/button'
import { useChatStore } from '@/stores/chatStore'
import { useAuthStore } from '@/stores/authStore'
import { Plus, LogOut, User, Moon, Sun, Menu, X, Search, Archive, Zap, Brain, ChevronDown, Puzzle, Eye } from 'lucide-react'
import { ConversationList } from './ConversationList'
import { ArchivedList } from './ArchivedList'
import { useTheme } from '@/components/layout/ThemeProvider'
import { useRouter } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { user, logout } = useAuthStore()
  const { createConversation, conversations } = useChatStore()
  const [isCreating, setIsCreating] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'conversations' | 'archived'>('conversations')
  const [showModelMenu, setShowModelMenu] = useState(false)
  const modelMenuRef = useRef<HTMLDivElement>(null)

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Close model menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(event.target as Node)) {
        setShowModelMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNewChat = async (model: string = 'gm-1.0') => {
    setIsCreating(true)
    setShowModelMenu(false)
    try {
      await createConversation(undefined, model)
      const modelNames: Record<string, string> = {
        'gm-1.0': 'GM 1.0',
        'gm-2.0': 'GM 2.0',
        'gm-2.5': 'GM 2.5'
      }
      const modelName = modelNames[model] || model
      toast.success(`${modelName} 대화가 시작되었습니다`)
      setIsMobileOpen(false)
    } catch (error) {
      toast.error('대화 생성에 실패했습니다')
    } finally {
      setIsCreating(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    toast.success('로그아웃 되었습니다')
    router.push('/')
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  const sidebarContent = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between border-b p-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-lg font-bold text-primary-foreground">GM</span>
          </div>
          <span className="font-semibold">GM Bot</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* New Chat Button */}
      <div className="p-4" ref={modelMenuRef}>
        <div className="relative mb-3">
          <div className="flex gap-2">
            <Button
              onClick={() => handleNewChat('gm-1.0')}
              disabled={isCreating}
              className="flex-1 bg-gradient-to-r from-primary to-primary/80 hover:opacity-90"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              {isCreating ? '생성 중...' : '새 대화'}
            </Button>
            <Button
              onClick={() => setShowModelMenu(!showModelMenu)}
              disabled={isCreating}
              className="px-3 bg-gradient-to-r from-primary to-primary/80 hover:opacity-90"
              size="lg"
            >
              <ChevronDown className={cn(
                "h-5 w-5 transition-transform duration-200",
                showModelMenu && "rotate-180"
              )} />
            </Button>
          </div>

          {/* Model Selection Menu */}
          {showModelMenu && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-card border-2 border-border rounded-xl shadow-2xl z-50 overflow-hidden animate-fade-in-up">
              <button
                onClick={() => handleNewChat('gm-1.0')}
                disabled={isCreating}
                className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors group"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Zap className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 text-left">
                  <p className="font-bold text-sm">GM 1.0</p>
                  <p className="text-xs text-muted-foreground">빠른 단일 질문 응답</p>
                </div>
              </button>
              
              <div className="border-t border-border"></div>
              
              <button
                onClick={() => handleNewChat('gm-2.0')}
                disabled={isCreating}
                className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors group"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-secondary to-primary rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Brain className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">
                      GM 2.0
                    </p>
                    <span className="text-[9px] px-1.5 py-0.5 bg-gradient-to-r from-secondary to-primary text-white rounded-full font-bold">
                      NEW
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">대화 맥락 이해</p>
                </div>
              </button>
              
              <div className="border-t border-border"></div>
              
              <button
                onClick={() => handleNewChat('gm-2.5')}
                disabled={isCreating}
                className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors group"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Eye className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                      GM 2.5
                    </p>
                    <span className="text-[9px] px-1.5 py-0.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full font-bold animate-pulse">
                      LATEST
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">🖼️ 이미지 분석 가능</p>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setActiveTab('conversations')}
            className={cn(
              'flex-1 py-2 text-sm font-medium rounded-md transition-colors',
              activeTab === 'conversations'
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-muted'
            )}
          >
            대화
          </button>
          <button
            onClick={() => setActiveTab('archived')}
            className={cn(
              'flex-1 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-1',
              activeTab === 'archived'
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-muted'
            )}
          >
            <Archive className="h-4 w-4" />
            보관함
          </button>
        </div>

        {/* Search - only show for conversations tab */}
        {activeTab === 'conversations' && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="대화 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                'w-full pl-9 pr-9 py-2 text-sm rounded-lg border bg-background',
                'focus:outline-none focus:ring-2 focus:ring-ring',
                'placeholder:text-muted-foreground'
              )}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content based on active tab */}
      {activeTab === 'conversations' ? (
        <ConversationList searchQuery={searchQuery} filteredConversations={filteredConversations} />
      ) : (
        <ArchivedList />
      )}

      {/* Footer */}
      <div className="border-t p-4">
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-muted p-3">
          <User className="h-5 w-5 shrink-0 text-muted-foreground" />
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-medium">
              {user?.displayName || '사용자'}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user?.email}
            </p>
          </div>
        </div>

        {/* Plugins Button */}
        <Button
          variant="outline"
          onClick={() => {
            router.push('/plugins')
            setIsMobileOpen(false)
          }}
          className="w-full mb-2"
        >
          <Puzzle className="mr-2 h-4 w-4" />
          플러그인
        </Button>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            className="flex-1"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </Button>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="flex-1"
          >
            <LogOut className="mr-2 h-4 w-4" />
            로그아웃
          </Button>
        </div>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile Toggle Button */}
      <Button
        variant="outline"
        size="icon"
        className="fixed left-4 top-4 z-50 lg:hidden"
        onClick={() => setIsMobileOpen(true)}
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-80 flex-col bg-background transition-transform lg:relative lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full',
          className
        )}
      >
        {sidebarContent}
      </aside>
    </>
  )
}

