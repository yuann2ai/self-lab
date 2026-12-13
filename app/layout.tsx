import type { Metadata } from "next";
import { JetBrains_Mono, Noto_Sans_KR } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import "./globals.css";

const noto = Noto_Sans_KR({ variable: "--font-noto", subsets: ["latin"], weight: ["400", "500", "700", "900"] });
const mono = JetBrains_Mono({ variable: "--font-mono-face", subsets: ["latin"] });

const siteUrl =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description = "타고난 하드웨어(명리 원국)와 지금 구동 중인 OS(인지·행동 패턴)를 교차 검증하는 자기 설계 리포트";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "자아 아키텍처 스캐너",
  description,
  openGraph: { title: "자아 아키텍처 스캐너", description, type: "website", siteName: "자아 아키텍처 스캐너", locale: "ko_KR" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${noto.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="no-print sticky top-0 z-20 border-b border-line/70 bg-bg/80 backdrop-blur">
          <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-mono text-sm font-bold tracking-tight">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-accent shadow-[0_0_12px_var(--accent)]" />
              SELF/ARCH
            </Link>
            <div className="flex items-center gap-1 text-sm text-muted">
              <Link href="/scan" className="rounded-md px-2 py-1.5 hover:bg-panel-2 hover:text-text sm:px-3">스캔</Link>
              <Link href="/report" className="rounded-md px-2 py-1.5 hover:bg-panel-2 hover:text-text sm:px-3">리포트</Link>
              <Link href="/synergy" className="rounded-md px-2 py-1.5 hover:bg-panel-2 hover:text-text sm:px-3">시너지</Link>
              <Link href="/team" className="rounded-md px-2 py-1.5 hover:bg-panel-2 hover:text-text sm:px-3">팀</Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="no-print border-t border-line/70 py-8 text-center text-xs leading-relaxed text-muted">
          명리 해석은 전통 규칙을 수치화한 참고 모델이며 과학적으로 검증된 성격 측정이 아닙니다.
          <br />
          입력한 생년월일시는 이 브라우저에만 저장되며 서버로 전송되지 않습니다.
        </footer>
        {/* ya100 시작 페이지로 돌아가는 링크 (ya100-lab docs/MODULE-GUIDE.md) */}
        <Script src="https://ya100.shop/_shared/home.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
