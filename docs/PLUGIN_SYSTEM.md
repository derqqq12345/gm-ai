# 🔌 GM Bot 플러그인 시스템

![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)
![Status](https://img.shields.io/badge/status-planning-yellow.svg)

## 📌 개요

GM Bot 플러그인 시스템은 AI의 기능을 확장할 수 있는 모듈형 아키텍처입니다. 사용자와 개발자가 커스텀 기능을 추가하여 AI의 능력을 무한히 확장할 수 있습니다.

### 🎯 핵심 목표

- **확장성**: AI 기능을 플러그인으로 쉽게 확장
- **모듈화**: 독립적인 플러그인 개발 및 관리
- **보안**: 샌드박스 환경에서 안전한 실행
- **사용자 친화적**: 간단한 설치 및 관리 UI
- **개발자 친화적**: 명확한 API와 개발 가이드

---

## 🏗 플러그인 아키텍처

### 시스템 구조

```
┌─────────────────────────────────────────┐
│          GM Bot Core System             │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────────────────────────────────┐  │
│  │   Plugin Manager (중앙 관리)     │  │
│  ├──────────────────────────────────┤  │
│  │  - 플러그인 등록/해제            │  │
│  │  - 생명주기 관리                 │  │
│  │  - 권한 검증                     │  │
│  │  - 이벤트 라우팅                 │  │
│  └──────────────────────────────────┘  │
│              ▼        ▼        ▼        │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐  │
│  │ Plugin  │ │ Plugin  │ │ Plugin  │  │
│  │   A     │ │   B     │ │   C     │  │
│  └─────────┘ └─────────┘ └─────────┘  │
└─────────────────────────────────────────┘
```

### 핵심 컴포넌트

1. **Plugin Manager** (`src/lib/plugin-manager.ts`)
  - 플러그인 등록, 활성화, 비활성화
  - 플러그인 간 통신 중개
  - 권한 및 보안 관리

2. **Plugin API** (`src/types/plugin.ts`)
  - 표준화된 플러그인 인터페이스
  - Hook 시스템
  - Context 공유

3. **Plugin Store** (`src/stores/pluginStore.ts`)
  - 설치된 플러그인 상태 관리
  - 플러그인 설정 저장
  - Zustand 기반 상태 관리

4. **Plugin UI** (`src/components/plugins/`)
  - 플러그인 마켓플레이스
  - 플러그인 설정 패널
  - 플러그인 실행 UI

---

## 🧩 플러그인 타입

### 1. **Tool Plugin** (도구형)
AI가 특정 작업을 수행할 수 있는 도구 제공

**예시:**
- 웹 검색 (Google, Bing, DuckDuckGo)
- 계산기 (수식 계산, 단위 변환)
- 날씨 조회
- 번역기
- 코드 실행기

**사용 시나리오:**
```
User: "서울 날씨 알려줘"
AI: [Weather Plugin 호출] → "서울의 현재 날씨는..."
```

### 2. **Data Source Plugin** (데이터 소스형)
외부 데이터를 가져와 AI에게 제공

**예시:**
- 뉴스 피드 (RSS, API)
- 주식 시세
- 환율 정보
- 데이터베이스 연동
- Google Drive / Notion 연동

### 3. **Renderer Plugin** (렌더러형)
특정 형식의 콘텐츠를 렌더링

**예시:**
- Markdown 확장 (Mermaid, LaTeX)
- 차트/그래프 생성
- 이미지 생성 (DALL-E, Stable Diffusion)
- 코드 실행 결과 시각화

### 4. **Middleware Plugin** (미들웨어형)
AI의 입출력을 가로채서 처리

**예시:**
- 욕설 필터
- 콘텐츠 검열
- 자동 번역
- 응답 포맷팅
- 로깅/분석

### 5. **Integration Plugin** (통합형)
외부 서비스와 통합

**예시:**
- Slack 알림
- 이메일 전송
- GitHub 이슈 생성
- Notion 페이지 작성
- Discord Webhook

---

## 📝 플러그인 개발 가이드

### 플러그인 기본 구조

```typescript
// plugins/weather-plugin/index.ts
import { Plugin, PluginContext, ToolCall } from '@/types/plugin'

export const WeatherPlugin: Plugin = {
  // 메타데이터
  id: 'weather-plugin',
  name: '날씨 조회',
  description: '실시간 날씨 정보를 제공합니다',
  version: '1.0.0',
  author: 'GM Studio',
  icon: '🌤️',
  
  // 플러그인 타입
  type: 'tool',
  
  // 필요한 권한
  permissions: ['network'],
  
  // 설정 스키마
  settings: {
    apiKey: {
      type: 'string',
      label: 'OpenWeather API Key',
      required: true,
      secret: true,
    },
    units: {
      type: 'select',
      label: '온도 단위',
      options: ['metric', 'imperial'],
      default: 'metric',
    },
  },
  
  // 플러그인 초기화
  onInstall: async (context: PluginContext) => {
    console.log('날씨 플러그인 설치됨')
  },
  
  // 플러그인 활성화
  onActivate: async (context: PluginContext) => {
    // 도구 등록
    context.registerTool({
      name: 'get_weather',
      description: '특정 도시의 현재 날씨를 조회합니다',
      parameters: {
        city: {
          type: 'string',
          description: '도시 이름 (예: Seoul, Tokyo)',
          required: true,
        },
      },
      execute: async (params: { city: string }) => {
        const apiKey = context.getSetting('apiKey')
        const units = context.getSetting('units')
        
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${params.city}&units=${units}&appid=${apiKey}`
        )
        
        const data = await response.json()
        
        return {
          temperature: data.main.temp,
          description: data.weather[0].description,
          humidity: data.main.humidity,
        }
      },
    })
  },
  
  // 플러그인 비활성화
  onDeactivate: async (context: PluginContext) => {
    console.log('날씨 플러그인 비활성화됨')
  },
  
  // 플러그인 제거
  onUninstall: async (context: PluginContext) => {
    console.log('날씨 플러그인 제거됨')
  },
}
```

### 플러그인 manifest.json

```json
{
  "id": "weather-plugin",
  "name": "날씨 조회",
  "description": "실시간 날씨 정보를 제공합니다",
  "version": "1.0.0",
  "author": "GM Studio",
  "homepage": "https://gmstudio.com/plugins/weather",
  "repository": "https://github.com/gmstudio/weather-plugin",
  "license": "MIT",
  "type": "tool",
  "permissions": ["network"],
  "dependencies": [],
  "files": [
    "index.ts",
    "icon.svg",
    "README.md"
  ]
}
```

---

## 🔐 보안 및 권한 관리

### 권한 시스템

플러그인은 실행 전 명시적으로 권한을 요청해야 합니다.

```typescript
export enum PluginPermission {
  // 네트워크
  NETWORK = 'network',              // 외부 API 호출
  
