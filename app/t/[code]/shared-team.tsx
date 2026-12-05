"use client";

import { useMemo } from "react";
import { decodeTeam } from "@/lib/synthesis/teamcode";
import { analyzeTeam } from "@/lib/synthesis/team";
import { TeamReport } from "@/components/team-report";

/** 서버는 코드 검증·메타데이터만, 리포트는 클라이언트에서 다시 계산(Map 등 직렬화 불가 값 포함) */
export function SharedTeam({ code }: { code: string }) {
  const profiles = useMemo(() => decodeTeam(code)!, [code]);
  const t = useMemo(() => analyzeTeam(profiles), [profiles]);
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-10">
      <header>
        <p className="font-mono text-xs tracking-[0.2em] text-accent">SHARED TEAM TOPOLOGY · {t.members.length} MEMBERS</p>
        <h1 className="mt-2 text-3xl font-black">팀 토폴로지 분석</h1>
        <p className="mt-2 text-sm text-muted">{t.members.map((m) => m.name).join(" · ")}</p>
      </header>
      <TeamReport t={t} profiles={profiles} shared />
    </div>
  );
}
