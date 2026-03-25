'use client'

/**
 * Plugin Tools Panel - 플러그인 도구 패널
 * 
 * 현재 활성화된 플러그인의 도구를 표시하고 실행할 수 있는 패널
 */

import { useState, useEffect } from 'react'
import { pluginManager } from '@/lib/plugin-manager'
import { PluginTool } from '@/types/plugin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Wrench, Play, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface PluginToolsPanelProps {
  onToolExecute?: (toolName: string, result: any) => void
}

export function PluginToolsPanel({ onToolExecute }: PluginToolsPanelProps) {
  const [tools, setTools] = useState<PluginTool[]>([])
  const [selectedTool, setSelectedTool] = useState<PluginTool | null>(null)
  const [parameters, setParameters] = useState<Record<string, any>>({})
  const [isExecuting, setIsExecuting] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  
  // 도구 목록 로드
  useEffect(() => {
    const availableTools = pluginManager.getAvailableTools()
    setTools(availableTools)
  }, [isOpen])
  
  // 도구 실행
  const handleExecuteTool = async () => {
    if (!selectedTool) return
    
    try {
      setIsExecuting(true)
      
      // 도구 실행
      const result = await pluginManager.executeTool({
        id: Date.now().toString(),
        name: selectedTool.name,
        parameters,
      })
      
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('도구 실행 완료')
        
        // 부모 컴포넌트에 결과 전달
        if (onToolExecute) {
          onToolExecute(selectedTool.name, result.result)
        }
        
        // 결과 표시
        console.log('Tool result:', result.result)
      }
    } catch (error: any) {
      console.error('Tool execution error:', error)
      toast.error(error.message || '도구 실행 중 오류가 발생했습니다')
    } finally {
      setIsExecuting(false)
    }
  }
  
  // 도구 선택 시 파라미터 초기화
  const handleSelectTool = (tool: PluginTool) => {
    setSelectedTool(tool)
    
    // 기본값으로 초기화
    const defaultParams: Record<string, any> = {}
    for (const [key, param] of Object.entries(tool.parameters)) {
      defaultParams[key] = param.default || ''
    }
    setParameters(defaultParams)
  }
  
  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Wrench className="w-4 h-4 mr-2" />
          도구 실행
          {tools.length > 0 && (
            <span className="ml-2 px-2 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
              {tools.length}
            </span>
          )}
        </Button>
      </SheetTrigger>
      
      <SheetContent side="right" className="w-full sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>플러그인 도구</SheetTitle>
          <SheetDescription>
            활성화된 플러그인의 도구를 실행할 수 있습니다
          </SheetDescription>
        </SheetHeader>
        
        <div className="mt-6 space-y-6">
          {tools.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Wrench className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>활성화된 플러그인 도구가 없습니다</p>
              <p className="text-sm mt-2">
                플러그인 페이지에서 플러그인을 설치하고 활성화하세요
              </p>
            </div>
          ) : (
            <>
              {/* 도구 목록 - 카드 형태 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base">도구 선택</Label>
                  <Badge variant="secondary" className="text-xs">
                    {tools.length}개
                  </Badge>
                </div>
                <div className="grid gap-3">
                  {tools.map((tool) => (
                    <div
                      key={tool.name}
                      onClick={() => handleSelectTool(tool)}
                      className={cn(
                        "p-4 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md",
                        selectedTool?.name === tool.name
                          ? "border-primary bg-primary/5 shadow-md"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Wrench className="w-4 h-4 shrink-0 text-primary" />
                            <span className="font-semibold text-sm">{tool.name}</span>
                          </div>
                          {selectedTool?.name === tool.name && (
                            <Badge variant="default" className="text-xs">선택됨</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {tool.description}
                        </p>
                        {Object.keys(tool.parameters).length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {Object.entries(tool.parameters).map(([key, param]) => (
                              <Badge key={key} variant="outline" className="text-xs">
                                {key}
                                {param.required && <span className="text-destructive ml-0.5">*</span>}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* 도구 파라미터 */}
              {selectedTool && (
                <div className="space-y-4 border-t pt-4">
                  <div>
                    <h3 className="font-medium mb-2">파라미터</h3>
                    {Object.entries(selectedTool.parameters).length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        이 도구는 파라미터가 필요하지 않습니다
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(selectedTool.parameters).map(([key, param]) => (
                          <div key={key}>
                            <Label htmlFor={key}>
                              {key}
                              {param.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <p className="text-xs text-muted-foreground mb-2">
                              {param.description}
                            </p>
                            {param.type === 'boolean' ? (
                              <select
                                id={key}
                                value={parameters[key]?.toString() || 'false'}
                                onChange={(e) => setParameters({
                                  ...parameters,
                                  [key]: e.target.value === 'true'
                                })}
                                className="w-full px-3 py-2 border rounded-md"
                              >
                                <option value="false">No</option>
                                <option value="true">Yes</option>
                              </select>
                            ) : param.enum ? (
                              <select
                                id={key}
                                value={parameters[key] || ''}
                                onChange={(e) => setParameters({
                                  ...parameters,
                                  [key]: e.target.value
                                })}
                                className="w-full px-3 py-2 border rounded-md"
                              >
                                <option value="">선택하세요</option>
                                {param.enum.map((option: any) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <Input
                                id={key}
                                type={param.type === 'number' ? 'number' : 'text'}
                                value={parameters[key] || ''}
                                onChange={(e) => setParameters({
                                  ...parameters,
                                  [key]: param.type === 'number'
                                    ? Number(e.target.value)
                                    : e.target.value
                                })}
                                placeholder={param.description}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* 실행 버튼 */}
                  <Button
                    onClick={handleExecuteTool}
                    disabled={isExecuting}
                    className="w-full"
                  >
                    {isExecuting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        실행 중...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-2" />
                        도구 실행
                      </>
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

