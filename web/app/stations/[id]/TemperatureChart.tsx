"use client";

import { useMemo } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { linearTrend } from "@/lib/regression";
import type { YearlyTemperature } from "@/lib/types";
import ChartTitle, { CHART_ANCHORS } from "./ChartTitle";
import { fmt1, fmt2, fmtTick, signed } from "./format";

type Row = YearlyTemperature & { range: [number, number]; fit?: number; ci?: [number, number] };

export default function TemperatureChart({ data }: { data: YearlyTemperature[] }) {
  const { rows, warmest, slope } = useMemo(() => {
    const trend = linearTrend(data.map((d) => ({ x: d.year, y: d.avg })));
    const rows: Row[] = data.map((d, i) => {
      const p = trend?.points[i];
      return { ...d, range: [d.min, d.max], fit: p?.fit, ci: p && [p.lo, p.hi] };
    });
    const warmest = data.reduce<YearlyTemperature | undefined>((w, d) => (!w || d.avg > w.avg ? d : w), undefined);
    return { rows, warmest, slope: trend?.slopePerDecade };
  }, [data]);

  if (data.length === 0) {
    return (
      <section className="card" id={CHART_ANCHORS.temperature}>
        <ChartTitle anchor={CHART_ANCHORS.temperature}>Średnia roczna temperatura</ChartTitle>
        <p className="muted">Brak pełnych lat pomiarowych dla tej stacji.</p>
      </section>
    );
  }

  return (
    <section className="card" id={CHART_ANCHORS.temperature}>
      <div className="card-head">
        <div>
          <ChartTitle anchor={CHART_ANCHORS.temperature}>Średnia roczna temperatura</ChartTitle>
          <div className="muted small">
            Średnia z zakresem min–max i trendem liniowym
            {slope !== undefined && <> · trend {signed(slope)} °C na dekadę</>}
          </div>
        </div>
      </div>

      <div className="legend">
        <span><i className="key-line" style={{ background: "var(--series-1)" }} />Średnia</span>
        <span><i className="key-band" style={{ background: "var(--series-1)", opacity: 0.15 }} />Zakres min–max</span>
        <span><i className="key-line" style={{ background: "var(--series-2)" }} />Trend (95% CI)</span>
        <span><i className="key-dash" />Najcieplejszy rok</span>
      </div>

      <ResponsiveContainer width="100%" height={380}>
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
            unit=" °C"
            width={60}
            tickFormatter={fmtTick}
            tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
            stroke="var(--grid)"
          />
          <Tooltip content={<TemperatureTooltip />} cursor={{ stroke: "var(--text-secondary)", strokeWidth: 1 }} />
          <Area
            dataKey="range"
            stroke="none"
            fill="var(--series-1)"
            fillOpacity={0.15}
            isAnimationActive={false}
            activeDot={false}
          />
          {warmest && (
            <ReferenceLine
              x={warmest.year}
              stroke="var(--text-secondary)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              label={({ viewBox }: { viewBox?: { x?: number; y?: number } }) => {
                // Put the label on whichever side of the line has room, so it is never clipped.
                const x = viewBox?.x ?? 0;
                const anchorEnd = x > 480;
                return (
                  <text
                    x={x + (anchorEnd ? -6 : 6)}
                    y={(viewBox?.y ?? 0) + 14}
                    textAnchor={anchorEnd ? "end" : "start"}
                    fill="var(--text-secondary)"
                    fontSize={12}
                  >
                    {`Najcieplejszy: ${warmest.year} (${fmt1(warmest.avg)} °C)`}
                  </text>
                );
              }}
            />
          )}
          <Area dataKey="ci" stroke="none" fill="var(--series-2)" fillOpacity={0.2} isAnimationActive={false} activeDot={false} />
          <Line
            dataKey="fit"
            stroke="var(--series-2)"
            strokeWidth={2}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="avg"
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
                <th className="num">Średnia [°C]</th>
                <th className="num">Min [°C]</th>
                <th className="num">Max [°C]</th>
                <th className="num">Trend [°C]</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  <td className="num">{fmt2(r.avg)}</td>
                  <td className="num">{fmt1(r.min)}</td>
                  <td className="num">{fmt1(r.max)}</td>
                  <td className="num">{r.fit !== undefined ? fmt2(r.fit) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function TemperatureTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="tooltip">
      <strong>{r.year}</strong>
      <div className="row"><i className="key-line" style={{ background: "var(--series-1)" }} />Średnia<b>{fmt2(r.avg)} °C</b></div>
      <div className="row"><i className="key-band" style={{ background: "var(--series-1)", opacity: 0.15 }} />Min / max<b>{fmt1(r.min)} / {fmt1(r.max)} °C</b></div>
      {r.fit !== undefined && (
        <div className="row"><i className="key-line" style={{ background: "var(--series-2)" }} />Trend<b>{fmt2(r.fit)} °C</b></div>
      )}
    </div>
  );
}
