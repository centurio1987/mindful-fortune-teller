/**
 * LMT (Local Mean Time, 지방 평균 태양시) 보정
 *
 * 사주에서 시주(時柱)는 태양의 실제 위치(진태양시)를 기준으로 계산하는 것이 원칙이나,
 * 현대 한국 사주에서는 실용적 이유로 LMT 보정을 적용하는 학파와
 * KST 시계 시각을 그대로 쓰는 학파가 공존함.
 *
 * 이 구현의 기본값:
 *  - 서울(126.978°) 기준 LMT 보정 = 약 -32분 (UTC+9:00 - UTC+8:27:52)
 *  - location 파라미터가 없으면 서울 기본값 적용
 *  - 보정 값은 meta.appliedLmtMinutes에 기록됨
 */

/** 서울 기본 위치 */
export const SEOUL = { name: '서울', lat: 37.5665, lon: 126.9780 };

/**
 * 경도(도)로부터 UTC 오프셋(분) 계산.
 * 예: 경도 126.978° → 126.978/15*60 = 507.91분 = UTC+8h27m55s
 */
export function longitudeToUTCOffsetMin(lon: number): number {
  return (lon / 15) * 60;
}

/**
 * LMT 보정 분 계산.
 * 양수: LMT가 KST보다 빠름 (동쪽), 음수: LMT가 KST보다 느림 (서쪽).
 *
 * 계산: lmtOffset(분) - kstOffset(분)
 * 서울 예: 507.91 - 540 = -32.09 ≈ -32분
 */
export function calcLmtCorrectionMin(lon: number, kstOffsetMin = 540): number {
  const lmtOffsetMin = longitudeToUTCOffsetMin(lon);
  return Math.round(lmtOffsetMin - kstOffsetMin);
}

/**
 * LMT 보정을 적용한 새로운 KST 분 계산.
 * 반환: 보정된 분 (분 단위로 정규화됨, 날짜 넘침은 호출자가 처리)
 */
export function applyLMT(
  kstHour: number,
  kstMin: number,
  lmtCorrectionMin: number
): { hour: number; minute: number; dayOffset: number } {
  const totalMin = kstHour * 60 + kstMin + lmtCorrectionMin;
  const dayOffset = totalMin < 0 ? -1 : totalMin >= 24 * 60 ? 1 : 0;
  const normalMin  = ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
  return {
    hour:   Math.floor(normalMin / 60),
    minute: normalMin % 60,
    dayOffset,
  };
}
