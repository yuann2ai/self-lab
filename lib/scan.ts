// 전체 파이프라인: 입력 → 원국 → 인지 → 교차검증 → 리포트
import { computeChart, type BirthInput, type Chart } from "./saju/pillars";
import { analyzeChart, forecastYears, type HardwareProfile, type YearForecast } from "./saju/analysis";
import { scoreAnswers, type SoftwareProfile, type AxisVector } from "./cognition/scoring";
import { crossValidate, predictAxesFromHardware, type AxisGap } from "./synthesis/crossmap";
import { buildReport, type Report } from "./synthesis/report";
import { encodeProfile, vecToArr } from "./synthesis/sharecode";

export interface LunarBirthDate {
  year: number;
  month: number;
  day: number;
  leap: boolean;
}

export interface ScanInput {
  nickname: string;
  birth: BirthInput; // 항상 양력(변환 후)
  answers: number[];
  /** 음력으로 입력한 경우 원래 입력값 (표시용) */
  lunar?: LunarBirthDate;
}

export interface ScanResult {
  input: ScanInput;
  chart: Chart;
  hw: HardwareProfile;
  sw: SoftwareProfile;
  hwAxes: AxisVector;
  gaps: AxisGap[];
  alignment: number;
  report: Report;
  timeline: YearForecast[];
  shareCode: string;
  createdAt: string;
}

export function runScan(input: ScanInput, now = new Date()): ScanResult {
  const chart = computeChart(input.birth);
  const hw = analyzeChart(chart);
  const sw = scoreAnswers(input.answers);
  const hwAxes = predictAxesFromHardware(hw);
  const { gaps, alignment } = crossValidate(hwAxes, sw.axes);
  const report = buildReport(hw, sw, gaps);
  const timeline = forecastYears(hw, now.getFullYear(), 3);
  const shareCode = encodeProfile({
    v: 1, n: input.nickname.slice(0, 20), ds: hw.dayStem, db: hw.dayBranch, el: hw.elementCounts,
    y: hw.yongshin.element, hw: vecToArr(hwAxes), sw: vecToArr(sw.axes), k: sw.cutoff,
  });
  return { input, chart, hw, sw, hwAxes, gaps, alignment, report, timeline, shareCode, createdAt: now.toISOString() };
}
