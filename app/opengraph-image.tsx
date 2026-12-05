import { ImageResponse } from "next/og";
import { C, OG_SIZE, OgFrame, loadOgFonts } from "@/lib/og";

export const alt = "자아 아키텍처 스캐너 — 타고난 하드웨어와 지금의 OS는 같은가?";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const tags = ["원국 스펙", "기본값 vs 구동값", "에너지 누수 경고", "2인 시너지"];
  return new ImageResponse(
    (
      <OgFrame kicker="자아 아키텍처 스캐너" cta="5분 스캔 시작 →">
        <div style={{ display: "flex", flexDirection: "column", fontSize: 76, fontWeight: 900, lineHeight: 1.2, letterSpacing: -2 }}>
          <span>타고난 하드웨어와</span>
          <div style={{ display: "flex" }}>
            <span style={{ color: C.accent }}>지금의 OS</span>
            <span>는 같은가?</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 36 }}>
          {tags.map((t) => (
            <div key={t} style={{ display: "flex", padding: "8px 18px", border: `2px solid ${C.line}`, borderRadius: 999, fontSize: 24, color: C.muted }}>
              {t}
            </div>
          ))}
        </div>
      </OgFrame>
    ),
    { ...size, fonts: await loadOgFonts() },
  );
}
