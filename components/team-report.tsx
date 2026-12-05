"use client";

import Link from "next/link";
import { useState } from "react";
import { teamOneLiner, type TeamResult } from "@/lib/synthesis/team";
import { encodeTeam } from "@/lib/synthesis/teamcode";
import { encodeProfile, type PublicProfile } from "@/lib/synthesis/sharecode";
import { CUTOFF_META } from "@/lib/cognition/questions";
import { ELEMENT_HANJA, ELEMENT_KO } from "@/lib/saju/constants";
import { ElementBars, ELEMENT_COLOR, Score, Section } from "./viz";
import { PairMatrix, TopologyGraph } from "./team-viz";

export function TeamReport({ t, profiles, shared = false }: { t: TeamResult; profiles: PublicProfile[]; shared?: boolean }) {
  const [copied, setCopied] = useState(false);
  const top = t.dayMasterSpread[0];
  const oneLiner = teamOneLiner(t);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/t/${encodeTeam(profiles)}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <>
      <section className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6 sm:p-8">
        <div className="grid-bg pointer-events-none absolute inset-0" />
        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
          <Score value={t.score} label="팀 시너지 지수" />
          <div className="flex-1">
            <p className="font-mono text-xs text-muted">{t.members.length}명 · 일간 분포 {t.dayMasterSpread.map((d) => `${ELEMENT_KO[d.element]}${d.count}`).join(" ")}</p>
            <h2 className="mt-2 text-2xl font-black leading-snug">{oneLiner}</h2>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {t.breakdown.map((b) => (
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

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Section kicker="NETWORK" title="관계망 토폴로지"
            aside={<div className="flex flex-wrap gap-3 text-[11px] text-muted"><span><b className="text-ok">━</b> 최고 시너지</span><span><b className="text-danger">┅</b> 마찰 주의</span><span>노드 테두리 = 일간 오행</span></div>}>
            <TopologyGraph t={t} />
          </Section>
        </div>
        <div className="lg:col-span-2">
          <Section kicker="ROLE BOARD" title="역할 배치">
            <div className="space-y-2.5">
              {t.slots.map((s) => (
                <div key={s.role.id} className="rounded-lg border border-line bg-panel-2 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold">{s.role.label}</span>
                    <span className={`text-sm ${s.owner ? "" : "text-warn"}`}>{s.owner ? s.owner.name : `${s.backup?.name ?? "—"} 겸임`}</span>
                  </div>
                  <div className="text-[11px] text-muted">{s.role.duty}</div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded bg-line">
                    <div className="h-full rounded" style={{ width: `${s.effective}%`, background: s.weak ? "var(--danger)" : s.effective < 65 ? "var(--warn)" : "var(--ok)" }} />
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
                    <span>커버리지 {s.effective}</span>
                    {s.backup && <span>백업 {s.backup.name} {s.backupFit}</span>}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>

      <Section kicker="MEMBERS" title="멤버 스펙">
        <div className="grid gap-2 sm:grid-cols-2">
          {t.members.map((m) => {
            const r = t.memberRoles.get(m.idx)!;
            return (
              <div key={m.idx} className="flex items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
                <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: ELEMENT_COLOR[m.dayElement] }} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-bold">{m.name}</span>
                    <span className="text-xs text-accent">{r.primary?.label ?? "서포트"}{r.secondary.length ? ` + ${r.secondary.map((x) => x.label).join("·")} 겸임` : ""}</span>
                  </div>
                  <div className="text-sm text-muted">{m.headline}</div>
                  <div className="mt-0.5 text-[11px] text-muted">갈등 시: {CUTOFF_META[m.profile.k].label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <div className="grid gap-5 md:grid-cols-2">
        <Section kicker="ELEMENT POOL" title="팀 오행 합산" aside={<span className="font-mono text-xs text-muted">균형도 {t.balance}</span>}>
          <ElementBars counts={t.elementCounts} highlight={t.missingElements} />
          <p className="mt-4 text-sm text-muted">
            일간 최다: <span style={{ color: ELEMENT_COLOR[top.element] }}>{ELEMENT_KO[top.element]}({ELEMENT_HANJA[top.element]})</span> {top.count}명
          </p>
        </Section>
        <Section kicker="PAIR MATRIX" title="쌍별 시너지">
          <PairMatrix t={t} />
          <ul className="mt-4 space-y-1 text-sm">
            {t.bestPairs.map((p) => <li key={`${p.a}-${p.b}`}>✦ {t.members[p.a].name} × {t.members[p.b].name} <span className="font-mono text-ok">{p.score}</span></li>)}
          </ul>
        </Section>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Section kicker="RISK" title="팀 리스크">
          <ul className="space-y-2 text-sm leading-relaxed">
            {t.risks.length ? t.risks.map((r) => <li key={r}>⚠ {r}</li>) : <li className="text-muted">구조적 리스크 신호가 없습니다.</li>}
          </ul>
          {t.riskPairs.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-muted">마찰 주의 페어</p>
              {t.riskPairs.map((p) => (
                <div key={`${p.a}-${p.b}`} className="rounded-lg border border-danger/30 bg-danger/5 p-2.5 text-sm">
                  <b>{t.members[p.a].name} × {t.members[p.b].name}</b>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{p.frictions[0]}</p>
                </div>
              ))}
            </div>
          )}
        </Section>
        <Section kicker="STRENGTH" title="팀 강점">
          <ul className="space-y-2 text-sm leading-relaxed">
            {t.strengths.length ? t.strengths.map((s) => <li key={s}>✓ {s}</li>) : <li className="text-muted">뚜렷한 구조적 강점은 아직 보이지 않습니다.</li>}
          </ul>
        </Section>
      </div>

      <Section kicker="NEXT HIRE" title="다음 영입 스펙">
        <div className="flex flex-wrap gap-2">
          {t.nextHire.elements.map((e) => (
            <span key={e} className="rounded-full border px-3 py-1 text-sm" style={{ borderColor: ELEMENT_COLOR[e], color: ELEMENT_COLOR[e] }}>{ELEMENT_KO[e]} {ELEMENT_HANJA[e]}</span>
          ))}
          {t.nextHire.role && <span className="rounded-full border border-accent/60 px-3 py-1 text-sm text-accent">{t.nextHire.role.label}</span>}
        </div>
        <p className="mt-3 text-sm leading-relaxed">{t.nextHire.summary}</p>
      </Section>

      <div className="no-print flex flex-wrap justify-center gap-3 pt-2 text-sm">
        <button onClick={copyLink} className="rounded-lg bg-accent px-4 py-2 font-bold text-bg">{copied ? "복사됨 ✓" : "팀 링크 복사"}</button>
        {shared && (
          <Link href={`/team#team=${profiles.map(encodeProfile).join(",")}`} className="rounded-lg border border-accent/60 px-4 py-2 text-accent">
            멤버 추가·수정해서 다시 분석
          </Link>
        )}
        <button onClick={() => window.print()} className="rounded-lg border border-line px-4 py-2 hover:border-accent/60">인쇄 / PDF 저장</button>
      </div>
      <p className="text-center text-xs leading-relaxed text-muted">
        팀 링크에는 멤버의 닉네임과 파생 지표만 담기고 생년월일시는 들어가지 않습니다.
        <br />
        카카오톡·슬랙에 붙여넣으면 팀 카드 미리보기가 표시됩니다.
      </p>
    </>
  );
}
