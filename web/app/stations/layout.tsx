import Link from "next/link";
import { Suspense } from "react";
import { getStations } from "@/lib/db";
import StationSidebar from "./StationSidebar";

export default function StationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="station-layout">
      <aside className="sidebar">
        <Link href="/" className="small sidebar-back">
          ← Wszystkie stacje
        </Link>
        <Suspense fallback={<p className="muted small">Wczytywanie…</p>}>
          <Sidebar />
        </Suspense>
      </aside>
      <main className="station-main">{children}</main>
    </div>
  );
}

async function Sidebar() {
  const stations = await getStations();
  return <StationSidebar stations={stations.map(({ id, name }) => ({ id, name }))} />;
}
