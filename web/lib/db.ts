import "server-only";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { connection } from "next/server";
import type { MonthlyPrecipitation, MonthlyTemperature, Station, YearlyTemperature } from "./types";

export type { MonthlyPrecipitation, MonthlyTemperature, Station, YearlyTemperature };

// Path to the sqlite file produced by `synop_cli import`.
// Defaults to the repo-level identifier.sqlite (one directory above web/).
const DB_PATH = process.env.IMGW_DB_PATH ?? path.resolve(process.cwd(), "..", "identifier.sqlite");

let db: DatabaseSync | undefined;

// node:sqlite returns rows with a null prototype, which React refuses to pass
// to Client Components; copy them into plain objects.
const plain = <T>(rows: unknown[]): T[] => rows.map((r) => ({ ...(r as object) }) as T);

function getDb(): DatabaseSync {
  db ??= new DatabaseSync(DB_PATH, { readOnly: true });
  return db;
}

// Go stores dates as "1966-01-01 00:00:00 +0000 UTC"; keep only the date part.
const dateOnly = (s: string) => s.slice(0, 10);

export async function getStations(): Promise<Station[]> {
  await connection();
  const rows = getDb()
    .prepare("SELECT id, name, oldestMeasure, newestMeasure FROM stations ORDER BY name")
    .all() as { id: string; name: string; oldestMeasure: string; newestMeasure: string }[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    oldest: dateOnly(r.oldestMeasure),
    newest: dateOnly(r.newestMeasure),
  }));
}

export async function getStation(id: string): Promise<Station | undefined> {
  await connection();
  const r = getDb()
    .prepare("SELECT id, name, oldestMeasure, newestMeasure FROM stations WHERE id = ?")
    .get(id) as { id: string; name: string; oldestMeasure: string; newestMeasure: string } | undefined;
  return r && { id: r.id, name: r.name, oldest: dateOnly(r.oldestMeasure), newest: dateOnly(r.newestMeasure) };
}

// Minimum days with t, tmin and tmax measured (unmeasured values are NULL) for a year to count. Drops incomplete first/current years,
// which would otherwise skew the average (pyplots hard-codes `y != 2026` instead).
const MIN_DAYS_IN_YEAR = 360;

export async function getYearlyTemperature(stationId: string): Promise<YearlyTemperature[]> {
  await connection();
  return plain<YearlyTemperature>(getDb()
    .prepare(
      `SELECT y AS year, AVG(t) AS avg, MIN(tmin) AS min, MAX(tmax) AS max,
              SUM(tmax > 10) AS above10, SUM(tmax > 20) AS above20, SUM(tmax > 25) AS above25,
              SUM(tmin < 0) AS frostDays
       FROM measurements
       WHERE stationId = ?
       GROUP BY y
       HAVING COUNT(t) >= ? AND COUNT(tmin) >= ? AND COUNT(tmax) >= ?
       ORDER BY y`,
    )
    .all(stationId, MIN_DAYS_IN_YEAR, MIN_DAYS_IN_YEAR, MIN_DAYS_IN_YEAR));
}

export async function getMonthlyPrecipitation(stationId: string): Promise<MonthlyPrecipitation[]> {
  await connection();
  return plain<MonthlyPrecipitation>(getDb()
    .prepare(
      `SELECT y AS year, m AS month, AVG(precipitation_mm) AS avgDaily, SUM(precipitation_mm) AS total, COUNT(*) AS days
       FROM measurements
       WHERE stationId = ?
       GROUP BY y, m
       ORDER BY y, m`,
    )
    .all(stationId));
}

export async function getMonthlyTemperature(stationId: string): Promise<MonthlyTemperature[]> {
  await connection();
  return plain<MonthlyTemperature>(getDb()
    .prepare(
      `SELECT y AS year, m AS month, AVG(t) AS avg, COUNT(t) AS days
       FROM measurements
       WHERE stationId = ?
       GROUP BY y, m
       HAVING COUNT(t) > 0
       ORDER BY y, m`,
    )
    .all(stationId));
}
