'use client'

/**
 * Plugins Page - 플러그인 관리 페이지
 */

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { PluginList } from '@/components/plugins/PluginList'
import { initializeBuiltinPlugins } from '@/lib/plugins-registry'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

export default function PluginsPage() {
  const router = useRouter()
  const initializedRef = useRef(false)
  
  // 내장 플러그인 초기화 (한 번만 실행)
  useEffect(() => {
    if (!initializedRef.current) {
      initializeBuiltinPlugins()
      initializedRef.current = true
    }
  }, [])
  
  return (
    <div className="flex h-screen bg-background">
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">
          {/* 뒤로 가기 버튼 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/chat')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            채팅으로 돌아가기
          </Button>
          
          <PluginList />
        </div>
      </div>
    </div>
  )
}

