import Link from "next/link";

const LAYERS = [
  { tag: "HW", title: "하드웨어 스펙", body: "생년월일시 → 진태양시 보정 만세력 → 사주 원국·오행·십성. 타고난 기본 설정값을 읽습니다." },
  { tag: "OS", title: "구동 중인 OS", body: "12개 실무 시나리오로 추상화·착수·마감·소통 비약·대외 에너지와 관계 단절 패턴을 측정합니다." },
  { tag: "Δ", title: "교차 검증", body: "기본값과 구동값의 차이를 축별로 비교합니다. 정합·오버클럭·미사용 리소스가 리포트의 핵심입니다." },
];

const OUTPUTS = [
  ["한 줄 아키텍처 정의", "\"딥 스캔 엔진의 압축 전송형 설계자\""],
  ["에너지 누수 경고", "80% 이후 흥미 급락, I/O 압축 과다, 무음 단절 리스크"],
  ["커뮤니케이션 패치", "바로 쓸 수 있는 3줄 대화 템플릿"],
  ["협업 파트너 스펙", "내게 없는 오행·역할을 가진 외부 모듈"],
  ["3년 타임라인", "세운 기반: 포트를 열 해와 내실을 다질 해"],
  ["2인 시너지", "공유 코드로 상호보완율과 역할 분담 계산"],
  ["팀 토폴로지", "3~10명의 역할 배치·관계망·리스크·다음 영입 스펙"],
  ["정밀 만세력", "양력·음력 입력, 진태양시·서머타임 자동 보정"],
];

export default function Home() {
  return (
    <div className="relative overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <section className="relative mx-auto max-w-5xl px-4 pb-16 pt-20 sm:pt-28">
        <p className="font-mono text-xs tracking-[0.2em] text-accent">SELF-ARCHITECTURE SCANNER · v0.1</p>
        <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-6xl">
          타고난 하드웨어와
          <br />
          <span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">지금의 OS</span>는 같은가?
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          명리 원국이 말하는 기본 설정값과, 시나리오 진단으로 측정한 지금의 사고·소통 패턴을 나란히 놓고 차이를 봅니다.
          그 차이에서 번아웃 원인, 소통 패치, 함께 일할 파트너 스펙까지 도출합니다.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/scan" className="rounded-lg bg-accent px-6 py-3 font-bold text-bg transition hover:brightness-110">
            5분 스캔 시작 →
          </Link>
          <Link href="/synergy" className="rounded-lg border border-line bg-panel px-6 py-3 font-medium hover:border-accent/60">
            공유 코드로 시너지 보기
          </Link>
        </div>
      </section>

      <section className="relative mx-auto grid max-w-5xl gap-4 px-4 sm:grid-cols-3">
        {LAYERS.map((l) => (
          <div key={l.tag} className="rounded-xl border border-line bg-panel/80 p-5">
            <span className="font-mono text-xs text-accent">[{l.tag}]</span>
            <h3 className="mt-2 font-bold">{l.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{l.body}</p>
          </div>
        ))}
      </section>

      <section className="relative mx-auto max-w-5xl px-4 py-16">
        <h2 className="font-mono text-xs tracking-[0.2em] text-muted">OUTPUT</h2>
        <div className="mt-4 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
          {OUTPUTS.map(([t, d]) => (
            <div key={t} className="bg-panel p-5">
              <div className="font-bold">{t}</div>
              <div className="mt-1 text-sm text-muted">{d}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
