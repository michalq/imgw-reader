"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Station } from "@/lib/types";

export default function StationList({ stations }: { stations: Station[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("pl");
    return q ? stations.filter((s) => s.name.toLocaleLowerCase("pl").includes(q) || s.id.includes(q)) : stations;
  }, [stations, query]);

  return (
    <div className="card">
      <div className="card-head">
        <h2>
          {filtered.length} z {stations.length} stacji
        </h2>
        <input
          type="search"
          placeholder="Szukaj stacji…"
          aria-label="Szukaj stacji"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <table>
        <thead>
          <tr>
            <th>Nazwa</th>
            <th>Kod</th>
            <th>Pierwszy pomiar</th>
            <th>Ostatni pomiar</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((s) => (
            <tr key={s.id}>
              <td>
                <Link href={`/stations/${s.id}`}>{s.name}</Link>
              </td>
              <td className="muted">{s.id}</td>
              <td>{s.oldest}</td>
              <td>{s.newest}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
