import { ImageResponse } from "next/og";
import { C, ElementBarsOg, OG_SIZE, OgFrame, loadOgFonts } from "@/lib/og";
import { decodeProfile, arrToVec } from "@/lib/synthesis/sharecode";
import { archetypeHeadline } from "@/lib/synthesis/report";
import { BRANCHES_HANJA, BRANCH_ELEMENT, STEMS_HANJA, STEM_ELEMENT } from "@/lib/saju/constants";

export const alt = "자아 아키텍처 스캐너 시너지 초대장";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const p = decodeProfile(decodeURIComponent(code));
  const fonts = await loadOgFonts();

  if (!p) {
    return new ImageResponse(
      (
        <OgFrame kicker="시너지 초대장" cta="5분 스캔 시작 →">
          <span style={{ fontSize: 64, fontWeight: 900 }}>나와 잘 맞는 협업 파트너는?</span>
        </OgFrame>
      ),
      { ...size, fonts },
    );
  }

  const name = p.n || "익명";
  const headline = archetypeHeadline(p.el, arrToVec(p.sw));
  const tile = (char: string, el: number) => (
    <div
      style={{
        display: "flex", alignItems: "center", justifyContent: "center", width: 132, height: 132, borderRadius: 20,
        border: `3px solid ${C.element[el]}`, background: `${C.element[el]}1f`, color: C.element[el], fontSize: 84, fontWeight: 900,
      }}
    >
      {char}
    </div>
  );

  return new ImageResponse(
    (
      <OgFrame kicker="시너지 초대장" cta="내 스캔하고 상호보완율 보기 →">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 58, fontWeight: 900, lineHeight: 1.25, letterSpacing: -1.5 }}>
              <span style={{ color: C.accent }}>{name}</span>
              <span>님과 나의</span>
            </div>
            <span style={{ fontSize: 58, fontWeight: 900, lineHeight: 1.25, letterSpacing: -1.5 }}>시너지는 몇 점일까?</span>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 26, padding: "16px 22px", borderRadius: 14, border: `2px solid ${C.line}`, background: C.panel }}>
              <span style={{ fontSize: 20, color: C.muted }}>{name}님의 시스템</span>
              <span style={{ fontSize: 30, fontWeight: 900, color: C.accent2 }}>{headline}</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
            <div style={{ display: "flex", gap: 14 }}>
              {tile(STEMS_HANJA[p.ds], STEM_ELEMENT[p.ds])}
              {tile(BRANCHES_HANJA[p.db], BRANCH_ELEMENT[p.db])}
            </div>
            <ElementBarsOg counts={p.el} />
          </div>
        </div>
      </OgFrame>
    ),
    { ...size, fonts },
  );
}