  // 파일 시스템
  FILE_READ = 'file:read',          // 파일 읽기
  FILE_WRITE = 'file:write',        // 파일 쓰기
  
  // 사용자 데이터
  USER_MESSAGES = 'user:messages',  // 대화 내역 접근
  USER_PROFILE = 'user:profile',    // 사용자 프로필 접근
  
  // 시스템
  NOTIFICATIONS = 'notifications',   // 알림 표시
  CLIPBOARD = 'clipboard',          // 클립보드 접근
  
  // 위험 권한
  EXECUTE_CODE = 'execute:code',    // 코드 실행
  ADMIN = 'admin',                  // 관리자 권한
}
```

### 샌드박스 실행

```typescript
// 플러그인은 격리된 환경에서 실행
class PluginSandbox {
  constructor(private plugin: Plugin) {}
  
  async execute(method: string, ...args: any[]) {
    // 권한 검증
    if (!this.hasPermission(method)) {
      throw new Error(`Permission denied: ${method}`)
    }
    
    // 타임아웃 설정 (30초)
    const timeout = 30000
    
    // 안전한 실행
    return Promise.race([
      this.plugin[method](...args),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), timeout)
      )
    ])
  }
}
```

---

## 🛠 Plugin Manager API

### 플러그인 등록

```typescript
// src/lib/plugin-manager.ts
class PluginManager {
  private plugins: Map<string, Plugin> = new Map()
  private activePlugins: Set<string> = new Set()
  
