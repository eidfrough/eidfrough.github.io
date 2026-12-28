import { cname } from "./countries.js";
import { num } from "./i18n.js";
const RANK = { N: 0, S: 1, B: 2, M: 3, P: 4 }, NEED = { H: 0, L: 1, B: 1, M: 2, P: 3 }, GIVES = { B: 2, M: 3, P: 4 };
export const eduKey = { H: "eduH", L: "eduL", B: "eduB", M: "eduM", P: "eduP" };
const pad = (n) => String(n).padStart(2, "0");
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
// Dates that nobody has confirmed are never shown as "Open".
// open / soon / closed: from confirmed dates. likely / next: worked out from the last round, one year later. This repeats every year with no end, so nobody has to update the list.
const plusY = (d, n) => { const x = `${Number(d.slice(0, 4)) + n}${d.slice(4)}`; return x.endsWith("-02-29") ? x.slice(0, 8) + "28" : x; };
const minus = (d, n) => new Date(Date.parse(d) - n * 864e5).toISOString().slice(0, 10);
const bump = (x, n) => x.replace(/^(\d{4})(?:\/(\d{2}))?/, (_, a, b) => (b ? `${Number(a) + n}/${pad((Number(b) + n) % 100)}` : String(Number(a) + n)));
export function guess(s, now = today()) {
  const cs = (s.cycles || []).filter((c) => c.closes); if (!cs.length || s.once) return null;
  const last = cs[cs.length - 1];
  const all = cs.filter((c) => c.intake === last.intake).map((c) => { let n = c.expected ? 0 : 1; while (plusY(c.closes, n) < now) n++; return { intake: bump(c.intake, n), closes: plusY(c.closes, n), opens: c.opens ? plusY(c.opens, n) : c.from && `${Number(c.closes.slice(0, 4)) + n - (c.from > c.closes.slice(5, 7) ? 1 : 0)}-${c.from}-01`, expected: true }; });
  return all.sort((a, b) => a.closes.localeCompare(b.closes))[0];
}
export function when(s, now = today()) {
  const cs = s.cycles || [], cur = cs.find((c) => !c.expected && (c.closes ? c.closes >= now : days(s.checked, now) <= 45)); // A round without a closing date counts as open for 45 days after the last check.
  if (cur) { if (cur.opens && cur.opens > now) return { state: "soon", c: cur, sort: cur.opens }; return { state: "open", c: cur, left: cur.closes ? days(now, cur.closes) : null, sort: cur.closes || "9998" }; }
  const g = guess(s, now), past = cs.filter((c) => !c.expected && c.closes).pop();
  if (g) { const from = g.opens || minus(g.closes, 30); if (from <= now) return { state: "likely", c: g, sort: g.closes }; if (!past || days(now, from) <= 120 || days(past.closes, now) > 330) return { state: "next", c: g, near: days(now, from) <= 120, sort: from }; return { state: "closed", c: past, next: g, sort: "z" }; }
  if (past) return { state: "closed", c: past, sort: "z" };
  return { state: s.state || "unknown", sort: "x" };
}
const parts = (ymd) => new Date(ymd + "T12:00:00Z");
export const monthOf = (d, lang) => (lang === "fa" ? `${fmt(d, FA, { month: "long" })} (${fmt(d, "fa-AF-u-ca-gregory", { month: "long" })} ${num(d.slice(0, 4), "fa")})` : fmt(d, "en-GB", { month: "long", year: "numeric" }));
// Making a date tool is slow on a cheap phone, so each kind is made once and kept, and so is each finished date.
const tools = {}, made = {};
const fmt = (ymd, loc, o) => { const k = loc + Object.entries(o); return (made[k + ymd] ??= (tools[k] ||= new Intl.DateTimeFormat(loc, { timeZone: "UTC", ...o })).format(parts(ymd))); };
const FA = "fa-AF-u-ca-persian";
export const dateLong = (d, lang) => (lang === "fa" ? `${fmt(d, FA, { day: "numeric" })} ${fmt(d, FA, { month: "long" })} (${fmt(d, "fa-AF-u-ca-gregory", { day: "numeric" })} ${fmt(d, "fa-AF-u-ca-gregory", { month: "long" })} ${num(d.slice(0, 4), "fa")})` : fmt(d, "en-GB", { day: "numeric", month: "long", year: "numeric" }));
export const dateBlock = (d, lang) => (lang === "fa" ? { day: fmt(d, FA, { day: "numeric" }), mon: fmt(d, FA, { month: "long" }), sub: `${fmt(d, "fa-AF-u-ca-gregory", { day: "numeric" })} ${fmt(d, "fa-AF-u-ca-gregory", { month: "long" })} ${num(d.slice(0, 4), "fa")}` } : { day: fmt(d, "en-GB", { day: "numeric" }), mon: fmt(d, "en-GB", { month: "long" }), sub: d.slice(0, 4) });

