"use client";

import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { linearTrend } from "@/lib/regression";
import type { MonthlyPrecipitation } from "@/lib/types";
import { fmt1, fmt2, fmtTick, MONTHS, niceCeil, signed } from "./format";

type Metric = "avgDaily" | "total";
type Row = { year: number; value: number; fit?: number; ci?: [number, number] };

const METRICS: Record<Metric, { label: string; unit: string; format: (v: number) => string }> = {
  avgDaily: { label: "Średni opad dobowy", unit: "mm/dzień", format: fmt2 },
  total: { label: "Suma opadów w miesiącu", unit: "mm", format: fmt1 },
};

// Months with fewer days of data are skipped (e.g. the current, unfinished month).
const MIN_DAYS_IN_MONTH = 28;

export default function PrecipitationChart({ data }: { data: MonthlyPrecipitation[] }) {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [metric, setMetric] = useState<Metric>("avgDaily");
  const m = METRICS[metric];

  const { rows, slope, top, ticks } = useMemo(() => {
    const series = data
      .filter((d) => d.month === month && d.days >= MIN_DAYS_IN_MONTH)
      .map((d) => ({ year: d.year, value: d[metric] }));
    const trend = linearTrend(series.map((d) => ({ x: d.year, y: d.value })));
    const rows: Row[] = series.map((d, i) => {
      const p = trend?.points[i];
      return { ...d, fit: p?.fit, ci: p && [p.lo, p.hi] };
    });
    const top = niceCeil(Math.max(0, ...rows.map((r) => Math.max(r.value, r.ci?.[1] ?? 0))));
    const ticks = Array.from({ length: 5 }, (_, i) => (top * i) / 4);
    return { rows, slope: trend?.slopePerDecade, top, ticks };
  }, [data, month, metric]);

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Opady – {MONTHS[month - 1]}</h2>
          <div className="muted small">
            {m.label} rok po roku z trendem liniowym
            {slope !== undefined && <> · trend {signed(slope, m.format)} {m.unit} na dekadę</>}
          </div>
        </div>
        <div className="controls">
          <select aria-label="Miesiąc" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>{name}</option>
            ))}
          </select>
          <select aria-label="Miara" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
            <option value="avgDaily">Średnia dobowa</option>
            <option value="total">Suma miesięczna</option>
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="muted">Brak pełnych danych dla tego miesiąca.</p>
      ) : (
        <>
          <div className="legend">
            <span><i className="key-line" style={{ background: "var(--series-1)" }} />{m.label} [{m.unit}]</span>
            <span><i className="key-line" style={{ background: "var(--series-2)" }} />Trend (95% CI)</span>
          </div>
          <ResponsiveContainer width="100%" height={340}>
            <ComposedChart data={rows} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis
                dataKey="year"
                type="number"
                domain={["dataMin", "dataMax"]}
                allowDecimals={false}
                tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                stroke="var(--grid)"
              />
              <YAxis
                width={44}
                domain={[0, top]}
                ticks={ticks}
                tickFormatter={fmtTick}
                tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                stroke="var(--grid)"
              />
              <Tooltip
                content={<PrecipitationTooltip unit={m.unit} format={m.format} label={m.label} />}
                cursor={{ stroke: "var(--text-secondary)", strokeWidth: 1 }}
              />
              <Area dataKey="ci" stroke="none" fill="var(--series-2)" fillOpacity={0.2} isAnimationActive={false} activeDot={false} />
              <Line dataKey="fit" stroke="var(--series-2)" strokeWidth={2} dot={false} activeDot={false} isAnimationActive={false} />
              <Line
                dataKey="value"
                stroke="var(--series-1)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                dot={false}
                activeDot={{ r: 4, fill: "var(--series-1)", stroke: "var(--surface-1)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>

          <details>
            <summary>Pokaż dane w tabeli</summary>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Rok</th>
                    <th className="num">{m.label} [{m.unit}]</th>
                    <th className="num">Trend [{m.unit}]</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.year}>
                      <td>{r.year}</td>
                      <td className="num">{m.format(r.value)}</td>
                      <td className="num">{r.fit !== undefined ? m.format(r.fit) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

function PrecipitationTooltip({
  active,
  payload,
  unit,
  format,
  label,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  unit: string;
  format: (v: number) => string;
  label: string;
}) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="tooltip">
      <strong>{r.year}</strong>
      <div className="row"><i className="key-line" style={{ background: "var(--series-1)" }} />{label}<b>{format(r.value)} {unit}</b></div>
      {r.fit !== undefined && (
        <div className="row"><i className="key-line" style={{ background: "var(--series-2)" }} />Trend<b>{format(r.fit)} {unit}</b></div>
      )}
    </div>
  );
}