  // 플러그인 등록
  register(plugin: Plugin): void {
    if (this.plugins.has(plugin.id)) {
      throw new Error(`Plugin ${plugin.id} already registered`)
    }
    
    // 권한 검증
    this.validatePermissions(plugin)
    
    // 등록
    this.plugins.set(plugin.id, plugin)
    
    // 설치 이벤트
    plugin.onInstall?.(this.createContext(plugin))
  }
  
  // 플러그인 활성화
  async activate(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId)
    if (!plugin) throw new Error('Plugin not found')
    
    // 이미 활성화된 경우
    if (this.activePlugins.has(pluginId)) return
    
    // 의존성 확인
    await this.resolveDependencies(plugin)
    
    // 활성화
    await plugin.onActivate?.(this.createContext(plugin))
    this.activePlugins.add(pluginId)
  }
  
  // 플러그인 비활성화
  async deactivate(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId)
    if (!plugin) throw new Error('Plugin not found')
    
    await plugin.onDeactivate?.(this.createContext(plugin))
    this.activePlugins.delete(pluginId)
  }
  
  // 플러그인 제거
  async unregister(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId)
    if (!plugin) throw new Error('Plugin not found')
    
    // 비활성화
    if (this.activePlugins.has(pluginId)) {
      await this.deactivate(pluginId)
    }
    
    // 제거
    await plugin.onUninstall?.(this.createContext(plugin))
    this.plugins.delete(pluginId)
  }
  
  // Context 생성
  private createContext(plugin: Plugin): PluginContext {
    return {
      pluginId: plugin.id,
      registerTool: (tool) => this.registerTool(plugin.id, tool),
      getSetting: (key) => this.getSetting(plugin.id, key),
      setSetting: (key, value) => this.setSetting(plugin.id, key, value),
      emit: (event, data) => this.emit(event, data),
      on: (event, handler) => this.on(event, handler),
    }
  }
}

