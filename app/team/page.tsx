"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { runScan, type ScanInput } from "@/lib/scan";
import { useHash, useStoredScanRaw } from "@/lib/storage";
import { decodeProfile } from "@/lib/synthesis/sharecode";
import { analyzeTeam, encodeTeamHash, parseCodes, TEAM_MAX, TEAM_MIN, type TeamResult } from "@/lib/synthesis/team";
import { CUTOFF_META } from "@/lib/cognition/questions";
import { ELEMENT_HANJA, ELEMENT_KO } from "@/lib/saju/constants";
import { ElementBars, ELEMENT_COLOR, Score, Section } from "@/components/viz";
import { PairMatrix, TopologyGraph } from "@/components/team-viz";

export default function TeamPage() {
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
  const fromHash = useMemo(() => (hash?.includes("team=") ? parseCodes(hash).join("\n") : ""), [hash]);

  const [edited, setEdited] = useState<string | null>(null);
  const text = edited ?? (fromHash || myCode);

  const parsed = useMemo(() => {
    const tokens = parseCodes(text);
    const unique = [...new Set(tokens)];
    const valid = unique.map((c) => ({ c, p: decodeProfile(c) })).filter((x) => x.p);
    return { codes: valid.map((x) => x.c), profiles: valid.map((x) => x.p!), invalid: unique.length - valid.length, dup: tokens.length - unique.length };
  }, [text]);

  const result = useMemo<TeamResult | null>(() => {
    if (parsed.profiles.length < TEAM_MIN || parsed.profiles.length > TEAM_MAX) return null;
    return analyzeTeam(parsed.profiles);
  }, [parsed]);

  if (raw === undefined) return <div className="p-10 text-center font-mono text-sm text-muted">LOADING…</div>;
  const n = parsed.profiles.length;

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-10">
      <header>
        <p className="font-mono text-xs tracking-[0.2em] text-accent">TEAM TOPOLOGY · {TEAM_MIN}–{TEAM_MAX} MEMBERS</p>
        <h1 className="mt-2 text-3xl font-black">팀 토폴로지 분석</h1>
        <p className="mt-2 text-sm text-muted">
          팀원들의 공유 코드를 모으면 역할 배치, 관계망, 팀 리스크, 다음 영입 스펙을 계산합니다. 생년월일 없이 파생 지표만 쓰며, 계산은 브라우저 안에서만 이뤄집니다.
        </p>
      </header>

      <section className="rounded-2xl border border-line bg-panel p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold">팀원 공유 코드</span>
          <span className={`font-mono text-xs ${n >= TEAM_MIN && n <= TEAM_MAX ? "text-ok" : "text-warn"}`}>
            {n}명 인식{parsed.invalid ? ` · 무효 ${parsed.invalid}개` : ""}{parsed.dup ? ` · 중복 ${parsed.dup}개 제외` : ""}
          </span>
        </div>
        <textarea rows={5} value={text} onChange={(e) => setEdited(e.target.value)}
          placeholder={"한 줄에 하나씩 코드나 공유 링크를 붙여넣으세요\nSAS1-…\nhttps://…/s/SAS1-…"}
          className="w-full resize-y rounded-lg border border-line bg-panel-2 p-3 font-mono text-xs outline-none focus:border-accent" />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          {myCode && !parsed.codes.includes(myCode) && (
            <button onClick={() => setEdited(`${myCode}\n${text}`.trim())} className="rounded-md border border-line px-2.5 py-1 hover:border-accent/60">+ 내 코드 추가</button>
          )}
          {!myCode && <Link href="/scan" className="text-accent underline">내 스캔을 먼저 하면 자동으로 포함됩니다</Link>}
          <span>팀원은 각자 리포트 하단의 “코드만 복사”로 코드를 보내면 됩니다.</span>
        </div>
      </section>

      {!result ? (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
          {n < TEAM_MIN ? `최소 ${TEAM_MIN}명의 코드가 필요합니다 (현재 ${n}명).` : `최대 ${TEAM_MAX}명까지 분석할 수 있습니다 (현재 ${n}명).`}
        </div>
      ) : (
        <TeamReport t={result} codes={parsed.codes} />
      )}
    </div>
  );
}

function TeamReport({ t, codes }: { t: TeamResult; codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const top = t.dayMasterSpread[0];
  const oneLiner =
    t.risks.length === 0
      ? "역할과 기질이 고르게 분산된 균형형 팀"
      : t.slots.slice(0, 4).some((s) => s.weak)
        ? "핵심 역할에 빈칸이 있는 팀 — 분업 재설계가 우선"
        : t.risks.some((r) => r.includes("과부하"))
          ? "특정 멤버에게 하중이 몰린 단일 장애점 구조"
          : "역할은 갖춰졌고 소통 프로토콜 정비가 남은 팀";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/team#${encodeTeamHash(codes)}`);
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
        <button onClick={() => window.print()} className="rounded-lg border border-line px-4 py-2 hover:border-accent/60">인쇄 / PDF 저장</button>
      </div>
      <p className="text-center text-xs text-muted">팀 링크는 # 뒤에 코드를 담아 서버로 전송되지 않습니다.</p>
    </>
  );
}
