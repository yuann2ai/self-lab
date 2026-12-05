"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { runScan, type ScanInput } from "@/lib/scan";
import { useHash, useStoredScanRaw } from "@/lib/storage";
import { decodeProfile } from "@/lib/synthesis/sharecode";
import { analyzeTeam, parseCodes, TEAM_MAX, TEAM_MIN, type TeamResult } from "@/lib/synthesis/team";
import { TeamReport } from "@/components/team-report";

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
        <TeamReport t={result} profiles={parsed.profiles} />
      )}
    </div>
  );
}
