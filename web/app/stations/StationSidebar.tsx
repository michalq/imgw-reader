"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type Item = { id: string; name: string };

const collator = new Intl.Collator("pl");

export default function StationSidebar({ stations }: { stations: Item[] }) {
  const { id: activeId } = useParams<{ id?: string }>();
  const [query, setQuery] = useState("");
  const activeRef = useRef<HTMLAnchorElement>(null);

  // SQLite orders names by bytes (Ł after Z); sort with Polish collation instead.
  const sorted = useMemo(() => [...stations].sort((a, b) => collator.compare(a.name, b.name)), [stations]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("pl");
    return q ? sorted.filter((s) => s.name.toLocaleLowerCase("pl").includes(q)) : sorted;
  }, [sorted, query]);

  // Keep the selected station in view, e.g. when opening a link to a station far down the list.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  return (
    <nav aria-label="Stacje">
      <input
        type="search"
        className="sidebar-search"
        placeholder="Filtruj…"
        aria-label="Filtruj stacje"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="sidebar-list">
        {visible.map((s) => {
          const active = s.id === activeId;
          return (
            <li key={s.id}>
              <Link
                href={`/stations/${s.id}`}
                ref={active ? activeRef : undefined}
                className={active ? "active" : undefined}
                aria-current={active ? "page" : undefined}
              >
                {s.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
