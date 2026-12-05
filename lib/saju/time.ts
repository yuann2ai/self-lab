// IANA 시간대 기반 벽시계 → UTC 변환. 한국의 1954–61년 UTC+8:30, 1987–88 서머타임 등
// 역사적 오프셋은 브라우저/Node의 ICU 시간대 데이터가 처리한다.

function offsetMinutesAt(utcMs: number, timeZone: string): number {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p: Record<string, number> = {};
  for (const part of fmt.formatToParts(new Date(utcMs))) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}

export interface WallTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
}

/** 해당 시간대의 벽시계 시각 → UTC ms 와 적용된 오프셋(분) */
export function zonedWallToUtc(t: WallTime, timeZone: string): { utcMs: number; offsetMinutes: number } {
  const naive = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute);
  let off = offsetMinutesAt(naive, timeZone);
  let utc = naive - off * 60000;
  const off2 = offsetMinutesAt(utc, timeZone);
  if (off2 !== off) {
    off = off2;
    utc = naive - off * 60000;
  }
  return { utcMs: utc, offsetMinutes: off };
}
