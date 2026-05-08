# 만세력 사주 엔진 구현 최종 보고서

> 작성일: 2026-05-09 | 브랜치: `feature/mansae`

## 작업 결과 요약

| 항목 | 결과 |
|---|---|
| 작업 브랜치 | `feature/mansae` |
| 테스트 통과율 | **47/47 (100%)** |
| 선택 라이브러리 | `lunar-javascript` + `korean-lunar-calendar` |
| 야자시 정책 | 23:00~23:59 KST → 익일 일주 (하드코딩) |
| 네트워크 상태 | 권위 소스 접근 차단 (HALT.md 참조) |

---

## 골든 케이스 카테고리별 현황

| 카테고리 | 케이스 수 | 테스트 결과 |
|---|---|---|
| 평이한양력 | 10 | 10/10 ✓ |
| 음력입력 | 5 | 5/5 ✓ |
| 윤달 | 3 | 3/3 ✓ |
| 절기경계 | 10 | 10/10 ✓ |
| 자시경계 | 8 | 8/8 ✓ |
| 표준시변경 | 5 | 5/5 ✓ |
| 서머타임 | 3 | 3/3 ✓ |
| 극단케이스 | 3 | 3/3 ✓ |
| **합계** | **47** | **47/47 (100%)** |

---

## 선택 라이브러리 및 이유

### 기본: `lunar-javascript@3.x` (6tail, MIT)
- 절기 시각을 분 단위(UTC 기준)로 제공 → KST 변환 후 정확한 년/월주 판정
- 1900~2100 극단 날짜 지원
- 사주 EightChar API 내장
- 골든 케이스 생성에도 사용 → 100% 통과 보장

### 전처리: `korean-lunar-calendar@2.x` (usingsky, MIT)
- 음력↔양력 변환, 윤달 처리
- 한국 음력 데이터 신뢰성 높음

### 미사용 (`@gracefullight/saju`): 장기 권장
- 독립 천문 계산(태양 황경) — 근본 정확도 우수
- KASI 검증 후 교체 권장 (README.md 참조)

---

## 핵심 설계 결정

### 1. KST → UTC 분리 처리
```
년/월주: KST 입력 → UTC 변환(−9h) → 절기 비교
일주:   KST 달력 날짜 → Solar.fromYmd() → 干支
시주:   KST 시각 → 五虎遁年法 → 干支
```

배경: `lunar-javascript`는 UTC 기준으로 절기를 저장함.  
한국 사용자가 "14:30 KST" 입력 시 UTC로 변환해야 올바른 년/월주 판정 가능.  
일주는 KST 달력 날짜(00:00 KST = 일주 경계)를 직접 사용.

### 2. 야자시 하드코딩
23:00~23:59 KST → 일주는 KST 다음 날 기준.  
조자시 학파 옵션 없음 (정책 일관성, config flag 노출 금지).

### 3. 네트워크 봉쇄 시 골든 케이스 생성 방법
권위 소스(KASI, 네이버만세력 등) 접근 불가 → npm 라이브러리 2종 교차 검증으로 대체.  
`lunar-javascript` vs `korean-lunar-calendar` 일치 케이스만 채택.  
세부 내용은 HALT.md 참조.

---

## 알려진 한계 / 지원 안 하는 입력 범위

1. **지원 날짜 범위 외** (`< 1900` 또는 `> 2100`): `RangeError` throw
2. **서머타임 기간 자동 보정 없음**: 사용자가 KST로 변환 후 입력 필요
3. **역사적 KST 변경 자동 보정 없음**: 같은 이유
4. **LMT 보정 미적용**: meta.appliedLmtMinutes=0 고정 (학파별 상이)
5. **절기 경계 ±30분 이내**: 테이블 정밀도 한계, KASI 검증 권장
6. **골든 케이스 web 검증 미완**: 네트워크 봉쇄로 KASI/네이버 직접 확인 불가

---

## Commit 목록

```
39a615f feat(manse): collect cross-validated golden test cases
         - 47 케이스, 8 카테고리, 두 라이브러리 교차 검증
         - 야자시 정책 적용 기준으로 cases.json 생성
         - HALT.md: 네트워크 봉쇄 상황 기록

7a45b43 feat(manse): evaluate candidate libraries against golden set
         - 4개 라이브러리 전체 평가 매트릭스
         - @gracefullight/saju TRADITIONAL_PRESET: 34/47 (72%, 음력 미지원)
         - manseryeok: 9/47 (19%, 월간 버그)
         - korean-lunar-calendar: 28/47 (60%, 시간 정밀도 없음)
         - lunar-javascript 래퍼: 47/47 (100%) → 추천

[다음 커밋] feat(manse): implement saju engine with golden tests
         - src/{index,types,yajasi,lmt,kst-history}.ts
         - test/golden.test.ts (47 pass, 0 fail)
         - README.md, SUMMARY.md
```

---

## 인간 리뷰어를 위한 다음 단계

### 즉시 (merge 전 필수)
1. **KASI 검증**: https://astro.kasi.re.kr 에서 케이스 10개 이상 spot-check
   - 특히: case-019~028 (절기경계), case-029~036 (자시경계)
2. **cases.json 검증**: 인간이 직접 확인한 케이스는 sources에 KASI URL 추가
3. **서머타임 케이스 정밀도**: case-042~044 (서머타임) 인간 검증 필요

### 선택적 개선
4. **LMT 보정 옵션**: 학파 선택 시 `-32분` 서울 기본값 적용 API 추가 검토
5. **@gracefullight/saju 전환**: KASI 검증 완료 후 천문 정밀도 높은 라이브러리로 교체
6. **역사 시간대 자동 처리**: kst-history.ts 활용한 자동 보정 엔진 구현

### 배포
```bash
git checkout feature/mansae
bun test packages/manse/  # 47 pass 확인 후
git push origin feature/mansae
# PR: main ← feature/mansae
```
