---
paths:
  - "apps/server/repositories/**"
  - "apps/server/db/**"
  - "packages/shared/types/**"
---

# 데이터 모델 트리거: ERD·스키마 일치 필수

리포지터리·SQL·마이그레이션·공유 타입을 만들거나 고치기 전에 반드시
[`design/data-model.md`](../../design/data-model.md)의 ERD에서 해당 엔터티·관계를 확인한다.

## 항상 우선되는 강제 룰

- **단일 진입점**: 마이그레이션은 `apps/server/db/migrate.ts`만 실행한다.
  새 스키마 변경은 `apps/server/db/migrations/NNNN-xxx.sql` 파일을 추가하는 방식으로만.
  기존 마이그레이션 파일은 절대 수정하지 않는다.
- **SQL 작성 위치**: `repositories/`에서만. 그 외 레이어(routes, services, prompts)에서
  SQL 문자열 작성 금지.
- **prepared statement 강제**: SQL 인젝션 방지를 위해 모든 쿼리는 bun:sqlite의
  prepared statement(`db.prepare(...)`)로만 작성한다. 문자열 연결 금지.
- **row → 도메인 변환**: 리포지터리는 `Row` 타입을 외부에 노출하지 않는다.
  `packages/shared/types/`의 도메인 객체로 변환해 반환한다.

## 변경 영향 범위 체크

ERD 엔터티 또는 컬럼을 바꿀 때는 다음을 같이 본다:
- `apps/server/db/schema.sql` (참조용)
- `apps/server/db/migrations/NNNN-*.sql` (실제 적용)
- `apps/server/repositories/<엔터티>-repo.ts`
- `packages/shared/types/<엔터티>.ts`
- `packages/shared/schemas/<엔터티>.schema.ts` (필요 시)

한쪽만 고치면 row→도메인 변환에서 타입 미스매치 또는 zod 파싱 실패가 발생한다.

## 데이터 무결성

- 관계형 데이터 삭제 시 참조 무결성을 확인한다(CASCADE 또는 명시적 검증).
- 상태 머신이 있는 컬럼(예: `User.onboardingStep`)은 허용되지 않은 전이를 services 레이어에서 차단한다.
- `UserRefreshToken` 무효화는 row 삭제로 처리(Redis 등 외부 캐시 없음).
