"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Station } from "@/lib/types";

type SortKey = "name" | "oldest" | "newest" | "months";
type SortDir = "asc" | "desc";

const collator = new Intl.Collator("pl");
const intFormat = new Intl.NumberFormat("pl-PL");

/**
 * Number of calendar months covered by the measurement period, both ends inclusive
 * (1966-01-01 … 2026-11-30 → 731). It is the span only: gaps in the data are not subtracted.
 */
function monthsBetween(oldest: string, newest: string): number {
  const [y1, m1] = oldest.split("-").map(Number);
  const [y2, m2] = newest.split("-").map(Number);
  return (y2 - y1) * 12 + (m2 - m1) + 1;
}

// Dates are ISO "YYYY-MM-DD", so plain string comparison orders them correctly.
const compareBy: Record<SortKey, (a: Station, b: Station) => number> = {
  name: (a, b) => collator.compare(a.name, b.name),
  oldest: (a, b) => a.oldest.localeCompare(b.oldest),
  newest: (a, b) => a.newest.localeCompare(b.newest),
  months: (a, b) => monthsBetween(a.oldest, a.newest) - monthsBetween(b.oldest, b.newest),
};

export default function StationList({ stations }: { stations: Station[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "name", dir: "asc" });

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("pl");
    const filtered = q
      ? stations.filter((s) => s.name.toLocaleLowerCase("pl").includes(q) || s.id.includes(q))
      : stations;
    const sign = sort.dir === "asc" ? 1 : -1;
    // Ties (e.g. many stations starting 1966-01-01) fall back to name order.
    return [...filtered].sort((a, b) => sign * compareBy[sort.key](a, b) || compareBy.name(a, b));
  }, [stations, query, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  const sortableHeader = (key: SortKey, label: string, className?: string) => {
    const active = sort.key === key;
    return (
      <th className={className} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
        <button type="button" className="sort-button" onClick={() => toggleSort(key)}>
          {label}
          <span className={active ? "sort-icon active" : "sort-icon"} aria-hidden="true">
            {active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}
          </span>
        </button>
      </th>
    );
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>
          {visible.length} z {stations.length} stacji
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
            {sortableHeader("name", "Nazwa")}
            <th>Kod</th>
            {sortableHeader("oldest", "Pierwszy pomiar")}
            {sortableHeader("newest", "Ostatni pomiar")}
            {sortableHeader("months", "Okres [mies.]", "num")}
          </tr>
        </thead>
        <tbody>
          {visible.map((s) => (
            <tr key={s.id}>
              <td>
                <Link href={`/stations/${s.id}`}>{s.name}</Link>
              </td>
              <td className="muted">{s.id}</td>
              <td>{s.oldest}</td>
              <td>{s.newest}</td>
              <td className="num">{intFormat.format(monthsBetween(s.oldest, s.newest))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
