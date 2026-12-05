// 다인원(3~10명) 팀 토폴로지 분석. 입력은 공유 코드의 파생 지표뿐이다.
import { ELEMENT_HANJA, ELEMENT_KO, STEM_ELEMENT, type Element } from "../saju/constants";
import type { Cutoff } from "../cognition/questions";
import type { AxisVector } from "../cognition/scoring";
import { arrToVec, encodeProfile, type PublicProfile } from "./sharecode";
import { decodeTeam } from "./teamcode";
import { computeSynergy, evenness } from "./synergy";
import { archetypeHeadline, ELEMENT_FUNCTION } from "./report";

export const TEAM_MIN = 3;
export const TEAM_MAX = 10;

export type RoleId = "architect" | "launcher" | "finisher" | "connector" | "translator";
export interface RoleDef {
  id: RoleId;
  label: string;
  duty: string;
  fit: (a: AxisVector) => number;
}

export const ROLES: RoleDef[] = [
  { id: "architect", label: "아키텍트", duty: "전체 구조 설계·우선순위", fit: (a) => a.abstraction },
  { id: "launcher", label: "런처", duty: "0→1 착수·방향 제시", fit: (a) => a.initiation },
  { id: "finisher", label: "피니셔", duty: "80→100% 마감·품질", fit: (a) => a.finishing },
  { id: "connector", label: "커넥터", duty: "대외 소통·이해관계자 조율", fit: (a) => a.social },
  { id: "translator", label: "통역자", duty: "팀 내 맥락 번역·문서화", fit: (a) => Math.round((100 - a.leap) * 0.6 + a.social * 0.4) },
];

export interface Member {
  idx: number;
  name: string;
  profile: PublicProfile;
  axes: AxisVector;
  dayElement: Element;
  headline: string;
}

export interface RoleSlot {
  role: RoleDef;
  owner: Member | null; // 주 담당 (인원 < 역할 수면 null 가능)
  fit: number;
  backup: Member | null; // 겸임·백업 후보
  backupFit: number;
  effective: number; // 실효 커버리지 = max(주 담당, 백업 × 0.8)
  weak: boolean; // 실효 커버리지 < 50
}

export interface PairCell {
  a: number;
  b: number;
  score: number;
  frictions: string[];
}

export interface TeamResult {
  members: Member[];
  score: number;
  breakdown: { label: string; value: number; note: string }[];
  elementCounts: number[];
  balance: number;
  missingElements: Element[];
  dayMasterSpread: { element: Element; count: number }[];
  slots: RoleSlot[];
  memberRoles: Map<number, { primary: RoleDef | null; secondary: RoleDef[] }>;
  pairs: PairCell[];
  bestPairs: PairCell[];
  riskPairs: PairCell[];
  risks: string[];
  strengths: string[];
  nextHire: { elements: Element[]; role: RoleDef | null; summary: string };
}