export function natState(s, nat) {
  const n = s.nat; if (n === "all") return "ok"; if (n.not?.includes(nat)) return "no"; if (s.natOk?.includes(nat)) return "ok";
  if (n.only) return n.only.includes(nat) ? "ok" : n.othersAsk ? "ask" : "no"; return n.ask ? "ask" : "ok";
}
export const ageText = (s, lv, t) => { if (s.age === "none") return t("noLimit"); if (s.born) return t("bornFrom", { y: s.born.from }); const a = s.age?.[lv]; if (!a) return ""; return a[0] > 0 && a[1] < 99 ? t("range", { a: a[0], b: a[1] }) : a[1] >= 99 ? t("range", { a: a[0], b: "…" }) : t("upTo", { n: a[1] }); };
export const gradeText = (s, lv, t, lang) => { const g = s.grade?.[lv]; return !g ? "" : g.pct ? `${num(g.pct, lang)}${lang === "fa" ? "٪" : "%"}` : t("cgpa", { n: g.gpa.toFixed(g.gpa % 1 ? (g.gpa * 10 % 1 ? 2 : 1) : 1) }); };
export const visaFor = (data, s, me) => { const v = data.visa?.[s.country]; return v && v.nat.includes(me.nat) && me.live !== s.country ? v : null; };

