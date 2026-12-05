import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { decodeProfile, arrToVec } from "@/lib/synthesis/sharecode";
import { archetypeHeadline } from "@/lib/synthesis/report";
import { InviteCard } from "./invite-card";

type Props = { params: Promise<{ code: string }> };

function load(code: string) {
  const raw = decodeURIComponent(code);
  const p = decodeProfile(raw);
  return p ? { p, raw, headline: archetypeHeadline(p.el, arrToVec(p.sw)) } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = load((await params).code);
  if (!data) return { title: "자아 아키텍처 스캐너" };
  const name = data.p.n || "익명";
  const title = `${name}님과 나의 시너지는 몇 점일까?`;
  const description = `${name}님의 시스템은 「${data.headline}」. 5분 스캔으로 두 사람의 상호보완율과 역할 분담을 확인해 보세요.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", siteName: "자아 아키텍처 스캐너" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false }, // 개인 초대 링크는 검색 노출 제외
  };
}

export default function InvitePage({ params }: Props) {
  // cacheComponents: params 는 요청 시점 데이터이므로 Suspense 안에서 읽는다
  return (
    <Suspense fallback={<div className="p-16 text-center font-mono text-sm text-muted">LOADING…</div>}>
      <Invite params={params} />
    </Suspense>
  );
}

async function Invite({ params }: Props) {
  const data = load((await params).code);
  if (!data) notFound();
  return <InviteCard code={data.raw} name={data.p.n || "익명"} headline={data.headline} ds={data.p.ds} db={data.p.db} el={data.p.el} />;
}
