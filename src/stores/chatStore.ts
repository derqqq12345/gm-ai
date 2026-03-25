import { create } from 'zustand'
import type { Conversation, Message, ModelSettings } from '@/types'
import { auth } from '@/lib/firebase'
import toast from 'react-hot-toast'

interface ChatState {
  conversations: Conversation[]
  archivedConversations: Conversation[]
  currentConversationId: string | null
  messages: Record<string, Message[]>
  isStreaming: boolean
  streamingContent: string
  isLoading: boolean
  error: string | null

  // Actions
  loadConversations: () => Promise<void>
  loadArchivedConversations: () => Promise<void>
  loadMoreConversations: () => Promise<void>
  createConversation: (settings?: ModelSettings, model?: string) => Promise<string>
  deleteConversation: (id: string) => Promise<void>
  updateConversationTitle: (id: string, title: string) => Promise<void>
  updateConversationModel: (id: string, model: string) => Promise<void>
  toggleConversationPin: (id: string) => Promise<void>
  archiveConversation: (id: string) => Promise<void>
  unarchiveConversation: (id: string) => Promise<void>
  setCurrentConversation: (id: string) => void
  loadMessages: (conversationId: string) => Promise<void>
  sendMessage: (content: string, settings?: ModelSettings) => Promise<void>
  sendStreamingMessage: (content: string, settings?: ModelSettings, images?: string[]) => Promise<void>
  regenerateLastResponse: () => Promise<void>
  clearError: () => void
  reset: () => void
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  archivedConversations: [],
  currentConversationId: null,
  messages: {},
  isStreaming: false,
  streamingContent: '',
  isLoading: false,
  error: null,

