// Compares a new list with the published one and refuses anything unsafe.  node tools/validate.mjs old.json new.json
import fs from "fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f))), bad = [], D = /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/;
const real = (d) => D.test(d) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d, now = new Date().toISOString().slice(0, 10), far = `${Number(now.slice(0, 4)) + 2}${now.slice(4)}`;
const old = new Map(a.scholarships.map((s) => [s.id, s])), ids = b.scholarships.map((s) => s.id), changed = [];
if (new Set(ids).size !== ids.length) bad.push("the same id is used twice");
for (const id of old.keys()) if (!ids.includes(id)) bad.push(`${id}: was removed`);
if (JSON.stringify(a.visa) !== JSON.stringify(b.visa)) bad.push("visa warnings changed: only the owner may approve that");
if (!real(b.updated) || b.updated < a.updated) bad.push("'updated' is not a correct date");
for (const s of b.scholarships) {
  const e = (m) => bad.push(`${s.id}: ${m}`), o = old.get(s.id);
  if (!o) e("is new: only the owner may approve new entries");
  if (!/^https:\/\//.test(s.url)) e("link is not https"); if (o && new URL(o.url).hostname !== new URL(s.url).hostname) e("the link goes to another site: ask the owner");
  for (const k of ["en", "fa"]) { if (!s.name?.[k]) e(`no ${k} name`); if (s.note && !s.note[k]) e(`note has no ${k} text`); }
  if (s.note && !/[\u0600-\u06ff]/.test(s.note.fa)) e("Dari note is not in Dari");
  if (!s.levels?.length || s.levels.some((l) => !"HBMPL".includes(l))) e("wrong level"); if (!["full", "partial", "tuition", "varies"].includes(s.fund)) e("wrong funding type");
  if (!real(s.checked) || s.checked > now) e("'checked' is not a correct date");
  if (!s.cycles?.length && !["rolling", "varies", "unknown"].includes(s.state)) e("has no dates and no state");
  for (const c of s.cycles || []) {
    if (!/^20\d\d(\/\d\d)?$/.test(c.intake || "")) e(`wrong intake ${c.intake}`);
    for (const k of ["opens", "closes"]) if (c[k] && (!real(c[k]) || c[k] > far)) e(`wrong ${k} date ${c[k]}`);
    if (c.opens && c.closes && c.opens > c.closes) e("opens after it closes");
  }
  const cl = (s.cycles || []).map((c) => c.closes || "9999"); if (cl.join() !== [...cl].sort().join()) e("rounds are not in date order");
  const { checked: x, ...p } = s, { checked: y, ...q } = o || {}; if (o && JSON.stringify(p) !== JSON.stringify(q)) { changed.push(s.id); if (s.checked === o.checked && o.checked !== now) e("changed, but 'checked' is still the old date"); }
}
if (changed.length > 30) bad.push(`${changed.length} scholarships changed at once: too many, ask the owner`);
console.log(`Changed: ${changed.join(", ") || "none"}`); if (bad.length) { console.log("STOP\n" + bad.join("\n")); process.exit(1); } console.log("OK");
