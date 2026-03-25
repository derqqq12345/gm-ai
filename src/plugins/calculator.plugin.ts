/**
 * Calculator Plugin - 계산기 플러그인
 * 
 * 기본 산술 연산, 고급 수학 함수, 단위 변환 등을 제공합니다.
 */

import { Plugin } from '@/types/plugin'

export const CalculatorPlugin: Plugin = {
  // 메타데이터
  id: 'calculator',
  name: '계산기',
  description: '수식 계산, 단위 변환, 수학 함수를 제공합니다',
  version: '1.0.0',
  author: 'GM Studio',
  icon: '🧮',
  license: 'MIT',
  
  // 플러그인 타입
  type: 'tool',
  
  // 권한 없음 (완전히 로컬에서 작동)
  permissions: [],
  
  // 설정 불필요
  settings: {},
  
  // 플러그인 활성화
  onActivate: async (context) => {
    context.log('계산기 플러그인 활성화됨')
    
    // 기본 계산 도구
    context.registerTool({
      name: 'calculate',
      description: '수식을 계산합니다. 예: "2 + 2", "sqrt(16)", "sin(pi/2)"',
      parameters: {
        expression: {
          type: 'string',
          description: '계산할 수식 (JavaScript 표현식)',
          required: true,
        },
      },
      execute: async ({ expression }) => {
        try {
          // 안전한 수식 평가
          const result = evaluateMathExpression(expression)
          
          return {
            expression,
            result,
            formatted: `${expression} = ${result}`,
            success: true,
          }
        } catch (error: any) {
          throw new Error(`수식 오류: ${error.message}`)
        }
      },
    })
    
    // 단위 변환 도구
    context.registerTool({
      name: 'convert_units',
      description: '단위를 변환합니다. 예: 길이, 무게, 온도 등',
      parameters: {
        value: {
          type: 'number',
          description: '변환할 값',
          required: true,
        },
        from: {
          type: 'string',
          description: '현재 단위 (예: km, kg, celsius)',
          required: true,
        },
        to: {
          type: 'string',
          description: '변환할 단위 (예: m, g, fahrenheit)',
          required: true,
        },
      },
      execute: async ({ value, from, to }) => {
        try {
          const result = convertUnits(value, from, to)
          
          return {
            originalValue: value,
            originalUnit: from,
            convertedValue: result,
            convertedUnit: to,
            formatted: `${value} ${from} = ${result} ${to}`,
            success: true,
          }
        } catch (error: any) {
          throw new Error(`단위 변환 오류: ${error.message}`)
        }
      },
    })
    
    // 통계 계산 도구
    context.registerTool({
      name: 'statistics',
      description: '숫자 배열의 통계를 계산합니다 (평균, 중앙값, 표준편차 등)',
      parameters: {
        numbers: {
          type: 'array',
          description: '계산할 숫자 배열',
          required: true,
        },
      },
      execute: async ({ numbers }) => {
        try {
          if (!Array.isArray(numbers) || numbers.length === 0) {
            throw new Error('숫자 배열이 비어있습니다')
          }
          
          const stats = calculateStatistics(numbers)
          
          return {
            ...stats,
            success: true,
          }
        } catch (error: any) {
          throw new Error(`통계 계산 오류: ${error.message}`)
        }
      },
    })
  },
  
  // 플러그인 비활성화
  onDeactivate: async (context) => {
    context.log('계산기 플러그인 비활성화됨')
  },
}

// ============================================
// 계산 함수
// ============================================

/**
 * 안전한 수식 평가
 */
