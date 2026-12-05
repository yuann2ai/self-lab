export type Element = 0 | 1 | 2 | 3 | 4; // 목 화 토 금 수

export const STEMS_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"] as const;
export const STEMS_HANJA = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const BRANCHES_KO = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"] as const;
export const BRANCHES_HANJA = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
export const BRANCH_ANIMAL = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"] as const;

export const ELEMENT_KO = ["목", "화", "토", "금", "수"] as const;
export const ELEMENT_HANJA = ["木", "火", "土", "金", "水"] as const;
export const ELEMENT_EN = ["wood", "fire", "earth", "metal", "water"] as const;

export const STEM_ELEMENT: Element[] = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
export const BRANCH_ELEMENT: Element[] = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
/** 지지 본기(本氣) 천간 — 십성 판정에 사용 */
export const BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];

export const isYang = (stem: number) => stem % 2 === 0;

export const TEN_GODS = [
  "비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인",
] as const;
export type TenGod = (typeof TEN_GODS)[number];
export type TenGodGroup = "비겁" | "식상" | "재성" | "관성" | "인성";
export const TEN_GOD_GROUPS: TenGodGroup[] = ["비겁", "식상", "재성", "관성", "인성"];

export function groupOf(g: TenGod): TenGodGroup {
  return TEN_GOD_GROUPS[Math.floor(TEN_GODS.indexOf(g) / 2)];
}

/** 일간 기준 대상 천간의 십성 */
export function tenGodOf(dayStem: number, stem: number): TenGod {
  const de = STEM_ELEMENT[dayStem];
  const se = STEM_ELEMENT[stem];
  const same = isYang(dayStem) === isYang(stem);
  let group: number;
  if (se === de) group = 0;
  else if (se === (de + 1) % 5) group = 1; // 내가 생함
  else if (se === (de + 2) % 5) group = 2; // 내가 극함
  else if (de === (se + 2) % 5) group = 3; // 나를 극함
  else group = 4; // 나를 생함
  return TEN_GODS[group * 2 + (same ? 0 : 1)];
}

/** 일간 오행 기준 각 십성 그룹의 오행 */
export function elementOfGroup(dayElement: Element, group: TenGodGroup): Element {
  const offset = { 비겁: 0, 식상: 1, 재성: 2, 관성: 3, 인성: 4 }[group];
  return ((dayElement + offset) % 5) as Element;
}

export const DAY_MASTER_IMAGE = [
  "곧게 뻗는 큰 나무", "어디로든 감고 오르는 덩굴", "모두를 비추는 태양", "한 곳을 밝히는 촛불",
  "흔들리지 않는 큰 산", "무엇이든 길러내는 논밭", "단단한 원석·강철", "정밀하게 세공된 보석",
  "깊고 넓은 바다", "스며드는 비·이슬",
] as const;

export const pillarName = (stem: number, branch: number) => STEMS_KO[stem] + BRANCHES_KO[branch];
export const pillarHanja = (stem: number, branch: number) => STEMS_HANJA[stem] + BRANCHES_HANJA[branch];
