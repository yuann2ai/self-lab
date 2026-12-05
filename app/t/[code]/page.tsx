import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { decodeTeam } from "@/lib/synthesis/teamcode";
import { analyzeTeam, teamOneLiner, TEAM_MAX, TEAM_MIN } from "@/lib/synthesis/team";
import { SharedTeam } from "./shared-team";

type Props = { params: Promise<{ code: string }> };

function load(code: string) {
  const profiles = decodeTeam(code);
  if (!profiles || profiles.length < TEAM_MIN || profiles.length > TEAM_MAX) return null;
  return { profiles, t: analyzeTeam(profiles) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = load((await params).code);
  if (!data) return { title: "팀 토폴로지 분석 — 자아 아키텍처 스캐너" };
  const names = data.t.members.map((m) => m.name);
  const shown = names.length > 4 ? `${names.slice(0, 4).join("·")} 외 ${names.length - 4}명` : names.join("·");
  const title = `팀 토폴로지 ${data.t.score}점 — ${teamOneLiner(data.t)}`;
  const description = `${shown}의 역할 배치·관계망·팀 리스크·다음 영입 스펙을 확인해 보세요.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", siteName: "자아 아키텍처 스캐너" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false },
  };
}

export default function SharedTeamPage({ params }: Props) {
  // cacheComponents: params 는 요청 시점 데이터이므로 Suspense 안에서 읽는다
  return (
    <Suspense fallback={<div className="p-16 text-center font-mono text-sm text-muted">LOADING…</div>}>
      <TeamFromParams params={params} />
    </Suspense>
  );
}

async function TeamFromParams({ params }: Props) {
  const code = (await params).code;
  if (!load(code)) notFound();
  return <SharedTeam code={code} />;
}
