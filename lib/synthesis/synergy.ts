import { BRANCHES_KO, ELEMENT_HANJA, ELEMENT_KO, STEM_ELEMENT, STEMS_KO } from "../saju/constants";
import { branchClash, branchHarmony, stemClash, stemCombine } from "../saju/analysis";
import { arrToVec, type PublicProfile } from "./sharecode";
import { josa } from "../josa";

export interface SynergyResult {
  nameA: string;
  nameB: string;
  score: number;
  breakdown: { label: string; value: number; note: string }[];
  balanceA: number;
  balanceB: number;
  balanceAB: number;
  combinedRatio: number[];
  fills: string[];
  roles: { who: string; role: string }[];
  frictions: string[];
  boosts: string[];
  oneLiner: string;
}

/** 오행 균형도: 0(한 오행 몰빵)..100(완전 균등) */
export function evenness(counts: number[]): number {
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const dev = counts.reduce((acc, c) => acc + Math.abs(c / total - 0.2), 0);
  return Math.round((1 - dev / 1.6) * 100);
}

export function computeSynergy(A: PublicProfile, B: PublicProfile): SynergyResult {
  let nameA = A.n || "A";
  let nameB = B.n || "B";
  if (nameA === nameB) {
    nameA += "(A)";
    nameB += "(B)";
  }
  const combined = A.el.map((c, i) => c + B.el[i]);
  const total = combined.reduce((a, b) => a + b, 0);
  const balanceA = evenness(A.el);
  const balanceB = evenness(B.el);
  const balanceAB = evenness(combined);
  const lift = balanceAB - Math.max(balanceA, balanceB);
  const elementScore = Math.max(0, Math.min(100, balanceAB * 0.8 + lift * 0.6 + 10));

  const fills: string[] = [];
  for (let e = 0; e < 5; e++) {
    if (A.el[e] === 0 && B.el[e] > 0) fills.push(`${nameB} → ${nameA}: ${ELEMENT_KO[e]}(${ELEMENT_HANJA[e]}) 공급`);
    if (B.el[e] === 0 && A.el[e] > 0) fills.push(`${nameA} → ${nameB}: ${ELEMENT_KO[e]}(${ELEMENT_HANJA[e]}) 공급`);
  }
  if (A.el[B.y] > 0) fills.push(`${nameA}에게 ${nameB}의 보완 기운(${ELEMENT_KO[B.y]})이 있음`);
  if (B.el[A.y] > 0) fills.push(`${nameB}에게 ${nameA}의 보완 기운(${ELEMENT_KO[A.y]})이 있음`);

  // 역할 커버리지 (leap 제외 4축)
  const a = arrToVec(A.sw);
  const b = arrToVec(B.sw);
  const roleAxes = ["abstraction", "initiation", "finishing", "social"] as const;
  const coverage = roleAxes.reduce((acc, k) => acc + Math.max(a[k], b[k]), 0) / roleAxes.length;
  const spread = roleAxes.reduce((acc, k) => acc + Math.abs(a[k] - b[k]), 0) / roleAxes.length;
  const roleScore = Math.min(100, coverage * 0.75 + spread * 0.6);

  const roles: { who: string; role: string }[] = [];
  const pick = (k: (typeof roleAxes)[number], role: string) => roles.push({ who: a[k] >= b[k] ? nameA : nameB, role });
  pick("initiation", "0→1 착수와 방향 설정");
  pick("abstraction", "전체 구조 설계");
  pick("finishing", "80→100% 마감과 디테일");
  pick("social", "대외 소통·조율");

  // 관계 신호
  const frictions: string[] = [];
  const boosts: string[] = [];
  let rel = 60;
  if (stemCombine(A.ds, B.ds)) { rel += 20; boosts.push(`일간 천간합(${STEMS_KO[A.ds]}·${STEMS_KO[B.ds]}) — 서로에게 자연스럽게 끌리는 결합 신호`); }
  if (stemClash(A.ds, B.ds)) { rel -= 15; frictions.push(`일간 충(${STEMS_KO[A.ds]}·${STEMS_KO[B.ds]}) — 판단 기준 자체가 정반대. 결정 규칙을 미리 합의해 두기`); }
  if (branchHarmony(A.db, B.db)) { rel += 15; boosts.push(`일지 육합(${BRANCHES_KO[A.db]}·${BRANCHES_KO[B.db]}) — 생활 리듬이 맞물리는 조합`); }
  if (branchClash(A.db, B.db)) { rel -= 15; frictions.push(`일지 충(${BRANCHES_KO[A.db]}·${BRANCHES_KO[B.db]}) — 생활 패턴·공간 사용 방식에서 마찰. 개인 시간·공간을 명시적으로 분리`); }
  const ea = STEM_ELEMENT[A.ds], eb = STEM_ELEMENT[B.ds];
  if ((ea + 1) % 5 === eb) boosts.push(`${nameA}의 ${josa(ELEMENT_KO[ea], "이/가")} ${nameB}의 ${josa(ELEMENT_KO[eb], "을/를")} 생함 — ${josa(nameA, "이/가")} 에너지를 공급하는 구조`);
  else if ((eb + 1) % 5 === ea) boosts.push(`${nameB}의 ${josa(ELEMENT_KO[eb], "이/가")} ${nameA}의 ${josa(ELEMENT_KO[ea], "을/를")} 생함 — ${josa(nameB, "이/가")} 에너지를 공급하는 구조`);
  else if ((ea + 2) % 5 === eb || (eb + 2) % 5 === ea) { rel -= 5; frictions.push(`일간 오행이 상극(${ELEMENT_KO[ea]}·${ELEMENT_KO[eb]}) — 긴장감이 자극이 될 수도, 피로가 될 수도 있음`); }

  if (a.leap >= 65 && b.leap >= 65) frictions.push("둘 다 결론만 전송하는 압축형 — 서로 '이해했겠지'라고 가정하다 오해가 누적. 주 1회 맥락 동기화 필요");
  if (Math.abs(a.leap - b.leap) >= 40) frictions.push("설명 밀도 차이가 큼 — 한쪽은 '장황하다', 다른 쪽은 '불친절하다'고 느끼기 쉬움");
  const kk = [A.k, B.k].sort().join("+");
  if (kk === "DIRECT_CONFRONT+SILENT_DISCONNECT") frictions.push("정면 대응형 × 무음 단절형 — 한쪽이 다가갈수록 다른 쪽이 물러나는 추격-회피 루프 위험");
  if (A.k === "ENDURE" && B.k === "ENDURE") frictions.push("둘 다 참는 타입 — 겉은 평화롭지만 미해결 이슈가 쌓임. 정기적인 '불편 사항 털기' 시간 필요");
  if (A.k === "SILENT_DISCONNECT" && B.k === "SILENT_DISCONNECT") frictions.push("둘 다 무음 단절형 — 갈등 시 동시에 연결이 끊김. 재접속 규칙(예: 24시간 내 한 줄 연락)을 합의");
  if (kk.includes("NEGOTIATE")) boosts.push("재협상형이 있어 갈등을 테이블 위에서 풀 수 있는 조합");
  if (b.finishing - a.finishing >= 25 && a.initiation - b.initiation >= 15) boosts.push(`${nameA} 착수 × ${nameB} 마감 — 0→100 파이프라인이 완성되는 분업 조합`);
  if (a.finishing - b.finishing >= 25 && b.initiation - a.initiation >= 15) boosts.push(`${nameB} 착수 × ${nameA} 마감 — 0→100 파이프라인이 완성되는 분업 조합`);

  rel = Math.max(20, Math.min(100, rel));
  const score = Math.round(elementScore * 0.4 + roleScore * 0.4 + rel * 0.2);
  const lead = roles[0];
  const finisher = roles[2];
  const oneLiner =
    lead.who !== finisher.who
      ? `${lead.who}님이 착수와 방향을, ${finisher.who}님이 마감을 맡을 때 시너지가 가장 커지는 ${score}점 조합`
      : `같은 쪽에 역할이 몰리는 조합 — ${lead.who}님의 과부하를 막는 분담 설계가 핵심 (${score}점)`;

  return {
    nameA, nameB,
    score,
    breakdown: [
      { label: "오행 보완", value: Math.round(elementScore), note: `합산 균형도 ${balanceAB} (개별 ${balanceA} / ${balanceB})` },
      { label: "역할 분담", value: Math.round(roleScore), note: "착수·설계·마감·소통 커버리지와 차이" },
      { label: "관계 신호", value: rel, note: "일간·일지의 합충과 생극" },
    ],
    balanceA, balanceB, balanceAB,
    combinedRatio: combined.map((c) => c / total),
    fills, roles, frictions, boosts, oneLiner,
  };
}
