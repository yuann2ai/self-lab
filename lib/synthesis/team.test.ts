import { expect, test } from "vitest";
import { runScan } from "../scan";
import { decodeProfile } from "./sharecode";
import { analyzeTeam, parseCodes, ROLES, TEAM_MAX } from "./team";
import { decodeTeam, encodeTeam } from "./teamcode";
import { encodeProfile } from "./sharecode";

const mk = (nickname: string, year: number, answers: number[], gender: "M" | "F" = "M") =>
  decodeProfile(
    runScan({ nickname, birth: { year, month: 3 + (year % 9), day: 5 + (year % 20), hour: 10, minute: 0, timeZone: "Asia/Seoul", longitude: 127, gender }, answers }).shareCode,
  )!;

const A = mk("설계자", 1990, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const B = mk("런처", 1992, [1, 0, 1, 3, 2, 2, 3, 3, 3, 1, 1, 1]);
const C = mk("피니셔", 1988, [2, 1, 2, 1, 2, 1, 2, 2, 1, 2, 3, 3], "F");
const D = mk("커넥터", 1995, [3, 3, 3, 2, 3, 3, 1, 1, 2, 3, 2, 2], "F");

test("역할 배정은 각 축의 대표 멤버를 고른다", () => {
  const t = analyzeTeam([A, B, C, D]);
  const owner = (id: string) => t.slots.find((s) => s.role.id === id)!.owner?.name;
  expect(owner("architect")).toBe("설계자");
  expect(owner("finisher")).toBe("피니셔");
  expect(owner("connector")).toBe("커넥터");
  expect(t.pairs).toHaveLength(6);
  expect(t.score).toBeGreaterThan(0);
  expect(t.score).toBeLessThanOrEqual(100);
  // 4명 < 5역할 → 하나는 겸임
  expect(t.slots.filter((s) => s.owner).length).toBe(4);
  const unowned = t.slots.find((s) => !s.owner)!;
  expect(t.memberRoles.get(unowned.backup!.idx)!.secondary).toContain(unowned.role);
});

test("인원 제한과 중복 이름 처리", () => {
  expect(() => analyzeTeam([A, B])).toThrow();
  expect(() => analyzeTeam(Array(TEAM_MAX + 1).fill(A))).toThrow();
  const t = analyzeTeam([A, A, A]);
  expect(t.members.map((m) => m.name)).toEqual(["설계자", "설계자(2)", "설계자(3)"]);
  expect(t.risks.some((r) => r.includes("편중"))).toBe(true);
});

test("10명 팀도 빠르게 배정", () => {
  const people = Array.from({ length: 10 }, (_, i) => mk(`m${i}`, 1980 + i * 2, Array.from({ length: 12 }, (_, q) => (q + i) % 4)));
  const t0 = performance.now();
  const t = analyzeTeam(people);
  expect(performance.now() - t0).toBeLessThan(1500);
  expect(t.slots.every((s) => s.owner)).toBe(true);
  expect(new Set(t.slots.map((s) => s.owner!.idx)).size).toBe(ROLES.length);
});

test("팀 코드: 10명 왕복, 길이, 손상 입력 거부", () => {
  const people = Array.from({ length: 10 }, (_, i) => mk(`팀원${i}번`, 1980 + i * 2, Array.from({ length: 12 }, (_, q) => (q + i) % 4)));
  const code = encodeTeam(people);
  expect(code.length).toBeLessThan(500);
  expect(decodeTeam(code)).toEqual(people);
  expect(decodeTeam("https://x.y/t/" + code)?.length).toBe(10);
  expect(decodeTeam(code.slice(0, -4))).toBeNull();
  expect(decodeTeam("SAT1-AAAA")).toBeNull();
  expect(decodeTeam("garbage")).toBeNull();
  // 긴 이름은 글자 단위로 잘림
  const long = { ...A, n: "가".repeat(40) };
  expect(decodeTeam(encodeTeam([long]))![0].n).toBe("가".repeat(20));
});

test("코드 파싱: 줄바꿈·쉼표·링크 혼합", () => {
  const codes = parseCodes(`SAS1-aaa\nhttps://x.y/s/SAS1-bbb, https://x.y/synergy#code=SAS1-ccc  잡음\nhttps://x.y/team#team=SAS1-ddd,SAS1-eee`);
  expect(codes).toEqual(["SAS1-aaa", "SAS1-bbb", "SAS1-ccc", "SAS1-ddd", "SAS1-eee"]);
  // 팀 링크는 개인 코드로 펼쳐짐
  const team = encodeTeam([A, B, C]);
  expect(parseCodes(`https://x.y/t/${team}`)).toEqual([A, B, C].map(encodeProfile));
});
