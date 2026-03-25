'use client'

import { useEffect, useRef, useCallback } from 'react'

interface UseInfiniteScrollOptions {
  onLoadMore: () => void
  hasMore?: boolean
  isLoading?: boolean
  threshold?: number
}

export function useInfiniteScroll({
  onLoadMore,
  hasMore = true,
  isLoading = false,
  threshold = 100,
}: UseInfiniteScrollOptions) {
  const containerRef = useRef<HTMLDivElement>(null)

  const handleScroll = useCallback(() => {
    const container = containerRef.current
    if (!container || isLoading || !hasMore) return

    const { scrollTop, scrollHeight, clientHeight } = container
    const distanceToBottom = scrollHeight - scrollTop - clientHeight

    if (distanceToBottom < threshold) {
      onLoadMore()
    }
  }, [onLoadMore, isLoading, hasMore, threshold])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    container.addEventListener('scroll', handleScroll)
    return () => container.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  return containerRef
}

