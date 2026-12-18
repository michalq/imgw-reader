"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthlyTemperature } from "@/lib/types";
import ChartTitle, { CHART_ANCHORS } from "./ChartTitle";
import { fmt1, fmtTick, MONTHS, niceTicks, signed } from "./format";

// Months with fewer days of data are skipped (e.g. the current, unfinished month).
const MIN_DAYS_IN_MONTH = 28;
const SEQ_STEPS = 13; // --seq-0 … --seq-12 in globals.css

type Extreme = { year: number; value: number };
type Row = {
  month: number;
  mean: number;
  selected?: number;
  warmest: Extreme;
  coldest: Extreme;
  [year: `y${number}`]: number | undefined;
};

const shortMonth = (m: number) => MONTHS[m - 1].slice(0, 3);

export default function MonthlyDistributionChart({ data }: { data: MonthlyTemperature[] }) {
  const { years, defaultYear } = useMemo(() => {
    const complete = data.filter((d) => d.days >= MIN_DAYS_IN_MONTH);
    const years = [...new Set(complete.map((d) => d.year))].sort((a, b) => a - b);
    const monthsPerYear = new Map<number, number>();
    for (const d of complete) monthsPerYear.set(d.year, (monthsPerYear.get(d.year) ?? 0) + 1);
    const fullYears = years.filter((y) => monthsPerYear.get(y) === 12);
    return { years, defaultYear: fullYears.at(-1) ?? years.at(-1) };
  }, [data]);

  const [pickedYear, setPickedYear] = useState<number | undefined>(undefined);
  const selectedYear = pickedYear ?? defaultYear;

  const rows = useMemo(() => {
    const complete = data.filter((d) => d.days >= MIN_DAYS_IN_MONTH);
    return Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      const inMonth = complete.filter((d) => d.month === month);
      const row: Row = {
        month,
        mean: inMonth.reduce((s, d) => s + d.avg, 0) / inMonth.length,
        warmest: { year: 0, value: -Infinity },
        coldest: { year: 0, value: Infinity },
      };
      for (const d of inMonth) {
        row[`y${d.year}`] = d.avg;
        if (d.avg > row.warmest.value) row.warmest = { year: d.year, value: d.avg };
        if (d.avg < row.coldest.value) row.coldest = { year: d.year, value: d.avg };
        if (d.year === selectedYear) row.selected = d.avg;
      }
      return row;
    }).filter((r) => Number.isFinite(r.mean));
  }, [data, selectedYear]);

  const yTicks = useMemo(() => {
    const values = rows.flatMap((r) => [r.warmest.value, r.coldest.value]);
    return niceTicks(Math.max(...values), 6, Math.min(0, ...values));
  }, [rows]);

  // Old → new years run along the sequential ramp, so warming shows as dark lines sitting higher.
  const colorOf = (i: number) =>
    `var(--seq-${years.length <= 1 ? SEQ_STEPS - 1 : Math.round((i / (years.length - 1)) * (SEQ_STEPS - 1))})`;

  if (years.length === 0) {
    return (
      <section className="card" id={CHART_ANCHORS.monthlyDistribution}>
        <ChartTitle anchor={CHART_ANCHORS.monthlyDistribution}>Rozkład miesięczny temperatury</ChartTitle>
        <p className="muted">Brak pełnych miesięcy pomiarowych dla tej stacji.</p>
      </section>
    );
  }

  return (
    <section className="card" id={CHART_ANCHORS.monthlyDistribution}>
      <div className="card-head">
        <div>
          <ChartTitle anchor={CHART_ANCHORS.monthlyDistribution}>Rozkład miesięczny temperatury</ChartTitle>
          <div className="muted small">Średnia temperatura miesięcy, każda linia to jeden rok</div>
        </div>
        <div className="controls">
          <select aria-label="Wyróżniony rok" value={selectedYear} onChange={(e) => setPickedYear(Number(e.target.value))}>
            {[...years].reverse().map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="legend">
        <span>{years[0]} <i className="key-gradient" /> {years.at(-1)}</span>
        <span><i className="key-dash" style={{ borderTopColor: "var(--text-primary)", borderTopWidth: 2 }} />Średnia wieloletnia</span>
        <span><i className="key-line" style={{ background: "var(--series-2)" }} />Rok {selectedYear}</span>
      </div>

      <ResponsiveContainer width="100%" height={420}>
        <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis
            dataKey="month"
            type="number"
            domain={[1, 12]}
            ticks={rows.map((r) => r.month)}
            tickFormatter={shortMonth}
            tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
            stroke="var(--grid)"
          />
          <YAxis
            unit=" °C"
            width={60}
            domain={[yTicks[0], yTicks.at(-1)!]}
            ticks={yTicks}
            tickFormatter={fmtTick}
            tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
            stroke="var(--grid)"
          />
          <Tooltip content={<DistributionTooltip selectedYear={selectedYear} />} cursor={{ stroke: "var(--text-secondary)", strokeWidth: 1 }} />
          {years.map((y, i) => (
            <Line
              key={y}
              dataKey={`y${y}`}
              stroke={colorOf(i)}
              strokeWidth={1}
              strokeOpacity={0.7}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
          ))}
          <Line
            dataKey="mean"
            stroke="var(--text-primary)"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="selected"
            stroke="var(--series-2)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            dot={false}
            activeDot={{ r: 4, fill: "var(--series-2)", stroke: "var(--surface-1)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>

      <details>
        <summary>Pokaż dane w tabeli</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Miesiąc</th>
                <th className="num">Średnia wieloletnia [°C]</th>
                <th className="num">{selectedYear} [°C]</th>
                <th className="num">Najcieplejszy</th>
                <th className="num">Najzimniejszy</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.month}>
                  <td>{MONTHS[r.month - 1]}</td>
                  <td className="num">{fmt1(r.mean)}</td>
                  <td className="num">{r.selected !== undefined ? fmt1(r.selected) : "–"}</td>
                  <td className="num">{fmt1(r.warmest.value)} ({r.warmest.year})</td>
                  <td className="num">{fmt1(r.coldest.value)} ({r.coldest.year})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function DistributionTooltip({
  active,
  payload,
  selectedYear,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  selectedYear?: number;
}) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="tooltip">
      <strong>{MONTHS[r.month - 1]}</strong>
      {r.selected !== undefined && (
        <div className="row">
          <i className="key-line" style={{ background: "var(--series-2)" }} />{selectedYear}
          <b>{fmt1(r.selected)} °C ({signed(r.selected - r.mean, fmt1)})</b>
        </div>
      )}
      <div className="row"><i className="key-dash" style={{ borderTopColor: "var(--text-primary)", borderTopWidth: 2 }} />Średnia wieloletnia<b>{fmt1(r.mean)} °C</b></div>
      <div className="row">Najcieplejszy {r.warmest.year}<b>{fmt1(r.warmest.value)} °C</b></div>
      <div className="row">Najzimniejszy {r.coldest.year}<b>{fmt1(r.coldest.value)} °C</b></div>
    </div>
  );
}
