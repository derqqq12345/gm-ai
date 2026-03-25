'use client'

import { useEffect } from 'react'
import { useChatStore } from '@/stores/chatStore'
import { ConversationSkeleton } from './ConversationSkeleton'
import { MessageSquare, RotateCcw, Trash2 } from 'lucide-react'
import { formatDate } from '@/lib/utils'

export function ArchivedList() {
  const {
    archivedConversations,
    isLoading,
    currentConversationId,
    setCurrentConversation,
    unarchiveConversation,
    deleteConversation,
    loadArchivedConversations,
  } = useChatStore()

  useEffect(() => {
    loadArchivedConversations()
  }, [])

  const handleUnarchive = async (id: string) => {
    await unarchiveConversation(id)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('이 대화를 영구적으로 삭제하시겠습니까?')) {
      await deleteConversation(id)
      loadArchivedConversations()
    }
  }

  if (isLoading && archivedConversations.length === 0) {
    return <ConversationSkeleton />
  }

  if (archivedConversations.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 text-center">
        <p className="text-sm text-muted-foreground">
          아카이브된 대화가 없습니다.
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-2 py-4 space-y-2">
      {archivedConversations.map((conversation) => (
        <div
          key={conversation.id}
          onClick={() => setCurrentConversation(conversation.id)}
          className="group flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted transition-colors cursor-pointer"
        >
          <MessageSquare className="h-4 w-4 shrink-0" />
          
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-medium">{conversation.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {formatDate(conversation.updatedAt)}
            </p>
          </div>

          <div className="flex shrink-0 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleUnarchive(conversation.id)
              }}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              title="복원"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleDelete(conversation.id)
              }}
              className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              title="영구 삭제"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

