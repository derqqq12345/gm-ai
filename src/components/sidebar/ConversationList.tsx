'use client'

import { useState } from 'react'
import { useChatStore } from '@/stores/chatStore'
import { ConversationItem } from './ConversationItem'
import { ConversationSkeleton } from './ConversationSkeleton'
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll'
import { Conversation } from '@/types'

interface ConversationListProps {
  searchQuery?: string
  filteredConversations?: Conversation[]
}

interface GroupedConversations {
  pinned: Conversation[]
  today: Conversation[]
  yesterday: Conversation[]
  lastWeek: Conversation[]
  older: Conversation[]
}

function groupConversations(conversations: Conversation[]): GroupedConversations {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
  const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

  return conversations.reduce(
    (groups, conversation) => {
      if (conversation.isPinned) {
        groups.pinned.push(conversation)
      } else if (conversation.updatedAt >= today) {
        groups.today.push(conversation)
      } else if (conversation.updatedAt >= yesterday) {
        groups.yesterday.push(conversation)
      } else if (conversation.updatedAt >= lastWeek) {
        groups.lastWeek.push(conversation)
      } else {
        groups.older.push(conversation)
      }
      return groups
    },
    { pinned: [], today: [], yesterday: [], lastWeek: [], older: [] } as GroupedConversations
  )
}

export function ConversationList({ searchQuery = '', filteredConversations }: ConversationListProps) {
  const {
    conversations,
    currentConversationId,
    isLoading,
    setCurrentConversation,
    deleteConversation,
    updateConversationTitle,
    toggleConversationPin,
    archiveConversation,
    loadMoreConversations,
  } = useChatStore()

  const [loadingConversationId, setLoadingConversationId] = useState<string | null>(null)

  const conversationsToShow = filteredConversations || conversations
  const grouped = groupConversations(conversationsToShow)

  const scrollContainerRef = useInfiniteScroll({
    onLoadMore: loadMoreConversations,
    hasMore: true,
    isLoading: false,
    threshold: 200,
  })

  const handleConversationClick = async (id: string) => {
    // 이미 현재 대화면 무시
    if (id === currentConversationId) return
    
    setLoadingConversationId(id)
    try {
      await setCurrentConversation(id)
    } finally {
      setLoadingConversationId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('이 대화를 삭제하시겠습니까?')) {
      await deleteConversation(id)
    }
  }

  const handleRename = async (id: string, title: string) => {
    await updateConversationTitle(id, title)
  }

  const handleTogglePin = async (id: string) => {
    await toggleConversationPin(id)
  }

  const handleArchive = async (id: string) => {
    if (window.confirm('이 대화를 아카이브하시겠습니까?')) {
      await archiveConversation(id)
    }
  }

  const renderGroup = (title: string, items: Conversation[]) => {
    if (items.length === 0) return null

    return (
      <div className="space-y-1">
        <h3 className="px-3 text-xs font-semibold text-muted-foreground">
          {title}
        </h3>
        {items.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            isActive={conversation.id === currentConversationId}
            isLoading={loadingConversationId === conversation.id}
            onClick={() => handleConversationClick(conversation.id)}
            onDelete={() => handleDelete(conversation.id)}
            onRename={(title) => handleRename(conversation.id, title)}
            onTogglePin={() => handleTogglePin(conversation.id)}
            onArchive={() => handleArchive(conversation.id)}
          />
        ))}
      </div>
    )
  }

  if (isLoading && conversations.length === 0) {
    return <ConversationSkeleton />
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 text-center">
        <p className="text-sm text-muted-foreground">
          아직 대화가 없습니다.
          <br />
          새 대화를 시작해보세요!
        </p>
      </div>
    )
  }

  if (searchQuery && conversationsToShow.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 text-center">
        <p className="text-sm text-muted-foreground">
          검색 결과가 없습니다.
        </p>
      </div>
    )
  }

  return (
    <div ref={scrollContainerRef} className="flex-1 space-y-4 overflow-y-auto px-2 py-4">
      {searchQuery ? (
        <div className="space-y-1">
          <h3 className="px-3 text-xs font-semibold text-muted-foreground">
            검색 결과 ({conversationsToShow.length})
          </h3>
          {conversationsToShow.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              isActive={conversation.id === currentConversationId}
              isLoading={loadingConversationId === conversation.id}
              onClick={() => handleConversationClick(conversation.id)}
              onDelete={() => handleDelete(conversation.id)}
              onRename={(title) => handleRename(conversation.id, title)}
              onTogglePin={() => handleTogglePin(conversation.id)}
              onArchive={() => handleArchive(conversation.id)}
            />
          ))}
        </div>
      ) : (
        <>
          {renderGroup('📌 고정됨', grouped.pinned)}
          {renderGroup('📅 오늘', grouped.today)}
          {renderGroup('📅 어제', grouped.yesterday)}
          {renderGroup('📅 지난 7일', grouped.lastWeek)}
          {renderGroup('📅 이전', grouped.older)}
        </>
      )}
    </div>
  )
}

