import {
  BRANCH_ELEMENT, BRANCH_MAIN_STEM, STEM_ELEMENT, TEN_GOD_GROUPS, elementOfGroup, groupOf, tenGodOf,
  type Element, type TenGod, type TenGodGroup,
} from "./constants";
import { yearPillarOf, type Chart, type Pillar } from "./pillars";

export interface Position {
  key: "yearStem" | "yearBranch" | "monthStem" | "monthBranch" | "dayStem" | "dayBranch" | "hourStem" | "hourBranch";
  label: string;
  kind: "stem" | "branch";
  value: number;
  element: Element;
  tenGod: TenGod | null; // 일간 자신은 null
}

export interface HardwareProfile {
  dayStem: number;
  dayBranch: number;
  dayElement: Element;
  positions: Position[];
  elementCounts: number[]; // 겉글자 기준, 길이 5
  elementRatio: number[]; // 0..1
  groupWeight: Record<TenGodGroup, number>; // 0..1 (월지 가중)
  tenGodCounts: Partial<Record<TenGod, number>>;
  dominantTenGods: TenGod[];
  deficientElements: Element[];
  strength: { score: number; label: "신약" | "중화" | "신강" };
  yongshin: { element: Element; reason: string };
  hourKnown: boolean;
}

const POS_WEIGHT: Record<Position["key"], number> = {
  yearStem: 1, yearBranch: 1, monthStem: 1, monthBranch: 2.5, dayStem: 0, dayBranch: 1.5, hourStem: 1, hourBranch: 1,
};

export function analyzeChart(chart: Chart): HardwareProfile {
  const ds = chart.day.stem;
  const dayElement = STEM_ELEMENT[ds];
  const mk = (key: Position["key"], label: string, kind: "stem" | "branch", value: number): Position => ({
    key, label, kind, value,
    element: kind === "stem" ? STEM_ELEMENT[value] : BRANCH_ELEMENT[value],
    tenGod: key === "dayStem" ? null : tenGodOf(ds, kind === "stem" ? value : BRANCH_MAIN_STEM[value]),
  });
  const positions: Position[] = [
    mk("yearStem", "연간", "stem", chart.year.stem), mk("yearBranch", "연지", "branch", chart.year.branch),
    mk("monthStem", "월간", "stem", chart.month.stem), mk("monthBranch", "월지", "branch", chart.month.branch),
    mk("dayStem", "일간", "stem", chart.day.stem), mk("dayBranch", "일지", "branch", chart.day.branch),
  ];
  if (chart.hour) positions.push(mk("hourStem", "시간", "stem", chart.hour.stem), mk("hourBranch", "시지", "branch", chart.hour.branch));

  const elementCounts = [0, 0, 0, 0, 0];
  for (const p of positions) elementCounts[p.element]++;
  const elementRatio = elementCounts.map((c) => c / positions.length);

  const groupWeight = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 } as Record<TenGodGroup, number>;
  const tenGodCounts: Partial<Record<TenGod, number>> = {};
  let totalW = 0;
  for (const p of positions) {
    if (!p.tenGod) continue;
    const w = POS_WEIGHT[p.key];
    groupWeight[groupOf(p.tenGod)] += w;
    totalW += w;
    tenGodCounts[p.tenGod] = (tenGodCounts[p.tenGod] ?? 0) + 1;
  }
  for (const g of TEN_GOD_GROUPS) groupWeight[g] /= totalW;

  const dominantTenGods = (Object.entries(tenGodCounts) as [TenGod, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([g]) => g);

  // 간이 억부: 일간을 돕는 세력(비겁+인성) 비중
  const support = groupWeight.비겁 + groupWeight.인성;
  const label = support < 0.4 ? "신약" : support > 0.55 ? "신강" : "중화";

  const deficientElements = ([0, 1, 2, 3, 4] as Element[]).filter((e) => elementCounts[e] === 0);

  // 용신(참고용): 신강 → 설기·극(식상/재성/관성) 중 가장 약한 것, 신약/중화 → 인성/비겁 중 약한 것
  const candidates: TenGodGroup[] = label === "신강" ? ["식상", "재성", "관성"] : label === "신약" ? ["인성", "비겁"] : ["식상", "재성", "인성"];
  let best = candidates[0];
  for (const g of candidates) {
    const e = elementOfGroup(dayElement, g);
    if (elementCounts[e] < elementCounts[elementOfGroup(dayElement, best)]) best = g;
  }
  const yElement = elementOfGroup(dayElement, best);
  const reason =
    label === "신강"
      ? `일간 세력이 강해(${Math.round(support * 100)}%) 에너지를 빼주는 ${best} 기운이 균형점`
      : label === "신약"
        ? `일간 세력이 약해(${Math.round(support * 100)}%) 힘을 보태는 ${best} 기운이 균형점`
        : `세력이 비교적 균형(${Math.round(support * 100)}%) — 가장 비어 있는 ${best} 기운이 보완점`;

  return {
    dayStem: ds, dayBranch: chart.day.branch, dayElement, positions, elementCounts, elementRatio, groupWeight,
    tenGodCounts, dominantTenGods, deficientElements,
    strength: { score: support, label },
    yongshin: { element: yElement, reason },
    hourKnown: !!chart.hour,
  };
}

