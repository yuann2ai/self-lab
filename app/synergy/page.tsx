"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { runScan, type ScanInput } from "@/lib/scan";
import { useHash, usePendingPartner, useStoredScanRaw } from "@/lib/storage";
import { decodeProfile, type PublicProfile } from "@/lib/synthesis/sharecode";
import { computeSynergy } from "@/lib/synthesis/synergy";
import { ELEMENT_HANJA, ELEMENT_KO, STEMS_HANJA, BRANCHES_HANJA } from "@/lib/saju/constants";
import { ElementBars, ELEMENT_COLOR, Score, Section } from "@/components/viz";

export default function SynergyPage() {
  const raw = useStoredScanRaw();
  const hash = useHash();

  const myCode = useMemo(() => {
    if (!raw) return "";
    try {
      return runScan(JSON.parse(raw) as ScanInput).shareCode;
    } catch {
      return "";
    }
  }, [raw]);
  const pending = usePendingPartner();
  const sharedCode = useMemo(() => {
    if (hash && decodeProfile(hash)) return hash.replace(/^.*code=/, "");
    return pending && pending !== myCode && decodeProfile(pending) ? pending : "";
  }, [hash, pending, myCode]);

  const [aEdit, setAEdit] = useState<string | null>(null);
  const [bEdit, setBEdit] = useState<string | null>(null);
  const aText = aEdit ?? myCode;
  const bText = bEdit ?? sharedCode;
  const A = decodeProfile(aText);
  const B = decodeProfile(bText);

  if (raw === undefined) return <div className="p-10 text-center font-mono text-sm text-muted">LOADING…</div>;

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-10">
      <header>
        <p className="font-mono text-xs tracking-[0.2em] text-accent">DUAL SCAN · SYNERGY MATCHING</p>
        <h1 className="mt-2 text-3xl font-black">두 시스템의 상호보완율</h1>
        <p className="mt-2 text-sm text-muted">공유 코드 두 개로 오행 보완·역할 분담·관계 신호를 계산합니다. 모든 계산은 브라우저 안에서만 이뤄집니다.</p>
      </header>

      {sharedCode && !myCode && (
        <div className="rounded-xl border border-accent/50 bg-accent/10 p-4 text-sm">
          <b>{decodeProfile(sharedCode)?.n}</b>님이 시너지 분석을 요청했어요. 내 스캔을 먼저 마치면 자동으로 매칭됩니다.
          <Link href="/scan" className="ml-2 font-bold text-accent underline">5분 스캔 하기 →</Link>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <CodeInput label="A · 나" value={aText} onChange={setAEdit} ok={!!A} hint={myCode ? "내 스캔 결과로 자동 입력됨" : "스캔 후 자동 입력됩니다"} />
        <CodeInput label="B · 상대" value={bText} onChange={setBEdit} ok={!!B} hint="상대에게 받은 코드 또는 링크를 붙여넣기" />
      </div>

      {A && B ? <SynergyView A={A} B={B} /> : (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">두 코드가 모두 유효하면 결과가 표시됩니다.</div>
      )}
    </div>
  );
}

function CodeInput({ label, value, onChange, ok, hint }: { label: string; value: string; onChange: (v: string) => void; ok: boolean; hint: string }) {
  return (
    <label className="block rounded-xl border border-line bg-panel p-4">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-bold">{label}</span>
        {value && <span className={`text-xs ${ok ? "text-ok" : "text-danger"}`}>{ok ? (decodeProfile(value)?.n || "") + " ✓" : "유효하지 않은 코드"}</span>}
      </div>
      <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} placeholder="SAS1-… 또는 공유 링크"
        className="w-full resize-none rounded-lg border border-line bg-panel-2 p-2.5 font-mono text-xs outline-none focus:border-accent" />
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </label>
  );
}

function SynergyView({ A, B }: { A: PublicProfile; B: PublicProfile }) {
  const s = computeSynergy(A, B);
  const combined = A.el.map((c, i) => c + B.el[i]);
  return (
    <>
      <section className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6 sm:p-8">
        <div className="grid-bg pointer-events-none absolute inset-0" />
        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
          <Score value={s.score} label="시너지 지수" />
          <div className="flex-1">
            <p className="font-mono text-xs text-muted">
              {s.nameA} {STEMS_HANJA[A.ds]}{BRANCHES_HANJA[A.db]} × {s.nameB} {STEMS_HANJA[B.ds]}{BRANCHES_HANJA[B.db]}
            </p>
            <h2 className="mt-2 text-2xl font-black leading-snug">{s.oneLiner}</h2>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {s.breakdown.map((b) => (
                <div key={b.label} className="rounded-lg border border-line bg-panel-2 p-2.5">
                  <div className="text-[11px] text-muted">{b.label}</div>
                  <div className="font-mono text-lg font-bold">{b.value}</div>
                  <div className="hidden text-[11px] text-muted sm:block">{b.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Section kicker="ELEMENT MERGE" title="오행 합산 밸런스" aside={<span className="font-mono text-xs text-muted">균형도 {s.balanceA}/{s.balanceB} → {s.balanceAB}</span>}>
          <ElementBars counts={combined} />
          <ul className="mt-4 space-y-1 text-sm text-muted">
            {s.fills.length ? s.fills.map((f) => <li key={f}>▸ {f}</li>) : <li>서로 비어 있는 오행을 채워주는 관계는 아닙니다.</li>}
          </ul>
        </Section>
        <Section kicker="ROLE TOPOLOGY" title="역할 분담 제안">
          <div className="space-y-2">
            {s.roles.map((r) => (
              <div key={r.role} className="flex items-center justify-between rounded-lg border border-line bg-panel-2 px-3.5 py-2.5 text-sm">
                <span>{r.role}</span>
                <span className={`font-bold ${r.who === s.nameA ? "text-accent" : "text-accent-2"}`}>{r.who}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            {[A, B].map((p, i) => (
              <span key={i} className="rounded-full border border-line px-2.5 py-1 text-muted">
                {i === 0 ? s.nameA : s.nameB}의 보완 기운: <span style={{ color: ELEMENT_COLOR[p.y] }}>{ELEMENT_KO[p.y]} {ELEMENT_HANJA[p.y]}</span>
              </span>
            ))}
          </div>
        </Section>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Section kicker="BOOST" title="시너지 포인트">
          <ul className="space-y-2 text-sm">{s.boosts.length ? s.boosts.map((b) => <li key={b} className="leading-relaxed">✦ {b}</li>) : <li className="text-muted">뚜렷한 가속 신호는 없습니다.</li>}</ul>
        </Section>
        <Section kicker="FRICTION" title="충돌 지점 & 프로토콜">
          <ul className="space-y-2 text-sm">{s.frictions.length ? s.frictions.map((f) => <li key={f} className="leading-relaxed">⚠ {f}</li>) : <li className="text-muted">구조적 마찰 신호가 적은 조합입니다.</li>}</ul>
        </Section>
      </div>
    </>
  );
}
