import { expect, test } from "vitest";
import { runScan } from "./scan";
import { decodeProfile } from "./synthesis/sharecode";
import { computeSynergy } from "./synthesis/synergy";
import { QUESTIONS } from "./cognition/questions";

const birth = { year: 1993, month: 11, day: 26, hour: 18, minute: 30, timeZone: "Asia/Seoul", longitude: 126.98, gender: "M" as const };

test("전체 파이프라인 + 공유코드 왕복 + 시너지", () => {
  const r = runScan({ nickname: "건축가", birth, answers: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0] }, new Date("2026-12-05"));
  expect(r.hw.elementCounts).toEqual([0, 1, 0, 3, 4]); // 목0 화1(정) 토0 금3 수4
  expect(r.sw.cutoff).toBe("SILENT_DISCONNECT");
  expect(r.report.subline).toContain("수·금");
  expect(r.report.headline).toBe("딥 스캔 엔진의 압축 전송형 설계자");
  expect(r.timeline.map((t) => t.year)).toEqual([2026, 2027, 2028]);
  expect(r.shareCode).not.toContain("1993"); // 생년월일 미포함

  const p = decodeProfile(r.shareCode)!;
  expect(p.n).toBe("건축가");
  const partner = runScan({ nickname: "피니셔", birth: { ...birth, year: 1990, month: 6, day: 15, gender: "F" }, answers: QUESTIONS.map(() => 2) });
  const s = computeSynergy(p, decodeProfile(partner.shareCode)!);
  expect(s.score).toBeGreaterThan(0);
  expect(s.score).toBeLessThanOrEqual(100);
  expect(s.roles).toHaveLength(4);
  expect(decodeProfile("garbage")).toBeNull();
  expect(decodeProfile("https://x.y/synergy#code=" + r.shareCode)?.n).toBe("건축가");
  expect(decodeProfile("https://x.y/s/" + r.shareCode)?.n).toBe("건축가");
});

test("모든 축 점수 0..100", () => {
  for (let k = 0; k < 4; k++) {
    const r = runScan({ nickname: "x", birth, answers: QUESTIONS.map(() => k) });
    for (const v of Object.values(r.sw.axes)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  }
});

test("조사 처리", async () => {
  const { josa } = await import("./josa");
  expect(josa("추상화 속도", "을/를")).toBe("추상화 속도를");
  expect(josa("마감력", "을/를")).toBe("마감력을");
  expect(josa("안정형", "과/와")).toBe("안정형과");
  expect(josa("수", "이/가")).toBe("수가");
});
