---
paths:
  - "apps/server/**/*.test.ts"
  - "apps/server/**/*.live.test.ts"
---

# 백엔드 테스트 신뢰도 가이드

> **대상**: Claude Code (AI 코딩 에이전트)  
> **스택**: Bun / Bun.serve / bun:sqlite / bun test  
> **목적**: 기능이 명세대로 동작하고, 엣지케이스에 취약점이 없음을 체계적으로 검증하는 테스트 작성 절차와 체크리스트

---

## 0. 테스트 작성 전 필수 절차

테스트를 작성하기 **전에** 반드시 다음 순서를 따른다.

```
1. 명세(스펙) 확인 → 2. 입출력 경계 식별 → 3. 테스트 케이스 목록화 → 4. 코드 작성
```

코드를 먼저 작성하고 테스트를 끼워 맞추는 방식은 금지한다. 테스트 케이스 목록을 주석 또는 TODO로 먼저 나열한 뒤 구현한다.

---

## 1. 테스트 계층 구조

### 1.1 계층별 역할 정의

| 계층 | 대상 | 격리 수준 | 속도 |
|------|------|----------|------|
| **단위(Unit)** | 순수 함수, 서비스 로직 | 완전 격리 (Mock 허용) | 빠름 |
| **통합(Integration)** | 라우터 + 미들웨어 + DB | 임시 SQLite 파일 | 중간 |
| **E2E** | 전체 HTTP 흐름 | 실제 서버 기동 | 느림 |

### 1.2 계층 선택 기준

- 비즈니스 로직(계산, 변환, 검증) → **단위 테스트**
- 라우터 동작, 인증 미들웨어, DB 쿼리 결과 → **통합 테스트**
- 사용자 시나리오(로그인 → 운세 조회 흐름) → **E2E 테스트**

---

## 2. 테스트 케이스 도출 체크리스트

### 2.1 Happy Path (정상 경로)

- [ ] 명세에 정의된 모든 성공 케이스를 최소 1개씩 커버한다
- [ ] 응답 상태 코드, 응답 바디 구조(`{ ok: true, data: { ... } }`), 헤더를 검증한다
- [ ] 반환 데이터가 입력값과 일관성이 있는지 확인한다

### 2.2 입력값 경계 (Boundary Value)

- [ ] 필수 필드 누락 → `400 Bad Request`
- [ ] 타입 불일치 (문자열 자리에 숫자 등) → `400`
- [ ] 빈 문자열 `""` vs `null` vs `undefined` 각각 처리 확인
- [ ] 숫자형 필드: 0, 음수, 최대값(MAX_SAFE_INTEGER), 소수점
- [ ] 문자열 필드: 빈값, 최대 길이 초과, 특수문자(`<>'"&`), 유니코드(이모지, 한글)
- [ ] 배열 필드: 빈 배열 `[]`, 단일 원소, 중복 원소, 최대 허용 개수 초과
- [ ] 날짜 필드: 과거 날짜, 미래 날짜, 잘못된 형식(`2024-13-99`)

### 2.3 인증 / 인가 (Auth)

- [ ] 토큰 없음 → `401 Unauthorized`
- [ ] 만료된 토큰 → `401`
- [ ] 위조된 토큰 (서명 불일치) → `401`
- [ ] 권한 없는 역할(role)로 접근 → `403 Forbidden`
- [ ] 다른 사용자의 리소스에 접근 → `403` (IDOR 방어 확인)
- [ ] 관리자 전용 엔드포인트를 일반 사용자가 호출 → `403`

### 2.4 리소스 존재 여부

- [ ] 존재하지 않는 ID 조회 → `404 Not Found`
- [ ] 이미 삭제된 리소스 조회 → `404` 또는 `410 Gone`
- [ ] 중복 생성 시도 (이메일 중복 등) → `409 Conflict`

### 2.5 동시성 / 상태 불변성

- [ ] 같은 요청을 빠르게 두 번 보냈을 때 중복 처리되지 않는가
- [ ] 멱등성이 필요한 엔드포인트(PUT, DELETE)는 재호출해도 결과가 동일한가
- [ ] 트랜잭션 도중 실패 시 롤백이 올바르게 이루어지는가

### 2.6 SQL Injection

- [ ] 문자열 필드에 `' OR '1'='1` 같은 SQL 인젝션 패턴 입력 → 에러 없이 안전하게 처리
- [ ] bun:sqlite prepared statement로 쿼리가 작성되어 있는지 확인

### 2.7 페이지네이션 / 필터

- [ ] `page=0`, `page=-1`, `page=abc` 처리 확인
- [ ] `limit`이 허용 최대치 초과 시 클램핑(clamping) 또는 거부
- [ ] 결과가 0건인 경우 빈 배열 `[]`과 올바른 메타데이터 반환

