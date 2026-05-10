---
paths:
  - "apps/web/src/api/**"
  - "apps/server/routes/**"
  - "apps/server/middleware/**"
  - "packages/shared/schemas/**"
  - "packages/shared/types/errors.ts"
---

# API 계약 트리거: api-spec.md 일치 필수

API 라우트, 클라이언트, 또는 공유 스키마를 변경하기 전에 반드시
[`design/api-spec.md`](../../design/api-spec.md)에서 해당 엔드포인트 절을 확인한다.

## 항상 우선되는 강제 룰

- **응답 형식**은 `api-spec.md` 기본 정보 절에 정의된 공통 형식을 단일 소스로 삼는다.
  추측하거나 변형하지 않는다.
- **에러 코드**는 `packages/shared/types/errors.ts`의 유니온에서만 사용한다.
  새 코드가 필요하면 같은 PR에서 유니온에 추가한다.
- **요청·응답 검증**은 zod 스키마(`packages/shared/schemas/`)를 거친다.
  라우트 핸들러 진입 시 스키마 파싱이 없으면 즉시 추가한다.

## 레이어별 작업 가이드

| 위치 | 책임 | 금지 |
|---|---|---|
| `apps/server/routes/*` | HTTP 입출력·zod 검증·상태코드 | SQL 작성, 비즈니스 규칙 결정 |
| `apps/web/src/api/*` | fetch 래퍼·토큰 주입·에러 변환 | 컴포넌트에서 직접 import (반드시 composable 경유) |
| `packages/shared/schemas/*` | 요청·응답 zod 스키마 정의 | 서버 전용 / 클라이언트 전용 로직 |
| `packages/shared/types/errors.ts` | 에러 코드 유니온 | 서비스/라우트별 분산 정의 |

## 변경 영향 범위 체크

엔드포인트 시그니처·응답 구조·에러 코드를 바꿀 때는 **항상 양쪽**을 같이 본다:
- 서버: `apps/server/routes/`, `apps/server/services/`
- 클라: `apps/web/src/api/`, `apps/web/src/composables/`, `apps/web/src/stores/`
- 공유: `packages/shared/schemas/`, `packages/shared/types/`

한쪽만 고치면 런타임 zod 검증에서 터진다. PR 단일 단위로 처리한다.
