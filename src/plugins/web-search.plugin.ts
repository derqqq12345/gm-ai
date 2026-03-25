/**
 * Web Search Plugin - 웹 검색 플러그인
 * 
 * DuckDuckGo Instant Answer API를 사용하여 웹 검색 기능을 제공합니다.
 */

import { Plugin, PluginPermission } from '@/types/plugin'

export const WebSearchPlugin: Plugin = {
  // 메타데이터
  id: 'web-search',
  name: '웹 검색',
  description: '실시간 웹 검색 결과를 제공합니다 (DuckDuckGo)',
  version: '1.0.0',
  author: 'GM Studio',
  icon: '🔍',
  license: 'MIT',
  
  // 플러그인 타입
  type: 'tool',
  
  // 필요한 권한
  permissions: [PluginPermission.NETWORK],
  
  // 설정
  settings: {},
  
  // 플러그인 활성화
  onActivate: async (context) => {
    context.log('웹 검색 플러그인 활성화됨')
    
    // 웹 검색 도구
    context.registerTool({
      name: 'web_search',
      description: '웹에서 정보를 검색합니다. 실시간 정보, 최신 뉴스, 일반 지식 등을 찾을 수 있습니다.',
      parameters: {
        query: {
          type: 'string',
          description: '검색할 키워드 또는 질문',
          required: true,
        },
      },
      execute: async ({ query }) => {
        try {
          context.log(`웹 검색 실행: ${query}`)
          
          // DuckDuckGo Instant Answer API 사용
          const response = await fetch(
            `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
          )
          
          if (!response.ok) {
            throw new Error('검색 요청 실패')
          }
          
          const data = await response.json()
          
          // 결과 포맷팅
          let result = ''
          
          if (data.AbstractText) {
            result += `📝 요약: ${data.AbstractText}\n\n`
          }
          
          if (data.AbstractURL) {
            result += `🔗 출처: ${data.AbstractURL}\n\n`
          }
          
          // Related Topics
          if (data.RelatedTopics && data.RelatedTopics.length > 0) {
            result += `📚 관련 주제:\n`
            data.RelatedTopics.slice(0, 5).forEach((topic: any, index: number) => {
              if (topic.Text) {
                result += `${index + 1}. ${topic.Text}\n`
                if (topic.FirstURL) {
                  result += `   ${topic.FirstURL}\n`
                }
              }
            })
          }
          
          if (!result) {
            result = `"${query}"에 대한 검색 결과를 찾을 수 없습니다. 다른 키워드로 시도해보세요.`
          }
          
          return {
            query,
            result: result.trim(),
            source: 'DuckDuckGo',
            success: true,
          }
        } catch (error: any) {
          context.error('웹 검색 오류:', error)
          throw new Error(`웹 검색 오류: ${error.message}`)
        }
      },
    })
  },
  
  // 플러그인 비활성화
  onDeactivate: async (context) => {
    context.log('웹 검색 플러그인 비활성화됨')
  },
}

