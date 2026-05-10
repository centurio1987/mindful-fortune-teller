---
paths:
  - "apps/web/**/*.test.ts"
  - "apps/web/**/*.stories.ts"
  - "apps/web/tests/**/*.ts"
  - "apps/web/bunfig.toml"
---

# 프론트엔드 테스트 신뢰도 가이드

> **대상 환경:** Vue 3 + Bun  
> **테스트 도구:** `bun test` + Vue Test Utils + Storybook  
> **목적:** 깨지지 않고, 믿을 수 있고, 유지보수하기 쉬운 테스트 작성

---

## 1. 핵심 원칙

### 1.1 구현이 아니라 동작을 테스트한다

> 원칙 → CONVENTIONS.md §9. 아래는 Vue 컴포넌트 관점의 구체 예시.

테스트는 "어떻게 만들었는가"가 아니라 "무엇을 하는가"를 검증해야 한다.

```ts
// ❌ 구현 세부사항 테스트 — 리팩토링 시 깨짐
expect(wrapper.vm.internalState).toBe(true)
expect(wrapper.vm.$data.count).toBe(3)

// ✅ 사용자가 경험하는 동작 테스트
expect(wrapper.text()).toContain('총 3개')
expect(wrapper.find('[data-testid="submit-btn"]').attributes('disabled')).toBeDefined()
```

### 1.2 결정론적(Deterministic)으로 유지한다

같은 입력 → 항상 같은 결과. 시간, 난수, 외부 상태에 의존하지 않는다.

```ts
// ❌ 시간에 의존 — 날짜가 바뀌면 실패
expect(formatDate(new Date())).toBe('2024-01-15')

// ✅ 고정값 주입
const fixedDate = new Date('2024-01-15T00:00:00Z')
expect(formatDate(fixedDate)).toBe('2024-01-15')
```

### 1.3 테스트는 서로 독립적이어야 한다

> 독립성 원칙 → CONVENTIONS.md §9. 아래는 Vue Test Utils 환경에서의 적용 방법.

실행 순서에 무관하게 각 테스트가 통과해야 한다. 공유 상태를 `beforeEach`로 초기화한다.

```ts
import { mount } from '@vue/test-utils'
import MyComponent from './MyComponent.vue'

let wrapper: ReturnType<typeof mount>

beforeEach(() => {
  wrapper = mount(MyComponent, {
    props: { initialCount: 0 },
  })
})

afterEach(() => {
  wrapper.unmount()
})
```

### 1.4 테스트 피라미드를 지킨다

```
        /\
       /E2E\       ← 소수 (핵심 유저 플로우만)
      /------\
     /통합 테스트\   ← 중간 (컴포넌트 간 연동)
    /----------\
   /  단위 테스트 \  ← 다수 (함수, 컴포저블, 스토어)
  /--------------\
```

단위 테스트가 가장 빠르고 신뢰도가 높다. E2E로 모든 것을 검증하려 하지 않는다.

---

## 2. 환경 설정

### 2.1 기본 설정 (`bunfig.toml`)

```toml
[test]
preload = ["./tests/setup.ts"]
```

### 2.2 테스트 셋업 파일 (`tests/setup.ts`)

```ts
import { config } from '@vue/test-utils'

// 전역 컴포넌트 / 플러그인 등록
// config.global.plugins = [pinia, router]

// 콘솔 경고를 에러로 올리기 (사일런트 버그 방지)
const originalWarn = console.warn
beforeAll(() => {
  console.warn = (...args: unknown[]) => {
    // Vue 내부 경고는 테스트 실패로 처리
    if (typeof args[0] === 'string' && args[0].includes('[Vue warn]')) {
      throw new Error(args[0])
    }
    originalWarn(...args)
  }
})

afterAll(() => {
  console.warn = originalWarn
})
```

### 2.3 패키지 설치

```bash
bun add -d @vue/test-utils happy-dom @storybook/vue3 @storybook/test
```

`bun test`는 DOM API가 필요한 경우 `--dom` 플래그로 happy-dom을 활성화한다.