export const pluginManager = new PluginManager()
```

### AI와 플러그인 통합

```typescript
// src/lib/ai-with-plugins.ts
export async function sendMessageWithPlugins(
  message: string,
  conversationId: string
) {
  // 1. AI가 필요한 도구 결정
  const tools = pluginManager.getAvailableTools()
  
  // 2. AI에게 메시지와 도구 목록 전달
  const response = await generateResponseWithTools(message, tools)
  
  // 3. AI가 도구 사용 요청한 경우
  if (response.toolCalls) {
    const results = []
    
    for (const toolCall of response.toolCalls) {
      // 도구 실행
      const result = await pluginManager.executeTool(
        toolCall.name,
        toolCall.parameters
      )
      results.push(result)
    }
    
    // 4. 도구 실행 결과를 AI에게 다시 전달
    return await generateResponseWithToolResults(
      message,
      results
    )
  }
  
  return response
}
```

---

## 🎨 UI 컴포넌트

### 플러그인 마켓플레이스

```typescript
// src/components/plugins/PluginMarketplace.tsx
export function PluginMarketplace() {
  const { plugins, installedPlugins } = usePluginStore()
  
  return (
    <div className="grid grid-cols-3 gap-4">
      {plugins.map(plugin => (
        <PluginCard
          key={plugin.id}
          plugin={plugin}
          isInstalled={installedPlugins.includes(plugin.id)}
        />
      ))}
    </div>
  )
}
```

### 플러그인 카드

```typescript
// src/components/plugins/PluginCard.tsx
export function PluginCard({ plugin, isInstalled }: Props) {
  const { install, uninstall } = usePluginStore()
  
  return (
    <div className="border rounded-lg p-4 hover:shadow-lg transition">
      {/* 아이콘 */}
      <div className="text-4xl mb-2">{plugin.icon}</div>
      
      {/* 정보 */}
      <h3 className="font-bold">{plugin.name}</h3>
      <p className="text-sm text-muted-foreground">
        {plugin.description}
      </p>
      
      {/* 메타 */}
      <div className="flex items-center gap-2 mt-2 text-xs">
        <span className="badge">{plugin.type}</span>
        <span className="text-muted-foreground">v{plugin.version}</span>
      </div>
      
      {/* 액션 */}
      <div className="mt-4">
        {isInstalled ? (
          <Button
            variant="destructive"
            onClick={() => uninstall(plugin.id)}
          >
            제거
          </Button>
        ) : (
          <Button
            variant="default"
            onClick={() => install(plugin.id)}
          >
            설치
          </Button>
        )}
      </div>
    </div>
  )
}
```

---

## 📦 내장 플러그인 (Built-in)

### 1. **Web Search Plugin**
```typescript
{
  id: 'web-search',
  name: '웹 검색',
  description: 'Google, Bing 등에서 실시간 정보 검색',
  type: 'tool',
  icon: '🔍',
  permissions: ['network']
}
```

### 2. **Calculator Plugin**
```typescript
{
  id: 'calculator',
  name: '계산기',
  description: '수식 계산, 단위 변환, 통계 계산',
  type: 'tool',
  icon: '🧮',
  permissions: []
}
```

### 3. **Code Runner Plugin**
```typescript
{
  id: 'code-runner',
  name: '코드 실행기',
  description: 'Python, JavaScript 코드 실행 및 결과 표시',
  type: 'tool',
  icon: '💻',
  permissions: ['execute:code']
}
```

### 4. **Image Generator Plugin**
```typescript
{
  id: 'image-gen',
  name: '이미지 생성',
  description: 'DALL-E 또는 Stable Diffusion으로 이미지 생성',
  type: 'renderer',
  icon: '🎨',
  permissions: ['network']
}
```

### 5. **File Manager Plugin**
```typescript
{
  id: 'file-manager',
  name: '파일 관리',
  description: '파일 업로드, 다운로드, 분석',
  type: 'tool',
  icon: '📁',
  permissions: ['file:read', 'file:write']
}
```

---

## 🗄 데이터베이스 스키마

### Firestore: `plugins` 컬렉션

```typescript
interface PluginDocument {
  id: string                    // 플러그인 ID
  userId: string                // 설치한 사용자 ID
  pluginId: string              // 플러그인 식별자
  version: string               // 설치된 버전
  isActive: boolean             // 활성화 여부
  settings: Record<string, any> // 플러그인 설정
  installedAt: Timestamp        // 설치 시각
  updatedAt: Timestamp          // 마지막 업데이트
}
```

### Firestore: `plugin_registry` 컬렉션 (공개 플러그인 목록)

```typescript
interface PluginRegistryDocument {
  id: string                    // 플러그인 ID
  name: string                  // 플러그인 이름
  description: string           // 설명
  author: string                // 제작자
  version: string               // 최신 버전
  type: PluginType              // 플러그인 타입
  icon: string                  // 아이콘 (emoji or URL)
  downloadUrl: string           // 다운로드 URL
  homepage?: string             // 홈페이지
  repository?: string           // 소스 코드 저장소
  downloads: number             // 다운로드 수
  rating: number                // 평점 (0-5)
  reviews: number               // 리뷰 수
  permissions: PluginPermission[] // 필요한 권한
  createdAt: Timestamp          // 등록일
  updatedAt: Timestamp          // 마지막 업데이트
}
```

---

## 🚀 로드맵

### Phase 1: 기본 인프라 (Week 1-2)
- [ ] Plugin Manager 구현
- [ ] 플러그인 타입 정의
- [ ] 권한 시스템 구축
- [ ] 샌드박스 환경 구축

### Phase 2: 내장 플러그인 (Week 3-4)
- [ ] Web Search Plugin
- [ ] Calculator Plugin
- [ ] Weather Plugin
- [ ] Translation Plugin

### Phase 3: UI 및 마켓플레이스 (Week 5-6)
- [ ] 플러그인 마켓플레이스 UI
- [ ] 플러그인 설정 패널
- [ ] 플러그인 설치/제거 플로우
- [ ] 플러그인 검색 및 필터링

### Phase 4: 고급 기능 (Week 7-8)
- [ ] 플러그인 개발 SDK
- [ ] 플러그인 템플릿 생성기
- [ ] 플러그인 테스트 도구
- [ ] 플러그인 배포 파이프라인

### Phase 5: 커뮤니티 (Week 9-10)
- [ ] 공개 플러그인 스토어
- [ ] 플러그인 리뷰 시스템
- [ ] 플러그인 개발 가이드 문서
- [ ] 예제 플러그인 라이브러리

---

## 🔧 개발 환경 설정

### 플러그인 개발 템플릿 생성

```bash
# CLI 도구로 플러그인 템플릿 생성
npx create-gm-plugin my-awesome-plugin

