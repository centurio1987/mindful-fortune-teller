/**
 * 한국 표준시 변경 이력
 *
 * UTC 오프셋 변천:
 *   ~ 1908-03-31:  LMT (서울 경도 126.978° → UTC+8:27:52, 약 UTC+8h28m)
 *   1908-04-01 ~ 1911-12-31: KST = UTC+8:30
 *   1912-01-01 ~ 1954-03-20: JST = UTC+9:00 (일제강점기)
 *   1954-03-21 ~ 1961-08-09: KST = UTC+8:30
 *   1961-08-10 ~ 현재:       KST = UTC+9:00
 *
 * 서머타임(여름시간, KDT) 기간:
 *   1948-06-01 ~ 1948-09-12: UTC+10:00  (기본 KST=UTC+9:00, DST +1h)
 *   1949-04-03 ~ 1949-09-10: UTC+10:00
 *   1950-04-01 ~ 1950-09-09: UTC+10:00
 *   1951-05-06 ~ 1951-09-08: UTC+10:00
 *   1955-05-05 ~ 1955-09-08: UTC+9:30   (기본 KST=UTC+8:30, DST +1h → UTC+9:30)
 *   1956-05-20 ~ 1956-09-29: UTC+9:30   (IANA Asia/Seoul gmtoff=34200 검증)
 *   1957-05-05 ~ 1957-09-21: UTC+9:30
 *   1958-05-04 ~ 1958-09-20: UTC+9:30
 *   1959-05-03 ~ 1959-09-19: UTC+9:30
 *   1960-05-01 ~ 1960-09-17: UTC+9:30
 *   1987-05-10 ~ 1987-10-11: UTC+10:00  (기본 KST=UTC+9:00, DST +1h)
 *   1988-05-08 ~ 1988-10-09: UTC+10:00
 *
 * NOTE: 이 엔진은 입력을 "명목 KST(UTC+9)" 기준으로 받는다.
 * 서머타임/역사 오프셋 보정은 meta.appliedLmtMinutes에 기록되지만,
 * 실제 계산은 UTC+9 기준으로 처리됨 (보정은 사용자 책임).
 * 자세한 배경은 README.md "Known Limitations" 참조.
 */

export interface KSTEra {
  /** 시작 날짜 (YYYYMMDD 정수, 포함) */
  from: number;
  /** 종료 날짜 (YYYYMMDD 정수, 포함). 0 = 현재까지 */
  to: number;
  /** UTC 오프셋 (분) */
  offsetMin: number;
  label: string;
}

/** KST 역사 테이블 (시간 오름차순) */
export const KST_ERAS: KSTEra[] = [
  { from: 19080401, to: 19111231, offsetMin: 8 * 60 + 30, label: "KST+8:30 (1908-1911)" },
  { from: 19120101, to: 19540320, offsetMin: 9 * 60, label: "JST+9:00 (1912-1954)" },
  { from: 19540321, to: 19610809, offsetMin: 8 * 60 + 30, label: "KST+8:30 (1954-1961)" },
  { from: 19610810, to: 0, offsetMin: 9 * 60, label: "KST+9:00 (1961-현재)" },
];

/** 서머타임(KDT) 기간 테이블 */
export const DST_PERIODS = [
  { from: 19480601, to: 19480912, offsetMin: 10 * 60 },
  { from: 19490403, to: 19490910, offsetMin: 10 * 60 },
  { from: 19500401, to: 19500909, offsetMin: 10 * 60 },
  { from: 19510506, to: 19510908, offsetMin: 10 * 60 },
  { from: 19550505, to: 19550908, offsetMin: 9 * 60 + 30 }, // UTC+9:30 (KST=UTC+8:30 + DST 1h)
  { from: 19560520, to: 19560929, offsetMin: 9 * 60 + 30 },
  { from: 19570505, to: 19570921, offsetMin: 9 * 60 + 30 },
  { from: 19580504, to: 19580920, offsetMin: 9 * 60 + 30 },
  { from: 19590503, to: 19590919, offsetMin: 9 * 60 + 30 },
  { from: 19600501, to: 19600917, offsetMin: 9 * 60 + 30 },
  { from: 19870510, to: 19871011, offsetMin: 10 * 60 },
  { from: 19880508, to: 19881009, offsetMin: 10 * 60 },
];

function dateInt(y: number, m: number, d: number): number {
  return y * 10000 + m * 100 + d;
}

/**
 * 주어진 날짜의 명목 UTC 오프셋(분)을 반환.
 * 이 엔진은 입력을 명목 KST(UTC+9)로 처리하므로 보통 540을 반환.
 * 서머타임이나 역사적 오프셋은 메타데이터 목적으로만 계산함.
 */
export function getNominalUTCOffsetMin(y: number, m: number, d: number): number {
  const di = dateInt(y, m, d);
  for (const dst of DST_PERIODS) {
    if (di >= dst.from && di <= dst.to) return dst.offsetMin;
  }
  for (const era of KST_ERAS) {
    if (di >= era.from && (era.to === 0 || di <= era.to)) return era.offsetMin;
  }
  // Pre-1908: LMT 서울 ≈ UTC+8:28
  return 8 * 60 + 28;
}