// ── 관계(합·충) ──────────────────────────────────────────
export const stemCombine = (a: number, b: number) => Math.abs(a - b) === 5;
/** 천간충: 갑경·을신·병임·정계 */
export const stemClash = (a: number, b: number) => Math.abs(a - b) === 6;
const SIX_HARMONY = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
export const branchHarmony = (a: number, b: number) => SIX_HARMONY.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
export const branchClash = (a: number, b: number) => Math.abs(a - b) === 6;

// ── 세운(연운) ─────────────────────────────────────────
export type YearMode = "OPEN" | "BUILD" | "REBOOT";
export interface YearForecast {
  year: number;
  pillar: Pillar;
  stemGod: TenGod;
  branchGod: TenGod;
  mode: YearMode;
  headline: string;
  signals: string[];
  favorable: boolean;
}

const GROUP_THEME: Record<TenGodGroup, { mode: YearMode; title: string; action: string }> = {
  식상: { mode: "OPEN", title: "출력 포트 개방", action: "만든 것을 밖으로 내보내기 — 발표·런칭·포트폴리오 공개" },
  재성: { mode: "OPEN", title: "인바운드 기회 수신", action: "협업·거래·수익화 제안을 적극 검토하고 수락" },
  관성: { mode: "OPEN", title: "구조 편입", action: "직책·조직·규칙과 결합 — 이직·승진·계약 신호" },
  인성: { mode: "BUILD", title: "시스템 업데이트", action: "학습·자격·연구·멘토링으로 내부 역량 패치" },
  비겁: { mode: "BUILD", title: "동료 네트워크 재편", action: "독립·공동창업·경쟁 이슈 — 내 지분과 경계 정리" },
};

export function forecastYears(hw: HardwareProfile, fromYear: number, count = 3): YearForecast[] {
  return Array.from({ length: count }, (_, i) => {
    const year = fromYear + i;
    const p = yearPillarOf(year);
    const stemGod = tenGodOf(hw.dayStem, p.stem);
    const branchGod = tenGodOf(hw.dayStem, BRANCH_MAIN_STEM[p.branch]);
    const theme = GROUP_THEME[groupOf(stemGod)];
    const signals: string[] = [theme.action];
    let mode = theme.mode;
    if (branchClash(p.branch, hw.dayBranch)) {
      mode = "REBOOT";
      signals.push("일지와 충(沖) — 생활 기반(거처·관계·루틴)의 재배치 압력. 큰 결정은 분기 단위로 나눠 실행");
    }
    if (branchHarmony(p.branch, hw.dayBranch)) signals.push("일지와 합(合) — 새로운 파트너십·결합이 자연스럽게 형성되는 흐름");
    if (stemCombine(p.stem, hw.dayStem)) signals.push("일간과 천간합 — 외부 제안에 끌려가기 쉬움. 수락 기준을 미리 정해두기");
    const favorable = STEM_ELEMENT[p.stem] === hw.yongshin.element || BRANCH_ELEMENT[p.branch] === hw.yongshin.element;
    if (favorable) signals.push("보완 기운(용신)이 들어오는 해 — 체감 에너지 효율이 올라가는 순풍 구간");
    return { year, pillar: p, stemGod, branchGod, mode, headline: theme.title, signals, favorable };
  });
}
