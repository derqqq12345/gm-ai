# 🚀 플러그인 시스템 빠른 시작 가이드

## 📌 개요

GM Bot 플러그인 시스템이 성공적으로 구현되었습니다! 이 가이드는 플러그인 시스템을 사용하는 방법을 설명합니다.

## ✅ 구현 완료된 기능

### Phase 1: 기본 인프라
- ✅ **Plugin Manager** (`src/lib/plugin-manager.ts`)
  - 플러그인 등록, 활성화, 비활성화
  - 도구 등록 및 실행
  - 권한 관리
  - 이벤트 시스템

- ✅ **플러그인 타입 정의** (`src/types/plugin.ts`)
  - Plugin, PluginContext, PluginTool 인터페이스
  - 권한 시스템 (PluginPermission enum)
  - 에러 처리 (PluginError)

- ✅ **Plugin Store** (`src/stores/pluginStore.ts`)
  - Zustand 기반 상태 관리
  - Firestore 연동 (설치, 제거, 활성화, 비활성화)
  - 플러그인 설정 관리
  - 사용 통계

### Phase 2: 내장 플러그인
- ✅ **Calculator Plugin** (`src/plugins/calculator.plugin.ts`)
  - 수식 계산 도구 (calculate)
  - 단위 변환 도구 (convert_units)
  - 통계 계산 도구 (statistics)

### Phase 3: UI 컴포넌트
- ✅ **플러그인 카드** (`src/components/plugins/PluginCard.tsx`)
- ✅ **플러그인 목록** (`src/components/plugins/PluginList.tsx`)
- ✅ **플러그인 도구 패널** (`src/components/plugins/PluginToolsPanel.tsx`)
- ✅ **플러그인 페이지** (`src/app/(dashboard)/plugins/page.tsx`)
- ✅ **Sidebar 통합** (플러그인 메뉴 버튼)
- ✅ **ChatInterface 통합** (도구 실행 패널)

## 🎯 사용 방법

### 1. 플러그인 설치 및 활성화

1. **Sidebar에서 "플러그인" 버튼 클릭**
2. **플러그인 목록에서 원하는 플러그인 선택**
3. **"설치" 버튼 클릭** (자동으로 활성화됨)

### 2. 플러그인 도구 사용

#### 방법 1: 채팅 인터페이스에서 수동 실행
1. **채팅 헤더의 "도구 실행" 버튼 클릭**
2. **사용할 도구 선택**
3. **필요한 파라미터 입력**
4. **"도구 실행" 버튼 클릭**

#### 방법 2: 코드로 직접 호출
```typescript
import { pluginManager } from '@/lib/plugin-manager'

// 도구 실행
const result = await pluginManager.executeTool({
  id: 'unique-id',
  name: 'calculate',
  parameters: {
    expression: '2 + 2'
  }
})

console.log(result.result) // { expression: '2 + 2', result: 4, ... }
```

### 3. Calculator Plugin 예제

```typescript
// 1. 수식 계산
const result1 = await pluginManager.executeTool({
  id: '1',
  name: 'calculate',
  parameters: { expression: 'sqrt(16) + 2^3' }
})
// 결과: 12 (4 + 8)

// 2. 단위 변환
const result2 = await pluginManager.executeTool({
  id: '2',
  name: 'convert_units',
  parameters: {
    value: 100,
    from: 'km',
    to: 'm'
  }
})
// 결과: 100,000 m

// 3. 통계 계산
const result3 = await pluginManager.executeTool({
  id: '3',
  name: 'statistics',
  parameters: { numbers: [1, 2, 3, 4, 5] }
})
// 결과: { mean: 3, median: 3, ... }
```

## 🔧 커스텀 플러그인 개발

### 1. 플러그인 파일 생성

`src/plugins/my-plugin.ts` 파일 생성:

```typescript
import { Plugin } from '@/types/plugin'

export const MyPlugin: Plugin = {
  // 메타데이터
  id: 'my-plugin',
  name: '내 플러그인',
  description: '플러그인 설명',
  version: '1.0.0',
  author: 'Your Name',
  icon: '🔧',
  
  // 타입 및 권한
  type: 'tool',
  permissions: [], // 필요한 권한 추가
  
  // 활성화 시 실행
  onActivate: async (context) => {
    // 도구 등록
    context.registerTool({
      name: 'my_tool',
      description: '도구 설명',
      parameters: {
        input: {
          type: 'string',
          description: '입력 값',
          required: true,
        },
      },
      execute: async ({ input }) => {
        // 도구 로직
        return {
          output: `처리된 결과: ${input}`,
        }
      },
    })
  },
}
```