  loadConversations: async () => {
    try {
      set({ isLoading: true })
      const user = auth.currentUser
      if (!user) return

      const token = await user.getIdToken()
      const response = await fetch('/api/conversations?limit=20', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to load conversations')

      const data = await response.json()
      set({ conversations: data.conversations, isLoading: false })
    } catch (error: any) {
      console.error('Load conversations error:', error)
      set({ error: error.message, isLoading: false })
    }
  },

  loadMoreConversations: async () => {
    try {
      const user = auth.currentUser
      if (!user) return

      const { conversations } = get()
      const lastConversation = conversations[conversations.length - 1]
      if (!lastConversation) return

      const token = await user.getIdToken()
      const response = await fetch(
        `/api/conversations?limit=20&after=${lastConversation.updatedAt}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) throw new Error('Failed to load more conversations')

      const data = await response.json()
      if (data.conversations.length > 0) {
        set((state) => ({
          conversations: [...state.conversations, ...data.conversations],
        }))
      }
    } catch (error: any) {
      console.error('Load more conversations error:', error)
      set({ error: error.message })
    }
  },

  createConversation: async (settings, model = 'gm-1.0') => {
    try {
      set({ isLoading: true })

      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      const token = await user.getIdToken()
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ settings, model }),
      })

      if (!response.ok) throw new Error('Failed to create conversation')

      const data = await response.json()
      await get().loadConversations()
      set({ currentConversationId: data.id, isLoading: false })

      return data.id
    } catch (error: any) {
      console.error('Create conversation error:', error)
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  deleteConversation: async (id) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      const token = await user.getIdToken()
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to delete conversation')

      // Remove from local state
      set((state) => {
        const { [id]: _, ...restMessages } = state.messages
        return {
          conversations: state.conversations.filter((c) => c.id !== id),
          currentConversationId:
            state.currentConversationId === id ? null : state.currentConversationId,
          messages: restMessages,
        }
      })

      toast.success('대화가 삭제되었습니다')
    } catch (error: any) {
      console.error('Delete conversation error:', error)
      toast.error('대화 삭제 실패')
      throw error
    }
  },

  updateConversationTitle: async (id, title) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      const token = await user.getIdToken()
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title }),
      })

      if (!response.ok) throw new Error('Failed to update title')

      // Update local state
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === id ? { ...c, title } : c
        ),
      }))

      toast.success('제목이 변경되었습니다')
    } catch (error: any) {
      console.error('Update title error:', error)
      toast.error('제목 변경 실패')
      throw error
    }
  },

  updateConversationModel: async (id, model) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      const token = await user.getIdToken()
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ model }),
      })

      if (!response.ok) throw new Error('Failed to update model')

      // Update local state
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === id ? { ...c, model } : c
        ),
      }))

      // 모델 이름 매핑
      const modelNames: Record<string, string> = {
        'gm-1.0': 'GM 1.0',
        'gm-2.0': 'GM 2.0',
        'gm-2.5': 'GM 2.5'
      }
      const modelName = modelNames[model] || model
      toast.success(`${modelName}으로 변경되었습니다`)
    } catch (error: any) {
      console.error('Update model error:', error)
      toast.error('모델 변경 실패')
      throw error
    }
  },

  toggleConversationPin: async (id) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      const conversation = get().conversations.find((c) => c.id === id)
      if (!conversation) return

      const newPinState = !conversation.isPinned

      const token = await user.getIdToken()
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isPinned: newPinState }),
      })

      if (!response.ok) throw new Error('Failed to toggle pin')

      // Update local state
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === id ? { ...c, isPinned: newPinState } : c
        ),
      }))

      toast.success(newPinState ? '고정되었습니다' : '고정 해제되었습니다')
    } catch (error: any) {
      console.error('Toggle pin error:', error)
      toast.error('고정 변경 실패')
      throw error
    }
  },

  loadArchivedConversations: async () => {
    try {
      const user = auth.currentUser
      if (!user) return

      const token = await user.getIdToken()
      const response = await fetch('/api/conversations?archived=true', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to load archived conversations')

      const data = await response.json()
      set({ archivedConversations: data.conversations })
    } catch (error: any) {
      console.error('Load archived conversations error:', error)
      set({ error: error.message })
    }
  },

  archiveConversation: async (id) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      const token = await user.getIdToken()
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isArchived: true }),
      })

      if (!response.ok) throw new Error('Failed to archive conversation')

      // Move to archived
      const conversation = get().conversations.find((c) => c.id === id)
      if (conversation) {
        set((state) => ({
          conversations: state.conversations.filter((c) => c.id !== id),
          archivedConversations: [{ ...conversation, isArchived: true }, ...state.archivedConversations],
          currentConversationId:
            state.currentConversationId === id ? null : state.currentConversationId,
        }))
      }

      toast.success('대화가 아카이브되었습니다')
    } catch (error: any) {
      console.error('Archive conversation error:', error)
      toast.error('아카이브 실패')
      throw error
    }
  },

  unarchiveConversation: async (id) => {
    try {
      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      const token = await user.getIdToken()
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isArchived: false }),
      })

      if (!response.ok) throw new Error('Failed to unarchive conversation')

      // Move back to conversations
      const conversation = get().archivedConversations.find((c) => c.id === id)
      if (conversation) {
        set((state) => ({
          archivedConversations: state.archivedConversations.filter((c) => c.id !== id),
          conversations: [{ ...conversation, isArchived: false }, ...state.conversations],
        }))
      }

      toast.success('대화가 복원되었습니다')
    } catch (error: any) {
      console.error('Unarchive conversation error:', error)
      toast.error('복원 실패')
      throw error
    }
  },

  setCurrentConversation: (id) => {
    set({ currentConversationId: id })
    const { messages } = get()
    if (!messages[id]) {
      get().loadMessages(id)
    }
  },

  loadMessages: async (conversationId) => {
    try {
      const user = auth.currentUser
      if (!user) return

      const token = await user.getIdToken()
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to load messages')

      const data = await response.json()
      
      // Filter out temporary messages and use only real messages from Firestore
      const realMessages = data.messages.filter((msg: Message) => 
        !msg.id.startsWith('temp-')
      )
      
      set((state) => ({
        messages: {
          ...state.messages,
          [conversationId]: realMessages,
        },
      }))
    } catch (error: any) {
      console.error('Load messages error:', error)
      set({ error: 'Failed to load messages' })
    }
  },

  sendMessage: async (content, settings) => {
    const { currentConversationId } = get()
    if (!currentConversationId) {
      toast.error('대화를 선택해주세요')
      return
    }

    try {
      set({ isLoading: true })

      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      // Add optimistic user message
      const tempUserMessage: Message = {
        id: `temp-${Date.now()}`,
        conversationId: currentConversationId,
        role: 'user',
        content,
        timestamp: new Date(),
        model: 'gm-1.0',
      }

      set((state) => ({
        messages: {
          ...state.messages,
          [currentConversationId]: [
            ...(state.messages[currentConversationId] || []),
            tempUserMessage,
          ],
        },
      }))

      const token = await user.getIdToken()
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: content,
          conversationId: currentConversationId,
          settings,
        }),
      })

      if (!response.ok) throw new Error('Failed to send message')

      const data = await response.json()

      // Replace with actual messages
      set((state) => ({
        messages: {
          ...state.messages,
          [currentConversationId]: [
            ...state.messages[currentConversationId].filter(
              (m) => m.id !== tempUserMessage.id
            ),
            data.userMessage,
            data.assistantMessage,
          ],
        },
        isLoading: false,
      }))

      // Reload conversations to update lastMessagePreview
      get().loadConversations()
    } catch (error: any) {
      console.error('Send message error:', error)
      set({ error: error.message, isLoading: false })
      toast.error('메시지 전송 실패')
    }
  },

  sendStreamingMessage: async (content, settings, images) => {
    const { currentConversationId } = get()
    if (!currentConversationId) {
      toast.error('대화를 선택해주세요')
      return
    }

    try {
      set({ isStreaming: true, streamingContent: '' })

      const user = auth.currentUser
      if (!user) throw new Error('Not authenticated')

      // Add optimistic user message
      const tempUserMessage: Message = {
        id: `temp-user-${Date.now()}`,
        conversationId: currentConversationId,
        role: 'user',
        content,
        images: images, // 이미지 추가
        timestamp: new Date(),
        model: 'gm-1.0',
      }

      // Add optimistic AI message placeholder
      const tempAiMessage: Message = {
        id: `temp-ai-${Date.now()}`,
        conversationId: currentConversationId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        model: 'gm-1.0',
      }

      set((state) => ({
        messages: {
          ...state.messages,
          [currentConversationId]: [
            ...(state.messages[currentConversationId] || []),
            tempUserMessage,
            tempAiMessage,
          ],
        },
      }))

      const token = await user.getIdToken()
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: content,
          images: images, // 이미지 추가
          conversationId: currentConversationId,
          settings,
        }),
      })

      if (!response.ok) {
        // Remove temp messages on error
        set((state) => ({
          messages: {
            ...state.messages,
            [currentConversationId]: state.messages[currentConversationId].filter(
              (m) => m.id !== tempUserMessage.id && m.id !== tempAiMessage.id
            ),
          },
        }))
        throw new Error('Failed to stream message')
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) throw new Error('No reader available')

      let fullContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))

              if (data.type === 'chunk') {
                fullContent += data.content
                set((state) => ({
                  streamingContent: fullContent,
                  messages: {
                    ...state.messages,
                    [currentConversationId]: state.messages[
                      currentConversationId
                    ].map((m) =>
                      m.id === tempAiMessage.id
                        ? { ...m, content: fullContent }
                        : m
                    ),
                  },
                }))
              } else if (data.type === 'done') {
                set({ isStreaming: false, streamingContent: '' })
                // Reload messages to get actual saved messages from Firestore
                await get().loadMessages(currentConversationId)
                get().loadConversations()
              } else if (data.type === 'error') {
                throw new Error(data.error)
              }
            } catch (parseError) {
              // Ignore JSON parse errors for incomplete chunks
              console.debug('Parse error (ignored):', parseError)
            }
          }
        }
      }
    } catch (error: any) {
      console.error('Streaming error:', error)
      set({ 
        error: error.message, 
        isStreaming: false,
        streamingContent: '' 
      })
      
      // Remove temp messages on error and reload
      await get().loadMessages(currentConversationId)
      toast.error('스트리밍 중 오류 발생')
    }
  },

  regenerateLastResponse: async () => {
    const { currentConversationId, messages, sendStreamingMessage } = get()
    if (!currentConversationId) return

    const currentMessages = messages[currentConversationId] || []
    
    // Find last user message and AI response indices
    let lastUserMessageIndex = -1
    let lastAiMessageIndex = -1

    for (let i = currentMessages.length - 1; i >= 0; i--) {
      if (currentMessages[i].role === 'assistant' && lastAiMessageIndex === -1) {
        lastAiMessageIndex = i
      } else if (currentMessages[i].role === 'user' && lastUserMessageIndex === -1) {
        lastUserMessageIndex = i
        break
      }
    }

    if (lastUserMessageIndex === -1) {
      toast.error('재생성할 메시지가 없습니다')
      return
    }

    const lastUserMessage = currentMessages[lastUserMessageIndex]
    const messagesToDelete: string[] = []

    // Collect both user and AI messages to delete
    if (!lastUserMessage.id.startsWith('temp-')) {
      messagesToDelete.push(lastUserMessage.id)
    }
    if (lastAiMessageIndex !== -1 && !currentMessages[lastAiMessageIndex].id.startsWith('temp-')) {
      messagesToDelete.push(currentMessages[lastAiMessageIndex].id)
    }

    // Delete from Firestore
    if (messagesToDelete.length > 0) {
      try {
        const user = auth.currentUser
        if (!user) return

        const token = await user.getIdToken()
        
        // Delete all messages (both user and AI)
        await Promise.all(
          messagesToDelete.map((messageId) =>
            fetch(`/api/conversations/${currentConversationId}/messages/${messageId}`, {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${token}`,
              },
            })
          )
        )
      } catch (error) {
        console.error('Delete messages error:', error)
      }
    }

    // Remove both messages from local state
    const newMessages = currentMessages.filter((_, index) => 
      index !== lastUserMessageIndex && index !== lastAiMessageIndex
    )

    set((state) => ({
      messages: {
        ...state.messages,
        [currentConversationId]: newMessages,
      },
    }))

    // Regenerate with the same user message content
    await sendStreamingMessage(lastUserMessage.content)
  },

  clearError: () => set({ error: null }),

  reset: () =>
    set({
      conversations: [],
      currentConversationId: null,
      messages: {},
      isStreaming: false,
      streamingContent: '',
      isLoading: false,
      error: null,
    }),
}))

