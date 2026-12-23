import { DAY_MASTER_IMAGE, ELEMENT_HANJA, ELEMENT_KO, STEMS_HANJA, STEMS_KO, type Element } from "../saju/constants";
import type { HardwareProfile } from "../saju/analysis";
import { AXIS_META, type Axis } from "../cognition/questions";
import type { SoftwareProfile } from "../cognition/scoring";
import type { AxisGap } from "./crossmap";
import { josa } from "../josa";

export const ELEMENT_FUNCTION: Record<Element, { role: string; module: string; partner: string }> = {
  0: { role: "성장·기획 드라이브", module: "시작 동력 모듈", partner: "새 판을 벌이고 방향을 제시하는 기획형" },
  1: { role: "표현·발산 출력", module: "출력·표현 모듈", partner: "리액션이 풍부하고 말로 분위기를 띄우는 표현형" },
  2: { role: "완충·안정·마감", module: "버퍼·마감 모듈", partner: "일정을 챙기고 끝까지 마무리하는 안정형" },
  3: { role: "판단·정리·결단", module: "판정·컷팅 모듈", partner: "기준을 세우고 잘라낼 것을 잘라내는 결단형" },
  4: { role: "흡수·통찰·유연성", module: "탐색·흡수 모듈", partner: "깊이 듣고 맥락을 읽어주는 수용형" },
};

const ELEMENT_ADJ: Record<Element, string> = {
  0: "성장 드라이브", 1: "고출력 발산", 2: "안정 버퍼", 3: "정밀 컷팅", 4: "딥 스캔",
};

const ARCHETYPE: Record<Axis, string> = {
  abstraction: "본질 추출형 아키텍트",
  initiation: "0→1 런처",
  finishing: "80→100 피니셔",
  leap: "압축 전송형 설계자",
  social: "인터페이스 커넥터",
};

/** 가장 많은 오행 상위 2개(0개인 오행 제외) */
export function topElementsOf(counts: number[]): Element[] {
  const order = ([0, 1, 2, 3, 4] as Element[]).sort((x, y) => counts[y] - counts[x]);
  return order.filter((e) => counts[e] > 0).slice(0, 2);
}

/** 이 점수 미만인 축은 강점으로 내세우지 않는다(병목 경고의 기준값들보다 높아야 제목과 경고가 모순되지 않음) */
const PRIMARY_MIN = 50;

/**
 * 대표 축. leap 은 추상화와 함께 높거나, 나머지 축이 모두 낮은데 혼자 높을 때만 대표가 된다.
 * 뚜렷한 축이 없으면 null.
 */
function primaryAxis(a: Record<Axis, number>): { top: Axis; arch: Axis } | null {
  const top = (Object.keys(a) as Axis[]).filter((k) => k !== "leap").sort((x, y) => a[y] - a[x])[0];
  if (a[top] >= PRIMARY_MIN) return { top, arch: top === "abstraction" && a.leap >= 70 ? "leap" : top };
  return a.leap >= 65 ? { top: "leap", arch: "leap" } : null;
}

/** 한 줄 아키텍처 정의. 공유 코드의 파생 지표만으로도 계산 가능(OG 이미지에서 재사용) */
export function archetypeHeadline(counts: number[], a: Record<Axis, number>): string {
  const primary = primaryAxis(a);
  const type = !primary ? "상황 적응형 제너럴리스트" : primary.top === "leap" ? "결론 직행형 커뮤니케이터" : ARCHETYPE[primary.arch];
  return `${ELEMENT_ADJ[topElementsOf(counts)[0]]} 엔진의 ${type}`;
}

export interface Bottleneck {
  title: string;
  detail: string;
  severity: "high" | "mid";
}
export interface Patch {
  title: string;
  why: string;
  template: string[];
}

export interface Report {
  headline: string;
  subline: string;
  topElements: Element[];
  bottlenecks: Bottleneck[];
  patches: Patch[];
  partner: { elements: Element[]; roles: string[]; summary: string };
  career: { fit: string[]; avoid: string[]; pairing: string };
  gapNotes: string[];
}

