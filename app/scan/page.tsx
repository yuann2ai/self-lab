"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { QUESTIONS } from "@/lib/cognition/questions";
import { PLACES } from "@/lib/places";
import { saveScan } from "@/lib/storage";
import type { SolarCorrection, ZiHourMode } from "@/lib/saju/pillars";

interface BirthForm {
  nickname: string;
  date: string;
  time: string;
  hourUnknown: boolean;
  gender: "M" | "F";
  placeId: string;
  correction: SolarCorrection;
  ziHourMode: ZiHourMode;
}

const field = "w-full rounded-lg border border-line bg-panel-2 px-3 py-2.5 outline-none focus:border-accent";

export default function ScanPage() {
  const router = useRouter();
  const [step, setStep] = useState(0); // 0: 하드웨어 입력, 1..12: 문항
  const [form, setForm] = useState<BirthForm>({
    nickname: "", date: "", time: "", hourUnknown: false, gender: "M", placeId: "seoul",
    correction: "apparent", ziHourMode: "split",
  });
  const [answers, setAnswers] = useState<number[]>([]);
  const [error, setError] = useState("");

  const set = <K extends keyof BirthForm>(k: K, v: BirthForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  function startQuestions() {
    if (!form.date) return setError("생년월일을 입력해 주세요.");
    if (!form.hourUnknown && !form.time) return setError("출생 시각을 입력하거나 '시간 모름'을 선택해 주세요.");
    const y = Number(form.date.slice(0, 4));
    if (y < 1900 || y > 2100) return setError("1900~2100년 사이만 지원합니다.");
    setError("");
    setStep(1);
  }

  function answer(idx: number) {
    const next = [...answers];
    next[step - 1] = idx;
    setAnswers(next);
    if (step < QUESTIONS.length) setStep(step + 1);
    else finish(next);
  }

  function finish(all: number[]) {
    const [year, month, day] = form.date.split("-").map(Number);
    const [hour, minute] = form.hourUnknown ? [12, 0] : form.time.split(":").map(Number);
    const place = PLACES.find((p) => p.id === form.placeId) ?? PLACES[0];
    saveScan({
      nickname: form.nickname.trim() || "나",
      birth: {
        year, month, day, hour, minute,
        timeZone: place.timeZone, longitude: place.longitude, gender: form.gender,
        hourUnknown: form.hourUnknown, correction: form.correction, ziHourMode: form.ziHourMode,
      },
      answers: all,
      createdAt: new Date().toISOString(),
    });
    router.push("/report");
  }

  const progress = (step / (QUESTIONS.length + 1)) * 100;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8">
        <div className="flex justify-between font-mono text-xs text-muted">
          <span>{step === 0 ? "STEP 1 · HARDWARE INPUT" : `STEP 2 · OS DIAGNOSTIC ${step}/${QUESTIONS.length}`}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded bg-line">
          <div className="h-full bg-accent transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {step === 0 ? (
        <section className="space-y-6">
          <div>
            <h1 className="text-2xl font-black">하드웨어 스펙 입력</h1>
            <p className="mt-2 text-sm text-muted">출생 정보는 이 브라우저에만 저장됩니다. 공유 코드에는 생년월일이 들어가지 않습니다.</p>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">닉네임</span>
            <input className={field} maxLength={20} placeholder="리포트와 시너지 카드에 표시될 이름" value={form.nickname} onChange={(e) => set("nickname", e.target.value)} />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">생년월일 (양력)</span>
              <input type="date" className={field} min="1900-01-01" max="2100-12-31" value={form.date} onChange={(e) => set("date", e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">출생 시각</span>
              <input type="time" className={field} disabled={form.hourUnknown} value={form.time} onChange={(e) => set("time", e.target.value)} />
              <span className="mt-2 flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" checked={form.hourUnknown} onChange={(e) => set("hourUnknown", e.target.checked)} />
                시간 모름 (시주 제외, 정밀도 하락)
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-sm font-medium">성별 <span className="text-muted">(대운 방향 계산용)</span></span>
              <div className="grid grid-cols-2 gap-2">
                {(["M", "F"] as const).map((g) => (
                  <button key={g} type="button" onClick={() => set("gender", g)}
                    className={`rounded-lg border px-3 py-2.5 ${form.gender === g ? "border-accent bg-accent/10 text-accent" : "border-line bg-panel-2"}`}>
                    {g === "M" ? "남" : "여"}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">출생지 <span className="text-muted">(경도·시간대 보정)</span></span>
              <select className={field} value={form.placeId} onChange={(e) => set("placeId", e.target.value)}>
                {PLACES.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.longitude > 0 ? "E" : "W"}{Math.abs(p.longitude).toFixed(1)}°)</option>
                ))}
              </select>
            </label>
          </div>

          <details className="rounded-lg border border-line bg-panel p-4 text-sm">
            <summary className="cursor-pointer font-medium">고급 설정 — 시간 보정 방식</summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-muted">태양시 보정</span>
                <select className={field} value={form.correction} onChange={(e) => set("correction", e.target.value as SolarCorrection)}>
                  <option value="apparent">진태양시 (경도 + 균시차)</option>
                  <option value="longitude">평균태양시 (경도만)</option>
                  <option value="none">보정 없음 (표준시 그대로)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-muted">자시(23~01시) 처리</span>
                <select className={field} value={form.ziHourMode} onChange={(e) => set("ziHourMode", e.target.value as ZiHourMode)}>
                  <option value="split">야자시/조자시 구분 (23시대는 당일 일주)</option>
                  <option value="unified">통자시 (23시부터 다음날 일주)</option>
                </select>
              </label>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">서머타임(1948–60, 1987–88)과 1954–61년 UTC+8:30 표준시는 자동 반영됩니다.</p>
          </details>

          {error && <p className="text-sm text-danger">{error}</p>}
          <button onClick={startQuestions} className="w-full rounded-lg bg-accent py-3 font-bold text-bg hover:brightness-110">
            다음: OS 진단 12문항 →
          </button>
        </section>
      ) : (
        <Question key={step} index={step - 1} selected={answers[step - 1]} onAnswer={answer} onBack={() => setStep(step - 1)} />
      )}
    </div>
  );
}

function Question({ index, selected, onAnswer, onBack }: { index: number; selected?: number; onAnswer: (i: number) => void; onBack: () => void }) {
  const q = QUESTIONS[index];
  return (
    <section>
      <p className="font-mono text-xs text-accent">SCENE · {q.scene}</p>
      <h2 className="mt-3 text-2xl font-bold leading-snug">{q.prompt}</h2>
      <p className="mt-2 text-sm text-muted">정답은 없습니다. 실제로 가장 자주 하는 행동을 고르세요.</p>
      <div className="mt-6 space-y-3">
        {q.options.map((o, i) => (
          <button key={i} onClick={() => onAnswer(i)}
            className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition hover:border-accent/70 hover:bg-panel-2 ${selected === i ? "border-accent bg-accent/10" : "border-line bg-panel"}`}>
            <span className="mt-0.5 font-mono text-xs text-muted">{String.fromCharCode(65 + i)}</span>
            <span>{o.text}</span>
          </button>
        ))}
      </div>
      <button onClick={onBack} className="mt-6 text-sm text-muted hover:text-text">← 이전</button>
    </section>
  );
}
