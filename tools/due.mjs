// Lists the scholarships to check now, most urgent first.  node tools/due.mjs [YYYY-MM-DD] [how many]
import fs from "fs";
import { when, today } from "../src/logic.js";
const now = process.argv[2] || today(), max = Number(process.argv[3] || 30);
const { scholarships } = JSON.parse(fs.readFileSync(new URL("../public/data/scholarships.json", import.meta.url)));
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const rank = (s) => {
  const w = when(s, now), old = gap(s.checked, now);
  if (w.state === "likely") return [0, "the usual application period: is it open? find this year's dates"];
  if (w.state === "open" && !w.c.closes) return [0, "open, but no closing date saved"];
  if (w.state === "soon" && gap(now, w.c.opens) <= 10) return [1, "opens soon: confirm the date"];
  if (w.state === "next" && gap(now, w.c.opens || w.c.closes) <= 45) return [1, "next round expected soon: look for the announcement"];
  if (w.state === "open" && w.left <= 21 && old > 6) return [2, "closes soon: check for an extension"];
  return [3, `last checked ${old} days ago: check dates and rules`];
};
scholarships.map((s) => ({ s, r: rank(s) })).filter((x) => x.s.checked < now && (x.r[0] < 3 || gap(x.s.checked, now) >= 28))
  .sort((a, b) => a.r[0] - b.r[0] || a.s.checked.localeCompare(b.s.checked)).slice(0, max)
  .forEach(({ s, r }) => console.log([s.id, r[1], s.src, s.url].join(" | ")));
