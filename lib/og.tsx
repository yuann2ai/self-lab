// OG 이미지(1200×630) 공용 요소. Satori 는 CSS 변수를 모르므로 색상은 값으로 직접 쓴다.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

export const OG_SIZE = { width: 1200, height: 630 };

export const C = {
  bg: "#0b0d12",
  panel: "#12151d",
  line: "#262b38",
  text: "#e7e9ee",
  muted: "#8b93a7",
  accent: "#7dd3fc",
  accent2: "#a78bfa",
  element: ["#4ade80", "#f87171", "#fbbf24", "#cbd5e1", "#60a5fa"],
};

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 500 | 900; style: "normal" }[]> | null = null;

export function loadOgFonts() {
  fontsPromise ??= Promise.all([
    readFile(join(process.cwd(), "assets/fonts/NotoSansKR-Medium.ttf")),
    readFile(join(process.cwd(), "assets/fonts/NotoSansKR-Black.ttf")),
  ]).then(([medium, black]) => [
    { name: "Noto Sans KR", data: medium, weight: 500 as const, style: "normal" as const },
    { name: "Noto Sans KR", data: black, weight: 900 as const, style: "normal" as const },
  ]);
  return fontsPromise;
}

/** 배경 + 상단 브랜드 바 + 하단 CTA 를 가진 공통 프레임 */
export function OgFrame({ kicker, children, cta }: { kicker: string; children: ReactNode; cta: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "56px 64px",
        background: `radial-gradient(900px 500px at 85% -10%, rgba(125,211,252,0.16), transparent 60%), radial-gradient(700px 500px at -10% 110%, rgba(167,139,250,0.16), transparent 60%), ${C.bg}`,
        color: C.text,
        fontFamily: "Noto Sans KR",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, fontWeight: 900, letterSpacing: 1 }}>
        <div style={{ width: 16, height: 16, borderRadius: 4, background: C.accent, boxShadow: `0 0 18px ${C.accent}` }} />
        <span>SELF/ARCH</span>
        <span style={{ color: C.muted, fontWeight: 500, fontSize: 22, marginLeft: 8 }}>{kicker}</span>
      </div>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center" }}>{children}</div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            display: "flex",
            padding: "14px 28px",
            borderRadius: 14,
            background: C.accent,
            color: C.bg,
            fontSize: 28,
            fontWeight: 900,
          }}
        >
          {cta}
        </div>
        <span style={{ color: C.muted, fontSize: 20 }}>명리 × 인지 패턴 교차 검증</span>
      </div>
    </div>
  );
}

export function ElementBarsOg({ counts }: { counts: number[] }) {
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const names = ["목 木", "화 火", "토 土", "금 金", "수 水"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, width: 380 }}>
      {counts.map((c, e) => (
        <div key={e} style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ width: 70, fontSize: 24, color: C.element[e] }}>{names[e]}</span>
          <div style={{ display: "flex", flex: 1, height: 22, borderRadius: 6, background: C.line }}>
            <div style={{ width: `${Math.max(c > 0 ? 4 : 0, (c / total) * 100)}%`, height: "100%", borderRadius: 6, background: C.element[e] }} />
          </div>
          <span style={{ width: 64, textAlign: "right", fontSize: 20, color: C.muted }}>{c > 0 ? `${Math.round((c / total) * 100)}%` : "결핍"}</span>
        </div>
      ))}
    </div>
  );
}