// me: { nat, live, sex, born, edu, want, scale, mark, eng, ielts, work }
export function check(s, me, data, t, lang) {
  if (!me?.nat || !me.want || !me.edu) return null;
  const out = []; let k0 = "level"; const at0 = (k) => { k0 = k; }, add = (state, text) => out.push({ k: k0, state, text }), miss = (k) => add("ask", t("miss", { x: t(k) })), lv = me.want;
  if (!s.levels.includes(lv)) { add("no", t("rLevelNo", { x: t(lv) })); return done(out); }
  add("ok", t("rLevel", { x: t(lv) }));
  at0("nat"); const nl = s.nat.levels && !s.nat.levels.includes(lv) ? "ask" : natState(s, me.nat); const c = cname(me.nat, lang);
  add(nl, t({ ok: "rNat", no: "rNatNo", ask: "rNatAsk" }[nl], { x: c }));
  at0("visa"); const v = visaFor(data, s, me); if (v && nl !== "no") add("warn", v.text[lang]);
  at0("women"); if (s.women) me.sex === "f" ? add("ok", t("rWomenOk")) : me.sex === "m" ? add("no", t("rWomenNo")) : miss("mSex");
  at0("refugee"); if (s.refugee) add("ask", t("rRef"));
  at0("live"); if (s.live) { const lst = s.live.map((x) => cname(x, lang)).join(lang === "fa" ? "، " : ", "); !me.live ? miss("mLive") : s.live.includes(me.live) ? add("ok", t("rLiveOk")) : add("no", t("rLiveNo", { x: lst })); }
  if (s.liveHome) !me.live ? miss("mLive") : s.nat.only.includes(me.live) ? add("ok", t("rLiveOk")) : add("ask", t("rLiveAsk"));
  at0("edu"); RANK[me.edu] >= NEED[lv] ? add("ok", t("rEduOk")) : add("no", t("rEduNo", { x: t(eduKey[lv]) }));
  if (s.noHigher && RANK[me.edu] >= GIVES[lv]) add("no", t("rHigher"));
  at0("age"); const at = ageText(s, lv, t);
  if (s.age !== "none") {
    if (!at) add("info", t("rAgeUn"));
    else if (!me.born) miss("mBorn");
    else if (s.born) me.born > s.born.from || (s.born.exact && me.born === s.born.from) ? add("ok", t("rAgeOk", { x: at })) : me.born === s.born.from ? add("ask", t("rAgeEdge", { x: at })) : add("no", t("rAgeNo", { x: at }));
    else { // only the year is known, so the real age is one of two numbers
      const w = when(s); const y = Number(["open", "soon", "likely", "next"].includes(w.state) && w.c.closes ? w.c.closes.slice(0, 4) : today().slice(0, 4)), hi = y - me.born, lo = hi - 1, [a, b] = s.age[lv];
      hi < a || lo > b ? add("no", t("rAgeNo", { x: at })) : lo >= a && hi <= b ? add("ok", t("rAgeOk", { x: at })) : add("ask", t("rAgeEdge", { x: at }));
    }
  }
  at0("grade"); const g = s.grade?.[lv]; if (g) { const x = gradeText(s, lv, t, lang), k = g.pct ? "pct" : "gpa"; !me.mark ? miss("mGrade") : me.scale !== k ? add("ask", t("rGradeAsk", { x })) : me.mark >= g[k] ? add("ok", t("rGradeOk", { x })) : add("no", t("rGradeNo", { x })); }
  at0("eng"); if (s.ielts) me.eng === "ielts" && me.ielts >= s.ielts ? add("ok", t("rEngOk", { x: num(s.ielts.toFixed(1), lang) })) : add("ask", t("rEngAsk", { x: num(s.ielts.toFixed(1), lang) }));
  at0("apply"); if (s.apply === "nomination") add("ask", t("rNom")); if (s.apply === "admission") add("info", t("rAdm"));
  at0("work"); if (s.work) { const x = t("yearsWork", { n: s.work }); me.work === undefined ? miss("mWork") : me.work >= s.work ? add("ok", t("rWorkOk")) : add("no", t("rWorkNo", { x })); }
  return done(out);
}
const done = (items) => { const has = (x) => items.some((i) => i.state === x); const v = has("no") ? "no" : has("warn") || has("ask") ? "check" : "yes"; const o = { no: 0, warn: 1, ask: 2, info: 3, ok: 4 }; items.sort((a, b) => o[a.state] - o[b.state]); return { v, items, why: v === "yes" ? "" : items[0].text }; };
const latin = (x) => String(x).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫،,]/g, ".").replace(/[٪%\s]/g, "");
export const toNum = (x) => { const s = latin(x); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };
// Solar Hijri years (13xx, 14xx) become Gregorian ones
export const toYear = (x) => { let y = toNum(x); if (y >= 1300 && y <= 1420) y += 621; const now = new Date().getFullYear(); return Number.isInteger(y) && y >= now - 90 && y <= now - 10 ? y : NaN; };
const KEY = "scholarai:me";
export const loadMe = () => { try { const m = JSON.parse(localStorage.getItem(KEY)); return m && typeof m === "object" && m.nat ? m : null; } catch { return null; } };
export const saveMe = (m) => { try { m ? localStorage.setItem(KEY, JSON.stringify(m)) : (localStorage.removeItem(KEY), localStorage.removeItem("scholarai:v1")); return true; } catch { return false; } };
export const usable = (s) => s && s.id && s.name?.en && s.name?.fa && Array.isArray(s.levels) && s.country && s.nat && /^https?:\/\//.test(s.url || "");
export const loadList = () => { try { const l = JSON.parse(localStorage.getItem("scholarai:list")); return Array.isArray(l) ? l.filter((x) => typeof x === "string") : []; } catch { return []; } };
export const saveList = (l) => { try { l.length ? localStorage.setItem("scholarai:list", JSON.stringify(l)) : localStorage.removeItem("scholarai:list"); } catch {} };
