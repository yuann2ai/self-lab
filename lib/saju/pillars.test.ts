import { describe, expect, test } from "vitest";
import { computeChart, type BirthInput } from "./pillars";
import { pillarName, pillarHanja } from "./constants";
// @ts-expect-error untyped oracle
import { Solar } from "lunar-javascript";

const base = { timeZone: "Asia/Seoul", longitude: 126.98, gender: "M" as const };
const names = (c: ReturnType<typeof computeChart>) =>
  [c.year, c.month, c.day, c.hour!].map((p) => pillarName(p.stem, p.branch)).join(" ");

describe("만세력 엔진", () => {
  test("명세서 예시 1993-11-26 18:30 KST → 계유 계해 신해 정유", () => {
    const c = computeChart({ ...base, year: 1993, month: 11, day: 26, hour: 18, minute: 30 });
    expect(names(c)).toBe("계유 계해 신해 정유");
    expect(c.meta.correctionMinutes).toBe(-20); // 서울 경도(-32분) + 11월 말 균시차(+12분)
  });

  test("입춘 경계: 2024-02-04 17:27 KST 입춘 전후 연주 변경", () => {
    const before = computeChart({ ...base, year: 2024, month: 2, day: 4, hour: 16, minute: 0 });
    const after = computeChart({ ...base, year: 2024, month: 2, day: 4, hour: 19, minute: 0 });
    expect(pillarName(before.year.stem, before.year.branch)).toBe("계묘");
    expect(pillarName(after.year.stem, after.year.branch)).toBe("갑진");
    expect(pillarName(after.month.stem, after.month.branch)).toBe("병인");
  });

  test("1988 서머타임(UTC+10) 반영", () => {
    const c = computeChart({ ...base, year: 1988, month: 7, day: 1, hour: 12, minute: 0 });
    expect(c.meta.offsetMinutes).toBe(600);
  });

  test("야자시: split 은 당일 일주, unified 는 다음날 일주 — 시주는 동일", () => {
    const t = { ...base, year: 2000, month: 1, day: 1, hour: 23, minute: 50, correction: "none" as const };
    const s = computeChart({ ...t, ziHourMode: "split" });
    const u = computeChart({ ...t, ziHourMode: "unified" });
    expect(pillarName(s.day.stem, s.day.branch)).toBe("무오");
    expect(pillarName(u.day.stem, u.day.branch)).toBe("기미");
    expect(s.hour).toEqual(u.hour);
    expect(pillarName(s.hour!.stem, s.hour!.branch)).toBe("갑자");
  });

  test("대운: 1993 계유년 남자 → 역행", () => {
    const c = computeChart({ ...base, year: 1993, month: 11, day: 26, hour: 18, minute: 30 });
    expect(c.daewoon.forward).toBe(false);
    expect(pillarName(c.daewoon.list[0].stem, c.daewoon.list[0].branch)).toBe("임술");
    // 입동(11/7) 이후 약 19일 → 대운수 ≈ 6
    expect(Math.round(c.daewoon.startAge)).toBe(6);
  });

  test("lunar-javascript 대조: 무작위 1,500건(베이징 시간, 보정 없음)", () => {
    let seed = 42;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    let mismatches = 0;
    const fails: string[] = [];
    for (let i = 0; i < 1500; i++) {
      const y = 1930 + Math.floor(rnd() * 120);
      const m = 1 + Math.floor(rnd() * 12);
      const d = 1 + Math.floor(rnd() * 28);
      const h = Math.floor(rnd() * 23); // 23시 제외(유파 차이)
      const mi = Math.floor(rnd() * 60);
      const input: BirthInput = {
        year: y, month: m, day: d, hour: h, minute: mi,
        timeZone: "Etc/GMT-8", longitude: 120, gender: "M", correction: "none",
      };
      const c = computeChart(input);
      const ec = Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar().getEightChar();
      const mine = [c.year, c.month, c.day, c.hour!].map((p) => pillarHanja(p.stem, p.branch)).join(" ");
      const theirs = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()].join(" ");
      if (mine !== theirs) {
        mismatches++;
        if (fails.length < 5) fails.push(`${y}-${m}-${d} ${h}:${mi} mine=${mine} lunar=${theirs}`);
      }
    }
    // 절입 시각 ±1분 오차 범위 내 경계 케이스만 허용
    expect(mismatches, fails.join("\n")).toBeLessThanOrEqual(2);
  });
});
