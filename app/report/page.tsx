"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { runScan, type ScanInput, type ScanResult } from "@/lib/scan";
import { clearPendingPartner, clearScan, usePendingPartner, useStoredScanRaw } from "@/lib/storage";
import { decodeProfile } from "@/lib/synthesis/sharecode";
import { solarToLunar } from "@/lib/saju/lunar";
import { PLACES } from "@/lib/places";
import { AXES, CUTOFF_META } from "@/lib/cognition/questions";
import { BRANCHES_HANJA, ELEMENT_HANJA, ELEMENT_KO, STEMS_HANJA, pillarName } from "@/lib/saju/constants";
import { ELEMENT_FUNCTION } from "@/lib/synthesis/report";
import { ElementBars, ELEMENT_COLOR, GapRows, PillarGrid, Radar, Score, Section } from "@/components/viz";
import { AiComment } from "@/components/ai-comment";

export default function ReportPage() {
  const raw = useStoredScanRaw();
  const result = useMemo<ScanResult | null>(() => {
    if (!raw) return null;
    try {
      const input = JSON.parse(raw) as ScanInput & { createdAt?: string };
      return runScan(input, new Date());
    } catch {
      return null;
    }
  }, [raw]);

  if (raw === undefined) return <div className="p-10 text-center font-mono text-sm text-muted">LOADING…</div>;
  if (!result)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-lg font-bold">아직 스캔 결과가 없습니다.</p>
        <Link href="/scan" className="mt-6 inline-block rounded-lg bg-accent px-6 py-3 font-bold text-bg">스캔 시작하기</Link>
      </div>
    );
  return <Report r={result} />;
}

