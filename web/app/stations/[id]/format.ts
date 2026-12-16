const nf = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmt1 = (v: number) => nf.format(v);
export const fmt2 = (v: number) => nf2.format(v);
export const signed = (v: number, f: (v: number) => string = fmt2) => (v > 0 ? "+" : v < 0 ? "−" : "") + f(Math.abs(v));

export const MONTHS = [
  "styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec",
  "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień",
];

/** Rounds an axis maximum up to a clean value (1, 2, 4, 5, 8 × 10^n — each splits into 4 clean ticks), so ticks land on round numbers. */
export function niceCeil(max: number): number {
  if (!(max > 0)) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 4, 5, 8, 10].find((s) => s * pow >= max) ?? 10;
  return step * pow;
}

const tickNf = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 });
export const fmtTick = (v: number) => tickNf.format(v);
