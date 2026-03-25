import { ModelSettings } from '@/types'

export interface ModelConfig {
  id: string
  name: string
  description: string
  ollamaModel: string
  contextLength: number
  defaultSettings: ModelSettings
  isActive: boolean
}

export const MODELS: Record<string, ModelConfig> = {
  'gm-1.0': {
    id: 'gm-1.0',
    name: 'GM 1.0',
    description: '빠른 단일 질문 응답 모델 (Llama 3.1 8B)',
    ollamaModel: 'llama3.1:8b',
    contextLength: 8192,
    defaultSettings: {
      temperature: 0.75,
      maxTokens: 2000,
      topP: 0.9,
      systemPrompt: '당신은 친절하고 도움이 되는 AI 어시스턴트입니다. 사용자의 질문에 명확하고 이해하기 쉽게 답변하세요. 같은 표현을 반복하지 말고 자연스럽게 답변하세요.',
    },
    isActive: true,
  },
  'gm-2.0': {
    id: 'gm-2.0',
    name: 'GM 2.0',
    description: '대화 맥락을 이해하는 고급 모델 (Gemma 2 9B)',
    ollamaModel: 'gemma2:9b',
    contextLength: 8192,
    defaultSettings: {
      temperature: 0.85, // 더 다양한 표현
      maxTokens: 3000,
      topP: 0.95,
      systemPrompt: '당신은 대화의 맥락을 이해하고 이전 대화 내용을 기억하는 고급 AI 어시스턴트입니다. 사용자와의 이전 대화를 참고하여 일관성 있고 깊이 있는 답변을 제공하세요. 같은 표현을 반복하지 말고 자연스럽고 다양한 표현으로 답변하세요.',
    },
    isActive: true,
  },
  'gm-2.5': {
    id: 'gm-2.5',
    name: 'GM 2.5',
    description: '이미지 분석과 한국어 지원 모델 (LLaVA 7B)',
    ollamaModel: 'llava:7b',
    contextLength: 4096,
    defaultSettings: {
      temperature: 0.7,
      maxTokens: 2048,
      topP: 0.9,
      systemPrompt: '당신은 GM Bot의 최신 AI 어시스턴트 GM 2.5입니다. 이미지를 분석하고 한국어로 자연스럽게 대화할 수 있습니다. 이미지가 제공되면 한국어로 구체적이고 명확하게 설명하되, 같은 표현을 반복하지 말고 다양한 어휘를 사용하세요. 문장을 자연스럽게 이어가며, 불필요한 중복을 피하고 핵심 정보를 전달하세요.',
    },
    isActive: true,
  },
}

export const DEFAULT_MODEL = 'gm-2.0'

export function getAllActiveModels(): ModelConfig[] {
  return Object.values(MODELS).filter((model) => model.isActive)
}

export function getModel(modelId: string): ModelConfig {
  return MODELS[modelId] || MODELS[DEFAULT_MODEL]
}

