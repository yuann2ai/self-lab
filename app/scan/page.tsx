"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { QUESTIONS } from "@/lib/cognition/questions";
import { PLACES } from "@/lib/places";
import { saveScan } from "@/lib/storage";
import type { SolarCorrection, ZiHourMode } from "@/lib/saju/pillars";
import { lunarToSolar, LunarDateError } from "@/lib/saju/lunar";

interface BirthForm {
  nickname: string;
  calendar: "solar" | "lunar";
  date: string; // 양력 YYYY-MM-DD
  lunarYear: string;
  lunarMonth: string;
  lunarDay: string;
  lunarLeap: boolean;
  time: string;
  hourUnknown: boolean;
  gender: "M" | "F";
  placeId: string;
  correction: SolarCorrection;
  ziHourMode: ZiHourMode;
}

const LUNAR_MIN = 1901;
const LUNAR_MAX = 2049; // KASI 만세력으로 검증된 범위

const field = "w-full rounded-lg border border-line bg-panel-2 px-3 py-2.5 outline-none focus:border-accent";

export default function ScanPage() {
  const router = useRouter();
  const [step, setStep] = useState(0); // 0: 하드웨어 입력, 1..12: 문항
  const [form, setForm] = useState<BirthForm>({
    nickname: "", calendar: "solar", date: "", lunarYear: "", lunarMonth: "1", lunarDay: "1", lunarLeap: false, time: "", hourUnknown: false, gender: "M", placeId: "seoul",
    correction: "apparent", ziHourMode: "split",
  });
  const [answers, setAnswers] = useState<number[]>([]);
  const [error, setError] = useState("");

  const set = <K extends keyof BirthForm>(k: K, v: BirthForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  // 음력 입력 → 양력 변환 미리보기
  const lunarResult = useMemo(() => {
    if (form.calendar !== "lunar" || !form.lunarYear) return null;
    const y = Number(form.lunarYear);
    if (!Number.isInteger(y) || y < LUNAR_MIN || y > LUNAR_MAX) return { error: `음력은 ${LUNAR_MIN}~${LUNAR_MAX}년만 지원합니다.` };
    try {
      return { solar: lunarToSolar(y, Number(form.lunarMonth), Number(form.lunarDay), form.lunarLeap) };
    } catch (e) {
      return { error: e instanceof LunarDateError ? e.message : "변환할 수 없는 날짜입니다." };
    }
  }, [form.calendar, form.lunarYear, form.lunarMonth, form.lunarDay, form.lunarLeap]);

  /** 양력 [연, 월, 일] — 음력 입력이면 변환 결과 */
  const solarYmd = (): [number, number, number] | null => {
    if (form.calendar === "lunar") {
      const s = lunarResult && "solar" in lunarResult ? lunarResult.solar : null;
      return s ? [s.year, s.month, s.day] : null;
    }
    return form.date ? (form.date.split("-").map(Number) as [number, number, number]) : null;
  };

  function startQuestions() {
    if (form.calendar === "lunar") {
      if (!form.lunarYear) return setError("음력 생년을 입력해 주세요.");
      if (!lunarResult || "error" in lunarResult) return setError(lunarResult?.error ?? "음력 날짜를 확인해 주세요.");
    } else if (!form.date) return setError("생년월일을 입력해 주세요.");
    if (!form.hourUnknown && !form.time) return setError("출생 시각을 입력하거나 '시간 모름'을 선택해 주세요.");
    const y = solarYmd()![0];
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
    const [year, month, day] = solarYmd()!;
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
      ...(form.calendar === "lunar"
        ? { lunar: { year: Number(form.lunarYear), month: Number(form.lunarMonth), day: Number(form.lunarDay), leap: form.lunarLeap } }
        : {}),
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
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm font-medium">생년월일</span>
                <div className="flex overflow-hidden rounded-md border border-line text-xs">
                  {(["solar", "lunar"] as const).map((c) => (
                    <button key={c} type="button" onClick={() => set("calendar", c)}
                      className={`px-2.5 py-1 ${form.calendar === c ? "bg-accent text-bg font-bold" : "bg-panel-2 text-muted"}`}>
                      {c === "solar" ? "양력" : "음력"}
                    </button>
                  ))}
                </div>
              </div>
              {form.calendar === "solar" ? (
                <input type="date" className={field} min="1900-01-01" max="2100-12-31" value={form.date} onChange={(e) => set("date", e.target.value)} />
              ) : (
                <>
                  <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
                    <input inputMode="numeric" className={field} placeholder="연도" maxLength={4} aria-label="음력 연도"
                      value={form.lunarYear} onChange={(e) => set("lunarYear", e.target.value.replace(/\D/g, ""))} />
                    <select className={field} aria-label="음력 월" value={form.lunarMonth} onChange={(e) => set("lunarMonth", e.target.value)}>
                      {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}
                    </select>
                    <select className={field} aria-label="음력 일" value={form.lunarDay} onChange={(e) => set("lunarDay", e.target.value)}>
                      {Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>{i + 1}일</option>)}
                    </select>
                  </div>
                  <label className="mt-2 flex items-center gap-2 text-sm text-muted">
                    <input type="checkbox" checked={form.lunarLeap} onChange={(e) => set("lunarLeap", e.target.checked)} />
                    윤달
                  </label>
                  {lunarResult && (
                    <p className={`mt-1.5 text-xs ${"error" in lunarResult ? "text-danger" : "text-accent"}`}>
                      {"error" in lunarResult
                        ? lunarResult.error
                        : `→ 양력 ${lunarResult.solar.year}년 ${lunarResult.solar.month}월 ${lunarResult.solar.day}일`}
                    </p>
                  )}
                </>
              )}
            </div>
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
