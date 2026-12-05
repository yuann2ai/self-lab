import { AXES, QUESTIONS, type Axis, type Cutoff } from "./questions";

export type AxisVector = Record<Axis, number>;
export interface SoftwareProfile {
  axes: AxisVector; // 0..100
  cutoff: Cutoff;
}

/** answers[i] = QUESTIONS[i] 에서 고른 보기 인덱스 */
export function scoreAnswers(answers: number[]): SoftwareProfile {
  const axes = {} as AxisVector;
  for (const axis of AXES) {
    let raw = 0, min = 0, max = 0;
    QUESTIONS.forEach((q, i) => {
      const vals = q.options.map((o) => o.w?.[axis] ?? 0);
      min += Math.min(...vals);
      max += Math.max(...vals);
      raw += q.options[answers[i]]?.w?.[axis] ?? 0;
    });
    axes[axis] = max === min ? 50 : Math.round(((raw - min) / (max - min)) * 100);
  }
  const tally: Record<Cutoff, number> = { SILENT_DISCONNECT: 0, DIRECT_CONFRONT: 0, NEGOTIATE: 0, ENDURE: 0 };
  QUESTIONS.forEach((q, i) => {
    const c = q.options[answers[i]]?.cutoff;
    if (c) tally[c] += q.id === "q11" ? 2 : 1;
  });
  const cutoff = (Object.entries(tally) as [Cutoff, number][]).sort((a, b) => b[1] - a[1])[0][0];
  return { axes, cutoff };
}