---

## 3. 테스트 코드 작성 규칙

### 3.1 AAA 패턴 준수

```typescript
import { test, expect } from "bun:test";

test("이메일 중복 시 409를 반환한다", async () => {
  // Arrange: 사전 조건 설정
  await createUser(db, { email: "test@example.com" });

  // Act: 테스트 대상 동작 실행
  const res = await app.fetch(
    new Request("http://localhost/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", password: "pass123!" }),
    })
  );

  // Assert: 결과 검증
  const body = await res.json();
  expect(res.status).toBe(409);
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("EMAIL_ALREADY_EXISTS");
});
```

### 3.2 테스트 명세 작성 규칙

- `test` / `it` 설명은 **"~할 때 ~를 반환한다"** 형식으로 작성한다
- 기술 구현이 아닌 **동작(behavior)** 을 기술한다 (원칙 → CONVENTIONS.md §9)

```typescript
// ❌ 나쁜 예: 구현 기술
test("AuthService.register()가 호출된다");

// ✅ 좋은 예: 동작 명세
test("유효한 정보로 가입하면 201과 생성된 유저 ID를 반환한다");
```

### 3.3 테스트 격리 (bun:sqlite 패턴)

> 독립성 원칙 → CONVENTIONS.md §9. 아래는 bun:sqlite 환경에서의 적용 방법.

각 테스트는 **독립적으로 실행 가능**해야 한다. 임시 SQLite 파일을 생성하고 테스트 후 삭제한다.

```typescript
import { beforeEach, afterEach, describe, test, expect } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { runMigrations } from "@/db/migrate";   // apps/server/db/migrate.ts 재사용

let db: Database;
let tmpDir: string;

beforeEach(() => {
  tmpDir = mkdtempSync("/tmp/test-");
  db = new Database(`${tmpDir}/test.db`);
  runMigrations(db);   // 마이그레이션 순차 적용
});

afterEach(() => {
  db.close();
  rmSync(tmpDir, { recursive: true });
});
```

- 전역 상태(싱글턴, 캐시)는 `beforeEach` / `afterEach`에서 초기화한다
- 테스트 간 순서 의존성을 절대 허용하지 않는다

### 3.4 외부 의존성 처리

| 의존성 | 권장 처리 방식 |
|--------|--------------|
| DB | 임시 SQLite 파일 — `beforeEach` 생성, `afterEach` 삭제 |
| 외부 API (Claude, 결제 등) | `mock.module()` (bun:test) |
| 파일 시스템 | 임시 디렉토리(`mkdtempSync`) 사용 후 `afterEach`에서 삭제 |
| 시간(Date.now) | `mock.timers` (bun:test) |
| 환경변수 | `.env.test` 파일 사용 (Bun이 자동으로 로드) |

```typescript
// Claude API mock 예시
import { mock } from "bun:test";

mock.module("@anthropic-ai/sdk", () => ({
  default: class {
    messages = {
      create: async () => ({
        content: [{ type: "text", text: '{"headlineText":"테스트 운세"}' }],
      }),
    };
  },
}));
```

> **Claude 실호출 테스트**: `*.live.test.ts`로 분리하고 CI에서 제외한다.  
> 일반 `*.test.ts`는 항상 mock을 사용해 오프라인에서도 실행 가능해야 한다.

```typescript
// fortune-service.live.test.ts — CI에서 skip, 로컬에서만 수동 실행
// bun test fortune-service.live.test.ts
import { test } from "bun:test";

test.skipIf(!process.env.ANTHROPIC_API_KEY)("실제 Claude API 응답 파싱", async () => {
  // 실제 API 호출 테스트
});
```

---

## 4. Bun.serve 통합 테스트 패턴

`Bun.serve()` 인스턴스의 `.fetch` 핸들러를 직접 호출하면 포트 없이 통합 테스트가 가능하다.

### 4.1 서버 fetch 핸들러를 이용한 HTTP 레이어 테스트

```typescript
// apps/server/main.ts — fetch 핸들러를 export
export const handler = {
  fetch(req: Request) { /* 라우트 처리 */ },
};

export default Bun.serve(handler);
```

```typescript
// routes/auth.test.ts
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { handler } from "../main";

describe("POST /api/v1/auth/login", () => {
  test("올바른 자격증명으로 로그인하면 accessToken을 반환한다", async () => {
    const res = await handler.fetch(
      new Request("http://localhost/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@test.com", password: "correctPassword" }),
      })
    );

    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data).toHaveProperty("accessToken");
    expect(typeof body.data.accessToken).toBe("string");
  });

  test("잘못된 비밀번호는 401을 반환한다", async () => {
    const res = await handler.fetch(
      new Request("http://localhost/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@test.com", password: "wrongPassword" }),
      })
    );

    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("INVALID_CREDENTIALS");
  });
});
```

