// 한국 음력(태음태양력) ↔ 양력 변환.
// 규칙: 삭(합삭)이 든 날이 초하루, 동지가 든 달이 11월, 동지~동지 사이에 13개월이면
// 중기(中氣)가 없는 첫 달이 윤달. 날짜 경계를 한국 기준 자오선(UTC+9)으로 잡기 때문에
// 중국 음력(UTC+8)과 일부 달이 다르다(예: 2017 윤5월 vs 闰六月).
import { deltaT, findSolarLongitudeJd, jdFromUtcMs } from "./astro";

const DEG = Math.PI / 180;
const sin = (d: number) => Math.sin(d * DEG);

/** k 번째 삭의 JD(UT). Meeus 49장 (오차 수십 초 이내) */
export function newMoonJd(k: number): number {
  const T = k / 1236.85;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T ** 2 - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T ** 2;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T ** 2 - 0.00000011 * T ** 3;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T ** 2 + 0.00001238 * T ** 3 - 0.000000058 * T ** 4;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T ** 2 - 0.00000227 * T ** 3 + 0.000000011 * T ** 4;
  const O = 124.7746 - 1.56375588 * k + 0.0020672 * T ** 2 + 0.00000215 * T ** 3;
  jde +=
    -0.4072 * sin(Mp) + 0.17241 * E * sin(M) + 0.01608 * sin(2 * Mp) + 0.01039 * sin(2 * F) +
    0.00739 * E * sin(Mp - M) - 0.00514 * E * sin(Mp + M) + 0.00208 * E * E * sin(2 * M) -
    0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M) -
    0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) -
    0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(O) - 0.00007 * sin(Mp + 2 * M) +
    0.00004 * sin(2 * Mp - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F) +
    0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F) + 0.00003 * sin(Mp - M + 2 * F) -
    0.00002 * sin(Mp - M - 2 * F) - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
  const A = [
    [299.77 + 0.107408 * k - 0.009173 * T ** 2, 0.000325], [251.88 + 0.016321 * k, 0.000165],
    [251.83 + 26.651886 * k, 0.000164], [349.42 + 36.412478 * k, 0.000126], [84.66 + 18.206239 * k, 0.00011],
    [141.74 + 53.303771 * k, 0.000062], [207.14 + 2.453732 * k, 0.00006], [154.84 + 7.30686 * k, 0.000056],
    [34.52 + 27.261239 * k, 0.000047], [207.19 + 0.121824 * k, 0.000042], [291.34 + 1.844379 * k, 0.00004],
    [161.72 + 24.198154 * k, 0.000037], [239.56 + 25.513099 * k, 0.000035], [331.55 + 3.592518 * k, 0.000023],
  ];
  for (const [a, c] of A) jde += c * sin(a);
  const year = 2000 + k / 12.3685;
  return jde - deltaT(year) / 86400;
}

// ── 달력 기준 시간대 ─────────────────────────────────
// 음력 날짜 경계는 벽시계 시간대(서머타임·UTC+8:30)가 아니라 고정 자오선을 쓴다.
// KASI 만세력과 대조한 결과: 1912년 이후 UTC+9(동경 135°), 그 이전 UTC+8 기준과 일치.
export type CalendarZone = "KR" | "CN";
const zoneOffsetHours = (zone: CalendarZone, jdUT: number) =>
  zone === "CN" ? 8 : jdUT < 2419402.5 /* 1912-01-01 */ ? 8 : 9;

function localJdn(jdUT: number, zone: CalendarZone): number {
  return Math.floor(jdUT + 0.5 + zoneOffsetHours(zone, jdUT) / 24);
}
export const jdnToYmd = (jdn: number) => {
  const d = new Date((jdn - 2440588) * 86400000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
};
export const ymdToJdn = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, d) / 86400000) + 2440588;

/** 해당 지역 날짜 이하(같은 날 포함)에 든 마지막 삭의 k 와 그 날짜 */
function newMoonOnOrBefore(jdn: number, tz: CalendarZone): { k: number; jdn: number } {
  const approxJd = jdn + 0.5;
  let k = Math.floor((approxJd - 2451550.09766) / 29.530588861) + 1;
  while (localJdn(newMoonJd(k), tz) > jdn) k--;
  while (localJdn(newMoonJd(k + 1), tz) <= jdn) k++;
  return { k, jdn: localJdn(newMoonJd(k), tz) };
}