export function buildReport(hw: HardwareProfile, sw: SoftwareProfile, gaps: AxisGap[]): Report {
  const a = sw.axes;
  const topElements = topElementsOf(hw.elementCounts);
  const elemLabel = topElements.map((e) => ELEMENT_KO[e]).join("·");

  const primary = primaryAxis(a);
  const drive = primary ? `${josa(AXIS_META[primary.top].label, "을/를")} 주력으로 구동 중` : "뚜렷한 주력 축 없이 상황에 맞춰 구동 중";
  const headline = archetypeHeadline(hw.elementCounts, a);
  const subline = `${STEMS_KO[hw.dayStem]}${ELEMENT_KO[hw.dayElement]}(${STEMS_HANJA[hw.dayStem]}) 일간 · ${elemLabel} 중심 원국 — '${DAY_MASTER_IMAGE[hw.dayStem]}' 하드웨어에서 ${drive}`;

  // ── 병목 ─────────────────────────
  const bottlenecks: Bottleneck[] = [];
  if (a.finishing < 45)
    bottlenecks.push({ title: "80% 이후 흥미 급락", detail: "구조가 보이는 순간 뇌가 '완료'로 처리합니다. 남은 20%는 의지력이 아니라 분업·자동화로 해결해야 하는 구간입니다.", severity: "high" });
  if (a.leap >= 65)
    bottlenecks.push({ title: "I/O 압축 과다", detail: "머릿속에서 이미 검증한 중간 단계를 생략하고 결론만 전송합니다. 상대에게는 '근거 없는 비약'으로 수신될 수 있습니다.", severity: a.leap >= 80 ? "high" : "mid" });
  if (a.social < 35)
    bottlenecks.push({ title: "외부 인터페이스 저전력", detail: "대외 소통이 에너지를 소모하는 작업입니다. 관계·네트워킹 업무가 몰리는 주간에는 회복 시간을 일정에 먼저 박아두세요.", severity: "mid" });
  if (a.abstraction >= 70 && a.finishing < 55)
    bottlenecks.push({ title: "반복 루틴 피로", detail: "패턴을 한 번 파악한 작업을 반복하는 것이 가장 큰 에너지 누수입니다. 세 번째 반복부터는 자동화 대상입니다.", severity: "mid" });
  if (a.initiation < 40)
    bottlenecks.push({ title: "착수 지연", detail: "충분히 검증되기 전에는 시작하지 않는 보수적 진입 패턴. 'v0.1 공개 마감일'을 외부에 선언하면 지연이 줄어듭니다.", severity: "mid" });
  const cutoffNote: Record<string, Bottleneck> = {
    SILENT_DISCONNECT: { title: "무음 단절 리스크", detail: "임계점을 넘으면 경고 없이 연결을 끊습니다. 상대는 이유를 모른 채 차단되어 오해와 평판 비용이 누적됩니다.", severity: "high" },
    ENDURE: { title: "누적 후 오버플로", detail: "작은 불편을 계속 버퍼에 쌓다가 한 번에 터집니다. 상대 입장에선 '갑자기' 폭발한 것처럼 보입니다.", severity: "high" },
    DIRECT_CONFRONT: { title: "정면 충돌 비용", detail: "문제를 즉시 드러내는 건 장점이지만, 타이밍과 장소를 가리지 않으면 상대의 방어 모드를 켭니다.", severity: "mid" },
    NEGOTIATE: { title: "협상 피로", detail: "모든 갈등을 재협상으로 풀려다 보니 관계 유지 비용이 내 쪽에 쏠립니다. 협상하지 않을 기준선도 필요합니다.", severity: "mid" },
  };
  bottlenecks.push(cutoffNote[sw.cutoff]);
  for (const e of hw.deficientElements.slice(0, 2)) {
    bottlenecks.push({
      title: `${ELEMENT_KO[e]}(${ELEMENT_HANJA[e]}) 모듈 미탑재`,
      detail: `원국에 ${ELEMENT_KO[e]} 기운이 없습니다 — ${ELEMENT_FUNCTION[e].role} 기능을 기본 내장하지 않은 구조. 외부 모듈(사람·도구·루틴)로 보완하는 설계가 유리합니다.`,
      severity: "mid",
    });
  }

  // ── 커뮤니케이션 패치 ─────────────
  const patches: Patch[] = [];
  if (a.leap >= 55)
    patches.push({
      title: "3줄 디컴프레션 패치",
      why: "결론만 보내면 상대가 중간 과정을 복원하느라 저항이 생깁니다.",
      template: ["① 결론: \"A로 가는 게 맞다고 봐요.\"", "② 이유 한 줄: \"B 때문에 C 리스크가 줄어들어서요.\"", "③ 비유 하나: \"쉽게 말하면 ○○ 같은 거예요.\""],
    });
  if (a.social < 50)
    patches.push({
      title: "리액션 세금 납부",
      why: "속으로 동의해도 겉으로 신호를 보내지 않으면 상대는 무관심으로 해석합니다.",
      template: ["\"오, 그 포인트 좋네요.\" (동의 신호 1회)", "\"제가 이해한 게 맞는지 확인하면 —\" (요약 재전송)", "\"그 부분은 ○○님이 제일 잘 아시니까요.\" (기여 인정)"],
    });
  if (sw.cutoff === "SILENT_DISCONNECT" || sw.cutoff === "ENDURE")
    patches.push({
      title: "단절 전 1회 시그널 프로토콜",
      why: "끊거나 터지기 전에 '경고 패킷'을 한 번만 보내도 관계 손실이 크게 줄어듭니다.",
      template: ["\"요즘 ○○ 부분에서 제가 에너지가 많이 소모되고 있어요.\"", "\"앞으로는 △△ 방식이면 좋겠어요.\"", "\"이게 계속되면 저는 □□하게 될 것 같아요.\" (사전 고지)"],
    });
  if (sw.cutoff === "DIRECT_CONFRONT")
    patches.push({
      title: "충돌 완충 패치",
      why: "같은 내용도 공개 석상과 1:1에서 전혀 다르게 수신됩니다.",
      template: ["공개 자리에서는 사실만: \"이 부분 같이 확인해 봐요.\"", "평가는 1:1로: \"아까 그 건, 제 생각을 솔직히 말해도 될까요?\"", "마무리에 공동 목표 재확인"],
    });
  if (a.leap < 40 && a.social >= 50)
    patches.push({
      title: "결론 선행 패치",
      why: "충분한 맥락 설명이 강점이지만, 바쁜 상대에게는 결론이 늦게 도착합니다.",
      template: ["첫 문장에 요청사항: \"○○ 결정이 필요해요.\"", "근거는 bullet 3개 이내", "상세는 \"필요하면 더 설명드릴게요\"로 접기"],
    });

  // ── 파트너 스펙 ───────────────────
  const partnerElements = Array.from(new Set<Element>([...hw.deficientElements, hw.yongshin.element])).slice(0, 3);
  const roles: string[] = [];
  if (a.finishing < 50) roles.push("80→100% 디테일 마감 담당");
  if (a.social < 45) roles.push("대외 소통·조율 담당");
  if (a.initiation < 45) roles.push("0→1 착수·추진 담당");
  if (a.abstraction < 45) roles.push("구조 설계·우선순위 정리 담당");
  if (roles.length === 0) roles.push("내 주력 축과 겹치지 않는 영역의 전문가");
  const summary = `${partnerElements.map((e) => `${ELEMENT_KO[e]}(${ELEMENT_HANJA[e]})`).join("·")} 기운을 가진 ${josa(ELEMENT_FUNCTION[partnerElements[0]].partner, "과/와")} 페어링할 때 시스템 전체 밸런스가 맞춰집니다.`;

  // ── 커리어 ────────────────────────
  const fit: string[] = [];
  const avoid: string[] = [];
  if (a.abstraction >= 60) fit.push("아키텍처·전략·리서치처럼 '구조를 처음 세우는' 역할");
  if (a.initiation >= 60) fit.push("신사업·프로토타이핑·초기 스타트업 등 0→1 국면");
  if (a.finishing >= 60) fit.push("품질·운영·PM 등 완결성과 신뢰가 핵심인 역할");
  if (a.social >= 60) fit.push("BD·커뮤니티·세일즈 등 외부 인터페이스가 많은 역할");
  if (fit.length === 0) fit.push("한 축에 몰리지 않은 범용형 — 팀 구성에 맞춰 빈 역할을 채우는 스윙 포지션");
  if (a.finishing < 45) avoid.push("마감 디테일·반복 운영 비중이 70%를 넘는 포지션");
  if (a.social < 35) avoid.push("하루 대부분이 미팅·응대로 채워지는 포지션");
  if (a.initiation < 35) avoid.push("방향이 정해지지 않은 채 혼자 판을 짜야 하는 포지션");
  if (avoid.length === 0) avoid.push("뚜렷한 회피 영역 없음 — 다만 에너지 회복 구간 확보 필수");
  const pairing =
    a.finishing < 50
      ? "0→80% 설계는 직접, 80→100% 마감은 파트너 또는 AI 툴(테스트 자동화·체크리스트 에이전트)과 페어링"
      : a.initiation < 50
        ? "착수 단계에 추진형 파트너를 붙이고, 내가 완결성을 책임지는 구조"
        : "착수와 마감 모두 가능한 구조 — 병목은 시간 배분. 우선순위 컷팅 규칙을 먼저 정하세요";

  // ── 갭 해석 ───────────────────────
  const gapNotes = gaps
    .filter((g) => g.kind !== "ALIGNED")
    .map((g) =>
      g.kind === "OVERCLOCK"
        ? `${AXIS_META[g.axis].label} — 기본값 ${g.hardware} → 구동값 ${g.software} (+${g.gap}). 환경·훈련으로 강화된 후천 패턴입니다. 의도한 강점이라면 유지하되, 지속적인 피로가 있다면 오버클럭 비용을 점검하세요.`
        : `${AXIS_META[g.axis].label} — 기본값 ${g.hardware} → 구동값 ${g.software} (${g.gap}). 잠재된 기본 기능이 현재 OS에서 꺼져 있습니다. 환경이 쓸 기회를 주지 않았거나 의식적으로 억제한 미사용 리소스일 수 있습니다.`,
    );

  const rank = { high: 0, mid: 1 };
  const topBottlenecks = bottlenecks.map((b, i) => ({ b, i })).sort((x, y) => rank[x.b.severity] - rank[y.b.severity] || x.i - y.i).slice(0, 5).map((x) => x.b);

  return {
    headline, subline, topElements, bottlenecks: topBottlenecks, patches,
    partner: { elements: partnerElements, roles, summary },
    career: { fit, avoid, pairing },
    gapNotes,
  };
}