/** 중복 이름은 (2), (3)… 으로 구분 */
export function toMembers(profiles: PublicProfile[]): Member[] {
  const seen = new Map<string, number>();
  return profiles.map((p, idx) => {
    const base = p.n?.trim() || `멤버${idx + 1}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    const axes = arrToVec(p.sw);
    return {
      idx,
      name: count > 1 ? `${base}(${count})` : base,
      profile: { ...p, n: count > 1 ? `${base}(${count})` : base },
      axes,
      dayElement: STEM_ELEMENT[p.ds],
      headline: archetypeHeadline(p.el, axes),
    };
  });
}

/** 역할 ↔ 사람 1:1 배정. 적합도 합 최대(완전 탐색: 최대 10P5 = 30,240) */
function assignRoles(members: Member[]): (number | null)[] {
  const R = ROLES.length;
  const need = Math.min(R, members.length);
  const fit = ROLES.map((r) => members.map((m) => r.fit(m.axes)));
  let best = -1;
  let bestAssign: (number | null)[] = [];
  const cur: (number | null)[] = [];
  const used = new Set<number>();
  const dfs = (ri: number, filled: number, sum: number) => {
    if (ri === R) {
      if (filled === need && sum > best) {
        best = sum;
        bestAssign = [...cur];
      }
      return;
    }
    if (filled + (R - ri) < need) return;
    for (let m = 0; m < members.length; m++) {
      if (used.has(m)) continue;
      used.add(m);
      cur.push(m);
      dfs(ri + 1, filled + 1, sum + fit[ri][m]);
      cur.pop();
      used.delete(m);
    }
    if (R - ri - 1 >= need - filled) {
      cur.push(null);
      dfs(ri + 1, filled, sum);
      cur.pop();
    }
  };
  dfs(0, 0, 0);
  return bestAssign;
}

export function analyzeTeam(profiles: PublicProfile[]): TeamResult {
  if (profiles.length < TEAM_MIN || profiles.length > TEAM_MAX) throw new Error(`팀 분석은 ${TEAM_MIN}~${TEAM_MAX}명까지 지원합니다.`);
  const members = toMembers(profiles);
  const n = members.length;

  // ── 오행 ─────────────────────────────
  const elementCounts = [0, 0, 0, 0, 0];
  for (const m of members) m.profile.el.forEach((c, i) => (elementCounts[i] += c));
  const balance = evenness(elementCounts);
  const missingElements = ([0, 1, 2, 3, 4] as Element[]).filter((e) => elementCounts[e] === 0);
  const dmCount = [0, 0, 0, 0, 0];
  for (const m of members) dmCount[m.dayElement]++;
  const dayMasterSpread = ([0, 1, 2, 3, 4] as Element[]).map((element) => ({ element, count: dmCount[element] })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count);

  // ── 역할 ─────────────────────────────
  const assign = assignRoles(members);
  const memberRoles = new Map<number, { primary: RoleDef | null; secondary: RoleDef[] }>();
  for (const m of members) memberRoles.set(m.idx, { primary: null, secondary: [] });
  const slots: RoleSlot[] = ROLES.map((role, ri) => {
    const ownerIdx = assign[ri];
    const owner = ownerIdx == null ? null : members[ownerIdx];
    const fit = owner ? role.fit(owner.axes) : 0;
    if (owner) memberRoles.get(owner.idx)!.primary = role;
    // 백업: 주 담당을 제외한 최고 적합자
    let backup: Member | null = null;
    let backupFit = -1;
    for (const m of members) {
      if (m === owner) continue;
      const f = role.fit(m.axes);
      if (f > backupFit) {
        backup = m;
        backupFit = f;
      }
    }
    const effective = Math.round(Math.max(fit, Math.max(0, backupFit) * 0.8));
    return { role, owner, fit, backup, backupFit: Math.max(0, backupFit), effective, weak: effective < 50 };
  });
  // 주 담당이 없는 역할은 백업이 겸임
  for (const s of slots) if (!s.owner && s.backup) memberRoles.get(s.backup.idx)!.secondary.push(s.role);

  // ── 쌍별 시너지 ──────────────────────
  const pairs: PairCell[] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const s = computeSynergy(members[i].profile, members[j].profile);
      pairs.push({ a: i, b: j, score: s.score, frictions: s.frictions });
    }
  const sorted = [...pairs].sort((x, y) => y.score - x.score);
  const bestPairs = sorted.slice(0, Math.min(3, sorted.length));
  const riskPairs = [...pairs].filter((p) => p.frictions.length > 0).sort((x, y) => y.frictions.length - x.frictions.length || x.score - y.score).slice(0, 3);
  const pairMean = pairs.reduce((a, p) => a + p.score, 0) / pairs.length;

  // ── 리스크 / 강점 ────────────────────
  const risks: string[] = [];
  const strengths: string[] = [];
  const count = (k: Cutoff) => members.filter((m) => m.profile.k === k).length;
  const names = (ms: Member[]) => ms.map((m) => m.name).join("·");

  for (const s of slots.slice(0, 4)) {
    if (!s.owner) risks.push(`${s.role.label}(${s.role.duty}) 전담자 없음 — ${s.backup ? `${s.backup.name}님이 겸임해야 합니다` : "외부 영입 필요"}`);
    else if (s.weak) risks.push(`${s.role.label} 공백 — 실효 커버리지 ${s.effective}점. ${s.role.duty}가 체계적으로 밀릴 수 있습니다`);
  }
  // 과부하: 한 사람이 2개 이상 핵심 축에서 팀 1위이면서 2위와 격차 25+
  for (const m of members) {
    const dominated = ROLES.slice(0, 4).filter((r) => {
      const scores = members.map((x) => r.fit(x.axes)).sort((a, b) => b - a);
      return r.fit(m.axes) === scores[0] && scores[0] - (scores[1] ?? 0) >= 25;
    });
    if (dominated.length >= 2) risks.push(`${m.name}님 과부하 — ${dominated.map((r) => r.label).join("·")} 역할을 혼자 떠받치는 구조. 이탈 시 팀이 멈춥니다`);
  }
  const leapHigh = members.filter((m) => m.axes.leap >= 65);
  if (leapHigh.length >= Math.ceil(n / 2)) risks.push(`압축 전송 문화 — ${leapHigh.length}명이 결론만 전달하는 타입. 결정 로그·회의록 템플릿을 규칙으로 두세요`);
  if (count("SILENT_DISCONNECT") >= 2) risks.push(`무음 단절형 ${count("SILENT_DISCONNECT")}명(${names(members.filter((m) => m.profile.k === "SILENT_DISCONNECT"))}) — 불만이 말없이 이탈로 이어지기 쉬움. 격주 1:1 체크인 권장`);
  if (count("ENDURE") >= Math.ceil(n / 2)) risks.push("참는 타입이 과반 — 겉은 평화롭지만 이슈가 쌓입니다. 회고에 '불편했던 점' 항목을 고정하세요");
  if (count("DIRECT_CONFRONT") >= 1 && count("SILENT_DISCONNECT") >= 1) risks.push("정면 대응형과 무음 단절형이 공존 — 한쪽이 다가갈수록 다른 쪽이 물러나는 루프 주의");
  if (count("NEGOTIATE") === 0) risks.push("재협상형(중재자) 부재 — 갈등이 생기면 테이블에 올려줄 사람이 없습니다. 갈등 처리 규칙을 먼저 합의하세요");
  if (dayMasterSpread[0].count >= Math.max(3, Math.ceil(n * 0.6))) risks.push(`일간 ${ELEMENT_KO[dayMasterSpread[0].element]} 편중(${dayMasterSpread[0].count}/${n}명) — 판단 기준이 비슷해 사각지대를 공유할 수 있습니다`);
  for (const e of missingElements) risks.push(`팀 전체에 ${ELEMENT_KO[e]}(${ELEMENT_HANJA[e]}) 기운 없음 — ${ELEMENT_FUNCTION[e].role} 기능이 구조적으로 비어 있습니다`);

  if (missingElements.length === 0) strengths.push("다섯 오행이 팀 안에 모두 존재 — 기질 다양성이 확보된 구성");
  if (balance >= 75) strengths.push(`오행 균형도 ${balance} — 특정 기운에 쏠리지 않은 안정적 구성`);
  const covered = slots.slice(0, 4).filter((s) => s.owner && s.fit >= 65);
  if (covered.length >= 3) strengths.push(`핵심 역할 ${covered.length}/4개를 65점 이상 적합자가 전담 — ${covered.map((s) => s.role.label).join("·")}`);
  if (count("NEGOTIATE") >= 1) strengths.push(`중재 가능한 재협상형 멤버 보유 (${names(members.filter((m) => m.profile.k === "NEGOTIATE"))})`);
  if (bestPairs[0]?.score >= 80) strengths.push(`최고 시너지 페어 ${members[bestPairs[0].a].name} × ${members[bestPairs[0].b].name} (${bestPairs[0].score}점) — 핵심 과제를 이 조합에 배치`);

  // ── 다음 영입 ────────────────────────
  const weakest = [...slots].sort((x, y) => x.effective - y.effective)[0];
  const lowElements = missingElements.length
    ? missingElements.slice(0, 2)
    : [([0, 1, 2, 3, 4] as Element[]).sort((x, y) => elementCounts[x] - elementCounts[y])[0]];
  const nextRole = weakest.effective < 65 ? weakest.role : null;
  const summary = `${lowElements.map((e) => `${ELEMENT_KO[e]}(${ELEMENT_HANJA[e]})`).join("·")} 기운을 가진 ${
    nextRole ? `${nextRole.label}(${nextRole.duty})` : ELEMENT_FUNCTION[lowElements[0]].partner
  } — 이 사람이 들어오면 팀의 가장 큰 빈칸이 채워집니다.`;

  // ── 점수 ─────────────────────────────
  const roleCoverage = slots.slice(0, 4).reduce((a, s) => a + s.effective, 0) / 4;
  const elementScore = Math.min(100, balance * 0.85 + (5 - missingElements.length) * 3);
  const score = Math.round(elementScore * 0.3 + roleCoverage * 0.4 + pairMean * 0.3);

  return {
    members, score,
    breakdown: [
      { label: "오행 구성", value: Math.round(elementScore), note: `균형도 ${balance}, 결핍 ${missingElements.length}개` },
      { label: "역할 커버리지", value: Math.round(roleCoverage), note: "핵심 4역할 적합도" },
      { label: "페어 시너지", value: Math.round(pairMean), note: `${pairs.length}개 쌍 평균` },
    ],
    elementCounts, balance, missingElements, dayMasterSpread, slots, memberRoles, pairs, bestPairs, riskPairs, risks, strengths,
    nextHire: { elements: lowElements, role: nextRole, summary },
  };
}

/** 팀 한 줄 진단 */
export function teamOneLiner(t: TeamResult): string {
  if (t.risks.length === 0) return "역할과 기질이 고르게 분산된 균형형 팀";
  if (t.slots.slice(0, 4).some((s) => s.weak)) return "핵심 역할에 빈칸이 있는 팀 — 분업 재설계가 우선";
  if (t.risks.some((r) => r.includes("과부하"))) return "특정 멤버에게 하중이 몰린 단일 장애점 구조";
  return "역할은 갖춰졌고 소통 프로토콜 정비가 남은 팀";
}

/**
 * 텍스트에서 개인 코드(SAS1-)와 팀 코드(SAT1-)를 모두 찾아 개인 코드 목록으로 펼친다.
 * 코드 단독, /s/·/t/ 링크, #code=·#team= 링크를 모두 허용.
 */
export function parseCodes(text: string): string[] {
  const tokens = text.match(/SA[ST]1-[A-Za-z0-9_-]+/g) ?? [];
  return tokens.flatMap((t) => (t.startsWith("SAT1-") ? (decodeTeam(t) ?? []).map(encodeProfile) : [t]));
}
