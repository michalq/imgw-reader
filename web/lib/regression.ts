export type TrendPoint = { x: number; fit: number; lo: number; hi: number };

export type Trend = {
  points: TrendPoint[];
  /** Change of y per 10 units of x (per decade when x is a year). */
  slopePerDecade: number;
};

// Two-sided 97.5% quantile of Student's t, via the Cornish-Fisher expansion.
// Accurate to ~1e-3 for df >= 5, which is plenty for a plotted band.
function tQuantile975(df: number): number {
  const z = 1.959963985;
  const z3 = z ** 3;
  const z5 = z ** 5;
  const z7 = z ** 7;
  return (
    z +
    (z3 + z) / (4 * df) +
    (5 * z5 + 16 * z3 + 3 * z) / (96 * df ** 2) +
    (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df ** 3)
  );
}

/**
 * Ordinary least squares fit with a 95% confidence band for the mean,
 * the analytic equivalent of seaborn's `regplot(ci=95)` / ggplot `geom_smooth(method="lm")`.
 */
export function linearTrend(data: { x: number; y: number }[]): Trend | null {
  const n = data.length;
  if (n < 3) return null;
  const mx = data.reduce((s, d) => s + d.x, 0) / n;
  const my = data.reduce((s, d) => s + d.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const d of data) {
    sxx += (d.x - mx) ** 2;
    sxy += (d.x - mx) * (d.y - my);
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const sse = data.reduce((s, d) => s + (d.y - (intercept + slope * d.x)) ** 2, 0);
  const se = Math.sqrt(sse / (n - 2));
  const t = tQuantile975(n - 2);

  const points = data.map(({ x }) => {
    const fit = intercept + slope * x;
    const half = t * se * Math.sqrt(1 / n + (x - mx) ** 2 / sxx);
    return { x, fit, lo: fit - half, hi: fit + half };
  });
  return { points, slopePerDecade: slope * 10 };
}
