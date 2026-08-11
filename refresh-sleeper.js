#!/usr/bin/env node
/*
 * Pull current Sleeper projections + ADP and bake them into index.html.
 *
 *   node refresh-sleeper.js              # current season, writes into the sibling index.html
 *   node refresh-sleeper.js --season 2026
 *   node refresh-sleeper.js --json-only  # just write sleeper-data.json, leave the HTML alone
 *
 * Run this the morning of your draft. Sleeper updates projections and ADP daily through
 * the preseason, and ADP moves a lot in the final week. Commit and push afterwards to
 * update the GitHub Pages copy.
 */
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const argVal = (flag, dflt) => {
  const i = args.indexOf(flag);
  return i > -1 && args[i + 1] ? args[i + 1] : dflt;
};
const jsonOnly = args.includes("--json-only");
const HTML = path.join(__dirname, argVal("--html", "index.html"));
const JSONOUT = path.join(__dirname, "sleeper-data.json");
const KEEP = new Set(["QB", "RB", "WR", "TE"]);
const START = "/*SLEEPER_DATA_START*/";
const END = "/*SLEEPER_DATA_END*/";

async function getJSON(url) {
  const res = await fetch(url, { headers: { "User-Agent": "guillotine-board/1.0" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

(async () => {
  let season = argVal("--season", null);
  if (!season) {
    const state = await getJSON("https://api.sleeper.app/v1/state/nfl");
    season = state.league_season || state.season;
    console.log(`Season: ${season} (${state.season_type}, week ${state.week})`);
  }

  const url =
    `https://api.sleeper.app/projections/nfl/${season}?season_type=regular` +
    `&position[]=QB&position[]=RB&position[]=WR&position[]=TE&order_by=pts_half_ppr`;
  console.log("Fetching projections…");
  const rows = await getJSON(url);
  console.log(`  ${rows.length} records returned`);

  const players = [];
  for (const r of rows) {
    const st = r.stats, pl = r.player;
    if (!st || !pl) continue;
    const pos = pl.position || (pl.fantasy_positions || [])[0];
    if (!KEEP.has(pos)) continue;
    const pts = st.pts_half_ppr;
    if (typeof pts !== "number" || pts <= 0) continue;
    const name = `${pl.first_name || ""} ${pl.last_name || ""}`.trim();
    if (!name) continue;
    const adp = typeof st.adp_half_ppr === "number" && st.adp_half_ppr < 999 ? st.adp_half_ppr : null;
    players.push([
      name,
      pos,
      pl.team || "FA",
      Math.round(pts * 10) / 10,
      adp === null ? null : Math.round(adp * 10) / 10,
      typeof st.gp === "number" ? st.gp : null,
      pl.injury_status || null,
    ]);
  }

  players.sort((a, b) => b[3] - a[3]);

  const counts = players.reduce((m, p) => ((m[p[1]] = (m[p[1]] || 0) + 1), m), {});
  const withAdp = players.filter((p) => p[4] !== null).length;
  const payload = {
    season,
    fetched: new Date().toISOString().slice(0, 10),
    scoring: "half_ppr",
    source: "Sleeper",
    players,
  };

  console.log(
    `  kept ${players.length} — ` +
      Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ") +
      `; ${withAdp} with ADP`
  );
  console.log(`  top: ${players.slice(0, 3).map((p) => `${p[0]} ${p[3]}`).join(", ")}`);

  fs.writeFileSync(JSONOUT, JSON.stringify(payload));
  console.log(`Wrote ${path.basename(JSONOUT)} (${(fs.statSync(JSONOUT).size / 1024).toFixed(0)} KB)`);
  if (jsonOnly) return;

  if (!fs.existsSync(HTML)) {
    console.error(`\n! ${path.basename(HTML)} not found — JSON written, HTML left alone.`);
    process.exit(1);
  }
  const html = fs.readFileSync(HTML, "utf8");
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a === -1 || b === -1) {
    console.error(`\n! Could not find the data markers in ${path.basename(HTML)}.`);
    process.exit(1);
  }
  const next = html.slice(0, a + START.length) + JSON.stringify(payload) + html.slice(b);
  fs.writeFileSync(HTML, next);
  console.log(`Baked into ${path.basename(HTML)} (${(next.length / 1024).toFixed(0)} KB total)`);
  console.log("\nReload the page and hit “Load Sleeper data”. To update the hosted copy:");
  console.log('  git commit -am "Refresh Sleeper data" && git push');
})().catch((e) => {
  console.error("\nFailed:", e.message);
  process.exit(1);
});
