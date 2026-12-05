// 팀 공유 코드: 멤버 프로필을 이진으로 압축한 "SAT1-…" (10명 ≈ 수백 자).
// 개인 코드와 마찬가지로 생년월일시 없이 파생 지표만 담는다.
import type { Cutoff } from "../cognition/questions";
import type { Element } from "../saju/constants";
import type { PublicProfile } from "./sharecode";

const CUTOFFS: Cutoff[] = ["SILENT_DISCONNECT", "DIRECT_CONFRONT", "NEGOTIATE", "ENDURE"];
const MAX_MEMBERS = 10;
const MAX_NAME_BYTES = 60;

const toB64u = (bytes: Uint8Array) => {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** 이름은 UTF-8 60바이트에서 글자 단위로 자른다 */
function nameBytes(name: string): Uint8Array {
  const enc = new TextEncoder();
  let out = enc.encode(name);
  let chars = [...name];
  while (out.length > MAX_NAME_BYTES) {
    chars = chars.slice(0, -1);
    out = enc.encode(chars.join(""));
  }
  return out;
}

export function encodeTeam(profiles: PublicProfile[]): string {
  if (profiles.length === 0 || profiles.length > MAX_MEMBERS) throw new Error("팀 코드는 1~10명까지 담을 수 있습니다.");
  const parts: number[] = [1, profiles.length];
  for (const p of profiles) {
    const nb = nameBytes(p.n ?? "");
    parts.push(nb.length, ...nb, p.ds, p.db, p.y, Math.max(0, CUTOFFS.indexOf(p.k)), ...p.el, ...p.hw, ...p.sw);
  }
  return "SAT1-" + toB64u(Uint8Array.from(parts.map((x) => Math.max(0, Math.min(255, Math.round(x))))));
}

export function decodeTeam(code: string): PublicProfile[] | null {
  try {
    const raw = decodeURIComponent(code.trim()).replace(/^.*\/t\//, "").replace(/[/?#].*$/, "");
    if (!raw.startsWith("SAT1-")) return null;
    const b = fromB64u(raw.slice(5));
    let i = 0;
    const next = () => {
      if (i >= b.length) throw new Error("truncated");
      return b[i++];
    };
    if (next() !== 1) return null;
    const count = next();
    if (count < 1 || count > MAX_MEMBERS) return null;
    const dec = new TextDecoder();
    const out: PublicProfile[] = [];
    for (let m = 0; m < count; m++) {
      const len = next();
      if (len > MAX_NAME_BYTES) return null;
      const name = dec.decode(b.slice(i, i + len));
      i += len;
      if (i > b.length) return null;
      const ds = next(), db = next(), y = next(), k = next();
      const arr = (n: number) => Array.from({ length: n }, next);
      const el = arr(5), hw = arr(5), sw = arr(5);
      if (ds > 9 || db > 11 || y > 4 || k > 3) return null;
      if (el.reduce((a, c) => a + c, 0) > 8 || [...hw, ...sw].some((v) => v > 100)) return null;
      out.push({ v: 1, n: name, ds, db, y: y as Element, k: CUTOFFS[k], el, hw, sw });
    }
    return i === b.length ? out : null;
  } catch {
    return null;
  }
}