```bash
bun test --dom
```

---

## 3. 셀렉터 전략

셀렉터는 신뢰도 높은 순서대로 선택한다. CSS 클래스나 구조적 위치에 의존할수록 부서지기 쉽다.

| 우선순위 | 셀렉터 | 이유 |
|---------|--------|------|
| 1 | `data-testid="..."` | 테스트 전용, 변경에 강함 |
| 2 | ARIA role (`getByRole`) | 접근성과 일치 |
| 3 | 텍스트 콘텐츠 | 사용자 관점 |
| 4 | `name` / `id` 속성 | 폼 요소에 적합 |
| ❌ | CSS 클래스 / 태그 | 구현 세부사항, 리팩토링에 취약 |

```vue
<!-- 컴포넌트 마크업 -->
<button data-testid="submit-btn" :disabled="isLoading">제출</button>
```

```ts
// 테스트
const btn = wrapper.find('[data-testid="submit-btn"]')
await btn.trigger('click')
```

---

## 4. 비동기 처리

### 4.1 Vue 반응성 업데이트 대기

```ts
import { nextTick } from 'vue'

test('카운트 증가 후 텍스트 변경', async () => {
  await wrapper.find('[data-testid="increment"]').trigger('click')
  await nextTick()  // 또는 wrapper.vm.$nextTick()
  expect(wrapper.text()).toContain('1')
})
```

### 4.2 API 호출 모킹

```ts
import { test, expect, mock, beforeEach } from 'bun:test'

const mockFetch = mock(() =>
  Promise.resolve({
    ok: true,
    json: async () => ({ id: 1, name: '테스트 유저' }),
  })
)

beforeEach(() => {
  global.fetch = mockFetch as unknown as typeof fetch
})

test('유저 데이터를 불러와 표시한다', async () => {
  const wrapper = mount(UserProfile, { props: { userId: '1' } })
  await flushPromises()  // 모든 pending promise 해소
  expect(wrapper.find('[data-testid="user-name"]').text()).toBe('테스트 유저')
})
```

### 4.3 `flushPromises` 유틸리티

```ts
// tests/utils.ts
export const flushPromises = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 0))
```

---

## 5. Mock 전략

### 5.1 Mock은 최소한으로

Mock은 외부 의존성(API, 브라우저 API, 타이머)에만 사용한다. 내부 모듈을 과도하게 mock하면 테스트가 구현에 묶인다.

```ts
// ❌ 내부 함수까지 mock — 구현 세부사항에 의존
mock.module('./utils/calculateTotal', () => ({ calculateTotal: () => 100 }))

// ✅ 실제 로직 실행, 외부 API만 mock
global.fetch = mock(() => Promise.resolve({ json: async () => ({ price: 100 }) }))
```

### 5.2 Pinia 스토어 모킹

> 테스트 픽스처 목적이므로 `$patch` 직접 조작을 허용한다.  
> 프로덕션 컴포넌트 코드에서는 반드시 composable을 경유한다 (CONVENTIONS.md §4-2).

```ts
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from '@/stores/user'

beforeEach(() => {
  setActivePinia(createPinia())
})

test('로그인 상태에서 프로필을 표시한다', async () => {
  const userStore = useUserStore()
  userStore.$patch({ name: '김테스트', isLoggedIn: true })

  const wrapper = mount(Header)
  expect(wrapper.find('[data-testid="user-name"]').text()).toBe('김테스트')
})
```

### 5.3 Vue Router 모킹

```ts
import { createRouter, createMemoryHistory } from 'vue-router'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

const wrapper = mount(NavBar, {
  global: { plugins: [router] },
})
await router.isReady()
```

---

## 6. 컴포넌트 테스트 패턴

### 6.1 Props / Emits 검증

```ts
test('value prop 변경 시 emit한다', async () => {
  const wrapper = mount(CounterInput, {
    props: { modelValue: 0 },
  })

  await wrapper.find('[data-testid="increment"]').trigger('click')

  expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  expect(wrapper.emitted('update:modelValue')![0]).toEqual([1])
})
```

