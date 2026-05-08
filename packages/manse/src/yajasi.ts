/**
 * 야자시(夜子時) 정책
 *
 * 한국 만세력 정책 (하드코딩, config flag 없음):
 *   23:00~23:59 KST = 야자시(夜子時)
 *     → 일주(日柱): 익일(翌日) 간지 사용
 *     → 시주(時柱): 子時 (브랜치 = 子, 천간은 익일 일주 천간 기준)
 *     → 년주/월주: 변경 없음 (실제 생일 기준)
 *
 *   00:00~00:59 KST = 조자시(早子時)
 *     → 일주: 당일(當日) 간지 그대로
 *     → 시주: 子時 (브랜치 = 子, 천간은 당일 일주 천간 기준)
 *
 * 근거: 야자시는 하루의 처음을 자정 23:00(亥末, 子初)으로 보는 전통에서 비롯.
 * 조자시 학파 옵션은 이 엔진에서 제공하지 않음 (정책 일관성).
 */

/**
 * 주어진 KST 시각이 야자시인지 판별.
 * @param kstHour KST 시각 (0~23)
 */
export function isYajasi(kstHour: number): boolean {
  return kstHour === 23;
}

/**
 * 야자시 적용 시 일주 계산에 사용할 날짜 오프셋 반환.
 * 야자시: +1 (익일), 그 외: 0 (당일)
 */
export function yajasiDayOffset(kstHour: number): number {
  return isYajasi(kstHour) ? 1 : 0;
}
