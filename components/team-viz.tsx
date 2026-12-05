import type { TeamResult } from "@/lib/synthesis/team";
import { ELEMENT_COLOR } from "./viz";

const scoreColor = (s: number) => (s >= 80 ? "var(--ok)" : s >= 65 ? "var(--accent)" : s >= 50 ? "var(--warn)" : "var(--danger)");

/** 원형 배치 네트워크: 간선 = 쌍별 시너지(굵기·색), 마찰 있는 쌍은 점선 */
export function TopologyGraph({ t }: { t: TeamResult }) {
  const n = t.members.length;
  const W = 480, H = 430, cx = W / 2, cy = H / 2 - 4, R = n <= 4 ? 128 : 150;
  const pos = t.members.map((_, i) => {
    const a = (-90 + (360 / n) * i) * (Math.PI / 180);
    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
  });
  const best = new Set(t.bestPairs.map((p) => `${p.a}-${p.b}`));
  const risky = new Set(t.riskPairs.map((p) => `${p.a}-${p.b}`));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="팀 시너지 네트워크">
      {t.pairs.map((p) => {
        const key = `${p.a}-${p.b}`;
        const [x1, y1] = pos[p.a];
        const [x2, y2] = pos[p.b];
        const emphasized = best.has(key) || risky.has(key);
        return (
          <line key={key} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={risky.has(key) ? "var(--danger)" : scoreColor(p.score)}
            strokeWidth={best.has(key) ? 4 : risky.has(key) ? 2.5 : 1.2}
            strokeDasharray={risky.has(key) ? "6 5" : undefined}
            opacity={emphasized ? 0.95 : 0.28}>
            <title>{`${t.members[p.a].name} × ${t.members[p.b].name}: ${p.score}점`}</title>
          </line>
        );
      })}
      {t.members.map((m, i) => {
        const [x, y] = pos[i];
        const role = t.memberRoles.get(m.idx);
        const label = role?.primary?.label ?? role?.secondary[0]?.label ?? "서포트";
        return (
          <g key={m.idx}>
            <circle cx={x} cy={y} r={30} fill="var(--panel-2)" stroke={ELEMENT_COLOR[m.dayElement]} strokeWidth={3} />
            <text x={x} y={y + 1} fill={ELEMENT_COLOR[m.dayElement]} fontSize="15" fontWeight="700" textAnchor="middle" dominantBaseline="middle">{label.slice(0, 3)}</text>
            <text x={x} y={y + 50} fill="var(--text)" fontSize="16" fontWeight="600" textAnchor="middle" stroke="var(--panel)" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">{m.name.length > 8 ? m.name.slice(0, 7) + "…" : m.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** n×n 쌍별 시너지 히트맵 */
export function PairMatrix({ t }: { t: TeamResult }) {
  const n = t.members.length;
  const score = (i: number, j: number) => t.pairs.find((p) => (p.a === i && p.b === j) || (p.a === j && p.b === i))?.score;
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto border-separate border-spacing-1 text-xs">
        <thead>
          <tr>
            <th />
            {t.members.map((m) => <th key={m.idx} className="max-w-14 truncate px-1 font-medium text-muted" title={m.name}>{m.name.slice(0, 4)}</th>)}
          </tr>
        </thead>
        <tbody>
          {t.members.map((row, i) => (
            <tr key={row.idx}>
              <th className="max-w-16 truncate pr-2 text-right font-medium text-muted" title={row.name}>{row.name.slice(0, 5)}</th>
              {Array.from({ length: n }, (_, j) => {
                const s = i === j ? undefined : score(i, j);
                return (
                  <td key={j} className="h-9 w-11 rounded text-center font-mono"
                    style={s === undefined ? { background: "var(--panel-2)" } : { background: `color-mix(in srgb, ${scoreColor(s)} ${18 + (s - 40) * 0.6}%, transparent)`, color: "var(--text)" }}>
                    {s ?? "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
