const nf = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const nf0 = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 });
export const fmt0 = (v: number) => nf0.format(v);
export const fmt1 = (v: number) => nf.format(v);
export const fmt2 = (v: number) => nf2.format(v);
export const signed = (v: number, f: (v: number) => string = fmt2) => (v > 0 ? "+" : v < 0 ? "−" : "") + f(Math.abs(v));

export const MONTHS = [
  "styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec",
  "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień",
];

/**
 * Axis ticks from `min` (default 0) to just above `max`, on a round step (1, 2 or 5 × 10^n) chosen so there are
 * about `target` intervals: 247 → 0, 50, …, 250; 4.98 → 0, 1, …, 5. Pass `min` for axes below zero.
 */
export function niceTicks(max: number, target = 5, min = 0): number[] {
  if (!(max > min)) return [min, min + 1];
  const raw = (max - min) / target;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((s) => s * pow >= raw) ?? 10) * pow;
  const first = Math.floor(min / step + 1e-9);
  const last = Math.ceil(max / step - 1e-9);
  // Round away floating point noise such as 0.30000000000000004.
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

const tickNf = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 });
export const fmtTick = (v: number) => tickNf.format(v);
