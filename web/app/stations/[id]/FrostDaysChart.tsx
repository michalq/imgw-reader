"use client";

import { useMemo } from "react";
import type { YearlyTemperature } from "@/lib/types";
import { fmt0, fmt1 } from "./format";
import { CHART_ANCHORS } from "./ChartTitle";
import TrendLineChart from "./TrendLineChart";

export default function FrostDaysChart({ data }: { data: YearlyTemperature[] }) {
  const series = useMemo(() => data.map((d) => ({ year: d.year, value: d.frostDays })), [data]);
  return (
    <TrendLineChart
      anchor={CHART_ANCHORS.frostDays}
      title="Dni z przymrozkiem"
      description="Liczba dni w roku z temperaturą minimalną poniżej 0 °C"
      series={series}
      label="Dni z Tmin < 0 °C"
      unit="dni"
      format={fmt0}
      trendFormat={fmt1}
      emptyText="Brak pełnych lat pomiarowych dla tej stacji."
    />
  );
}
