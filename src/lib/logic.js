import { byId, DOCS } from "../data/scholarships.js";
import { countryName } from "../data/countries.js";

export const today = () => new Date();
export const fmtDate = (iso) => { const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso + "T12:00:00" : iso); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); };
export const calDate = (iso) => fmtDate(iso.slice(0, 10)); // the funder's own calendar date, whatever the visitor's time zone
export function daysTo(ymd) {
  if (!ymd) return null;
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number); const n = today();
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
}
export const daysText = (n) => (n === null ? "" : n < 0 ? "Deadline passed" : n === 0 ? "Due today" : n === 1 ? "1 day left" : `${n} days left`);

export function deadlineOf(s) {
  const d = s.deadline;
  if (d.state === "open") { const passed = d.dateOnly ? daysTo(d.at) < 0 : new Date(d.at) < today(); return passed ? { state: "closed", label: "Closed", note: `Closed on ${calDate(d.at)}.` } : { state: "open", label: calDate(d.at), days: daysTo(d.at), note: d.text }; }
  return { state: d.state, label: { closed: "Closed", varies: "Varies by programme", unknown: "Date not confirmed" }[d.state], note: d.text };
}

const ageOn = (dob, on) => { const b = new Date(dob + "T12:00:00"); let a = on.getFullYear() - b.getFullYear(); if (on.getMonth() < b.getMonth() || (on.getMonth() === b.getMonth() && on.getDate() < b.getDate())) a--; return a; };
export function eligibility(s, p) {
  const out = [], r = s.rules, add = (state, text) => out.push({ state, text });
  if (!p.target) add("missing", "Add the degree level you are applying for");
  else add(s.levels.includes(p.target) ? "ok" : "no", s.levels.includes(p.target) ? `Offers ${p.target} study` : `Does not offer ${p.target} study`);
  const listApplies = r.include && (!r.includeLevels || !p.target || r.includeLevels.includes(p.target));
  if (r.include && !listApplies) add("ask", `Check the ${p.target} country list yourself`);
  if (listApplies || r.exclude) {
    if (!p.nationality) add("missing", "Add your nationality");
    else {
      const ok = r.include ? r.include.includes(p.nationality) : !r.exclude.includes(p.nationality);
      const note = r.includeNote || r.excludeNote; const c = countryName(p.nationality);
      add(ok ? "ok" : "no", (!ok ? `Not open to citizens of ${c}` : r.include ? `Open to citizens of ${c}` : `Citizens of ${c} are not excluded`) + (note ? `. ${note}.` : ""));
    }
  }
  if (r.maxAge || r.underAge || r.bornOnOrAfter) {
    if (!p.dob) add("missing", "Add your date of birth");
    else if (r.bornOnOrAfter) add(p.dob >= r.bornOnOrAfter ? "ok" : "no", `Born on or after ${fmtDate(r.bornOnOrAfter)}. ${r.bornNote}.`);
    else {
      const lim = (r.maxAge || r.underAge)[p.target]; const at = s.deadline.at ? new Date(s.deadline.at) : today();
      if (lim) { const a = ageOn(p.dob, at); add((r.maxAge ? a <= lim : a < lim) ? "ok" : "no", r.maxAge ? `Age ${lim} or under for ${p.target}` : `Under ${lim} for ${p.target}`); }
    }
  }
  if (r.hours) {
    const need = `${r.hours.min.toLocaleString("en-GB")} hours of work, ${r.hours.note}`;
    if (p.hours === "") add("missing", "Add your work hours"); else add(Number(p.hours) >= r.hours.min ? "ok" : "no", need);
  }
  s.manual.forEach((m) => add("ask", m));
  const has = (x) => out.some((o) => o.state === x);
  const verdict = has("no") ? "no" : has("missing") ? "missing" : "ok";
  return { items: out, verdict, label: { no: "A rule you don't meet", missing: "Add profile details to check", ok: "No conflict found so far" }[verdict] };
}

const PROFILE_KEYS = [["name", "your name"], ["nationality", "nationality"], ["dob", "date of birth"], ["target", "degree level"], ["field", "field of study"], ["highest", "highest qualification"], ["grade", "grades"], ["hours", "work hours"], ["languages", "language scores"], ["goals", "goals"]];
export function profileProgress(data) {
  const missing = PROFILE_KEYS.filter(([k]) => !data.profile[k].trim()).map(([, l]) => l);
  if (data.stories.length < 3) missing.push(data.stories.length ? "more stories (aim for 3)" : "your first story");
  const total = PROFILE_KEYS.length + 1; return { done: total - missing.length, total, missing };
}

