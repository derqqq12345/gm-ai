/**
 * Weather Plugin - 날씨 플러그인
 * 
 * Open-Meteo API를 사용하여 무료로 날씨 정보를 제공합니다.
 */

import { Plugin, PluginPermission } from '@/types/plugin'

export const WeatherPlugin: Plugin = {
  // 메타데이터
  id: 'weather',
  name: '날씨 조회',
  description: '전 세계 도시의 현재 날씨와 예보를 제공합니다',
  version: '1.0.0',
  author: 'GM Studio',
  icon: '🌤️',
  license: 'MIT',
  
  // 플러그인 타입
  type: 'tool',
  
  // 필요한 권한
  permissions: [PluginPermission.NETWORK],
  
  // 설정
  settings: {},
  
  // 플러그인 활성화
  onActivate: async (context) => {
    context.log('날씨 플러그인 활성화됨')
    
    // 날씨 조회 도구
    context.registerTool({
      name: 'get_weather',
      description: '특정 도시의 현재 날씨를 조회합니다. 기온, 날씨 상태, 습도, 풍속 등을 알려줍니다.',
      parameters: {
        city: {
          type: 'string',
          description: '도시 이름 (예: Seoul, Tokyo, New York)',
          required: true,
        },
      },
      execute: async ({ city }) => {
        try {
          context.log(`날씨 조회: ${city}`)
          
          // 1. 도시 이름으로 좌표 찾기 (Nominatim API - OpenStreetMap)
          const geocodeResponse = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`
          )
          
          if (!geocodeResponse.ok) {
            throw new Error('도시 검색 실패')
          }
          
          const geocodeData = await geocodeResponse.json()
          
          if (!geocodeData || geocodeData.length === 0) {
            throw new Error(`도시 "${city}"을(를) 찾을 수 없습니다`)
          }
          
          const { lat, lon, display_name } = geocodeData[0]
          
          // 2. 좌표로 날씨 정보 가져오기 (Open-Meteo API - 무료, API 키 불필요)
          const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`
          )
          
          if (!weatherResponse.ok) {
            throw new Error('날씨 정보 조회 실패')
          }
          
          const weatherData = await weatherResponse.json()
          const current = weatherData.current
          
          // 날씨 코드를 텍스트로 변환
          const weatherCodeMap: Record<number, string> = {
            0: '맑음 ☀️',
            1: '대체로 맑음 🌤️',
            2: '부분적으로 흐림 ⛅',
            3: '흐림 ☁️',
            45: '안개 🌫️',
            48: '안개 🌫️',
            51: '가벼운 이슬비 🌦️',
            53: '이슬비 🌦️',
            55: '강한 이슬비 🌧️',
            61: '약한 비 🌧️',
            63: '비 🌧️',
            65: '강한 비 ⛈️',
            71: '약한 눈 🌨️',
            73: '눈 ❄️',
            75: '강한 눈 ❄️',
            80: '소나기 🌧️',
            81: '강한 소나기 ⛈️',
            95: '천둥번개 ⛈️',
          }
          
          const weatherDescription = weatherCodeMap[current.weather_code] || '알 수 없음'
          
          const result = `
📍 위치: ${display_name}

🌡️ 현재 날씨:
- 기온: ${current.temperature_2m}°C
- 날씨: ${weatherDescription}
- 습도: ${current.relative_humidity_2m}%
- 풍속: ${current.wind_speed_10m} km/h

⏰ 조회 시각: ${current.time}
          `.trim()
          
          return {
            city,
            location: display_name,
            temperature: current.temperature_2m,
            weatherCode: current.weather_code,
            weatherDescription,
            humidity: current.relative_humidity_2m,
            windSpeed: current.wind_speed_10m,
            time: current.time,
            formatted: result,
            success: true,
          }
        } catch (error: any) {
          context.error('날씨 조회 오류:', error)
          throw new Error(`날씨 조회 오류: ${error.message}`)
        }
      },
    })
  },
  
  // 플러그인 비활성화
  onDeactivate: async (context) => {
    context.log('날씨 플러그인 비활성화됨')
  },
}

