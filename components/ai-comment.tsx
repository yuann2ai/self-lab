"use client";

import { useEffect, useState } from "react";
import type { ScanResult } from "@/lib/scan";
import { AXIS_META, CUTOFF_META } from "@/lib/cognition/questions";
import { ELEMENT_KO } from "@/lib/saju/constants";
import { Section } from "./viz";

/** 서버에 LLM 게이트웨이가 설정된 경우에만 노출. 생년월일시는 보내지 않고 파생 요약만 전송한다. */
export function AiComment({ result }: { result: ScanResult }) {
  const [enabled, setEnabled] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    let alive = true;
    fetch("/api/narrate").then((r) => r.json()).then((d) => alive && setEnabled(!!d.enabled)).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!enabled) return null;

  async function generate() {
    setState("loading");
    const r = result;
    const summary = {
      headline: r.report.headline,
      elements: r.hw.elementCounts.map((c, i) => `${ELEMENT_KO[i]}${c}`).join(" "),
      strength: r.hw.strength.label,
      yongshin: ELEMENT_KO[r.hw.yongshin.element],
      axes: r.gaps.map((g) => `${AXIS_META[g.axis].label}: 기본값 ${g.hardware}, 구동값 ${g.software}`),
      cutoff: CUTOFF_META[r.sw.cutoff].label,
      bottlenecks: r.report.bottlenecks.map((b) => b.title),
      timeline: r.timeline.map((t) => `${t.year} ${t.headline}`),
    };
    try {
      const res = await fetch("/api/narrate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(summary) });
      if (!res.ok) throw new Error();
      const d = await res.json();
      setText(d.text);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <Section kicker="LAYER 3 · AI COACH" title="코치 코멘트">
      {text ? (
        <div className="whitespace-pre-wrap text-sm leading-relaxed">{text}</div>
      ) : (
        <button onClick={generate} disabled={state === "loading"} className="rounded-lg border border-accent/60 px-4 py-2 text-sm text-accent disabled:opacity-50">
          {state === "loading" ? "생성 중…" : state === "error" ? "실패 — 다시 시도" : "리포트 기반 코멘트 생성"}
        </button>
      )}
      <p className="mt-3 text-xs text-muted">생년월일시는 전송되지 않고, 위 리포트의 요약 지표만 AI에 전달됩니다.</p>
    </Section>
  );
}
