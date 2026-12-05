// 경량 천문 계산: 태양 시황경(apparent longitude)과 절기 시각.
// Meeus, Astronomical Algorithms 25장 + VSOP87 축약. 절기 시각 오차 ≈ 1분 이내.

const DEG = Math.PI / 180;
const norm360 = (x: number) => ((x % 360) + 360) % 360;
/** -180..180 범위 각도차 */
export const angleDiff = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

export const jdFromUtcMs = (ms: number) => ms / 86400000 + 2440587.5;
export const utcMsFromJd = (jd: number) => (jd - 2440587.5) * 86400000;

/** ΔT (TT-UT, 초) — Espenak & Meeus 다항식 근사 */
export function deltaT(year: number): number {
  const y = year;
  if (y < 1900) {
    const u = (y - 1820) / 100;
    return -20 + 32 * u * u;
  }
  if (y < 1920) {
    const t = y - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
  }
  if (y < 1941) {
    const t = y - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t ** 2 + 0.0020936 * t ** 3;
  }
  if (y < 1961) {
    const t = y - 1950;
    return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547;
  }
  if (y < 1986) {
    const t = y - 1975;
    return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718;
  }
  if (y < 2005) {
    const t = y - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  }
  if (y < 2050) {
    const t = y - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t ** 2;
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u - 0.5628 * (2150 - y);
}

// VSOP87 지구 일심황경 주요항 (Meeus 부록 III 축약) — [A, B, C]
const L0: number[][] = [
  [175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517], [3497, 2.7441, 5753.3849],
  [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715], [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097],
  [1324, 0.7425, 11506.7698], [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
  [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694], [753, 2.533, 5507.553],
  [505, 4.583, 18849.228], [492, 4.205, 775.523], [357, 2.92, 0.067], [317, 5.849, 11790.629],
  [284, 1.899, 796.298], [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
  [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299], [132, 3.411, 2942.463],
  [126, 1.083, 20.775], [115, 0.645, 0.98], [103, 0.636, 4694.003], [102, 0.976, 15720.839],
  [102, 4.267, 7.114], [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69],
  [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15],
];
const L1: number[][] = [
  [628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517], [425, 1.59, 3.523],
  [119, 5.796, 26.298], [109, 2.966, 1577.344], [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15],
  [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42], [45, 0.4, 796.3], [36, 0.47, 775.52],
  [29, 2.65, 7.11], [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.3], [17, 2.99, 6275.96], [16, 0.03, 2544.31],
];
const L2: number[][] = [
  [52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152], [27, 0.05, 3.52], [16, 5.19, 26.3],
  [16, 3.68, 155.42], [10, 0.76, 18849.23], [9, 2.06, 77713.77], [7, 0.83, 775.52], [5, 4.66, 1577.34],
];
const L3: number[][] = [[289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15]];
const L4: number[][] = [[114, 3.142, 0], [8, 4.13, 6283.08]];

const series = (terms: number[][], tau: number) =>
  terms.reduce((acc, [a, b, c]) => acc + a * Math.cos(b + c * tau), 0);

/** JD(UT) → 태양 시황경(도). VSOP87 축약 + 장동 + 광행차. 정확도 ≈ 수 초각(1분 이내) */
export function sunApparentLongitude(jdUT: number): number {
  const year = 2000 + (jdUT - 2451545) / 365.25;
  const jde = jdUT + deltaT(year) / 86400;
  const T = (jde - 2451545) / 36525;
  const tau = T / 10;
  const Lrad =
    (series(L0, tau) + series(L1, tau) * tau + series(L2, tau) * tau ** 2 + series(L3, tau) * tau ** 3 + series(L4, tau) * tau ** 4) /
    1e8;
  let lon = Lrad / DEG + 180; // 지심 태양 기하황경
  lon += -0.09033 / 3600; // FK5 보정
  const omega = (125.04452 - 1934.136261 * T) * DEG;
  const Ls = (280.4665 + 36000.7698 * T) * DEG;
  const Lm = (218.3165 + 481267.8813 * T) * DEG;
  const dPsi = (-17.2 * Math.sin(omega) - 1.32 * Math.sin(2 * Ls) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * omega)) / 3600;
  lon += dPsi - 20.4898 / 3600; // 장동 + 광행차
  return norm360(lon);
}

/** 목표 황경에 태양이 도달하는 JD(UT). jdGuess 부근(±20일)에서 탐색 */
export function findSolarLongitudeJd(target: number, jdGuess: number): number {
  let jd = jdGuess;
  for (let i = 0; i < 12; i++) {
    const diff = angleDiff(target - sunApparentLongitude(jd));
    jd += (diff * 365.2422) / 360;
    if (Math.abs(diff) < 1e-7) break;
  }
  return jd;
}

/** 균시차(분) — NOAA 근사식 */
export function equationOfTimeMinutes(utcMs: number): number {
  const d = new Date(utcMs);
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  const doy = Math.floor((utcMs - start) / 86400000) + 1;
  const hour = d.getUTCHours() + d.getUTCMinutes() / 60;
  const g = ((2 * Math.PI) / 365) * (doy - 1 + (hour - 12) / 24);
  return (
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  );
}
