"use client";

import { useMemo, useState } from "react";
import type { MonthlyPrecipitation } from "@/lib/types";
import { fmt1, fmt2, MONTHS } from "./format";
import { CHART_ANCHORS } from "./ChartTitle";
import TrendLineChart from "./TrendLineChart";

type Metric = "avgDaily" | "total";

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

  const series = useMemo(
    () =>
      data
        .filter((d) => d.month === month && d.days >= MIN_DAYS_IN_MONTH)
        .map((d) => ({ year: d.year, value: d[metric] })),
    [data, month, metric],
  );

  return (
    <TrendLineChart
      anchor={CHART_ANCHORS.precipitation}
      title={<>Opady – {MONTHS[month - 1]}</>}
      description={`${m.label} rok po roku z trendem liniowym`}
      controls={
        <>
          <select aria-label="Miesiąc" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>{name}</option>
            ))}
          </select>
          <select aria-label="Miara" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
            <option value="avgDaily">Średnia dobowa</option>
            <option value="total">Suma miesięczna</option>
          </select>
        </>
      }
      series={series}
      label={m.label}
      unit={m.unit}
      format={m.format}
      emptyText="Brak pełnych danych dla tego miesiąca."
    />
  );
}
