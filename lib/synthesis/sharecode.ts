// 공유 코드: 생년월일시를 담지 않고 "파생된 프로필"만 담는다(개인정보 최소화).
import type { Element } from "../saju/constants";
import type { Cutoff } from "../cognition/questions";
import type { AxisVector } from "../cognition/scoring";

export interface PublicProfile {
  v: 1;
  n: string; // 닉네임
  ds: number; // 일간
  db: number; // 일지
  el: number[]; // 오행 개수(5)
  y: Element; // 용신
  hw: number[]; // 기본값 축(5)
  sw: number[]; // 구동값 축(5)
  k: Cutoff;
}

const AXIS_ORDER = ["abstraction", "initiation", "finishing", "leap", "social"] as const;
export const vecToArr = (v: AxisVector) => AXIS_ORDER.map((k) => v[k]);
export const arrToVec = (a: number[]): AxisVector =>
  Object.fromEntries(AXIS_ORDER.map((k, i) => [k, a[i]])) as AxisVector;

const b64u = {
  enc: (s: string) => {
    const bytes = new TextEncoder().encode(s);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  dec: (s: string) => {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  },
};

export function encodeProfile(p: PublicProfile): string {
  // 같은 프로필은 항상 같은 코드가 되도록 키 순서를 고정 (중복 판별에 문자열 비교를 쓰기 때문)
  const canonical: PublicProfile = { v: 1, n: p.n, ds: p.ds, db: p.db, el: p.el, y: p.y, hw: p.hw, sw: p.sw, k: p.k };
  return "SAS1-" + b64u.enc(JSON.stringify(canonical));
}

export function decodeProfile(code: string): PublicProfile | null {
  try {
    const trimmed = decodeURIComponent(code.trim()).replace(/^.*[#&?]code=/, "").replace(/^.*\/s\//, "").replace(/[/?#].*$/, "");
    if (!trimmed.startsWith("SAS1-")) return null;
    const p = JSON.parse(b64u.dec(trimmed.slice(5))) as PublicProfile;
    const okArr = (a: unknown, n: number) => Array.isArray(a) && a.length === n && a.every((x) => typeof x === "number");
    if (p.v !== 1 || !okArr(p.el, 5) || !okArr(p.hw, 5) || !okArr(p.sw, 5)) return null;
    if (![p.ds, p.db, p.y].every((x) => Number.isInteger(x) && x >= 0 && x < 12)) return null;
    p.n = String(p.n ?? "").slice(0, 20);
    return p;
  } catch {
    return null;
  }
}
