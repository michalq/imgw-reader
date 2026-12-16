import { Suspense } from "react";
import { getStations } from "@/lib/db";
import StationList from "./StationList";

export default function Home() {
  return (
    <main>
      <h1>Stacje synoptyczne</h1>
      <p className="muted">Dane dobowe IMGW. Wybierz stację, żeby zobaczyć wykresy.</p>
      <Suspense fallback={<div className="card skeleton" />}>
        <Stations />
      </Suspense>
    </main>
  );
}

async function Stations() {
  const stations = await getStations();
  return <StationList stations={stations} />;
}