# 템플릿 선택
? Select plugin type: (Use arrow keys)
❯ Tool Plugin
  Data Source Plugin
  Renderer Plugin
  Middleware Plugin
  Integration Plugin

# 플러그인 개발
cd my-awesome-plugin
npm install
npm run dev

# 플러그인 테스트
npm test

# 플러그인 빌드
npm run build

# 플러그인 배포
npm run publish
```

### 플러그인 디렉토리 구조

```
my-awesome-plugin/
├── src/
│   ├── index.ts           # 메인 엔트리
│   ├── types.ts           # 타입 정의
│   ├── utils.ts           # 유틸리티 함수
│   └── __tests__/         # 테스트
├── assets/
│   ├── icon.svg           # 플러그인 아이콘
│   └── screenshot.png     # 스크린샷
├── manifest.json          # 플러그인 메타데이터
├── README.md              # 문서
├── LICENSE                # 라이선스
├── package.json           # NPM 패키지 정보
└── tsconfig.json          # TypeScript 설정
```

---

## 📚 예제 플러그인

### 간단한 계산기 플러그인

```typescript
// plugins/simple-calculator/index.ts
import { Plugin } from '@/types/plugin'

export const SimpleCalculatorPlugin: Plugin = {
  id: 'simple-calculator',
  name: '간단한 계산기',
  description: '기본 산술 연산을 수행합니다',
  version: '1.0.0',
  author: 'GM Studio',
  icon: '🧮',
  type: 'tool',
  permissions: [],
  
  onActivate: async (context) => {
    context.registerTool({
      name: 'calculate',
      description: '수식을 계산합니다 (예: 2 + 2, 10 * 5)',
      parameters: {
        expression: {
          type: 'string',
          description: '계산할 수식',
          required: true,
        },
      },
      execute: async ({ expression }) => {
        try {
          // 안전한 eval 대신 math.js 같은 라이브러리 사용 권장
          const result = Function(`"use strict"; return (${expression})`)()
          return {
            expression,
            result,
            formatted: `${expression} = ${result}`
          }
        } catch (error) {
          throw new Error('잘못된 수식입니다')
        }
      },
    })
  },
}
```

---

## 🧪 테스트

### 플러그인 테스트 예제

```typescript
// plugins/simple-calculator/__tests__/index.test.ts
import { SimpleCalculatorPlugin } from '../index'
import { createMockContext } from '@/lib/plugin-test-utils'

