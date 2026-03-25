'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { useChatStore } from '@/stores/chatStore'
import { Sidebar } from '@/components/sidebar/Sidebar'
import { ChatInterface } from '@/components/chat/ChatInterface'
import { ShortcutsModal } from '@/components/shortcuts/ShortcutsModal'
import { useKeyboardShortcuts, KeyboardShortcut } from '@/hooks/useKeyboardShortcuts'
import { Loader2 } from 'lucide-react'

export default function ChatPage() {
  const router = useRouter()
  const { user, isInitialized } = useAuthStore()
  const { conversations, currentConversationId, createConversation } = useChatStore()
  const initializedRef = useRef(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)

  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'k',
      ctrl: true,
      description: '새 대화 시작',
      callback: () => {
        if (user) createConversation()
      },
    },
    {
      key: 'l',
      ctrl: true,
      shift: true,
      description: '사이드바 토글',
      callback: () => setIsSidebarOpen(!isSidebarOpen),
    },
    {
      key: '/',
      ctrl: true,
      description: '단축키 가이드',
      callback: () => setIsShortcutsOpen(true),
    },
  ]

  useKeyboardShortcuts(shortcuts, !!user)

  useEffect(() => {
    if (isInitialized && !user) {
      router.push('/login')
    }
  }, [user, isInitialized, router])

  // Load conversations once when user is authenticated
  useEffect(() => {
    if (user && !initializedRef.current) {
      useChatStore.getState().loadConversations()
    }
  }, [user])

  // Auto-create first conversation if none exists (run only once)
  useEffect(() => {
    let mounted = true
    
    const initializeChat = async () => {
      if (!user || !isInitialized || initializedRef.current) return
      
      // Mark as initialized to prevent multiple runs
      initializedRef.current = true
      
      // Small delay to ensure conversations are loaded
      await new Promise((resolve) => setTimeout(resolve, 500))
      
      if (!mounted) return
      
      const state = useChatStore.getState()
      if (state.conversations.length === 0) {
        await state.createConversation()
      } else if (!state.currentConversationId) {
        state.setCurrentConversation(state.conversations[0].id)
      }
    }

    if (user && isInitialized) {
      initializeChat()
    }

    return () => {
      mounted = false
    }
  }, [user, isInitialized])

  if (!isInitialized || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {isSidebarOpen && <Sidebar />}
      <main className="flex flex-1 flex-col overflow-hidden">
        <ChatInterface />
      </main>
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
        shortcuts={shortcuts}
      />
    </div>
  )
}