function Report({ r }: { r: ScanResult }) {
  const { hw, sw, report, chart } = r;
  const currentAge = new Date().getFullYear() - r.input.birth.year;
  const currentDw = [...chart.daewoon.list].reverse().find((d) => d.startAge <= currentAge);

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-10">
      <PendingInvite myCode={r.shareCode} />
      {/* 헤더 */}
      <header className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6 sm:p-9">
        <div className="grid-bg pointer-events-none absolute inset-0" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-accent">SYSTEM SPEC SHEET · {r.input.nickname}</p>
            <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">{report.headline}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{report.subline}</p>
          </div>
          <Score value={r.alignment} label="HW·OS 정합도" />
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* 하드웨어 */}
        <div className="lg:col-span-3">
          <Section kicker="LAYER 1 · HARDWARE" title="원국 스펙">
            <BirthLine input={r.input} />
            <PillarGrid chart={chart} hw={hw} />
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <Stat k="일간 세력" v={`${hw.strength.label} ${Math.round(hw.strength.score * 100)}%`} />
              <Stat k="보완 기운(용신)" v={`${ELEMENT_KO[hw.yongshin.element]} ${ELEMENT_HANJA[hw.yongshin.element]}`} color={ELEMENT_COLOR[hw.yongshin.element]} />
              <Stat k="주요 십성" v={hw.dominantTenGods.join(" · ")} />
              <Stat k="보정 시각" v={`${chart.meta.solarTimeLabel} (${chart.meta.correctionMinutes > 0 ? "+" : ""}${chart.meta.correctionMinutes}분)`} />
            </dl>
            <p className="mt-3 text-xs text-muted">{hw.yongshin.reason}. 간이 억부 판정이며 조후·격국은 반영하지 않았습니다.</p>
            {!hw.hourKnown && <p className="mt-1 text-xs text-warn">출생 시각 미상 — 시주를 제외한 6글자로 계산했습니다.</p>}
          </Section>
        </div>
        <div className="lg:col-span-2">
          <Section kicker="ELEMENT MAP" title="오행 분포">
            <ElementBars counts={hw.elementCounts} highlight={hw.deficientElements} />
            <div className="mt-5 space-y-1.5 text-sm">
              {hw.deficientElements.length === 0 ? (
                <p className="text-muted">다섯 오행이 모두 존재하는 구조입니다.</p>
              ) : (
                hw.deficientElements.map((e) => (
                  <p key={e} className="text-muted">
                    <span style={{ color: ELEMENT_COLOR[e] }}>{ELEMENT_KO[e]}({ELEMENT_HANJA[e]})</span> 미탑재 — {ELEMENT_FUNCTION[e].module}을 외부에서 연결해야 합니다.
                  </p>
                ))
              )}
            </div>
          </Section>
        </div>
      </div>

      {/* 교차검증 */}
      <Section kicker="LAYER 2 · CROSS-VALIDATION" title="기본값 vs 구동값"
        aside={<div className="flex gap-4 text-xs text-muted"><Legend color="var(--accent-2)" dashed label="HW 기본값" /><Legend color="var(--accent)" label="OS 구동값" /></div>}>
        <div className="grid items-center gap-8 md:grid-cols-2">
          <Radar hw={r.hwAxes} sw={sw.axes} axes={AXES} />
          <GapRows gaps={r.gaps} />
        </div>
        <div className="mt-6 rounded-xl border border-line bg-panel-2 p-4 text-sm">
          <p className="font-medium">관계 손절 패턴: <span className="text-accent">{CUTOFF_META[sw.cutoff].label}</span> <span className="text-muted">— {CUTOFF_META[sw.cutoff].desc}</span></p>
          {report.gapNotes.length > 0 && (
            <ul className="mt-3 space-y-2 text-muted">
              {report.gapNotes.map((n) => <li key={n} className="leading-relaxed">▸ {n}</li>)}
            </ul>
          )}
        </div>
      </Section>

      <div className="grid gap-5 md:grid-cols-2">
        <Section kicker="BOTTLENECK" title="에너지 누수 경고">
          <ul className="space-y-3">
            {report.bottlenecks.map((b) => (
              <li key={b.title} className="rounded-lg border border-line bg-panel-2 p-3.5">
                <div className="flex items-center gap-2 font-medium">
                  <span className={`h-2 w-2 rounded-full ${b.severity === "high" ? "bg-danger" : "bg-warn"}`} />
                  {b.title}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{b.detail}</p>
              </li>
            ))}
          </ul>
        </Section>
        <Section kicker="PATCH NOTES" title="커뮤니케이션 패치">
          {report.patches.length === 0 && <p className="text-sm text-muted">특별히 필요한 패치가 없습니다. 현재 소통 프로토콜을 유지하세요.</p>}
          <div className="space-y-4">
            {report.patches.map((p) => (
              <div key={p.title}>
                <p className="font-medium">{p.title}</p>
                <p className="mt-1 text-sm text-muted">{p.why}</p>
                <div className="mt-2 space-y-1 rounded-lg border border-line bg-bg/60 p-3 font-mono text-[13px] leading-relaxed">
                  {p.template.map((t) => <p key={t}>{t}</p>)}
                </div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Section kicker="CAREER" title="커리어 포지셔닝">
          <h3 className="text-sm font-medium text-ok">잘 맞는 국면</h3>
          <ul className="mt-1.5 space-y-1 text-sm text-muted">{report.career.fit.map((f) => <li key={f}>+ {f}</li>)}</ul>
          <h3 className="mt-4 text-sm font-medium text-danger">에너지 소모가 큰 국면</h3>
          <ul className="mt-1.5 space-y-1 text-sm text-muted">{report.career.avoid.map((f) => <li key={f}>− {f}</li>)}</ul>
          <p className="mt-4 rounded-lg bg-panel-2 p-3 text-sm">⚙ {report.career.pairing}</p>
        </Section>
        <Section kicker="EXTERNAL MODULE" title="협업 파트너 스펙">
          <div className="flex flex-wrap gap-2">
            {report.partner.elements.map((e) => (
              <span key={e} className="rounded-full border px-3 py-1 text-sm" style={{ borderColor: ELEMENT_COLOR[e], color: ELEMENT_COLOR[e] }}>
                {ELEMENT_KO[e]} {ELEMENT_HANJA[e]} · {ELEMENT_FUNCTION[e].module}
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm leading-relaxed">{report.partner.summary}</p>
          <h3 className="mt-4 text-sm font-medium text-muted">채워야 할 역할</h3>
          <ul className="mt-1.5 space-y-1 text-sm">{report.partner.roles.map((x) => <li key={x}>▸ {x}</li>)}</ul>
        </Section>
      </div>

      <Section kicker="TIMELINE" title={`${r.timeline[0].year}–${r.timeline[r.timeline.length - 1].year} 액션 트리거`}>
        <div className="grid gap-3 md:grid-cols-3">
          {r.timeline.map((t) => (
            <div key={t.year} className={`rounded-xl border p-4 ${t.favorable ? "border-ok/40" : "border-line"} bg-panel-2`}>
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold">{t.year}</span>
                <span className="text-sm text-muted">{pillarName(t.pillar.stem, t.pillar.branch)} {STEMS_HANJA[t.pillar.stem]}{BRANCHES_HANJA[t.pillar.branch]}</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${t.mode === "OPEN" ? "bg-accent/15 text-accent" : t.mode === "BUILD" ? "bg-accent-2/15 text-accent-2" : "bg-danger/15 text-danger"}`}>
                  {t.mode === "OPEN" ? "PORT OPEN" : t.mode === "BUILD" ? "BUILD" : "REBOOT"}
                </span>
                <span className="font-medium">{t.headline}</span>
              </div>
              <p className="mt-1 text-xs text-muted">{t.stemGod} · {t.branchGod}의 해</p>
              <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-muted">{t.signals.map((s) => <li key={s}>▸ {s}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <p className="text-xs text-muted">대운 ({chart.daewoon.forward ? "순행" : "역행"} · 대운수 약 {Math.round(chart.daewoon.startAge)})</p>
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
            {chart.daewoon.list.map((d) => (
              <div key={d.startAge} className={`min-w-16 shrink-0 rounded-lg border px-2 py-2 text-center ${currentDw === d ? "border-accent bg-accent/10" : "border-line"}`}>
                <div className="text-sm font-bold">{STEMS_HANJA[d.stem]}{BRANCHES_HANJA[d.branch]}</div>
                <div className="font-mono text-[10px] text-muted">{Math.round(d.startAge)}세~</div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <AiComment result={r} />

      <ShareBox code={r.shareCode} />

      <div className="no-print flex flex-wrap justify-center gap-3 pt-4 text-sm">
        <Link href="/scan" className="rounded-lg border border-line px-4 py-2 hover:border-accent/60">다시 스캔</Link>
        <button onClick={() => window.print()} className="rounded-lg border border-line px-4 py-2 hover:border-accent/60">인쇄 / PDF 저장</button>
        <button onClick={() => { if (confirm("이 브라우저에 저장된 출생 정보와 결과를 삭제할까요?")) clearScan(); }} className="rounded-lg border border-line px-4 py-2 text-muted hover:border-danger/60 hover:text-danger">내 데이터 삭제</button>
      </div>
    </div>
  );
}

function PendingInvite({ myCode }: { myCode: string }) {
  const pending = usePendingPartner();
  const partner = pending ? decodeProfile(pending) : null;
  if (!pending || !partner || pending === myCode) return null;
  return (
    <div className="no-print flex flex-col gap-3 rounded-xl border border-accent/50 bg-accent/10 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span><b>{partner.n || "상대"}</b>님의 시너지 초대가 기다리고 있어요.</span>
      <div className="flex gap-2">
        <Link href={`/synergy#code=${pending}`} className="rounded-lg bg-accent px-4 py-2 font-bold text-bg">시너지 결과 보기 →</Link>
        <button onClick={clearPendingPartner} className="rounded-lg border border-line px-3 py-2 text-muted">닫기</button>
      </div>
    </div>
  );
}

function BirthLine({ input }: { input: ScanInput }) {
  const b = input.birth;
  const pad = (n: number) => String(n).padStart(2, "0");
  let lunar = input.lunar;
  if (!lunar) {
    try {
      lunar = solarToLunar(b.year, b.month, b.day);
    } catch {}
  }
  const place = PLACES.find((p) => p.longitude === b.longitude && p.timeZone === b.timeZone)?.name;
  const solar = `양력 ${b.year}.${pad(b.month)}.${pad(b.day)}`;
  const lunarText = lunar ? `음력 ${lunar.year}.${pad(lunar.month)}.${pad(lunar.day)}${lunar.leap ? " (윤달)" : ""}` : null;
  return (
    <p className="mb-4 font-mono text-xs text-muted">
      {input.lunar ? <>{lunarText} 입력 → {solar}</> : <>{solar}{lunarText && ` · ${lunarText}`}</>}
      {" · "}{b.hourUnknown ? "시간 모름" : `${pad(b.hour)}:${pad(b.minute)}`}
      {place && ` · ${place}`}
    </p>
  );
}

function Stat({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <div className="rounded-lg border border-line bg-panel-2 p-2.5">
      <dt className="text-[11px] text-muted">{k}</dt>
      <dd className="mt-0.5 font-medium" style={color ? { color } : undefined}>{v}</dd>
    </div>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-0 w-5 border-t-2" style={{ borderColor: color, borderStyle: dashed ? "dashed" : "solid" }} />
      {label}
    </span>
  );
}

function ShareBox({ code }: { code: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const link = typeof window !== "undefined" ? `${window.location.origin}/s/${code}` : "";
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1800);
    } catch {}
  };
  return (
    <Section kicker="DUAL SCAN" title="시너지 링크 공유">
      <p className="text-sm text-muted">
        이 코드에는 <b className="text-text">생년월일시가 들어가지 않습니다.</b> 일주·오행 개수·인지 점수 같은 파생 지표만 담겨 있어요.
        상대가 링크를 열고 자기 스캔을 마치면 두 사람의 상호보완율이 계산됩니다. 카카오톡·슬랙 등에 붙여넣으면 미리보기 카드가 표시됩니다.
      </p>
      <div className="mt-4 break-all rounded-lg border border-line bg-bg/60 p-3 font-mono text-xs text-muted">{code}</div>
      <div className="no-print mt-3 flex flex-wrap gap-2">
        <button onClick={() => copy(link, "link")} className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-bg">{copied === "link" ? "복사됨 ✓" : "공유 링크 복사"}</button>
        <button onClick={() => copy(code, "code")} className="rounded-lg border border-line px-4 py-2 text-sm">{copied === "code" ? "복사됨 ✓" : "코드만 복사"}</button>
        <Link href="/synergy" className="rounded-lg border border-line px-4 py-2 text-sm">상대 코드 입력하기 →</Link>
        <Link href="/team" className="rounded-lg border border-line px-4 py-2 text-sm">팀 분석하기 →</Link>
      </div>
    </Section>
  );
}