### 2. 플러그인 등록

`src/lib/plugins-registry.ts`에 추가:

```typescript
import { MyPlugin } from '@/plugins/my-plugin'

export const BUILTIN_PLUGINS: Plugin[] = [
  CalculatorPlugin,
  MyPlugin, // 추가
]
```

### 3. 완료!

이제 플러그인 페이지에서 새 플러그인을 볼 수 있습니다.

## 🗄 Firebase 설정

### Firestore Security Rules 업데이트

`firestore.rules` 파일에 다음 규칙 추가:

```javascript
match /plugins/{pluginDoc} {
  allow read, create, update, delete: if request.auth != null 
    && request.resource.data.userId == request.auth.uid;
}

match /plugin_registry/{pluginId} {
  allow read: if request.auth != null;
  allow write: if false; // 관리자만
}
```

Firebase Console에서 규칙 배포:
1. Firebase Console → Firestore Database
2. "규칙" 탭 클릭
3. 위 내용 추가 후 "게시" 클릭

## 📦 파일 구조

```
src/
├── types/
│   └── plugin.ts                    # 플러그인 타입 정의
├── stores/
│   └── pluginStore.ts              # Plugin Store (Zustand)
├── lib/
│   ├── plugin-manager.ts           # Plugin Manager 핵심 로직
│   └── plugins-registry.ts         # 내장 플러그인 등록
├── plugins/
│   └── calculator.plugin.ts        # Calculator Plugin
├── components/
│   └── plugins/
│       ├── PluginCard.tsx          # 플러그인 카드
│       ├── PluginList.tsx          # 플러그인 목록
│       └── PluginToolsPanel.tsx    # 도구 실행 패널
└── app/
    └── (dashboard)/
        └── plugins/
            └── page.tsx            # 플러그인 페이지
```

## 🎨 UI 스크린샷 (예상)

### 플러그인 목록
- **모두/설치됨/활성화** 탭으로 필터링
- **검색 기능**
- **플러그인 카드** (아이콘, 이름, 설명, 권한, 설치/제거 버튼)

### 도구 실행 패널
- **활성화된 도구 목록**
- **파라미터 입력 폼**
- **실행 버튼**
- **결과 표시**

## 🚀 다음 단계

### Phase 4: 고급 기능 (예정)
- [ ] AI 자동 도구 선택 (Ollama function calling)
- [ ] 플러그인 설정 UI
- [ ] 플러그인 의존성 관리
- [ ] 플러그인 개발 SDK

### Phase 5: 커뮤니티 (예정)
- [ ] 공개 플러그인 스토어
- [ ] 플러그인 리뷰 시스템
- [ ] 플러그인 업로드 기능

## 💡 팁

### 플러그인 디버깅
```typescript
// 플러그인 Context에서 로깅
context.log('디버그 메시지')
context.error('에러 메시지')
```

### 플러그인 통계 확인
```typescript
import { usePluginStore } from '@/stores/pluginStore'

const { stats } = usePluginStore()
console.log(stats) // 각 플러그인의 사용 통계
```

### 활성화된 플러그인 확인
```typescript
import { pluginManager } from '@/lib/plugin-manager'

const activePlugins = pluginManager.getActivePlugins()
console.log(activePlugins) // 활성화된 플러그인 목록
```

## 🐛 문제 해결

### 플러그인이 설치되지 않아요
1. Firebase 로그인 확인
2. Firestore Rules 확인
3. 콘솔에서 에러 확인

### 도구가 실행되지 않아요
1. 플러그인이 활성화되어 있는지 확인
2. 필수 파라미터를 모두 입력했는지 확인
3. 브라우저 콘솔에서 에러 확인

### 플러그인 목록이 비어있어요
1. `initializeBuiltinPlugins()` 호출 확인
2. `src/lib/plugins-registry.ts`에 플러그인 추가 확인

## 📞 지원

문제가 계속 발생하면:
1. 브라우저 콘솔 확인
2. 서버 로그 확인
3. GitHub Issues에 문의

---

**Version**: 2.0.0  
**Last Updated**: 2025-11-19  
**Author**: GM Studio

**Powered by GM Studio** 🚀  
Made with ❤️ in Korea 🇰🇷

