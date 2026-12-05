import { BRANCHES_HANJA, BRANCHES_KO, ELEMENT_HANJA, ELEMENT_KO, STEMS_HANJA, STEMS_KO } from "@/lib/saju/constants";
import type { HardwareProfile } from "@/lib/saju/analysis";
import type { Chart } from "@/lib/saju/pillars";
import { AXIS_META, type Axis } from "@/lib/cognition/questions";
import type { AxisGap } from "@/lib/synthesis/crossmap";
import type { ReactNode } from "react";

export const ELEMENT_COLOR = ["var(--wood)", "var(--fire)", "var(--earth)", "var(--metal)", "var(--water)"];

export function Section({ id, kicker, title, children, aside }: { id?: string; kicker: string; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section id={id} className="rounded-2xl border border-line bg-panel/90 p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-accent">{kicker}</p>
          <h2 className="mt-1 text-xl font-bold">{title}</h2>
        </div>
        {aside}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function PillarGrid({ chart, hw }: { chart: Chart; hw: HardwareProfile }) {
  const cols = [
    { label: "시주", p: chart.hour, sk: "hourStem", bk: "hourBranch" },
    { label: "일주", p: chart.day, sk: "dayStem", bk: "dayBranch" },
    { label: "월주", p: chart.month, sk: "monthStem", bk: "monthBranch" },
    { label: "연주", p: chart.year, sk: "yearStem", bk: "yearBranch" },
  ] as const;
  const pos = (k: string) => hw.positions.find((x) => x.key === k);
  const Cell = ({ k, hanja, ko }: { k: string; hanja: string; ko: string }) => {
    const p = pos(k);
    if (!p) return <div className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-line text-muted">?</div>;
    return (
      <div className="relative flex aspect-square flex-col items-center justify-center rounded-lg border" style={{ borderColor: ELEMENT_COLOR[p.element], background: `color-mix(in srgb, ${ELEMENT_COLOR[p.element]} 10%, transparent)` }}>
        <span className="text-3xl font-black sm:text-4xl" style={{ color: ELEMENT_COLOR[p.element] }}>{hanja}</span>
        <span className="text-xs text-muted">{ko}·{ELEMENT_KO[p.element]}</span>
        <span className={`absolute top-1 right-1.5 font-mono text-[10px] ${p.tenGod ? "text-muted" : "text-accent"}`}>{p.tenGod ?? "나"}</span>
      </div>
    );
  };
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3">
      {cols.map((c) => (
        <div key={c.label} className="space-y-2">
          <div className="text-center text-xs text-muted">{c.label}</div>
          <Cell k={c.sk} hanja={c.p ? STEMS_HANJA[c.p.stem] : "?"} ko={c.p ? STEMS_KO[c.p.stem] : ""} />
          <Cell k={c.bk} hanja={c.p ? BRANCHES_HANJA[c.p.branch] : "?"} ko={c.p ? BRANCHES_KO[c.p.branch] : ""} />
        </div>
      ))}
    </div>
  );
}

export function ElementBars({ counts, highlight }: { counts: number[]; highlight?: number[] }) {
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="space-y-2.5">
      {counts.map((c, e) => (
        <div key={e} className="flex items-center gap-3">
          <span className="w-12 shrink-0 text-sm" style={{ color: ELEMENT_COLOR[e] }}>
            {ELEMENT_KO[e]} {ELEMENT_HANJA[e]}
          </span>
          <div className="relative h-5 flex-1 overflow-hidden rounded bg-panel-2">
            <div className="h-full rounded transition-all" style={{ width: `${(c / total) * 100}%`, background: ELEMENT_COLOR[e], opacity: 0.85 }} />
          </div>
          <span className="w-16 shrink-0 text-right font-mono text-xs text-muted">
            {c > 0 ? `${Math.round((c / total) * 100)}%` : highlight?.includes(e) ? "결핍" : "0%"}
          </span>
        </div>
      ))}
    </div>
  );
}

/** 오각형 레이더: 하드웨어 기본값 vs 소프트웨어 구동값 */
export function Radar({ hw, sw, axes }: { hw: Record<Axis, number>; sw: Record<Axis, number>; axes: Axis[] }) {
  const size = 280, c = size / 2, r = 100;
  const pt = (i: number, v: number) => {
    const a = (-90 + (360 / axes.length) * i) * (Math.PI / 180);
    return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)];
  };
  const poly = (vals: Record<Axis, number>) => axes.map((k, i) => pt(i, vals[k]).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[320px]" role="img" aria-label="하드웨어 기본값과 OS 구동값 비교 레이더">
      {[25, 50, 75, 100].map((g) => (
        <polygon key={g} points={axes.map((_, i) => pt(i, g).join(",")).join(" ")} fill="none" stroke="var(--line)" />
      ))}
      {axes.map((k, i) => {
        const [x, y] = pt(i, 100);
        const [lx, ly] = pt(i, 122);
        return (
          <g key={k}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="var(--line)" />
            <text x={lx} y={ly} fill="var(--muted)" fontSize="11" textAnchor="middle" dominantBaseline="middle">{AXIS_META[k].short}</text>
          </g>
        );
      })}
      <polygon points={poly(hw)} fill="color-mix(in srgb, var(--accent-2) 22%, transparent)" stroke="var(--accent-2)" strokeWidth="1.5" strokeDasharray="4 3" />
      <polygon points={poly(sw)} fill="color-mix(in srgb, var(--accent) 22%, transparent)" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  );
}

const GAP_BADGE = {
  ALIGNED: { label: "정합", cls: "text-ok border-ok/40 bg-ok/10" },
  OVERCLOCK: { label: "오버클럭", cls: "text-warn border-warn/40 bg-warn/10" },
  DORMANT: { label: "미사용 리소스", cls: "text-accent-2 border-accent-2/40 bg-accent-2/10" },
};

export function GapRows({ gaps }: { gaps: AxisGap[] }) {
  return (
    <div className="space-y-4">
      {gaps.map((g) => (
        <div key={g.axis}>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
            <span className="font-medium">{AXIS_META[g.axis].label}</span>
            <span className={`rounded border px-1.5 py-0.5 text-[11px] ${GAP_BADGE[g.kind].cls}`}>{GAP_BADGE[g.kind].label}</span>
          </div>
          <div className="relative h-6 rounded bg-panel-2">
            <div className="absolute inset-y-0 left-0 rounded bg-accent/70" style={{ width: `${g.software}%` }} />
            <div className="absolute inset-y-[-3px] w-0.5 bg-accent-2 shadow-[0_0_6px_var(--accent-2)]" style={{ left: `calc(${g.hardware}% - 1px)` }} title={`기본값 ${g.hardware}`} />
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-muted">
            <span>{AXIS_META[g.axis].low}</span>
            <span className="font-mono">HW {g.hardware} · OS {g.software}</span>
            <span>{AXIS_META[g.axis].high}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Score({ value, label }: { value: number; label: string }) {
  const r = 34, circ = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90">
        <circle cx="40" cy="40" r={r} stroke="var(--line)" strokeWidth="6" fill="none" />
        <circle cx="40" cy="40" r={r} stroke="var(--accent)" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={`${(value / 100) * circ} ${circ}`} />
      </svg>
      <div className="-mt-[66px] mb-[30px] font-mono text-2xl font-bold">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