describe('SimpleCalculatorPlugin', () => {
  it('should register calculator tool', async () => {
    const context = createMockContext()
    await SimpleCalculatorPlugin.onActivate(context)
    
    expect(context.registerTool).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'calculate'
      })
    )
  })
  
  it('should calculate simple expression', async () => {
    const tool = SimpleCalculatorPlugin.getTool('calculate')
    const result = await tool.execute({ expression: '2 + 2' })
    
    expect(result.result).toBe(4)
  })
})
```

---

## 📖 참고 자료

### 영감을 받은 프로젝트
- [ChatGPT Plugins](https://openai.com/blog/chatgpt-plugins)
- [LangChain Tools](https://python.langchain.com/docs/modules/agents/tools/)
- [Chrome Extensions](https://developer.chrome.com/docs/extensions/)
- [VS Code Extensions](https://code.visualstudio.com/api)

### 관련 문서
- [아키텍처 설계](./ARCHITECTURE.md)
- [API 명세서](./API.md)
- [보안 가이드](./SECURITY.md)

---

## 🔒 보안 고려사항

### 1. **코드 검증**
- 플러그인 코드 정적 분석
- 악성 코드 패턴 감지
- 의존성 취약점 검사

### 2. **런타임 보안**
- 샌드박스 격리 실행
- 리소스 사용 제한 (CPU, Memory, Network)
- 타임아웃 설정

### 3. **권한 관리**
- 최소 권한 원칙
- 사용자 동의 필수
- 권한 취소 가능

### 4. **데이터 보호**
- 민감한 설정 암호화
- API 키 안전한 저장
- 사용자 데이터 접근 제어

---

## 💡 FAQ

### Q1. 플러그인은 어떻게 설치하나요?
**A:** 플러그인 마켓플레이스에서 원하는 플러그인을 찾아 "설치" 버튼을 클릭하면 됩니다. 설치 후 "설정"에서 필요한 API 키 등을 입력해야 할 수 있습니다.

### Q2. 플러그인이 안전한가요?
**A:** 모든 플러그인은 샌드박스 환경에서 실행되며, 명시적으로 허가한 권한만 사용할 수 있습니다. 공식 플러그인 스토어의 플러그인은 GM Studio에서 검증합니다.

### Q3. 나만의 플러그인을 만들 수 있나요?
**A:** 네! 플러그인 개발 가이드를 따라 누구나 플러그인을 개발할 수 있습니다. 개발한 플러그인은 개인적으로 사용하거나 커뮤니티에 공유할 수 있습니다.

### Q4. 플러그인이 유료인가요?
**A:** 기본 내장 플러그인은 무료입니다. 커뮤니티 플러그인은 제작자가 가격을 설정할 수 있습니다.

### Q5. AI가 플러그인을 언제 사용하나요?
**A:** AI는 사용자의 요청을 분석하여 필요한 경우 자동으로 적절한 플러그인을 선택하여 사용합니다. 예를 들어 "날씨 알려줘"라고 하면 자동으로 Weather Plugin을 호출합니다.

---

## 🎯 다음 단계

1. **[Plugin Manager 구현](../src/lib/plugin-manager.ts)** - 핵심 플러그인 시스템 개발
2. **[Plugin Types 정의](../src/types/plugin.ts)** - TypeScript 인터페이스 작성
3. **[첫 번째 플러그인 개발](./PLUGIN_EXAMPLES.md)** - Weather Plugin 만들기
4. **[UI 컴포넌트 구현](../src/components/plugins/)** - 마켓플레이스 UI

---

**Version**: 2.0.0  
**Last Updated**: 2025-11-19  
**Status**: Planning Phase  
**Author**: GM Studio

**Powered by GM Studio** 🚀  
Made with ❤️ in Korea 🇰🇷

