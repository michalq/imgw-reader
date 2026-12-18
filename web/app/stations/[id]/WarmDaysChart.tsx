"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { YearlyTemperature } from "@/lib/types";
import { useMemo } from "react";
import ChartTitle, { CHART_ANCHORS } from "./ChartTitle";
import { fmt0, fmtTick, niceTicks } from "./format";

// Ordered thresholds use an ordinal one-hue ramp: the rarer the day, the stronger the blue.
const SERIES = [
  { key: "above10", label: "> 10 °C", color: "var(--ord-1)" },
  { key: "above20", label: "> 20 °C", color: "var(--ord-2)" },
  { key: "above25", label: "> 25 °C", color: "var(--ord-3)" },
] as const;

export default function WarmDaysChart({ data }: { data: YearlyTemperature[] }) {
  const last = data.length - 1;
  const ticks = useMemo(() => niceTicks(Math.max(0, ...data.map((d) => d.above10))), [data]);

  return (
    <section className="card" id={CHART_ANCHORS.warmDays}>
      <div className="card-head">
        <div>
          <ChartTitle anchor={CHART_ANCHORS.warmDays}>Ciepłe dni w roku</ChartTitle>
          <div className="muted small">Liczba dni z temperaturą maksymalną powyżej 10, 20 i 25 °C</div>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="muted">Brak pełnych lat pomiarowych dla tej stacji.</p>
      ) : (
        <>
          <div className="legend">
            {SERIES.map((s) => (
              <span key={s.key}><i className="key-line" style={{ background: s.color }} />Tmax {s.label}</span>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={360}>
            <LineChart data={data} margin={{ top: 8, right: 64, bottom: 4, left: 0 }}>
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
                domain={[0, ticks.at(-1)!]}
                ticks={ticks}
                tickFormatter={fmtTick}
                tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                stroke="var(--grid)"
              />
              <Tooltip content={<WarmDaysTooltip />} cursor={{ stroke: "var(--text-secondary)", strokeWidth: 1 }} />
              {SERIES.map((s) => (
                <Line
                  key={s.key}
                  dataKey={s.key}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  dot={false}
                  activeDot={{ r: 4, fill: s.color, stroke: "var(--surface-1)", strokeWidth: 2 }}
                  isAnimationActive={false}
                  // Direct label at the line end, in text color (never the series color).
                  label={({ x, y, index }: { x?: number | string; y?: number | string; index?: number }) =>
                    index === last ? (
                      <text key={s.key} x={Number(x) + 8} y={Number(y)} dy={4} fill="var(--text-secondary)" fontSize={12}>
                        {s.label}
                      </text>
                    ) : null
                  }
                />
              ))}
            </LineChart>
          </ResponsiveContainer>

          <details>
            <summary>Pokaż dane w tabeli</summary>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Rok</th>
                    {SERIES.map((s) => (
                      <th key={s.key} className="num">Tmax {s.label} [dni]</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => (
                    <tr key={r.year}>
                      <td>{r.year}</td>
                      {SERIES.map((s) => (
                        <td key={s.key} className="num">{fmt0(r[s.key])}</td>
                      ))}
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

function WarmDaysTooltip({ active, payload }: { active?: boolean; payload?: { payload: YearlyTemperature }[] }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="tooltip">
      <strong>{r.year}</strong>
      {SERIES.map((s) => (
        <div key={s.key} className="row">
          <i className="key-line" style={{ background: s.color }} />Tmax {s.label}<b>{fmt0(r[s.key])} dni</b>
        </div>
      ))}
    </div>
  );
}
