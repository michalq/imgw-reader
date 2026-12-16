import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMonthlyPrecipitation, getStation, getYearlyTemperature } from "@/lib/db";
import PrecipitationChart from "./PrecipitationChart";
import TemperatureChart from "./TemperatureChart";

export default function StationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main>
      <Link href="/" className="small">
        ← Wszystkie stacje
      </Link>
      <Suspense fallback={<StationSkeleton />}>
        <Station params={params} />
      </Suspense>
    </main>
  );
}

async function Station({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const station = await getStation(id);
  if (!station) notFound();

  const [temperature, precipitation] = await Promise.all([
    getYearlyTemperature(id),
    getMonthlyPrecipitation(id),
  ]);

  return (
    <>
      <h1>{station.name}</h1>
      <p className="muted">
        Kod {station.id} · pomiary od {station.oldest} do {station.newest}
      </p>
      <TemperatureChart data={temperature} />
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