### 6.2 슬롯 테스트

```ts
test('default 슬롯 콘텐츠를 렌더링한다', () => {
  const wrapper = mount(Card, {
    slots: {
      default: '<p data-testid="slot-content">슬롯 텍스트</p>',
    },
  })
  expect(wrapper.find('[data-testid="slot-content"]').exists()).toBe(true)
})
```

### 6.3 에러 / 빈 상태 반드시 테스트

```ts
describe('UserList', () => {
  test('데이터 로딩 중 스피너를 표시한다', () => { /* ... */ })
  test('데이터 없을 때 빈 상태 메시지를 표시한다', () => { /* ... */ })
  test('에러 발생 시 에러 메시지를 표시한다', () => { /* ... */ })
  test('데이터 있을 때 목록을 렌더링한다', () => { /* ... */ })
})
```

---

## 7. Storybook 연계

### 7.1 Story를 테스트 픽스처로 활용

Story를 컴포넌트 테스트의 "설정"으로 재사용하면 Storybook과 테스트 간 일관성이 생긴다.

```ts
// MyButton.stories.ts
import type { Meta, StoryObj } from '@storybook/vue3'
import MyButton from './MyButton.vue'

const meta: Meta<typeof MyButton> = {
  component: MyButton,
}
export default meta

export const Primary: StoryObj<typeof MyButton> = {
  args: { label: '제출', variant: 'primary', disabled: false },
}

export const Disabled: StoryObj<typeof MyButton> = {
  args: { label: '제출', variant: 'primary', disabled: true },
}
```

```ts
// MyButton.test.ts
import { mount } from '@vue/test-utils'
import { Primary, Disabled } from './MyButton.stories'
import MyButton from './MyButton.vue'

test('Primary 스토리가 클릭 이벤트를 emit한다', async () => {
  const wrapper = mount(MyButton, { props: Primary.args })
  await wrapper.trigger('click')
  expect(wrapper.emitted('click')).toBeTruthy()
})

test('Disabled 스토리는 클릭 이벤트를 emit하지 않는다', async () => {
  const wrapper = mount(MyButton, { props: Disabled.args })
  await wrapper.trigger('click')
  expect(wrapper.emitted('click')).toBeFalsy()
})
```

### 7.2 Storybook `play` 함수로 인터랙션 테스트

```ts
// FormComponent.stories.ts
import { userEvent, within } from '@storybook/test'

export const FilledAndSubmitted: StoryObj<typeof FormComponent> = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByLabelText('이메일'), 'test@example.com')
    await userEvent.type(canvas.getByLabelText('비밀번호'), 'password123')
    await userEvent.click(canvas.getByRole('button', { name: '로그인' }))
    await expect(canvas.getByText('로그인 성공')).toBeInTheDocument()
  },
}
```

### 7.3 Storybook ↔ 단위 테스트 역할 분리

| 도구 | 적합한 검증 |
|------|------------|
| Storybook | 시각적 상태, 디자인 일치, 크로스 브라우저 렌더링 |
| `bun test` | 로직, 이벤트 흐름, 에지 케이스, 에러 처리 |
| 둘 다 | 컴포넌트 공개 API (props, emits, slots) |

---

## 8. 컴포저블(Composable) 테스트

컴포저블이 Pinia 스토어를 내부에서 사용하는 경우 `setActivePinia(createPinia())`를 `beforeEach`에서 호출해야 한다. (패턴 → §5.2)

```ts
import { beforeEach } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'

beforeEach(() => {
  setActivePinia(createPinia())
})
```

컴포저블은 `mount` 없이 직접 테스트할 수 있다.

```ts
// useCounter.ts
import { ref } from 'vue'

export function useCounter(initial = 0) {
  const count = ref(initial)
  const increment = () => count.value++
  const reset = () => { count.value = initial }
  return { count, increment, reset }
}
```