### 4.2 인증이 필요한 엔드포인트 테스트

```typescript
import jwt from "jsonwebtoken";

// 테스트용 토큰 생성 헬퍼
function makeAuthHeader(userId: string, role = "user") {
  const token = jwt.sign({ sub: userId, role }, process.env.JWT_SECRET!);
  return { Authorization: `Bearer ${token}` };
}

test("인증된 사용자는 본인 프로필을 조회할 수 있다", async () => {
  const user = await createUser(db);
  const res = await handler.fetch(
    new Request(`http://localhost/api/v1/users/me`, {
      headers: makeAuthHeader(user.id),
    })
  );

  const body = await res.json();
  expect(res.status).toBe(200);
  expect(body.data.id).toBe(user.id);
});

test("다른 사용자의 리소스 수정은 403을 반환한다", async () => {
  const [owner, attacker] = await Promise.all([
    createUser(db),
    createUser(db),
  ]);
  const res = await handler.fetch(
    new Request(`http://localhost/api/v1/users/${owner.id}`, {
      method: "PATCH",
      headers: {
        ...makeAuthHeader(attacker.id),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: "hacked" }),
    })
  );

  expect(res.status).toBe(403);
});
```

---

## 5. 엣지케이스 취약점 방어 체크리스트

코드 리뷰 또는 테스트 완료 후 다음 항목을 최종 점검한다.

### 5.1 입력 검증

- [ ] 모든 사용자 입력은 라우트 진입 전 **zod 스키마 검증**을 거치는가 (CONVENTIONS.md §3 참조)
- [ ] 검증 실패 시 상세 에러 필드(`field`, `message`)가 응답에 포함되는가
- [ ] 중첩 객체 및 배열 내부 필드도 검증 대상에 포함되는가

### 5.2 에러 응답 일관성

- [ ] 에러 응답 구조가 전체 API에서 통일되어 있는가
  - 성공: `{ ok: true, data: { ... } }`
  - 실패: `{ ok: false, error: { code, message } }`
  - 에러 코드 목록: `packages/shared/types/errors.ts`
- [ ] 스택 트레이스, 내부 경로, DB 스키마 정보가 응답에 노출되지 않는가
- [ ] 예상치 못한 예외는 글로벌 에러 핸들러(`middleware/error.ts`)가 `500`으로 처리하는가

### 5.3 데이터 정합성

- [ ] 관계형 데이터 삭제 시 참조 무결성이 지켜지는가 (CASCADE or 검증)
- [ ] 상태 전이(state machine)가 있는 경우 허용되지 않은 전이를 막는가
- [ ] bun:sqlite prepared statement를 사용하여 SQL 인젝션을 방지하는가

### 5.4 성능 경계

- [ ] 단일 요청으로 DB를 과도하게 조회하게 만들 수 있는 입력이 존재하는가 (N+1 유발 파라미터)
- [ ] 응답 크기를 무한정 키울 수 있는 `limit` 없는 조회가 존재하는가

---

## 6. 커버리지 기준

커버리지는 목적이 아닌 **결과 지표**다. 수치를 채우기 위한 의미 없는 테스트는 작성하지 않는다.

| 구분 | 권장 기준 |
|------|---------|
| 비즈니스 로직 (서비스 레이어) | 90% 이상 |
| 라우터 / 미들웨어 | 80% 이상 |
| 유틸리티 함수 | 95% 이상 |
| 전체 라인 커버리지 | 75% 이상 (최소 기준) |

> 커버리지가 100%여도 잘못된 어서션(assertion)이 있으면 테스트는 신뢰할 수 없다.  
> **"무엇을 검증하는가"가 "얼마나 실행했는가"보다 중요하다.**

```sh
# bun test 커버리지 리포트
bun test --coverage
```

---

## 7. 테스트 작성 자기 검증 질문

테스트를 제출하기 전 다음 질문에 "예"라고 답할 수 있는지 확인한다.

1. 이 테스트는 명세에 명시된 기능을 검증하는가?
2. 이 테스트는 실패할 수 있는가? (항상 통과하는 테스트는 의미 없다)
3. 테스트 설명만 읽어도 어떤 동작을 검증하는지 알 수 있는가?
4. 다른 테스트의 실행 결과에 영향을 받지 않고 독립적으로 실행되는가?
5. 엣지케이스(빈값, 경계값, 권한 위반)를 최소 하나 이상 포함하는가?
6. 외부 의존성(DB, Claude API)이 적절히 격리되어 환경에 관계없이 실행 가능한가?
