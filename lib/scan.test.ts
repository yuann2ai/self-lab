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

test("제목과 병목 경고가 모순되지 않는다", () => {
  const run = (answers: number[]) => runScan({ nickname: "x", birth, answers }).report;
  // 프로덕션에서 발견된 사례: 마감 35점인데 '피니셔'로 표시됐음
  const found = run(Array.from({ length: 12 }, (_, i) => (i + 1) % 4));
  expect(found.headline).toContain("결론 직행형 커뮤니케이터");
  expect(found.subline).toContain("소통 비약도를 주력으로");

  const conflicts = [["피니셔", "80% 이후 흥미 급락"], ["런처", "착수 지연"], ["커넥터", "외부 인터페이스 저전력"]];
  const types = new Set<string>();
  let seed = 7;
  const rand4 = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) >> 16) & 3;
  for (let i = 0; i < 1500; i++) {
    const r = run(QUESTIONS.map(rand4));
    types.add(r.headline.split("엔진의 ")[1]);
    const titles = r.bottlenecks.map((b) => b.title);
    for (const [type, warning] of conflicts) if (r.headline.includes(type)) expect(titles).not.toContain(warning);
  }
  expect(types).toContain("상황 적응형 제너럴리스트");
  expect(types.size).toBe(7);
});
