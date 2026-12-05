/** 한국어 조사 자동 선택. pair = "을/를" | "이/가" | "은/는" | "과/와" (받침 있을 때 / 없을 때) */
export function josa(word: string, pair: "을/를" | "이/가" | "은/는" | "과/와"): string {
  const [withF, withoutF] = pair.split("/");
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  let hasFinal: boolean;
  if (code >= 0 && code <= 11171) hasFinal = code % 28 !== 0;
  else hasFinal = /[0-9lmnLMN]$/.test(last) ? !/[2459]$/.test(last) : false;
  return word + (hasFinal ? withF : withoutF);
}
