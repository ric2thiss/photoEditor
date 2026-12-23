export const identity = [0, 64, 128, 192, 255];
// Cubic interpolation with zero slope at local peaks. The graph and photo
// share the same lookup table so both show the same tonal response.
export function curveTable(points = identity) {
  if (
    !Array.isArray(points) ||
    points.length !== 5 ||
    !points.every(Number.isFinite)
  )
    points = identity;
  const slope = points.map((v, i) => {
    if (!i) return points[1] - v;
    if (i === 4) return v - points[3];
    const a = v - points[i - 1],
      b = points[i + 1] - v;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return Uint8ClampedArray.from({ length: 256 }, (_, x) => {
    const i = Math.min(3, x >> 6),
      t = (x - identity[i]) / (identity[i + 1] - identity[i]);
    return (
      points[i] +
      (points[i + 1] - points[i]) * t * t * (3 - 2 * t) +
      t * (1 - t) * ((1 - t) * slope[i] - t * slope[i + 1])
    );
  });
}
export function toneTables({ curves, black = 0, white = 255, gamma = 100 }) {
  if (!curves && !black && white === 255 && gamma === 100) return null;
  const master = curveTable(curves?.RGB);
  const base = Uint8ClampedArray.from(master, (_, x) => {
    const f = Math.min(
      1,
      Math.max(0, (x - black) / Math.max(1, white - black)),
    );
    return master[Math.round(255 * f ** (100 / Math.max(1, gamma)))];
  });
  return ["Red", "Green", "Blue"].map((channel) => {
    const table = curveTable(curves?.[channel]);
    return Uint8ClampedArray.from(base, (x) => table[x]);
  });
}
