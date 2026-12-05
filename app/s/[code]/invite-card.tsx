"use client";

import Link from "next/link";
import { useEffect } from "react";
import { savePendingPartner, useStoredScanRaw } from "@/lib/storage";
import { BRANCHES_HANJA, BRANCH_ELEMENT, STEMS_HANJA, STEM_ELEMENT } from "@/lib/saju/constants";
import { ElementBars, ELEMENT_COLOR } from "@/components/viz";

export function InviteCard({ code, name, headline, ds, db, el }: { code: string; name: string; headline: string; ds: number; db: number; el: number[] }) {
  const mine = useStoredScanRaw();
  useEffect(() => savePendingPartner(code), [code]);

  const tile = (ch: string, e: number) => (
    <div className="flex h-20 w-20 items-center justify-center rounded-xl border-2 text-5xl font-black"
      style={{ borderColor: ELEMENT_COLOR[e], color: ELEMENT_COLOR[e], background: `color-mix(in srgb, ${ELEMENT_COLOR[e]} 12%, transparent)` }}>
      {ch}
    </div>
  );

  return (
    <div className="relative overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-2xl px-4 py-16">
        <p className="font-mono text-xs tracking-[0.2em] text-accent">SYNERGY INVITE</p>
        <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
          <span className="text-accent">{name}</span>님이
          <br />나와의 시너지를 묻고 있어요
        </h1>

        <div className="mt-8 rounded-2xl border border-line bg-panel/90 p-6">
          <p className="text-xs text-muted">{name}님의 시스템</p>
          <p className="mt-1 text-xl font-bold text-accent-2">{headline}</p>
          <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex gap-2">{tile(STEMS_HANJA[ds], STEM_ELEMENT[ds])}{tile(BRANCHES_HANJA[db], BRANCH_ELEMENT[db])}</div>
            <div className="flex-1"><ElementBars counts={el} /></div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {mine ? (
            <Link href={`/synergy#code=${code}`} className="rounded-lg bg-accent px-6 py-3 text-center font-bold text-bg hover:brightness-110">
              내 결과로 바로 시너지 보기 →
            </Link>
          ) : (
            <Link href="/scan" className="rounded-lg bg-accent px-6 py-3 text-center font-bold text-bg hover:brightness-110">
              5분 스캔하고 시너지 보기 →
            </Link>
          )}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          이 링크에는 {name}님의 생년월일시가 들어 있지 않습니다. 일주·오행 개수·인지 점수 같은 파생 지표만 담겨 있어요.
          {!mine && " 스캔을 마치면 이 초대가 자동으로 연결됩니다."}
        </p>
      </div>
    </div>
  );
}
