import { describe, expect, test } from "vitest";
import { lunarToSolar, lunarYearMonths, solarToLunar, LunarDateError } from "./lunar";
// KASI 데이터 기반 오라클 (1000–2050)
import KoreanLunarCalendar from "korean-lunar-calendar";

const kasi = new KoreanLunarCalendar();

describe("한국 음력 변환", () => {
  test("알려진 날짜: 설날·추석·명세서 예시", () => {
    expect(lunarToSolar(2024, 1, 1, false)).toEqual({ year: 2024, month: 2, day: 10 });
    expect(lunarToSolar(2025, 8, 15, false)).toEqual({ year: 2025, month: 10, day: 6 });
    expect(lunarToSolar(1993, 10, 13, false)).toEqual({ year: 1993, month: 11, day: 26 });
  });

  test("한·중 차이: 2017년 한국은 윤5월(중국은 闰六月)", () => {
    expect(lunarYearMonths(2017).find((m) => m.leap)?.month).toBe(5);
    expect(lunarToSolar(2017, 5, 1, true)).toEqual({ year: 2017, month: 6, day: 24 });
  });

  test("존재하지 않는 날짜는 오류", () => {
    expect(() => lunarToSolar(2024, 3, 1, true)).toThrow(LunarDateError);
    const short = lunarYearMonths(2024).find((m) => m.days === 29)!;
    expect(() => lunarToSolar(2024, short.month, 30, short.leap)).toThrow(/29일까지/);
  });

  test("KASI 대조: 1901–2049 모든 달의 초하루·윤달·대소월", () => {
    const fails: string[] = [];
    let total = 0;
    for (let y = 1901; y <= 2049; y++) {
      const months = lunarYearMonths(y);
      expect(months.length === 12 || months.length === 13).toBe(true);
      for (const m of months) {
        total++;
        kasi.setLunarDate(y, m.month, 1, m.leap);
        const s = kasi.getSolarCalendar();
        const mine = lunarToSolar(y, m.month, 1, m.leap);
        const ok = s.year === mine.year && s.month === mine.month && s.day === mine.day;
        const kasiDays = (kasi as unknown as { getLunarMonthDays(y: number, m: number, leap: boolean): number }).getLunarMonthDays(y, m.month, m.leap);
        if (!ok || kasiDays !== m.days) fails.push(`${y} ${m.leap ? "윤" : ""}${m.month}월: mine=${mine.year}-${mine.month}-${mine.day}(${m.days}) kasi=${s.year}-${s.month}-${s.day}(${kasiDays})`);
      }
    }
    console.log(`checked ${total} months, ${fails.length} mismatches`);
    expect(fails, fails.slice(0, 10).join("\n")).toEqual([]);
  });

  test("lunar-javascript(중국 음력) 대조: UTC+8 로 계산하면 1929–2099 일치", async () => {
    // @ts-expect-error untyped
    const { Lunar } = await import("lunar-javascript");
    const fails: string[] = [];
    // 1929 이전 중국 음력은 베이징 지방시(UTC+7:46) 기준이라 제외
    for (let y = 1929; y <= 2099; y++) {
      for (const m of lunarYearMonths(y, "CN")) {
        const s = Lunar.fromYmd(y, m.leap ? -m.month : m.month, 1).getSolar();
        const mine = lunarToSolar(y, m.month, 1, m.leap, "CN");
        if (s.getYear() !== mine.year || s.getMonth() !== mine.month || s.getDay() !== mine.day) fails.push(`${y} ${m.leap ? "闰" : ""}${m.month}`);
      }
    }
    // 2057년 9월 초하루는 합삭이 자정 몇 초 전후라 계산법마다 갈리는 유명한 경계 사례
    expect(fails.filter((f) => f !== "2057 9")).toEqual([]);
  });

  test("양력→음력 왕복", () => {
    for (const [y, m, d] of [[1993, 11, 26], [2017, 7, 10], [1960, 2, 1], [2000, 1, 1], [2099, 12, 31]]) {
      const l = solarToLunar(y, m, d);
      expect(lunarToSolar(l.year, l.month, l.day, l.leap)).toEqual({ year: y, month: m, day: d });
    }
  });
});
