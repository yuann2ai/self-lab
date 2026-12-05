import type { HardwareProfile } from "../saju/analysis";
import { AXES, type Axis } from "../cognition/questions";
import type { AxisVector } from "../cognition/scoring";

const clamp = (x: number) => Math.max(10, Math.min(90, Math.round(x)));

/**
 * 명리 원국 → "기본 설정값" 인지 벡터 (전통 해석 규칙의 휴리스틱 수치화).
 * 인성=흡수·구조화, 식상=표현·산출, 재성/관성=현실 결착·규율, 비겁=자기 추진.
 */
export function predictAxesFromHardware(hw: HardwareProfile): AxisVector {
  const g = hw.groupWeight;
  const e = hw.elementRatio; // 목 화 토 금 수
  return {
    abstraction: clamp(50 + 70 * (g.인성 - 0.2) + 45 * (e[3] + e[4] - 0.4)),
    initiation: clamp(50 + 55 * (g.비겁 + g.식상 - 0.4) + 45 * (e[0] + e[1] - 0.4)),
    finishing: clamp(50 + 55 * (g.재성 + g.관성 - 0.4) + 60 * (e[2] - 0.2)),
    leap: clamp(50 + 55 * (g.인성 - g.식상) + 45 * (e[4] - e[1])),
    social: clamp(50 + 55 * (g.식상 + g.재성 - 0.4) + 60 * (e[1] - 0.2)),
  };
}

export type GapKind = "ALIGNED" | "OVERCLOCK" | "DORMANT";
export interface AxisGap {
  axis: Axis;
  hardware: number;
  software: number;
  gap: number; // software - hardware
  kind: GapKind;
}

export function crossValidate(hwAxes: AxisVector, sw: AxisVector): { gaps: AxisGap[]; alignment: number } {
  const gaps = AXES.map((axis) => {
    const gap = sw[axis] - hwAxes[axis];
    const kind: GapKind = Math.abs(gap) < 18 ? "ALIGNED" : gap > 0 ? "OVERCLOCK" : "DORMANT";
    return { axis, hardware: hwAxes[axis], software: sw[axis], gap, kind };
  });
  const meanAbs = gaps.reduce((a, g) => a + Math.abs(g.gap), 0) / gaps.length;
  return { gaps, alignment: Math.round(100 - meanAbs) };
}