/** 양력 연도 y 의 태양 황경 deg 도달 지역 날짜 */
function termJdn(y: number, deg: number, tz: CalendarZone): number {
  // 춘분(0°) ≈ 3/20 기준 대략 위치에서 시작
  const guess = jdFromUtcMs(Date.UTC(y, 2, 20)) + (((deg % 360) + 360) % 360) * (365.2422 / 360);
  return localJdn(findSolarLongitudeJd(deg, guess), tz);
}

export interface LunarMonth {
  year: number; // 음력 연도
  month: number; // 1..12
  leap: boolean;
  startJdn: number;
  days: number; // 29 | 30
}

const suiCache = new Map<string, LunarMonth[]>();

/** 동지(y-1년 12월) 든 달(11월)부터 다음 동지 든 달 직전까지의 달 목록 */
function sui(y: number, tz: CalendarZone): LunarMonth[] {
  const key = `${y}|${tz}`;
  const hit = suiCache.get(key);
  if (hit) return hit;
  const ws0 = termJdn(y - 1, 270, tz);
  const ws1 = termJdn(y, 270, tz);
  const start = newMoonOnOrBefore(ws0, tz);
  const end = newMoonOnOrBefore(ws1, tz);
  const n = end.k - start.k; // 12 또는 13
  const starts: number[] = [];
  for (let i = 0; i <= n; i++) starts.push(localJdn(newMoonJd(start.k + i), tz));

  // 각 달에 중기(황경 30° 배수)가 드는지
  const zhongqi: number[] = [];
  for (let d = 270; d <= 270 + 30 * 13; d += 30) {
    const deg = d % 360;
    const yy = deg >= 270 ? y - 1 + Math.floor((d - 270) / 360) : y;
    zhongqi.push(termJdn(d >= 360 + 270 ? y : yy, deg, tz));
  }
  const hasZhongqi = (i: number) => zhongqi.some((z) => z >= starts[i] && z < starts[i + 1]);

  let leapIdx = -1;
  if (n === 13) {
    for (let i = 1; i < n; i++) {
      if (!hasZhongqi(i)) {
        leapIdx = i;
        break;
      }
    }
  }
  const out: LunarMonth[] = [];
  let num = 11;
  for (let i = 0; i < n; i++) {
    const leap = i === leapIdx;
    if (i > 0 && !leap) num = (num % 12) + 1;
    out.push({ year: num >= 11 ? y - 1 : y, month: num, leap, startJdn: starts[i], days: starts[i + 1] - starts[i] });
  }
  // 11·12월 뒤 윤달은 직전 달과 같은 해
  for (let i = 1; i < out.length; i++) if (out[i].leap) out[i].year = out[i - 1].year;
  suiCache.set(key, out);
  return out;
}

/** 음력 연도 y 의 모든 달(1월~12월, 윤달 포함) */
export function lunarYearMonths(y: number, timeZone: CalendarZone = "KR"): LunarMonth[] {
  return [...sui(y, timeZone), ...sui(y + 1, timeZone)].filter((m) => m.year === y);
}

export class LunarDateError extends Error {}

/** 음력 → 양력. 존재하지 않는 날짜(윤달 없음, 30일 없음)는 LunarDateError */
export function lunarToSolar(y: number, m: number, d: number, leap: boolean, timeZone: CalendarZone = "KR") {
  const months = lunarYearMonths(y, timeZone);
  const mo = months.find((x) => x.month === m && x.leap === leap);
  if (!mo) {
    const leapMonth = months.find((x) => x.leap)?.month;
    throw new LunarDateError(leap ? `음력 ${y}년에는 윤${m}월이 없습니다${leapMonth ? ` (윤달: ${leapMonth}월)` : " (윤달 없는 해)"}.` : `음력 ${y}년 ${m}월을 찾을 수 없습니다.`);
  }
  if (d < 1 || d > mo.days) throw new LunarDateError(`음력 ${y}년 ${leap ? "윤" : ""}${m}월은 ${mo.days}일까지 있습니다.`);
  return jdnToYmd(mo.startJdn + d - 1);
}

/** 양력 → 음력 */
export function solarToLunar(y: number, m: number, d: number, timeZone: CalendarZone = "KR") {
  const jdn = ymdToJdn(y, m, d);
  for (const ly of [y, y - 1]) {
    const mo = lunarYearMonths(ly, timeZone).find((x) => jdn >= x.startJdn && jdn < x.startJdn + x.days);
    if (mo) return { year: mo.year, month: mo.month, day: jdn - mo.startJdn + 1, leap: mo.leap };
  }
  throw new LunarDateError("변환 범위를 벗어났습니다.");
}
