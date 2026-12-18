import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMonthlyPrecipitation, getMonthlyTemperature, getStation, getYearlyTemperature } from "@/lib/db";
import FrostDaysChart from "./FrostDaysChart";
import MonthlyDistributionChart from "./MonthlyDistributionChart";
import PrecipitationChart from "./PrecipitationChart";
import TemperatureChart from "./TemperatureChart";
import WarmDaysChart from "./WarmDaysChart";

export default function StationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<StationSkeleton />}>
      <Station params={params} />
    </Suspense>
  );
}

async function Station({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const station = await getStation(id);
  if (!station) notFound();

  const [temperature, monthlyTemperature, precipitation] = await Promise.all([
    getYearlyTemperature(id),
    getMonthlyTemperature(id),
    getMonthlyPrecipitation(id),
  ]);

  return (
    <>
      <h1>{station.name}</h1>
      <p className="muted">
        Kod {station.id} · pomiary od {station.oldest} do {station.newest}
      </p>
      <TemperatureChart data={temperature} />
      <MonthlyDistributionChart data={monthlyTemperature} />
      <WarmDaysChart data={temperature} />
      <FrostDaysChart data={temperature} />
      <PrecipitationChart data={precipitation} />
    </>
  );
}

function StationSkeleton() {
  return (
    <>
      <h1>&nbsp;</h1>
      <p className="muted">Wczytywanie…</p>
      <div className="card skeleton" />
      <div className="card skeleton" />
    </>
  );
}
