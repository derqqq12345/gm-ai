'use client'

/**
 * Plugin Card - 플러그인 카드 컴포넌트
 * 
 * 플러그인의 정보를 표시하고 설치/제거/활성화 버튼을 제공합니다.
 */

import { Plugin, PluginPermission } from '@/types/plugin'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Loader2, Settings, Trash2 } from 'lucide-react'

interface PluginCardProps {
  plugin: Plugin
  isInstalled: boolean
  isActive: boolean
  isLoading?: boolean
  onInstall: () => void
  onUninstall: () => void
  onToggleActive: () => void
  onSettings: () => void
  onDetail?: () => void
}

export function PluginCard({
  plugin,
  isInstalled,
  isActive,
  isLoading = false,
  onInstall,
  onUninstall,
  onToggleActive,
  onSettings,
  onDetail,
}: PluginCardProps) {
  // 플러그인 타입에 따른 색상
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'tool':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
      case 'data-source':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      case 'renderer':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
      case 'middleware':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
      case 'integration':
        return 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
    }
  }
  
  // 권한 아이콘
  const getPermissionIcon = (permission: PluginPermission) => {
    switch (permission) {
      case PluginPermission.NETWORK:
        return '🌐'
      case PluginPermission.FILE_READ:
      case PluginPermission.FILE_WRITE:
        return '📁'
      case PluginPermission.USER_MESSAGES:
      case PluginPermission.USER_PROFILE:
        return '👤'
      case PluginPermission.NOTIFICATIONS:
        return '🔔'
      case PluginPermission.CLIPBOARD:
        return '📋'
      case PluginPermission.EXECUTE_CODE:
        return '⚠️'
      case PluginPermission.ADMIN:
        return '🔐'
      default:
        return '🔒'
    }
  }
  
  return (
    <Card 
      className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer"
      onClick={() => onDetail?.()}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* 아이콘 */}
            <div className="text-4xl group-hover:scale-110 transition-transform">
              {plugin.icon || '🔌'}
            </div>
            
            <div>
              {/* 이름 */}
              <CardTitle className="text-lg">{plugin.name}</CardTitle>
              
              {/* 메타 정보 */}
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className={getTypeColor(plugin.type)}>
                  {plugin.type}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  v{plugin.version}
                </span>
              </div>
            </div>
          </div>
          
          {/* 활성화 스위치 (설치된 경우만) */}
          {isInstalled && (
            <Switch
              checked={isActive}
              onCheckedChange={onToggleActive}
              disabled={isLoading}
            />
          )}
        </div>
        
        {/* 설명 */}
        <CardDescription className="mt-3 line-clamp-2">
          {plugin.description}
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {/* 작성자 */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
          <span>👨‍💻</span>
          <span>{plugin.author}</span>
        </div>
        
        {/* 권한 */}
        {plugin.permissions.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">필요한 권한:</p>
            <div className="flex flex-wrap gap-1">
              {plugin.permissions.map((permission) => (
                <Badge
                  key={permission}
                  variant="secondary"
                  className="text-xs"
                  title={permission}
                >
                  {getPermissionIcon(permission)} {permission}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex gap-2" onClick={(e) => e.stopPropagation()}>
        {isInstalled ? (
          <>
            {/* 설정 버튼 */}
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={(e) => {
                e.stopPropagation()
                onSettings()
              }}
              disabled={isLoading}
            >
              <Settings className="w-4 h-4 mr-2" />
              설정
            </Button>
            
            {/* 제거 버튼 */}
            <Button
              variant="destructive"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onUninstall()
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </Button>
          </>
        ) : (
          /* 설치 버튼 */
          <Button
            variant="default"
            size="sm"
            className="w-full"
            onClick={(e) => {
              e.stopPropagation()
              onInstall()
            }}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                설치 중...
              </>
            ) : (
              '설치'
            )}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

