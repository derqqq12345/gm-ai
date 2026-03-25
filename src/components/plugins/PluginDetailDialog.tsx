'use client'

/**
 * Plugin Detail Dialog - 플러그인 상세 정보 대화상자
 */

import { Plugin } from '@/types/plugin'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { 
  ExternalLink, 
  Download, 
  Star, 
  Shield,
  Code,
  Package,
} from 'lucide-react'

interface PluginDetailDialogProps {
  plugin: Plugin | null
  isOpen: boolean
  onClose: () => void
  onInstall?: () => void
  isInstalled?: boolean
}

export function PluginDetailDialog({
  plugin,
  isOpen,
  onClose,
  onInstall,
  isInstalled = false,
}: PluginDetailDialogProps) {
  if (!plugin) return null
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-4">
            <div className="text-5xl">{plugin.icon || '🔌'}</div>
            <div className="flex-1">
              <DialogTitle className="text-2xl">{plugin.name}</DialogTitle>
              <DialogDescription className="mt-2">
                {plugin.description}
              </DialogDescription>
              
              {/* 메타 정보 */}
              <div className="flex flex-wrap gap-2 mt-3">
                <Badge variant="outline">
                  <Package className="w-3 h-3 mr-1" />
                  v{plugin.version}
                </Badge>
                <Badge variant="outline">
                  <Code className="w-3 h-3 mr-1" />
                  {plugin.type}
                </Badge>
                {plugin.license && (
                  <Badge variant="outline">
                    <Shield className="w-3 h-3 mr-1" />
                    {plugin.license}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>
        
        <div className="space-y-6 mt-6">
          {/* 작성자 */}
          <div>
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              👨‍💻 작성자
            </h3>
            <p className="text-sm text-muted-foreground">{plugin.author}</p>
          </div>
          
          {/* 권한 */}
          {plugin.permissions.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                🔒 필요한 권한
              </h3>
              <div className="flex flex-wrap gap-2">
                {plugin.permissions.map((permission) => (
                  <Badge key={permission} variant="secondary">
                    {permission}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                이 플러그인은 위 권한이 필요합니다. 설치 시 자동으로 권한이 부여됩니다.
              </p>
            </div>
          )}
          
          {/* 설정 */}
          {plugin.settings && Object.keys(plugin.settings).length > 0 && (
            <div>
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                ⚙️ 설정 항목
              </h3>
              <ul className="space-y-2">
                {Object.entries(plugin.settings).map(([key, schema]) => (
                  <li key={key} className="text-sm">
                    <span className="font-medium">{schema.label}</span>
                    {schema.required && (
                      <span className="text-destructive ml-1">*</span>
                    )}
                    {schema.description && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {schema.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {/* 링크 */}
          <div className="flex flex-wrap gap-2">
            {plugin.homepage && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(plugin.homepage, '_blank')}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                홈페이지
              </Button>
            )}
            {plugin.repository && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(plugin.repository, '_blank')}
              >
                <Code className="w-4 h-4 mr-2" />
                소스 코드
              </Button>
            )}
          </div>
        </div>
        
        {/* 설치 버튼 */}
        {!isInstalled && onInstall && (
          <div className="mt-6 pt-6 border-t">
            <Button
              onClick={() => {
                onInstall()
                onClose()
              }}
              className="w-full"
              size="lg"
            >
              <Download className="w-4 h-4 mr-2" />
              설치하기
            </Button>
          </div>
        )}
        
        {isInstalled && (
          <div className="mt-6 pt-6 border-t">
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Shield className="w-4 h-4" />
              이미 설치된 플러그인입니다
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

