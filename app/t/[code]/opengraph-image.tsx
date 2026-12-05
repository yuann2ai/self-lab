import { ImageResponse } from "next/og";
import { C, OG_SIZE, OgFrame, loadOgFonts } from "@/lib/og";
import { decodeTeam } from "@/lib/synthesis/teamcode";
import { analyzeTeam, teamOneLiner, TEAM_MAX, TEAM_MIN, type TeamResult } from "@/lib/synthesis/team";

export const alt = "자아 아키텍처 스캐너 팀 토폴로지 카드";
export const size = OG_SIZE;
export const contentType = "image/png";

const scoreColor = (s: number) => (s >= 80 ? "#4ade80" : s >= 65 ? C.accent : s >= 50 ? "#fbbf24" : "#f87171");

/** 원형 네트워크 (Satori 는 인라인 SVG 지원) */
function Network({ t }: { t: TeamResult }) {
  const S = 400, cx = S / 2, cy = S / 2, R = 150;
  const n = t.members.length;
  const pos = t.members.map((_, i) => {
    const a = (-90 + (360 / n) * i) * (Math.PI / 180);
    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
  });
  const best = new Set(t.bestPairs.map((p) => `${p.a}-${p.b}`));
  const risky = new Set(t.riskPairs.map((p) => `${p.a}-${p.b}`));
  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
      {t.pairs.map((p) => {
        const k = `${p.a}-${p.b}`;
        const [x1, y1] = pos[p.a];
        const [x2, y2] = pos[p.b];
        const on = best.has(k) || risky.has(k);
        return (
          <line key={k} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={risky.has(k) ? "#f87171" : best.has(k) ? C.accent : scoreColor(p.score)}
            strokeWidth={best.has(k) ? 6 : risky.has(k) ? 3.5 : 2} strokeDasharray={risky.has(k) ? "10 8" : undefined}
            strokeOpacity={on ? 0.95 : n > 6 ? 0.12 : 0.3} />
        );
      })}
      {t.members.map((m, i) => (
        <circle key={m.idx} cx={pos[i][0]} cy={pos[i][1]} r={24} fill={C.panel} stroke={C.element[m.dayElement]} strokeWidth={5} />
      ))}
    </svg>
  );
}

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const fonts = await loadOgFonts();
  const profiles = decodeTeam(code);
  if (!profiles || profiles.length < TEAM_MIN || profiles.length > TEAM_MAX) {
    return new ImageResponse(
      (
        <OgFrame kicker="팀 토폴로지" cta="팀 분석 시작 →">
          <span style={{ fontSize: 64, fontWeight: 900 }}>우리 팀의 역할 배치는 최적일까?</span>
        </OgFrame>
      ),
      { ...size, fonts },
    );
  }

  const t = analyzeTeam(profiles);
  // 칩은 최대 5개: 역할을 맡은 멤버 우선, 나머지는 "+N명"으로 묶는다
  const MAX_CHIPS = 5;
  const all = t.members
    .map((m) => {
      const r = t.memberRoles.get(m.idx)!;
      const role = r.primary?.label ?? r.secondary[0]?.label ?? null;
      return { name: m.name.length > 6 ? m.name.slice(0, 5) + "…" : m.name, role: role ?? "서포트", hasRole: !!role, color: C.element[m.dayElement] };
    })
    .sort((a, b) => Number(b.hasRole) - Number(a.hasRole));
  const chips = all.slice(0, MAX_CHIPS);
  const rest = all.length - chips.length;
  const big = t.members.length > 6;

  return new ImageResponse(
    (
      <OgFrame kicker={`팀 토폴로지 · ${t.members.length}명`} cta="팀 분석 결과 보기 →">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 32 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontSize: big ? 92 : 112, fontWeight: 900, color: scoreColor(t.score), lineHeight: 1 }}>{t.score}</span>
              <span style={{ fontSize: 28, color: C.muted }}>팀 시너지 지수</span>
            </div>
            <span style={{ marginTop: 18, fontSize: 40, fontWeight: 900, lineHeight: 1.3, letterSpacing: -1, wordBreak: "keep-all" }}>{teamOneLiner(t)}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 24 }}>
              {chips.map((c, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", borderRadius: 999, border: `2px solid ${C.line}`, background: C.panel, fontSize: 22 }}>
                  <div style={{ width: 12, height: 12, borderRadius: 999, background: c.color }} />
                  <span style={{ fontWeight: 900 }}>{c.name}</span>
                  <span style={{ color: C.accent }}>{c.role}</span>
                </div>
              ))}
              {rest > 0 && (
                <div style={{ display: "flex", alignItems: "center", padding: "8px 16px", borderRadius: 999, border: `2px solid ${C.line}`, color: C.muted, fontSize: 22 }}>
                  +{rest}명
                </div>
              )}
            </div>
          </div>
          <Network t={t} />
        </div>
      </OgFrame>
    ),
    { ...size, fonts },
  );
}
