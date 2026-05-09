# @wrtn/manse — 한국 만세력 사주 계산 엔진

한국 사주(四柱) 4기둥을 계산하는 TypeScript 엔진입니다.  
hallucination 없는 정확한 만세력 기반 계산을 목표로 합니다.

## 빠른 시작

```ts
import { getSajuPillars } from '@wrtn/manse';

// 양력 입력
const result = getSajuPillars({
  date: '1990-03-15',
  time: '14:30',
});

console.log(result.yearPillar);   // { stem: '庚', branch: '午' }
console.log(result.monthPillar);  // { stem: '己', branch: '卯' }
console.log(result.dayPillar);    // { stem: '己', branch: '卯' }
console.log(result.hourPillar);   // { stem: '辛', branch: '未' }
console.log(result.meta);
// { appliedLmtMinutes: 0, appliedYajasi: false, solarDate: '1990-03-15' }

// 음력 입력
const lunar = getSajuPillars({
  date: '1990-08-15',
  time: '10:00',
  isLunar: true,
});

// 음력 윤달 입력
const leap = getSajuPillars({
  date: '1990-05-15',
  time: '12:00',
  isLunar: true,
  isLeapMonth: true,
});
```

## API

```ts
function getSajuPillars(input: SajuInput): SajuResult;

interface SajuInput {
  date: string;           // YYYY-MM-DD (isLunar=true이면 음력)
  time: string;           // HH:mm (KST 기준)
  isLunar?: boolean;      // false=양력(기본), true=음력
  isLeapMonth?: boolean;  // 음력 윤달 여부
  location?: {            // 미지정 시 서울 기본값
    name?: string;
    lat: number;
    lon: number;
  };
}

interface SajuResult {
  yearPillar:  Pillar;    // 년주
  monthPillar: Pillar;    // 월주
  dayPillar:   Pillar;    // 일주
  hourPillar:  Pillar;    // 시주
  meta: {
    appliedLmtMinutes: number;  // LMT 보정 분 (현재 0)
    appliedYajasi: boolean;     // 야자시 적용 여부
    solarDate: string;          // 내부 사용 양력 날짜
    lunarDate?: string;         // 원본 음력 날짜 (isLunar=true 시)
  };
}

interface Pillar {
  stem:   Stem;    // 천간 (甲乙丙丁戊己庚辛壬癸)
  branch: Branch;  // 지지 (子丑寅卯辰巳午未申酉戌亥)
}
```

## 야자시(夜子時) 정책

**23:00~23:59 KST 출생 → 익일(翌日) 일주 사용 (하드코딩)**

| 시각 | 시지 | 일주 기준 |
|---|---|---|
| 21:00~22:59 | 亥時 | 당일 |
| 23:00~23:59 | 子時(야자시) | **익일** |
| 00:00~00:59 | 子時(조자시) | 당일 |
| 01:00~02:59 | 丑時 | 당일 |

조자시(早子時) 학파 옵션은 제공하지 않습니다 (정책 일관성).

## 지원 범위

- **날짜**: 1900-01-01 ~ 2100-12-31 (범위 외 `RangeError`)
- **입력 형식**: 양력, 음력, 음력 윤달
- **시간대**: KST (UTC+9) 기준 입력

## Known Limitations

### 서머타임 (KDT)
다음 기간 출생 시 실제 KST로 변환 후 입력해야 합니다:
- 1948~1960 서머타임 기간 (UTC+10:00)
- 1987-05-10 ~ 1987-10-11 (UTC+10:00)
- 1988-05-08 ~ 1988-10-09 (UTC+10:00)

예: 1987-07-04 시계 시각 13:00(KDT) → 실제 KST 12:00 → `time: '12:00'` 입력

### 역사적 KST 변경
다음 시기는 입력 시각을 KST(UTC+9) 기준으로 직접 제공해야 합니다:
- ~ 1908-03-31: LMT (서울 ≈ UTC+8:28)
- 1908-04-01 ~ 1911-12-31: UTC+8:30
- 1912-01-01 ~ 1954-03-20: UTC+9:00 (JST)
- 1954-03-21 ~ 1961-08-09: UTC+8:30

### LMT (지방 평균 태양시) 보정
기본적으로 LMT 보정을 적용하지 않습니다 (학파에 따라 다름).  
서울 기준 LMT 보정 = -32분 (KST 대비).

### 절기 경계 ±30분 이내
절기가 발생하는 날의 ±30분 이내 시각은 라이브러리 테이블 정밀도 한계로 오차가 있을 수 있습니다.  
KASI 검증 권장.

## 테스트

```bash
bun test
# 47 pass, 0 fail, 190 expect() calls
```

골든 테스트 케이스: 8개 카테고리, 47개 케이스 (두 라이브러리 교차 검증).

## 라이선스

MIT

## 의존성

- [lunar-javascript](https://www.npmjs.com/package/lunar-javascript) — 절기/干支 계산 (MIT)
- [korean-lunar-calendar](https://www.npmjs.com/package/korean-lunar-calendar) — 음력↔양력 변환 (MIT)
