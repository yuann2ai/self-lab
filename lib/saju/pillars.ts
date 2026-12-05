import { equationOfTimeMinutes, findSolarLongitudeJd, jdFromUtcMs, sunApparentLongitude, utcMsFromJd } from "./astro";
import { isYang } from "./constants";
import { zonedWallToUtc, type WallTime } from "./time";

export type SolarCorrection = "none" | "longitude" | "apparent";
/** split: 야자시(23~24시)는 당일 일주 + 다음날 시간(조자시/야자시 구분) / unified: 23시부터 다음날 */
export type ZiHourMode = "split" | "unified";

export interface BirthInput extends WallTime {
  timeZone: string; // IANA, 예: "Asia/Seoul"
  longitude: number; // 출생지 경도(동경 +)
  gender: "M" | "F";
  hourUnknown?: boolean;
  correction?: SolarCorrection;
  ziHourMode?: ZiHourMode;
}

export interface Pillar {
  stem: number;
  branch: number;
}

export interface DaewoonEntry extends Pillar {
  startAge: number; // 만 나이(소수)
  startYear: number;
}

export interface Chart {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
  meta: {
    utcIso: string;
    offsetMinutes: number;
    solarTimeLabel: string; // 보정된 진태양시 HH:MM
    correctionMinutes: number; // 표준시 대비 보정량(분)
    sunLongitude: number;
    isYaja: boolean;
  };
  daewoon: {
    forward: boolean;
    startAge: number;
    list: DaewoonEntry[];
  };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;
const sexIdx = (p: Pillar) => {
  for (let i = 0; i < 60; i++) if (i % 10 === p.stem && i % 12 === p.branch) return i;
  return 0;
};
const fromSex = (i: number): Pillar => ({ stem: mod(i, 10), branch: mod(i, 12) });

export function yearPillarOf(sajuYear: number): Pillar {
  return fromSex(mod(sajuYear - 4, 60));
}

export function computeChart(input: BirthInput): Chart {
  const correction = input.correction ?? "apparent";
  const ziMode = input.ziHourMode ?? "split";
  const wall: WallTime = input.hourUnknown ? { ...input, hour: 12, minute: 0 } : input;
  const { utcMs, offsetMinutes } = zonedWallToUtc(wall, input.timeZone);
  const jd = jdFromUtcMs(utcMs);
  const lambda = sunApparentLongitude(jd);

  // 월: 절(節) 기준. 입춘(315°)=인월(0)
  const monthIdx = Math.floor(mod(lambda - 315, 360) / 30);
  // 연: 입춘 기준
  let sajuYear = wall.year;
  if (wall.month <= 2 && (monthIdx === 10 || monthIdx === 11)) sajuYear -= 1;
  if (wall.month >= 11 && monthIdx <= 1) sajuYear += 1; // 이론상 발생 안 함(방어)
  const year = yearPillarOf(sajuYear);
  const month: Pillar = {
    stem: mod((year.stem % 5) * 2 + 2 + monthIdx, 10),
    branch: mod(monthIdx + 2, 12),
  };

  // 일·시: 출생지 태양시 기준
  let localMs: number;
  if (correction === "none") localMs = utcMs + offsetMinutes * 60000;
  else {
    localMs = utcMs + (input.longitude / 15) * 3600000;
    if (correction === "apparent") localMs += equationOfTimeMinutes(utcMs) * 60000;
  }
  const local = new Date(localMs);
  const lh = local.getUTCHours() + local.getUTCMinutes() / 60;
  const jdn = Math.floor(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) / 86400000) + 2440588;
  let dayIdx = mod(jdn + 49, 60);
  const isYaja = !input.hourUnknown && lh >= 23;
  if (isYaja && ziMode === "unified") dayIdx = mod(dayIdx + 1, 60);
  const day = fromSex(dayIdx);

  let hour: Pillar | null = null;
  if (!input.hourUnknown) {
    const hb = mod(Math.floor((lh + 1) / 2), 12);
    const baseStem = isYaja && ziMode === "split" ? mod(day.stem + 1, 10) : day.stem;
    hour = { stem: mod((baseStem % 5) * 2 + hb, 10), branch: hb };
  }

  // 대운: 양남음녀 순행, 음남양녀 역행. 절입까지 일수 / 3 = 대운수(년)
  const forward = isYang(year.stem) === (input.gender === "M");
  const prevLon = mod(315 + monthIdx * 30, 360);
  const targetLon = forward ? mod(prevLon + 30, 360) : prevLon;
  const guess = jd + (forward ? 1 : -1) * (Math.abs(((forward ? targetLon - lambda : lambda - targetLon) + 360) % 360) * 365.2422) / 360;
  const termJd = findSolarLongitudeJd(targetLon, guess);
  const days = Math.abs(termJd - jd);
  const startAge = days / 3;
  const birthYearFloat = wall.year + (wall.month - 1) / 12 + (wall.day - 1) / 365;
  const mIdx = sexIdx(month);
  const list: DaewoonEntry[] = Array.from({ length: 9 }, (_, i) => {
    const p = fromSex(mIdx + (forward ? i + 1 : -(i + 1)));
    const age = startAge + i * 10;
    return { ...p, startAge: age, startYear: Math.floor(birthYearFloat + age) };
  });

  const corrMin = Math.round((localMs - (utcMs + offsetMinutes * 60000)) / 60000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    year,
    month,
    day,
    hour,
    meta: {
      utcIso: new Date(utcMs).toISOString(),
      offsetMinutes,
      solarTimeLabel: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
      correctionMinutes: corrMin,
      sunLongitude: lambda,
      isYaja,
    },
    daewoon: { forward, startAge, list },
  };
}

export { utcMsFromJd };