```ts
// useCounter.test.ts
import { test, expect } from 'bun:test'
import { useCounter } from './useCounter'

test('초기값이 설정된다', () => {
  const { count } = useCounter(5)
  expect(count.value).toBe(5)
})

test('increment 호출 시 count가 1 증가한다', () => {
  const { count, increment } = useCounter(0)
  increment()
  expect(count.value).toBe(1)
})

test('reset 시 초기값으로 돌아간다', () => {
  const { count, increment, reset } = useCounter(0)
  increment()
  increment()
  reset()
  expect(count.value).toBe(0)
})
```

---

## 9. 자주 발생하는 안티패턴

### ❌ `setTimeout`으로 비동기 대기

```ts
// 실행 환경 속도에 따라 불안정
await new Promise((r) => setTimeout(r, 500))
```

대신 `flushPromises()` 또는 `await nextTick()`을 사용한다.

### ❌ 테스트 간 상태 공유

```ts
// 위험: 다른 테스트의 사이드 이펙트가 섞임
let sharedWrapper = mount(MyComponent)

test('A', () => { /* sharedWrapper 조작 */ })
test('B', () => { /* sharedWrapper가 오염된 상태일 수 있음 */ })
```

`beforeEach`에서 항상 새로 mount한다.

### ❌ 구현 내부 접근

```ts
// 내부 메서드 직접 호출 — 리팩토링 시 즉시 깨짐
wrapper.vm.handleInternalClick()
expect(wrapper.vm._internalFlag).toBe(true)
```

사용자 이벤트(`trigger`)를 통해 결과를 검증한다.

### ❌ 스냅샷 남용

스냅샷은 "변경이 있었다"는 것만 알려주고, 변경이 올바른지는 알려주지 않는다. 전체 컴포넌트 스냅샷 대신 특정 텍스트/속성을 명시적으로 검증한다.

```ts
// ❌ 의미 없는 전체 스냅샷
expect(wrapper.html()).toMatchSnapshot()

// ✅ 의미 있는 명시적 검증
expect(wrapper.find('[data-testid="title"]').text()).toBe('환영합니다')
expect(wrapper.find('[data-testid="cta"]').attributes('href')).toBe('/signup')
```

---

## 10. 테스트 파일 구조

> 전체 디렉터리 구조 → ARCHITECTURE.md §3. 아래는 테스트 파일이 추가된 부분만 발췌.

```
src/
├── components/
│   └── UserCard/
│       ├── UserCard.vue
│       ├── UserCard.test.ts      # 컴포넌트 단위 테스트
│       └── UserCard.stories.ts   # Storybook 스토리
├── composables/
│   ├── useAuth.ts
│   └── useAuth.test.ts           # 컴포저블 단위 테스트
└── stores/
    ├── user.ts
    └── user.test.ts              # 스토어 단위 테스트
```

> 파일 위치 규칙 → CONVENTIONS.md §2 (`*.test.ts`, 대상과 같은 폴더). `__tests__` 분리 금지.

---

## 11. 테스트 실행 명령어

```bash
# 전체 테스트 실행
bun test

# DOM API 필요한 컴포넌트 테스트
bun test --dom

# 특정 파일만
bun test UserCard.test.ts

# 감시 모드 (개발 중)
bun test --watch

# 커버리지 리포트 (수치 기준 → backend-test-reliability-guide.md §6)
bun test --coverage
```

---

## 빠른 체크리스트

테스트 작성 전 확인:

- [ ] 구현이 아닌 동작을 검증하는가?
- [ ] 외부 의존성(API, 타이머)을 mock했는가?
- [ ] `beforeEach`에서 상태를 초기화하는가?
- [ ] 정상 케이스 외에 에러/빈 상태도 테스트했는가?
- [ ] 셀렉터가 `data-testid` 또는 ARIA role 기반인가?
- [ ] 비동기 처리 후 `await nextTick()` 또는 `flushPromises()`를 호출했는가?
- [ ] Story가 있다면 Story args를 테스트 픽스처로 재사용했는가?