export const countWords = (t) => (t.trim().match(/\S+/g) || []).length;
export const count = (t, unit) => (unit === "characters" ? t.length : countWords(t));
const STOCK = ["since childhood", "from a young age", "ever since i was", "i have always been passionate", "i am passionate about", "deeply passionate", "in today's world", "in today’s world", "hard-working", "hardworking", "team player", "think outside the box", "make the world a better place", "give back to society", "prestigious", "esteemed", "world-class", "it would be an honour", "it would be an honor", "dream come true", "broaden my horizons", "unique opportunity", "golden opportunity", "leverage my", "delve into", "testament to", "tapestry"];
const shingles = (t, n = 8) => { const w = (t.toLowerCase().match(/[\p{L}\p{N}']+/gu) || []); const s = new Map(); for (let i = 0; i + n <= w.length; i++) { const k = w.slice(i, i + n).join(" "); if (!s.has(k)) s.set(k, true); } return s; };
// Plain rules only. This looks for problems; it never rewrites or scores an answer.
export function checkAnswer(q, app) {
  const t = q.text, out = [], n = count(t, q.unit); const add = (level, text) => out.push({ level, text });
  if (!t.trim()) return [];
  if (q.max && n > q.max) add("fix", `Cut ${(n - q.max).toLocaleString("en-GB")} ${q.unit} to meet the limit.`);
  if (q.min && n < q.min) add("fix", `Add at least ${(q.min - n).toLocaleString("en-GB")} more ${q.unit}.`);
  const br = t.match(/\[[^\]\n]{2,}\]/); if (br) add("fix", `Replace the placeholder ${br[0].slice(0, 50)}.`);
  const mine = shingles(t);
  app.prompts.forEach((o) => { if (o.id === q.id || !o.text) return; for (const k of shingles(o.text).keys()) if (mine.has(k)) { add("fix", `The same wording appears in “${o.title}”: “${k}…”.`); break; } });
  const low = t.toLowerCase(); const hits = STOCK.filter((s) => low.includes(s)).slice(0, 3);
  if (hits.length) add("improve", `Common phrases that could belong to anyone: ${hits.map((h) => `“${h}”`).join(", ")}. Replace them with what you did.`);
  if (countWords(t) >= 60 && !/\d/.test(t)) add("improve", "There is no number or date yet. Add one real figure, such as how many people, how long, or how much.");
  if (q.about === "course" && countWords(t) >= 60) {
    const nm = [app.university, app.programme].map((x) => x.trim()).filter(Boolean);
    if (!nm.length) add("improve", "Add your university and programme under Requirements, so this check can see whether you name them.");
    else if (!nm.some((x) => low.includes(x.toLowerCase()))) add("improve", "This answer does not name your university or programme.");
  }
  const long = t.split(/(?<=[.!?])\s+/).find((s) => countWords(s) > 40); if (long) add("improve", `One sentence is over 40 words. It starts “${long.trim().split(/\s+/).slice(0, 6).join(" ")}…”.`);
  if (!q.stories.length) add("improve", "No story is linked. Link one so that the answer rests on evidence.");
  return out;
}

export const docStatus = (k, app, data) => (DOCS[k].shared ? data.documents[k] : app.docs[k]) || "missing";
export function appState(app, data) {
  const s = byId(app.scholarshipId); const todo = [];
  const undocs = app.docList.filter((k) => docStatus(k, app, data) !== "ready");
  if (!app.readOfficial) todo.push({ step: "requirements", text: "Read the official rules" });
  if (!app.deadline) todo.push({ step: "requirements", text: "Add your deadline" });
  if (!app.prompts.length) todo.push({ step: "write", text: "Add the funder's questions" });
  const nostory = app.prompts.filter((p) => !p.stories.length); if (nostory.length) todo.push({ step: "evidence", text: `Link a story to “${nostory[0].title}”`, more: nostory.length - 1 });
  const blank = app.prompts.filter((p) => !p.text.trim()); if (blank.length) todo.push({ step: "write", text: `Write “${blank[0].title}”`, more: blank.length - 1 });
  const fixes = app.prompts.flatMap((p) => checkAnswer(p, app).filter((c) => c.level === "fix").map((c) => ({ ...c, title: p.title }))); if (fixes.length) todo.push({ step: "write", text: `Fix “${fixes[0].title}”`, more: fixes.length - 1 });
  if (undocs.length) todo.push({ step: "requirements", text: `Get your ${DOCS[undocs[0]].label.toLowerCase().replace("cv", "CV")}`, more: undocs.length - 1 });
  if (s?.ai.policy === "banned" && !app.ownWork) todo.push({ step: "review", text: "Confirm that the writing is your own" });
  const status = app.submitted ? "Submitted" : !todo.length ? "Ready to submit" : app.prompts.some((p) => p.text.trim()) ? "Writing" : "Preparing";
  return { todo, status, undocs, fixes, written: app.prompts.length - blank.length };
}
export const safeUrl = (u) => { try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch { return ""; } };
