// Free daily check, run by GitHub Actions. No AI and no account. Reads each official page and looks for the dates of the next round.
//   node tools/check.mjs list.json state.json report.md [folder of saved pages, for tests] [today]
// It saves a new round only when one clear date fits the time of year the scholarship normally opens. Everything else goes in the report for a person.
import fs from "fs";
import { pathToFileURL } from "url";
import { guess, when, today } from "../src/logic.js";
const MON = "january february march april may june july august september october november december".split(" ");
const M = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const pad = (n) => String(n).padStart(2, "0"), days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const ymd = (y, m, d) => { const s = `${y}-${pad(m)}-${pad(d)}`, t = new Date(s + "T00:00:00Z"); return Number.isNaN(+t) || t.toISOString().slice(0, 10) !== s ? null : s; };
const mon = (x) => MON.findIndex((m) => m.startsWith(x.toLowerCase().slice(0, 3))) + 1;
export const textOf = (html) => html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<\/?(p|div|li|tr|h\d|section|article|table|ul|ol|br|dd|dt|td|th)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;|&#160;/gi, " ").replace(/&(ndash|mdash|#8211|#8212);/gi, "–").replace(/&amp;/gi, "&").replace(/&#?\w+;/g, " ").replace(/[^\S\n]+/g, " ").replace(/\s*\n\s*/g, "\n");
// Finds every date in a piece of text, in order. A date with no year takes the year of the next date.
export function datesIn(t) {
  const out = [], add = (re, f) => { for (const m of t.matchAll(re)) { const v = f(m); if (v && !out.some((o) => m.index < o.end && m.index + m[0].length > o.at)) out.push({ at: m.index, end: m.index + m[0].length, ...v }); } };
  add(/\b(20[2-4]\d)-(\d\d)-(\d\d)\b/g, (m) => ({ y: +m[1], m: +m[2], d: +m[3] })); add(/\b(20[2-4]\d)[./] ?(\d{1,2})[./] ?(\d{1,2})\b/g, (m) => ({ y: +m[1], m: +m[2], d: +m[3] }));
  add(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)?[ -]${M},?[ -](20[2-4]\\d)\\b`, "gi"), (m) => ({ d: +m[1], m: mon(m[2]), y: +m[3] })); add(new RegExp(`\\b${M} (\\d{1,2})(?:st|nd|rd|th)?,? (20[2-4]\\d)\\b`, "gi"), (m) => ({ m: mon(m[1]), d: +m[2], y: +m[3] }));
  add(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${M}(?=\\W)`, "gi"), (m) => ({ d: +m[1], m: mon(m[2]) })); add(new RegExp(`\\b${M} (\\d{1,2})(?:st|nd|rd|th)?\\b(?! ?\\d|,? 20)`, "gi"), (m) => ({ m: mon(m[1]), d: +m[2] }));
  out.sort((a, b) => a.at - b.at);
  for (let i = out.length - 2; i >= 0; i--) { const o = out[i], n = out[i + 1]; if (!o.y && n.y && n.at - o.end < 40) o.y = o.m > n.m ? n.y - 1 : n.y; }
  return out.map((o) => ({ ...o, v: o.y && ymd(o.y, o.m, o.d) })).filter((o) => o.v);
}
const APPLY = /appl|submi|deadline|portal|call|nominat|registr|clos|open/i, END = /deadline|clos|until|till|\bby\b|before|due|last date|no later|\bends?\b|\bto\b|–|-/i, NOT = /result|interview|announce(?:d|ment) of|semester (?:starts|begins)|classes|arriv|orientation|event|webinar|posted|published|updated|news|reference|recommendation letters?|notification|begin(?:s|ning)? (?:your |their )?stud|enrol|academic year (?:starts|begins)|other countr/i;
const piecesOf = (t) => t.split(/\n|(?<=[a-z)\d]{2}[.;!?]) (?=[A-Z•])/).map((x) => x.trim()).filter((x) => x.length > 7);
// All possible application periods on a page.
export function rounds(t) {
  const p = piecesOf(t), out = [];
  p.forEach((x, i) => {
    if (x.length > 600) return; const ds = datesIn(x), about = `${p[i - 1] && p[i - 1].length < 90 && !datesIn(p[i - 1]).length ? p[i - 1] + " " : ""}${x}`; if (!ds.length || !APPLY.test(about) || NOT.test(about)) return;
    if (ds.length === 2 && ds[0].v < ds[1].v && days(ds[0].v, ds[1].v) <= 200 && ds[1].at - ds[0].end < 160 && (/open|start|from|period|activ|between|appl/i.test(about)) && END.test(x.slice(ds[0].end, ds[1].at))) out.push({ opens: ds[0].v, closes: ds[1].v, x: about });
    else if (ds.length === 1) { const b = `${about.slice(0, about.length - x.length)}${x.slice(0, ds[0].at)}`; if (/deadline|clos(?:e|es|ing)|until|last date|no later than|due/i.test(b.slice(-90)) || /deadline|clos(?:es|ing)/i.test(about)) out.push({ closes: ds[0].v, x: about }); else if (/open/i.test(b.slice(-90))) out.push({ opens: ds[0].v, x: about }); }
    else out.push({ many: ds.map((d) => d.v), x: about });
  });
  return out;
}
// The one new round that fits, or null.
export function pick(s, t, now) {
  const g = guess(s, now), cs = (s.cycles || []).filter((c) => c.closes && !c.expected), last = cs[cs.length - 1]; if (!g || s.once) return null;
  if (cs.filter((c) => c.intake === last?.intake).length > 1) return null; // Several rounds a year: leave it to a person.
  const fit = (d) => d >= now && Math.abs(days(d, g.closes)) <= 60 && (!last || days(last.closes, d) >= 200), r = rounds(t), ends = r.filter((x) => x.closes && fit(x.closes)), one = [...new Set(ends.map((x) => x.closes))];
  if (one.length !== 1) return null; const full = ends.find((x) => x.opens), o = [...new Set(r.filter((x) => x.opens && !x.closes && x.opens < one[0] && days(x.opens, one[0]) <= 200).map((x) => x.opens))];
  if (!full && !ends.some((x) => /appl|submi/i.test(x.x))) return null;
  const opens = full?.opens || (o.length === 1 ? o[0] : null); const early = !opens && (g.opens ? g.opens > now : days(now, one[0]) > 60); // Only a closing date, long before the usual opening: saving it now would show "Open" too soon.
  return { early, date: one[0], cycle: { intake: g.intake, ...(opens && { opens }), closes: one[0], auto: true }, why: ends[0].x };
}
const clean = (x) => x.replace(/[^\p{L}\p{N} .,:;()/–-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 220);
async function read(url, dir, id) {
  if (dir) { const f = `${dir}/${id}.html`; if (!fs.existsSync(f)) throw new Error("no file"); return textOf(fs.readFileSync(f, "utf8")); }
  const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": "Mozilla/5.0 (compatible; ScholarAI date check; +https://eidfrough.github.io/scholarai/)", "Accept-Language": "en", Accept: "text/html" } });
  if (!r.ok) throw new Error(String(r.status)); if (!/html|text\/plain/.test(r.headers.get("content-type") || "")) throw new Error("not a web page"); return textOf((await r.text()).slice(0, 3e6));
}
async function main() {
  const [listF, stateF, reportF, dir, day] = process.argv.slice(2), now = day || today(), list = JSON.parse(fs.readFileSync(listF)), state = fs.existsSync(stateF) ? JSON.parse(fs.readFileSync(stateF)) : { pages: {} };
  const more = JSON.parse(fs.readFileSync(new URL("./pages.json", import.meta.url))), saved = [], look = [], blocked = [], first = !Object.keys(state.pages).length; let read1 = 0;
  const one = async (s) => {
    const url = more[s.id] || s.url, st = (state.pages[s.id] ||= { seen: [] }); let t;
    try { t = await read(url, dir, s.id); if (t.length < 200) throw new Error("empty page"); read1++; } catch { blocked.push([s, url]); return; }
    const w = when(s, now); let got = ["open", "soon"].includes(w.state) && w.c.closes ? null : pick(s, t, now);
    const wait = got?.early ? got.date : null; if (got?.early) got = null;
    const known = new Set([wait, ...st.seen, ...(s.cycles || []).flatMap((c) => [c.opens, c.closes])]), rs = rounds(t), fresh = [...new Set(rs.flatMap((r) => r.many || [r.opens, r.closes]).filter((d) => d && d >= now && !known.has(d)))].sort();
    if (got) { s.cycles = [...(s.cycles || []).filter((c) => !c.expected && c.closes), got.cycle]; delete s.state; s.checked = now; saved.push([s, got, url]); }
    else if (fresh.length && !first) look.push([s, fresh, clean(rs.find((r) => (r.many || [r.opens, r.closes]).includes(fresh[0])).x), url]);
    st.seen = [...new Set([...st.seen.filter((d) => d >= now), ...fresh])].sort();
  };
  const q = [...list.scholarships]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) await one(q.shift()); }));
  if (saved.length) { list.updated = now; fs.writeFileSync(listF, JSON.stringify(list, null, 1) + "\n"); }
  const month = !state.month || days(state.month, now) >= 28; if (month) state.month = now; if (month || saved.length || look.length) state.saved = now; // A small commit at least once a month keeps GitHub from switching the check off.
  state.pages = Object.fromEntries(Object.entries(state.pages).sort()); fs.writeFileSync(stateF, JSON.stringify(state, null, 1) + "\n");
  const R = [], by = (a, b) => a[0].id.localeCompare(b[0].id);
  if (saved.length) R.push("### Published by itself", ...saved.sort(by).map(([s, g, u]) => `- **${s.name.en}**: ${g.cycle.opens ? `opens ${g.cycle.opens}, ` : ""}closes ${g.cycle.closes}. [Official page](${u})`), "");
  if (look.length) R.push("### Please look", "New dates on the official page. If they are for applications, save them with the form below.", ...look.sort(by).map(([s, f, x, u]) => `- **${s.name.en}** (\`${s.id}\`): ${f.slice(0, 4).join(", ")}. “${x}” [Official page](${u})`), "");
  if (blocked.length && month) R.push("### Check these yourself", "Once a month: these official pages could not be read automatically today.", ...blocked.sort(by).map(([s, u]) => `- ${s.name.en}: [Official page](${u})`), "");
  if (R.length) R.push("[Save a date with the form](https://github.com/eidfrough/eidfrough.github.io/actions/workflows/scholarai-save-date.yml): press **Run workflow**."); fs.writeFileSync(reportF, R.join("\n"));
  console.log(`Read ${read1} of ${list.scholarships.length} pages. Published ${saved.length}. To look at ${look.length}. Not readable today: ${blocked.map(([s]) => s.id).sort().join(", ") || "none"}`);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
