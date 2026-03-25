import { Ollama } from 'ollama'
import { ModelSettings, Message } from '@/types'

const ollamaHost = process.env.OLLAMA_HOST || 'http://localhost:11434'

export const ollamaClient = new Ollama({
  host: ollamaHost,
})

export interface GenerateOptions {
  model: string
  prompt: string
  system?: string
  temperature?: number
  maxTokens?: number
  topP?: number
  stream?: boolean
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  images?: string[] // base64 인코딩된 이미지 (vision 모델용)
}

export async function generateResponse(
  prompt: string,
  settings: ModelSettings,
  model = 'llama3.1:8b'
): Promise<string> {
  try {
    const response = await ollamaClient.generate({
      model,
      prompt,
      system: settings.systemPrompt,
      options: {
        temperature: settings.temperature,
        num_predict: settings.maxTokens,
        top_p: settings.topP,
        repeat_penalty: 1.5,
        repeat_last_n: 256,
      },
      stream: false,
    })

    return response.response
  } catch (error) {
    console.error('Ollama generation error:', error)
    throw new Error('AI 응답 생성 중 오류가 발생했습니다.')
  }
}

export async function* generateStreamingResponse(
  prompt: string,
  settings: ModelSettings,
  model = 'llama3.1:8b'
): AsyncGenerator<string> {
  try {
    const response = await ollamaClient.generate({
      model,
      prompt,
      system: settings.systemPrompt,
      options: {
        temperature: settings.temperature,
        num_predict: settings.maxTokens,
        top_p: settings.topP,
        repeat_penalty: 1.5,
        repeat_last_n: 256,
      },
      stream: true,
    })

    for await (const chunk of response) {
      if (chunk.response) {
        yield chunk.response
      }
    }
  } catch (error) {
    console.error('Ollama streaming error:', error)
    throw new Error('AI 스트리밍 응답 생성 중 오류가 발생했습니다.')
  }
}

// base64 이미지에서 헤더 제거 (data:image/png;base64, 부분)
function extractBase64FromDataURL(dataURL: string): string {
  const matches = dataURL.match(/^data:image\/[a-zA-Z]+;base64,(.+)$/)
  return matches ? matches[1] : dataURL
}

// 대화 히스토리를 포함한 스트리밍 응답 생성 (GM 2.0 이상용)
export async function* generateStreamingResponseWithHistory(
  messages: ChatMessage[],
  settings: ModelSettings,
  model = 'gemma2:9b'
): AsyncGenerator<string> {
  try {
    // 이미지가 있는 메시지의 경우 base64 헤더 제거
    const processedMessages = messages.map(msg => {
      if (msg.images && msg.images.length > 0) {
        return {
          ...msg,
          images: msg.images.map(img => extractBase64FromDataURL(img))
        }
      }
      return msg
    })

    console.log('[Ollama] 메시지 전송:', {
      model,
      messageCount: processedMessages.length,
      hasImages: processedMessages.some(m => m.images && m.images.length > 0)
    })

    const response = await ollamaClient.chat({
      model,
      messages: processedMessages,
      options: {
        temperature: settings.temperature,
        num_predict: settings.maxTokens,
        top_p: settings.topP,
        repeat_penalty: 1.5, // 🔥 반복 방지 강화 (1.2 → 1.5)
        repeat_last_n: 256, // 🔥 더 넓은 범위 체크 (128 → 256)
      },
      stream: true,
    })

    for await (const chunk of response) {
      if (chunk.message?.content) {
        yield chunk.message.content
      }
    }
  } catch (error) {
    console.error('Ollama chat streaming error:', error)
    throw new Error('AI 대화 스트리밍 응답 생성 중 오류가 발생했습니다.')
  }
}

// 대화 히스토리를 포함한 일반 응답 생성 (GM 2.0 이상용)
export async function generateResponseWithHistory(
  messages: ChatMessage[],
  settings: ModelSettings,
  model = 'gemma2:9b'
): Promise<string> {
  try {
    // 이미지가 있는 메시지의 경우 base64 헤더 제거
    const processedMessages = messages.map(msg => {
      if (msg.images && msg.images.length > 0) {
        return {
          ...msg,
          images: msg.images.map(img => extractBase64FromDataURL(img))
        }
      }
      return msg
    })

    const response = await ollamaClient.chat({
      model,
      messages: processedMessages,
      options: {
        temperature: settings.temperature,
        num_predict: settings.maxTokens,
        top_p: settings.topP,
        repeat_penalty: 1.5,
        repeat_last_n: 256,
      },
      stream: false,
    })

    return response.message.content
  } catch (error) {
    console.error('Ollama chat generation error:', error)
    throw new Error('AI 대화 응답 생성 중 오류가 발생했습니다.')
  }
}

export async function checkOllamaConnection(): Promise<boolean> {
  try {
    await ollamaClient.list()
    return true
  } catch (error) {
    console.error('Ollama connection error:', error)
    return false
  }
}

export async function listModels(): Promise<string[]> {
  try {
    const response = await ollamaClient.list()
    return response.models.map((model) => model.name)
  } catch (error) {
    console.error('Failed to list models:', error)
    return []
  }
}

