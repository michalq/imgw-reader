# imgw web

Next.js app that reads the sqlite database produced by `synop_cli import`
and shows the station list plus per-station charts:

- average yearly temperature with the min–max range, linear trend (95% CI) and the warmest year,
- precipitation in a chosen month, year by year, with a linear trend (average daily or monthly total).

## Running

Requires Node 22.5+ (uses the built-in `node:sqlite`, no native modules).

```sh
npm install
npm run dev        # http://localhost:3000
```

By default the app opens `../identifier.sqlite` (the repo root) read-only.
Point it elsewhere with `IMGW_DB_PATH=/path/to/db.sqlite npm run dev`.

Data is read on every request, so re-running `synop_cli import` is picked up without a rebuild.
