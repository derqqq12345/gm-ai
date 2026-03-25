/**
 * Translation Plugin - 번역 플러그인
 * 
 * LibreTranslate API를 사용하여 무료 번역 기능을 제공합니다.
 */

import { Plugin, PluginPermission } from '@/types/plugin'

export const TranslationPlugin: Plugin = {
  // 메타데이터
  id: 'translation',
  name: '번역기',
  description: '다양한 언어 간 텍스트 번역을 제공합니다',
  version: '1.0.0',
  author: 'GM Studio',
  icon: '🌐',
  license: 'MIT',
  
  // 플러그인 타입
  type: 'tool',
  
  // 필요한 권한
  permissions: [PluginPermission.NETWORK],
  
  // 설정
  settings: {},
  
  // 플러그인 활성화
  onActivate: async (context) => {
    context.log('번역 플러그인 활성화됨')
    
    // 번역 도구
    context.registerTool({
      name: 'translate',
      description: '텍스트를 다른 언어로 번역합니다. 지원 언어: 한국어(ko), 영어(en), 일본어(ja), 중국어(zh), 스페인어(es), 프랑스어(fr), 독일어(de) 등',
      parameters: {
        text: {
          type: 'string',
          description: '번역할 텍스트',
          required: true,
        },
        sourceLang: {
          type: 'string',
          description: '원본 언어 코드 (예: ko, en, ja). "auto"로 설정하면 자동 감지',
          required: false,
          default: 'auto',
        },
        targetLang: {
          type: 'string',
          description: '번역할 언어 코드 (예: en, ko, ja)',
          required: true,
        },
      },
      execute: async ({ text, sourceLang = 'auto', targetLang }) => {
        try {
          context.log(`번역 실행: ${sourceLang} -> ${targetLang}`)
          
          // LibreTranslate API 사용 (무료 공개 인스턴스)
          const response = await fetch('https://libretranslate.com/translate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              q: text,
              source: sourceLang,
              target: targetLang,
              format: 'text',
            }),
          })
          
          if (!response.ok) {
            throw new Error(`번역 요청 실패: ${response.status}`)
          }
          
          const data = await response.json()
          
          if (!data.translatedText) {
            throw new Error('번역 결과를 받을 수 없습니다')
          }
          
          // 언어 코드를 이름으로 변환
          const languageNames: Record<string, string> = {
            ko: '한국어',
            en: '영어',
            ja: '일본어',
            zh: '중국어',
            es: '스페인어',
            fr: '프랑스어',
            de: '독일어',
            ru: '러시아어',
            it: '이탈리아어',
            pt: '포르투갈어',
            ar: '아랍어',
            hi: '힌디어',
            auto: '자동 감지',
          }
          
          const detectedLang = data.detectedLanguage?.language || sourceLang
          const sourceName = languageNames[detectedLang] || detectedLang
          const targetName = languageNames[targetLang] || targetLang
          
          const result = `
🌐 번역 완료

📝 원문 (${sourceName}):
${text}

✨ 번역 (${targetName}):
${data.translatedText}
          `.trim()
          
          return {
            originalText: text,
            translatedText: data.translatedText,
            sourceLang: detectedLang,
            targetLang,
            sourceName,
            targetName,
            formatted: result,
            success: true,
          }
        } catch (error: any) {
          context.error('번역 오류:', error)
          throw new Error(`번역 오류: ${error.message}`)
        }
      },
    })
    
    // 지원 언어 목록 조회 도구
    context.registerTool({
      name: 'supported_languages',
      description: '번역 가능한 언어 목록을 조회합니다',
      parameters: {},
      execute: async () => {
        try {
          const response = await fetch('https://libretranslate.com/languages')
          
          if (!response.ok) {
            throw new Error('언어 목록 조회 실패')
          }
          
          const languages = await response.json()
          
          const languageList = languages
            .map((lang: any) => `• ${lang.name} (${lang.code})`)
            .join('\n')
          
          return {
            languages,
            formatted: `🌍 지원 언어 목록:\n\n${languageList}`,
            success: true,
          }
        } catch (error: any) {
          context.error('언어 목록 조회 오류:', error)
          throw new Error(`언어 목록 조회 오류: ${error.message}`)
        }
      },
    })
  },
  
  // 플러그인 비활성화
  onDeactivate: async (context) => {
    context.log('번역 플러그인 비활성화됨')
  },
}

