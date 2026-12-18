"use client";

import { useMemo, type ReactNode } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { linearTrend } from "@/lib/regression";
import ChartTitle, { type ChartAnchor } from "./ChartTitle";
import { fmtTick, niceTicks, signed } from "./format";

type Row = { year: number; value: number; fit?: number; ci?: [number, number] };

export type TrendLineChartProps = {
  /** Section id, so the chart can be linked to. */
  anchor: ChartAnchor;
  title: ReactNode;
  /** Shown under the title; the trend per decade is appended to it. */
  description: string;
  controls?: ReactNode;
  series: { year: number; value: number }[];
  /** Series name for the legend, tooltip and table header. */
  label: string;
  unit: string;
  /** Formats measured values. */
  format: (v: number) => string;
  /** Formats the fitted trend and slope; defaults to `format`. */
  trendFormat?: (v: number) => string;
  emptyText: string;
  height?: number;
};

/** One measured series per year with its linear trend and 95% confidence band. */
export default function TrendLineChart({
  anchor,
  title,
  description,
  controls,
  series,
  label,
  unit,
  format,
  trendFormat = format,
  emptyText,
  height = 340,
}: TrendLineChartProps) {
  const { rows, slope, top, ticks } = useMemo(() => {
    const trend = linearTrend(series.map((d) => ({ x: d.year, y: d.value })));
    const rows: Row[] = series.map((d, i) => {
      const p = trend?.points[i];
      return { ...d, fit: p?.fit, ci: p && [p.lo, p.hi] };
    });
    const ticks = niceTicks(Math.max(0, ...rows.map((r) => Math.max(r.value, r.ci?.[1] ?? 0))));
    return { rows, slope: trend?.slopePerDecade, top: ticks.at(-1)!, ticks };
  }, [series]);

  return (
    <section className="card" id={anchor}>
      <div className="card-head">
        <div>
          <ChartTitle anchor={anchor}>{title}</ChartTitle>
          <div className="muted small">
            {description}
            {slope !== undefined && <> · trend {signed(slope, trendFormat)} {unit} na dekadę</>}
          </div>
        </div>
        {controls && <div className="controls">{controls}</div>}
      </div>

      {rows.length === 0 ? (
        <p className="muted">{emptyText}</p>
      ) : (
        <>
          <div className="legend">
            <span><i className="key-line" style={{ background: "var(--series-1)" }} />{label} [{unit}]</span>
            <span><i className="key-line" style={{ background: "var(--series-2)" }} />Trend (95% CI)</span>
          </div>
          <ResponsiveContainer width="100%" height={height}>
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
                content={<TrendTooltip unit={unit} format={format} trendFormat={trendFormat} label={label} />}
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
                    <th className="num">{label} [{unit}]</th>
                    <th className="num">Trend [{unit}]</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.year}>
                      <td>{r.year}</td>
                      <td className="num">{format(r.value)}</td>
                      <td className="num">{r.fit !== undefined ? trendFormat(r.fit) : "–"}</td>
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

function TrendTooltip({
  active,
  payload,
  unit,
  format,
  trendFormat,
  label,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  unit: string;
  format: (v: number) => string;
  trendFormat: (v: number) => string;
  label: string;
}) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="tooltip">
      <strong>{r.year}</strong>
      <div className="row"><i className="key-line" style={{ background: "var(--series-1)" }} />{label}<b>{format(r.value)} {unit}</b></div>
      {r.fit !== undefined && (
        <div className="row"><i className="key-line" style={{ background: "var(--series-2)" }} />Trend<b>{trendFormat(r.fit)} {unit}</b></div>
      )}
    </div>
  );
}