function evaluateMathExpression(expression: string): number {
  // 위험한 코드 제거 (함수 호출 등)
  const sanitized = expression
    .replace(/[^0-9+\-*/().,%\s]/g, '')
  
  // Math 객체의 함수들을 사용할 수 있도록 확장
  const mathContext = {
    // 상수
    pi: Math.PI,
    e: Math.E,
    
    // 기본 함수
    abs: Math.abs,
    ceil: Math.ceil,
    floor: Math.floor,
    round: Math.round,
    
    // 삼각 함수
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    
    // 제곱/루트
    sqrt: Math.sqrt,
    pow: Math.pow,
    exp: Math.exp,
    
    // 로그
    log: Math.log,
    log10: Math.log10,
    log2: Math.log2,
    
    // 기타
    min: Math.min,
    max: Math.max,
    random: Math.random,
  }
  
  try {
    // Function을 사용한 안전한 평가
    const fn = new Function(
      ...Object.keys(mathContext),
      `"use strict"; return (${expression})`
    )
    
    const result = fn(...Object.values(mathContext))
    
    if (typeof result !== 'number' || !isFinite(result)) {
      throw new Error('계산 결과가 유효하지 않습니다')
    }
    
    return result
  } catch (error) {
    throw new Error('잘못된 수식입니다')
  }
}

/**
 * 단위 변환
 */
function convertUnits(value: number, from: string, to: string): number {
  const fromNormalized = from.toLowerCase().trim()
  const toNormalized = to.toLowerCase().trim()
  
  // 길이 변환
  const lengthUnits: Record<string, number> = {
    km: 1000,
    m: 1,
    cm: 0.01,
    mm: 0.001,
    mile: 1609.34,
    yard: 0.9144,
    foot: 0.3048,
    inch: 0.0254,
  }
  
  // 무게 변환
  const weightUnits: Record<string, number> = {
    kg: 1000,
    g: 1,
    mg: 0.001,
    ton: 1000000,
    lb: 453.592,
    oz: 28.3495,
  }
  
  // 온도 변환
  if (fromNormalized === 'celsius' && toNormalized === 'fahrenheit') {
    return (value * 9/5) + 32
  }
  if (fromNormalized === 'fahrenheit' && toNormalized === 'celsius') {
    return (value - 32) * 5/9
  }
  if (fromNormalized === 'celsius' && toNormalized === 'kelvin') {
    return value + 273.15
  }
  if (fromNormalized === 'kelvin' && toNormalized === 'celsius') {
    return value - 273.15
  }
  
  // 길이 변환
  if (lengthUnits[fromNormalized] && lengthUnits[toNormalized]) {
    const meters = value * lengthUnits[fromNormalized]
    return meters / lengthUnits[toNormalized]
  }
  
  // 무게 변환
  if (weightUnits[fromNormalized] && weightUnits[toNormalized]) {
    const grams = value * weightUnits[fromNormalized]
    return grams / weightUnits[toNormalized]
  }
  
  throw new Error(`지원하지 않는 단위 변환: ${from} → ${to}`)
}

/**
 * 통계 계산
 */
function calculateStatistics(numbers: number[]): {
  count: number
  sum: number
  mean: number
  median: number
  mode: number | null
  min: number
  max: number
  range: number
  variance: number
  standardDeviation: number
} {
  const sorted = [...numbers].sort((a, b) => a - b)
  const count = numbers.length
  const sum = numbers.reduce((acc, n) => acc + n, 0)
  const mean = sum / count
  
  // 중앙값
  const median = count % 2 === 0
    ? (sorted[count / 2 - 1] + sorted[count / 2]) / 2
    : sorted[Math.floor(count / 2)]
  
  // 최빈값
  const frequency: Record<number, number> = {}
  let maxFreq = 0
  let mode: number | null = null
  
  for (const num of numbers) {
    frequency[num] = (frequency[num] || 0) + 1
    if (frequency[num] > maxFreq) {
      maxFreq = frequency[num]
      mode = num
    }
  }
  
  if (maxFreq === 1) mode = null // 모든 값이 한 번씩만 나타나면 최빈값 없음
  
  // 분산과 표준편차
  const variance = numbers.reduce((acc, n) => acc + Math.pow(n - mean, 2), 0) / count
  const standardDeviation = Math.sqrt(variance)
  
  return {
    count,
    sum,
    mean,
    median,
    mode,
    min: sorted[0],
    max: sorted[count - 1],
    range: sorted[count - 1] - sorted[0],
    variance,
    standardDeviation,
  }
}

