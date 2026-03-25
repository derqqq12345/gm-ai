'use client'

import { Conversation } from '@/types'
import { cn, formatDate } from '@/lib/utils'
import { MessageSquare, Trash2, Pin, Edit2, Archive, Loader2 } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

interface ConversationItemProps {
  conversation: Conversation
  isActive: boolean
  isLoading?: boolean
  onClick: () => void
  onDelete: () => void
  onRename: (title: string) => void
  onTogglePin: () => void
  onArchive: () => void
}

export function ConversationItem({
  conversation,
  isActive,
  isLoading = false,
  onClick,
  onDelete,
  onRename,
  onTogglePin,
  onArchive,
}: ConversationItemProps) {
  const [showActions, setShowActions] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(conversation.title)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleRename = () => {
    if (editTitle.trim() && editTitle !== conversation.title) {
      onRename(editTitle.trim())
    }
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRename()
    } else if (e.key === 'Escape') {
      setEditTitle(conversation.title)
      setIsEditing(false)
    }
  }

  return (
    <div
      onClick={isEditing ? undefined : onClick}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      className={cn(
        'group relative flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors',
        isActive
          ? 'bg-primary/10 text-primary'
          : 'hover:bg-muted'
      )}
    >
      {conversation.isPinned && (
        <Pin className="h-3 w-3 shrink-0 text-muted-foreground fill-current" />
      )}

      {isLoading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
      ) : (
        <MessageSquare className="h-4 w-4 shrink-0" />
      )}

      <div className="flex-1 overflow-hidden">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleRename}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm font-medium outline-none"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <>
            <p className="truncate text-sm font-medium">{conversation.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {formatDate(conversation.updatedAt)}
            </p>
          </>
        )}
      </div>

      {showActions && !isEditing && (
        <div className="flex shrink-0 gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation()
              onTogglePin()
            }}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            title={conversation.isPinned ? '고정 해제' : '고정'}
          >
            <Pin className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              setIsEditing(true)
            }}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            title="제목 수정"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onArchive()
            }}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            title="아카이브"
          >
            <Archive className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            title="삭제"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}

