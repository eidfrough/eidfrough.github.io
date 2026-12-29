import React, { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Ban, Bookmark, BookmarkCheck, ChartColumn, Check, CircleHelp, ExternalLink, GraduationCap, Info, Languages, PenLine, Search, Share2, ShieldCheck, Smartphone, TriangleAlert, UserRound, X } from "lucide-react";
import { DICT, makeT, num } from "./i18n.js";
import { cname, countries, isSpecial } from "./countries.js";
import { Guide } from "./Guide.jsx";
import { findPlace, plain } from "./find.js";
import { count } from "./count.js";
import { InstallBox, useInstall } from "./Install.jsx";
import { ageText, check, dateBlock, dateLong, eduKey, gradeText, loadList, loadMe, monthOf, saveList, saveMe, toNum, today, toYear, usable, when } from "./logic.js";

const Ctx = createContext(); const use = () => useContext(Ctx);
const route = () => window.location.hash.replace(/^#\/?/, "").split("/");
const go = (p) => { window.location.hash = p; };
const firstLang = () => { try { const l = localStorage.getItem("scholarai:lang"); if (l === "en" || l === "fa") return l; } catch {} return /^(fa|ps|prs)/i.test(navigator.language || "") ? "fa" : "en"; };
// True only in a browser where the owner has connected the dashboard (stats/index.html).
const isOwner = () => { try { return !!localStorage.getItem("scholarai:stats"); } catch { return false; } };
// The letter page is a separate file. It is fetched quietly when the first page is ready, or as soon as a finger touches a link to it, so it opens at once.
let LetterPage = null, letterFile = null;
const getLetter = () => (letterFile ||= import("./letter/Letter.jsx").then((m) => (LetterPage = m.default)).catch((e) => { letterFile = null; throw e; }));
function Letter(p) {
  const [P, setP] = useState(() => LetterPage), [bad, setBad] = useState(false);
  useEffect(() => { let on = true; if (!P) getLetter().then((x) => on && setP(() => x), () => on && setBad(true)); return () => { on = false; }; }, []);
  if (P) return <P {...p} />;
  if (bad) return <div className="empty" role="alert"><p>{p.t("pageErr")}</p><button className="btn" onClick={() => window.location.reload()}>{p.t("retry")}</button></div>;
  return <div className="bones" role="status"><span className="sr">{p.t("loadPage")}</span><i /><i /><i /><i /></div>;
}
// The copy of the list that this device already has (see sw.js). It is shown at once while the newest one is on its way.
const LIST = "./data/scholarships.json";
const savedList = async () => { try { const x = await caches.match(LIST); return x ? await x.text() : ""; } catch { return ""; } };
// These ask for a letter or essays in their form although their document list does not name one.
const LETTER_IN_FORM = ["turkiye-burslari", "chevening", "gates-cambridge", "rotary-peace"];
const F0 = { q: "", level: "", country: "", fund: "", date: "", tag: "", tab: "" };

export default function App() {
  const [lang, setLang] = useState(firstLang), [me, setMeState] = useState(loadMe), [r, setR] = useState(route), [data, setData] = useState(null), [err, setErr] = useState(false), [saveBad, setSaveBad] = useState(false);
  const [f, setF] = useState(() => ({ ...F0, level: loadMe()?.want || "" })), [list, setListState] = useState(loadList); const first = useRef(true), prev = useRef(r[0]), spot = useRef(0), picking = useRef(false); // picking: on the first letter page, where choosing another scholarship must not move the page
  const t = useMemo(() => makeT(lang), [lang]), app = useInstall();
  const load = () => {
    setErr(false); let shown = "", done = false; const show = (x) => { if (!x || x === shown) return; const d = JSON.parse(x); shown = x; setData({ ...d, scholarships: d.scholarships.filter(usable) }); };
    savedList().then((x) => { if (!done) show(x); }).catch(() => {});
    const early = window.__list; window.__list = null; // index.html asks for the list before this file has arrived
    (early || fetch(LIST, { cache: "no-cache" })).then((x) => { if (!x.ok) throw 0; return x.text(); }).then((x) => { done = true; show(x); }).catch(async () => { done = true; if (!shown) { try { show(await savedList()); } catch {} } if (!shown) setErr(true); });
  };
  useEffect(load, []);
  // An app that stayed open in the background gets the new list when somebody comes back to it on another day.
  useEffect(() => { let at = Date.now(); const f = () => { if (!document.hidden && navigator.onLine && Date.now() - at > 432e5) { at = Date.now(); load(); } }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  useEffect(() => { if (data) count(!!me); }, [!!data, !!me]);
  useEffect(() => { const h = () => setR(route()); window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h); }, []);
  useEffect(() => { document.documentElement.lang = lang === "fa" ? "fa-AF" : "en"; document.documentElement.dir = lang === "fa" ? "rtl" : "ltr"; try { localStorage.setItem("scholarai:lang", lang); } catch {} }, [lang]);
  useEffect(() => { const h = document.querySelector("main h1"); document.title = (r[0] === "" ? t("docHome") + " | " : h ? h.textContent + " | " : "") + "ScholarAI"; const pick = r[0] === "letter" && !r[2], stay = pick && picking.current; picking.current = pick; if (first.current) { if (h) first.current = false; return; } if (stay) return; window.scrollTo(0, r[0] === "" && prev.current === "s" ? spot.current : 0); prev.current = r[0]; h?.focus({ preventScroll: true }); }, [r.join("/"), !!data]);
  // Get the letter page ready in the background, unless the phone is set to save data.
  useEffect(() => { if (!data) return; const now = () => getLetter().catch(() => {}), touch = (e) => { if (e.target.closest?.('a[href^="#/letter"]')) now(); }; document.addEventListener("pointerdown", touch, { passive: true }); const wait = navigator.connection?.saveData ? 0 : setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(now, { timeout: 3000 }) : now()), 300); return () => { clearTimeout(wait); document.removeEventListener("pointerdown", touch); }; }, [!!data]);
  useEffect(() => { if (r[0] !== "") return; const s = () => { spot.current = window.scrollY; }; window.addEventListener("scroll", s, { passive: true }); return () => window.removeEventListener("scroll", s); }, [r[0]]);
  const keep = (id) => { const n = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]; setListState(n); saveList(n); };
  const setMe = (m) => { setMeState(m); setSaveBad(!saveMe(m)); setF({ ...F0, level: m?.want || "" }); };
  const tab = r[0] === "me" ? 1 : r[0] === "letter" ? 2 : 0;
  const nav = [["", "tab1", Search], ["me", "tab3", UserRound], ["letter", "tab4", PenLine]];
  const menu = (cls) => <nav className={cls} aria-label={t("main")}>{nav.map(([p, k, I], i) => <a key={k} href={`#/${p}`} aria-current={tab === i ? "page" : undefined}><I size={22} aria-hidden="true" /><span>{t(k)}</span></a>)}</nav>;
  return <Ctx.Provider value={{ lang, t, me, setMe, data, f, setF, saveBad, list, keep, whole: prev.current === "s" && spot.current > 0 }}>
    <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.getElementById("content").focus(); }}>{t("skip")}</a>
    <div className="flag" aria-hidden="true"><i /><i /><i /></div>
    <header className="top"><div className="wrap"><a className="brand" href="#/"><span className="logo"><GraduationCap size={24} aria-hidden="true" /></span><bdi>ScholarAI</bdi></a>{menu("tabs")}{app.on && <button className="getapp" onClick={app.show} aria-label={t("appAdd")}><Smartphone size={19} aria-hidden="true" /><span>{t("appBtn")}</span></button>}<button className="lang" onClick={() => setLang(lang === "fa" ? "en" : "fa")} lang={lang === "fa" ? "en" : "fa"}><Languages size={20} aria-hidden="true" />{t("other")}</button></div></header>
    {isOwner() && <div className="wrap owner"><a href="./stats/"><ChartColumn size={20} aria-hidden="true" />{t("dash")}</a></div>}
    <main id="content" tabIndex="-1" className="wrap">
      {err ? <div className="empty" role="alert"><p>{t("loadErr")}</p><button className="btn" onClick={load}>{t("retry")}</button></div> : !data ? <p className="empty" role="status">{t("loading")}</p>
        : r[0] === "s" ? <Detail key={r[1]} id={r[1]} />   : tab === 1 ? <div className="narrow"><Me key={r[1] || "me"} from={r[1]} /></div> : tab === 2 ? <Letter path={r} lang={lang} t={t} me={me} data={data} list={list} /> : <List />}
    </main>
    <footer><div className="wrap foot"><p>{t("foot")}</p><p>{t("counted")}</p>{data && <p>{t("updated")}: {dateLong(data.updated, lang)}</p>}<p><a href={`./${lang}/`}>{t("allList")}</a></p>{app.on && <p><button className="link" onClick={app.show}>{t("appAdd")}</button></p>}</div>
      <div className="mark"><div className="wrap"><p className="mname"><span className="logo"><GraduationCap size={26} aria-hidden="true" /></span><bdi>ScholarAI</bdi></p><p className="csign"><bdi lang="en" dir="ltr">© 2026 Dr. Frough</bdi><span><span className="sr">. </span>{t("rights")}</span></p></div></div></footer>
    {menu("bottom")}
    {app.open && <InstallBox t={t} lang={lang} hide={app.hide} hasMe={!!me} />}
  </Ctx.Provider>;
}

const PageHead = ({ title, children }) => { const { t, lang } = use(); return <div className="phead"><h1 tabIndex="-1">{title}</h1><Guide t={t} lang={lang} />{children}</div>; };
const ICON = { yes: Check, no: X, check: CircleHelp };
const Verdict = ({ v }) => { const { t } = use(); const I = ICON[v]; return <span className={`verdict ${v}`}><I size={20} strokeWidth={3} aria-hidden="true" />{t(v)}</span>; };
const Select = ({ label, value, onChange, children }) => <label className="field"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select></label>;
const Name = ({ s, lang }) => { return <>{s.name[lang]}{lang === "fa" && <small dir="ltr" lang="en">{s.name.en}</small>}</>; };

function DateBox({ s, w, t, lang }) {
  const key = { rolling: "always", varies: "byCourse", unknown: "noDate" }[w.state];
  if (key) return <div className={`date ${w.state}`}><strong className="words">{t(key)}</strong></div>;
  if (w.state === "likely" || (w.state === "open" && !w.c.closes)) return <div className={`date ${w.state}`}><strong className="words">{t(w.state === "open" ? "openNow" : "likely")}</strong><em className="exp">{t(w.state === "open" ? "noEnd" : "likelyTip")}</em></div>;
  if (w.state === "next") { const [m, g] = monthOf(w.c.opens || w.c.closes, lang).split(" ("); return <div className="date next"><span>{t(w.c.opens ? "around" : "aroundEnd")}</span><strong className="words">{m}</strong>{g && <small>{g.slice(0, -1)}</small>}<em className="exp">{t("notYet")}</em></div>; }
  const d = w.state === "soon" ? w.c.opens : w.c.closes; const b = dateBlock(d, lang);
  return <div className={`date ${w.state}${w.state === "open" && w.left <= 14 ? " near" : ""}`}><span>{t(w.state === "soon" ? "opens" : w.state === "closed" ? "closed" : "closes")}</span><strong>{b.day}</strong><span>{b.mon}</span><small>{b.sub}</small>{w.state === "open" && <em>{w.left ? t("daysLeft", { n: w.left }) : t("today")}</em>}{w.next && <em className="exp">{t("nextAbout", { m: monthOf(w.next.opens || w.next.closes, lang).split(" (")[0] })}</em>}</div>;
}

const Row = memo(function Row({ s, w, res, t, lang }) {
  return <li className={res ? res.v : "plain"}><a href={`#/s/${s.id}`}>
    <DateBox s={s} w={w} t={t} lang={lang} />
    <div className="body"><h2><Name s={s} lang={lang} /></h2><p className="facts"><span>{cname(s.country, lang)}</span><span>{s.levels.map((l) => t(l)).join(lang === "fa" ? "، " : ", ")}</span><span className={`fund ${s.fund}`}>{t(s.fund)}</span>{w.c && <span>{t("start2")} {num(w.c.intake, lang)}</span>}</p>{res?.why && <p className="why">{res.why}</p>}</div>
    <div className="end">{res && <Verdict v={res.v} />}<span className="see">{t("see")}</span></div>
  </a></li>;
});
// The first screens are drawn at once, and the rest a moment later, so the page answers a tap immediately.
// Somebody who comes back from a scholarship gets the whole list at once, to land on the same place.
const FIRST = 10, MORE = 24;
function Rows({ rows, whole, t, lang }) {
  const [n, setN] = useState(whole ? 1e4 : FIRST);
  useEffect(() => { if (n >= rows.length) return; const h = setTimeout(() => setN(n + MORE), 60); return () => clearTimeout(h); }, [n, rows.length]);
  return <ul className="rows">{rows.slice(0, n).map((r) => <Row key={r.s.id} s={r.s} w={r.w} res={r.res} t={t} lang={lang} />)}</ul>;
}

// Phones get a lighter page: the choices first, and a slim name search beside the number of results.
const PHONE = "(max-width:760px)";
function usePhone() { const [on, set] = useState(() => matchMedia(PHONE).matches); useEffect(() => { const m = matchMedia(PHONE), f = () => set(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []); return on; }
function List() {
  const phone = usePhone(), { t, lang, data, me, f, setF, list, whole } = use(); const start = { ...F0, level: me?.want || "" };
  // Name search and the choices are two separate ways to look. Using one clears the other, so they can never disagree.
  const set = (k) => (v) => setF((x) => ({ ...x, q: "", tab: x.tab === "list" ? "" : x.tab, [k]: v })); const byName = (v) => setF(v.trim() ? { ...F0, q: v } : { ...start, q: v });
  const rows = useMemo(() => data.scholarships.map((s) => ({ s, w: when(s), res: check(s, me, data, t, lang) })), [data, me, lang]);
  const places = useMemo(() => [...new Set(data.scholarships.map((s) => s.country))].map((c) => [c, cname(c, lang)]).sort((a, b) => isSpecial(b[0]) - isSpecial(a[0]) || a[1].localeCompare(b[1], lang)), [data, lang]);
  const intakes = [...new Set(rows.flatMap(({ s, w }) => [...(w.c && w.state !== "closed" ? [w.c.intake] : []), ...(s.cycles || []).filter((c) => !(c.closes < today())).map((c) => c.intake)]))].sort().reverse();
  const O = { open: 0, rolling: 0, likely: 1, soon: 1, next: 2, varies: 3, unknown: 4, closed: 5 }, V = { yes: 0, check: 1, no: 2 };
  const words = plain(f.q).split(" ").filter(Boolean), place = findPlace(f.q, places.map(([c]) => c));
  const FIT = {
    level: ({ s }, v) => s.levels.includes(v), country: ({ s }, v) => s.country === v, fund: ({ s }, v) => s.fund === v, tag: ({ s }, v) => !!s[v],
    date: ({ s, w }, v) => (v === "open" ? w.state === "open" || w.state === "rolling" : v === "likely" ? w.state === "likely" : v === "soon" ? w.state === "soon" || w.near : v === "notclosed" ? w.state !== "closed" && !(w.state === "next" && !w.near) : w.c?.intake === v || (s.cycles || []).some((c) => c.intake === v && !(c.closes < today()))),
  };
  const fits = (row, skip) => Object.keys(FIT).every((k) => k === skip || !f[k] || FIT[k](row, f[k]));
  // How many results each choice would give with the other choices kept. Choices that give none cannot be picked.
  const Opt = ({ k, v, label }) => { const n = rows.filter((r) => fits(r, k) && FIT[k](r, v)).length; return <option key={v} value={v} disabled={!n && f[k] !== v}>{label} ({num(n, lang)})</option>; };
  const base = rows.filter((r) => {
    if (words.length) { const h = plain(`${r.s.name.en} ${r.s.name.fa} ${r.s.id}`).split(" "); return words.every((x) => h.some((y) => y.startsWith(x))); }
    return fits(r);
  }).sort((a, b) => (a.res?.v === "no") - (b.res?.v === "no") || (a.w.state === "closed") - (b.w.state === "closed") || (a.res ? V[a.res.v] - V[b.res.v] : 0) || O[a.w.state] - O[b.w.state] || a.w.sort.localeCompare(b.w.sort));
  const mine = rows.filter((r) => list.includes(r.s.id)), n = { "": base.length, yes: 0, check: 0, no: 0, list: mine.length }; base.forEach((r) => { if (r.res) n[r.res.v]++; });
  const shown = f.tab === "list" ? mine : f.tab && me ? base.filter((r) => r.res?.v === f.tab) : base;
  const tabs = [["", "tabAll"], ...(me ? [["yes", "yes"], ["check", "check"], ["no", "no"]] : []), ...(mine.length || f.tab === "list" ? [["list", "myList"]] : [])];
  return <>
    <PageHead title={t("h1")}>{phone && !me && <a className="begin" href="#/me"><UserRound size={15} aria-hidden="true" />{t("begin")}</a>}</PageHead>{me && <p className="mine">{t("forYou")}: <b>{cname(me.nat, lang)}{lang === "fa" ? "، " : ", "}{t(me.want)}</b> <a href="#/me">{t("change")}</a></p>}
    <div className="finder">
      {!phone && <><section className="byname"><label className="field"><span>{t("search")}</span><input type="search" value={f.q} onChange={(e) => byName(e.target.value)} placeholder={t("searchPh")} /></label></section>
      <p className="or"><span>{t("or")}</span></p></>}
      <section className="filters" aria-label={t("choices")}><h2>{t(phone ? "choicesPhone" : "choices")}</h2>
        <Select label={t("degree")} value={f.level} onChange={set("level")}><option value="">{t("all")}</option>{["H", "B", "M", "P", "L"].map((l) => Opt({ k: "level", v: l, label: t(l) }))}</Select>
        <Select label={t("country")} value={f.country} onChange={set("country")}><option value="">{t("all")}</option>{places.map(([c, n]) => Opt({ k: "country", v: c, label: n }))}</Select>
        <Select label={t("funding")} value={f.fund} onChange={set("fund")}><option value="">{t("all")}</option>{["full", "partial", "tuition", "varies"].map((l) => Opt({ k: "fund", v: l, label: t(l) }))}</Select>
        <Select label={t("intake")} value={f.date} onChange={set("date")}><option value="">{t("all")}</option>{[["open", t("openNow")], ["likely", t("likely")], ["soon", t("soon")], ["notclosed", t("notClosed")], ...intakes.map((i) => [i, `${t("startYear")} ${num(i, lang)}`])].map(([v, l]) => Opt({ k: "date", v, label: l }))}</Select>
        <div className="chips">{["afghan", "women"].map((k) => <button key={k} aria-pressed={f.tag === k} disabled={f.tag !== k && !rows.some((r) => fits(r, "tag") && r.s[k])} onClick={() => set("tag")(f.tag === k ? "" : k)}>{t(k)}</button>)}</div>
      </section>
    </div>
    {phone && <div className="bar">{tabs.length > 1 ? null : <p className="count" role="status">{t("shown", { n: shown.length })}</p>}<label className="slim"><Search size={18} aria-hidden="true" /><input type="search" value={f.q} onChange={(e) => byName(e.target.value)} placeholder={t("searchSlim")} aria-label={t("search")} enterKeyHint="search" /></label></div>}
    {place && <button className="btn quiet place" onClick={() => setF({ ...start, level: "", country: place })}>{t("seePlace", { c: cname(place, lang), n: rows.filter((r) => r.s.country === place).length })}</button>}
    {tabs.length > 1 && <div className="tabsr" role="group" aria-label={t("result")}>{tabs.map(([k, l]) => { const I = ICON[k]; return <button key={k} className={k} aria-pressed={f.tab === k} onClick={() => setF((x) => ({ ...x, tab: k }))}>{I ? <I size={20} strokeWidth={3} aria-hidden="true" /> : k === "list" ? <Bookmark size={20} aria-hidden="true" /> : null}{t(l)} <b>{num(n[k], lang)}</b></button>; })}</div>}
    {(!phone || tabs.length > 1) && <p className={tabs.length > 1 ? "sr" : "count"} role="status">{t("shown", { n: shown.length })}</p>}
    {shown.length ? <Rows rows={shown} whole={whole} t={t} lang={lang} /> : <div className="empty"><h2>{t(f.tab ? "emptyTab" : "none")}</h2><p>{t(f.q ? "noName" : "noneTip")}</p><button className="btn" onClick={() => setF(F0)}>{t("clear")}</button></div>}
  </>;
}

const MARK = { ok: Check, no: X, ask: CircleHelp, info: Info, warn: Ban };
// Every rule of one scholarship, for all its levels. Rules we could not confirm are named, not hidden.
function ruleRows(s, t, lang, want) {
  const sep = lang === "fa" ? "، " : ", ", nm = (l) => l.map((c) => cname(c, lang)).sort((a, b) => a.localeCompare(b, lang)).join(sep), rows = [], gone = [];
  const per = (fn) => { const v = s.levels.map((l) => [l, fn(l)]).filter((x) => x[1]); if (!v.length) return null; if (s.levels.length === 1 || (v.length === s.levels.length && v.every((x) => x[1] === v[0][1]))) return <p>{v[0][1]}</p>; return v.map(([l, x]) => <p key={l} className={want && want !== l ? "dim" : undefined}>{t(l)}: {x}</p>); };
  const add = (k, label, v) => (v ? rows.push([k, t(label), v]) : gone.push(t(label)));
  add("level", "lLevel", <p>{s.levels.map((l) => t(l)).join(sep)}</p>);
  const n = s.nat; add("nat", "lNat", n === "all" ? <p>{t("natAll")}</p> : n.only ? <><p>{t(n.othersAsk ? "natMore" : "natList", { n: n.only.length })}{n.levels ? ` (${n.levels.map((l) => t(l)).join(sep)})` : ""}</p>{n.only.length > 1 && n.only.length <= 5 ? <p className="dim">{nm(n.only)}</p> : n.only.length === 1 ? <p className="dim">{nm(n.only)}</p> : <details><summary>{t("seeList")}</summary><p>{nm(n.only)}</p></details>}</> : n.not && !n.ask ? (n.not.length < 6 ? <p>{t("natNot", { x: nm(n.not) })}</p> : <><p>{t("natNot", { x: t("natList", { n: n.not.length }) })}</p><details><summary>{t("seeList")}</summary><p>{nm(n.not)}</p></details></>) : <><p>{t("natSome")}</p>{s.natOk && <p className="dim">{t("rNat", { x: nm(s.natOk) })}</p>}</>);
  add("edu", "lEdu", <>{per((l) => t(eduKey[l]))}{s.noHigher && <p className="dim">{t("noHigher")}</p>}</>);
  add("age", "cAge", per((l) => ageText(s, l, t))); add("grade", "cGrade", per((l) => gradeText(s, l, t, lang))); add("eng", "cEng", s.ielts && <p>IELTS {num(s.ielts.toFixed(1), lang)}</p>); add("work", "cWork", s.work && <p>{t("yearsWork", { n: s.work })}</p>);
  if (s.women) add("women", "lWho", <p>{t("womenOnly")}</p>); if (s.refugee) add("refugee", "lWho", <p>{t("refugees")}</p>); if (s.live) add("live", "lLive", <p>{nm(s.live)}</p>); else if (s.liveHome) add("live", "lLive", <p>{t("liveHome")}</p>);
  if (s.apply === "nomination" || s.apply === "admission") add("apply", "lApply", <p>{t(s.apply === "nomination" ? "nominate" : "needAdm")}</p>);
  return { rows, gone };
}
function Detail({ id }) {
  const { t, lang, data, me, list, keep, setF } = use(); const [msg, setMsg] = useState(""); const s = data.scholarships.find((x) => x.id === id); const Back = lang === "fa" ? ArrowRight : ArrowLeft;
  const back = <a className="back" href="#/"><Back size={20} aria-hidden="true" />{t("back")}</a>;
  if (!s) return <>{back}<h1 tabIndex="-1">{t("notHere")}</h1></>;
  const sep = lang === "fa" ? "، " : ", ", res = check(s, me, data, t, lang), w = when(s), i = lang === "fa" ? 1 : 0, visa = !me && data.visa?.[s.country], { rows, gone } = ruleRows(s, t, lang, me?.want);
  const points = res ? res.items.filter((x) => ["no", "warn", "ask"].includes(x.state)) : [], by = (k) => (res ? res.items.filter((x) => x.k === k && !(k === "age" && x.state === "info")) : []), kept = list.includes(id), KI = kept ? BookmarkCheck : Bookmark;
  const share = async () => { const d = { title: s.name[lang], url: window.location.href }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); setMsg(t("copied")); } } catch {} };
  const others = data.scholarships.filter((x) => x.id !== id).map((x) => ({ s: x, w: when(x), res: check(x, me, data, t, lang) })).filter((x) => x.w.state !== "closed" && (me ? x.res?.v === "yes" : x.s.levels.some((l) => s.levels.includes(l)) && ["open", "rolling", "soon", "likely", "next"].includes(x.w.state)))
    .sort((a, b) => (b.s.country === s.country) - (a.s.country === s.country) || (b.s.fund === s.fund) - (a.s.fund === s.fund) || a.w.sort.localeCompare(b.w.sort)).slice(0, 3);
  return <article className="detail">{back}
    <h1 tabIndex="-1"><Name s={s} lang={lang} /></h1><p className="facts"><span>{cname(s.country, lang)}</span><span>{s.levels.map((l) => t(l)).join(sep)}</span><span className={`fund ${s.fund}`}>{t(s.fund)}</span></p>
    {res ? <section className={`panel result ${res.v}`}><h2 className="sr">{t("result")}</h2><Verdict v={res.v} /><p className="lead">{t(res.v + "Long")}</p>{points.length > 0 && <ul className="marks">{points.map((x) => { const I = MARK[x.state]; return <li key={x.text} className={x.state}><I size={22} strokeWidth={2.6} aria-hidden="true" /><span>{x.text}</span></li>; })}</ul>}<p className="fine">{t("decide")}</p></section>
      : <section className="ask"><div><h2>{t("askMe")}</h2><p>{t("askMe2")}</p></div><a className="btn" href={`#/me/${id}`}>{t("go1")}</a></section>}
    {visa && <p className="alert"><TriangleAlert size={22} aria-hidden="true" /><span>{visa.text[lang]}</span></p>}
    <div className="two">
      <section><h2>{t("dates")}</h2>{s.cycles ? <ul className="cycles">{s.cycles.filter((c) => !c.expected).map((c) => <li key={c.closes || c.intake}><b>{t("start2")} {num(c.intake, lang)}</b>{c.opens && <span>{t("opens")}: {dateLong(c.opens, lang)}</span>}<span>{t("closes")}: {c.closes ? dateLong(c.closes, lang) : t("noEnd")}{c.closes < today() && ` (${t("closed")})`}</span></li>)}</ul> : <p>{t({ rolling: "always", varies: "byCourse" }[w.state] || "noDate")}</p>}{w.c?.auto && ["open", "soon"].includes(w.state) && <p className="fine">{t("autoRead")}</p>}{w.state === "likely" && <p className="exp">{t("likelyLong")}</p>}{(w.state === "next" || w.state === "closed") && (() => { const g = w.next || (w.state === "next" && w.c); return <p className={w.state === "closed" ? "closedline" : "exp"}>{w.state === "closed" && `${t("closed")}. `}{g ? t(g.opens ? "nextLong" : "nextEndLong", { m: monthOf(g.opens || g.closes, lang) }) : `${t("next")}: ${t("noDate")}`}</p>; })()}</section>
      <section><h2>{t("covers")}</h2>{s.covers ? <ul className="ticks">{s.covers.map((c) => <li key={c}><Check size={20} aria-hidden="true" />{t("c_" + c)}</li>)}</ul> : <p>{t(s.fund + "Hint")}. {t("coversUn")}</p>}</section>
      <section className="wide"><h2>{t("important")}</h2><p>{s.note[lang]}</p></section>
    </div>
    <section className="rulebox"><h2>{t("rulesH")}</h2>{res && <p className="fine">{t("rulesMine")}</p>}
      <dl className={res ? "rl" : "rl plain"}>{rows.map(([k, label, v]) => <div key={k}><dt>{label}</dt><dd className="val">{v}</dd>{res && <dd>{by(k).map((x) => { const I = MARK[x.state]; return <p key={x.text} className={`mk ${x.state}`}><I size={20} strokeWidth={2.8} aria-hidden="true" /><span>{x.text}</span></p>; })}</dd>}</div>)}</dl>
      {gone.length > 0 && <p className="fine">{t("unknownRules", { x: gone.join(sep) })}</p>}</section>
    <div className="two">
      <section><h2>{t("how")}</h2><ol className="how">{DICT["a_" + s.apply][i].map((x) => <li key={x}>{x}</li>)}</ol></section>
      <section><h2>{t("docs")}</h2>{!s.docs && <p className="fine">{t("docsGeneral")}</p>}<ul className="ticks">{(s.docs || ["passport", "transcripts", "certificates", "english", "cv", "references", "statement"]).map((d) => <li key={d}><Check size={20} aria-hidden="true" />{t("d_" + d)}</li>)}</ul>{(!s.docs || s.docs.includes("statement") || LETTER_IN_FORM.includes(id)) && <a className="btn quiet wl" href={`#/letter/${id}`}><PenLine size={18} aria-hidden="true" />{t("writeL")}</a>}</section>
    </div>
    <div className="act"><a className="btn big" href={s.url} target="_blank" rel="noopener noreferrer">{t("official")}<ExternalLink size={20} aria-hidden="true" /><span className="sr"> ({t("newTab")})</span></a><button className="btn quiet big" aria-pressed={kept} onClick={() => keep(id)}><KI size={20} aria-hidden="true" />{t(kept ? "kept" : "keep")}</button><button className="btn quiet big" onClick={share}><Share2 size={20} aria-hidden="true" />{t("share")}</button><span role="status">{msg}</span></div>
    <p className="safe"><ShieldCheck size={22} aria-hidden="true" />{t("free")}</p><p className="fine">{t(s.src === "official" ? "srcOfficial" : "srcReported")} {t("checked")}: {dateLong(s.checked, lang)}</p>
    {others.length > 0 && <section className="more"><h2>{t(me ? "more" : "moreAny")}</h2><ul>{others.map((x) => <li key={x.s.id}><a href={`#/s/${x.s.id}`}>{x.res && <Verdict v={x.res.v} />}<b>{x.s.name[lang]}</b><span>{cname(x.s.country, lang)}</span><span className={`fund ${x.s.fund}`}>{t(x.s.fund)}</span></a></li>)}</ul>{me && <a className="btn quiet" href="#/" onClick={() => setF({ ...F0, level: me.want, tab: "yes" })}>{t("seeAllYes")}</a>}</section>}
  </article>;
}

const Q = ["nat", "live", "sex", "born", "edu", "want", "grade", "eng", "work"], QT = { nat: "qNat", live: "qLive", sex: "qSex", born: "qBorn", edu: "qEdu", want: "qWant", grade: "qGrade", eng: "qEng", work: "qWork" }, HINT = { sex: "hSex", born: "hBorn", edu: "hEdu", grade: "hGrade" }, NEEDED = ["nat", "edu", "want"];
function Me({ from }) {
  const { t, me, setMe, saveBad, lang, list, keep } = use(); const [m, setM] = useState(me || {}), [i, setI] = useState(me ? -1 : 0), [one, setOne] = useState(false), [e, setE] = useState(""), h = useRef(), was = useRef(i);
  useEffect(() => { if (was.current !== i) { was.current = i; h.current?.focus(); } }, [i]);
  if (i < 0 && me) return <Summary onEdit={(k) => { setM(me); setOne(true); setI(k); }} onClear={() => { list.forEach(keep); saveList([]); try { localStorage.removeItem("scholarai:letter"); } catch {} setMe(null); setM({}); setOne(false); setI(0); }} />;
  const k = Q[Math.max(i, 0)], last = i === Q.length - 1;
  const finish = (n) => { setMe(n); setOne(false); setI(-1); if (from) go(`/s/${from}`); window.scrollTo(0, 0); };
  const next = (patch) => { const n = { ...m, ...patch }; setM(n); setE(""); if (one) finish(n); else if (last) finish(n); else setI(i + 1); };
  const pick = (key, opts, cols) => <div className={`opts ${cols || ""}`}>{opts.map(([v, l]) => <button type="button" key={String(v)} aria-pressed={m[key] === v} onClick={() => next({ [key]: v })}>{l}</button>)}</div>;
  const land = (key, quick) => { const other = m[key] && !quick.includes(m[key]); return <>{pick(key, quick.map((c) => [c, cname(c, lang)]))}<Select label={t("another")} value={other ? m[key] : ""} onChange={(v) => v && next({ [key]: v })}><option value="">{t("choose")}</option>{countries(lang).filter(([c]) => !quick.includes(c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select></>; };
  const wantOpts = ["B", "M", "P", "H", "L"].map((x) => [x, t(x)]);
  const clear = { live: { live: undefined }, sex: { sex: undefined }, born: { born: undefined }, grade: { mark: undefined, scale: undefined }, eng: { eng: undefined, ielts: undefined }, work: { work: undefined } };
  return <><PageHead title={t("h3")} /><p className="private"><ShieldCheck size={20} aria-hidden="true" /><span>{t("sub3")}</span></p>
    <section className="wizard"><header className="whead"><h2>{t("start")}</h2><p>{t("askMe2")}</p></header>{!one && <><p className="stepno">{t("step", { a: i + 1, b: Q.length })}</p><progress max={Q.length} value={i + 1} aria-hidden="true" /></>}
      <h3 tabIndex="-1" ref={h}>{t(QT[k])}</h3>{HINT[k] && <p className="hint" id="hint">{t(HINT[k])}</p>}
      {k === "nat" && land("nat", ["AF"])}{k === "live" && land("live", ["AF", "PK", "IR", "TR", "TJ", "UZ"])}{k === "sex" && pick("sex", [["f", t("woman")], ["m", t("man")]])}
      {k === "born" && <NumForm label={t(QT.born)} init={m.born || ""} parse={toYear} bad={t("badYear")} show={(y) => t("bornIs", { y })} e={e} setE={setE} ok={(y) => next({ born: y })} max="4" />}
      {k === "edu" && pick("edu", ["N", "S", "B", "M", "P"].map((x) => [x, t(x)]))}{k === "want" && pick("want", wantOpts)}
      {k === "grade" && <><div className="opts seg">{["pct", "gpa"].map((x) => <button type="button" key={x} aria-pressed={(m.scale || "pct") === x} onClick={() => { setM({ ...m, scale: x, mark: undefined }); setE(""); }}>{t(x)}</button>)}</div><NumForm key={m.scale || "pct"} label={t(m.scale || "pct")} init={m.mark || ""} parse={(v) => { const n = toNum(v), g = m.scale === "gpa"; return n >= 1 && n <= (g ? 4 : 100) ? n : NaN; }} bad={t(m.scale === "gpa" ? "badGpa" : "badPct")} e={e} setE={setE} ok={(v) => next({ mark: v, scale: m.scale || "pct" })} max="5" /></>}
      {k === "eng" && <><div className="opts">{[["none", t("engNo")], ["ielts", t("engIelts")], ["other", t("engOther")]].map(([v, l]) => <button type="button" key={v} aria-pressed={m.eng === v} onClick={() => (v === "ielts" ? setM({ ...m, eng: v }) : next({ eng: v, ielts: undefined }))}>{l}</button>)}</div>{m.eng === "ielts" && <NumForm label={t("ieltsScore")} init={m.ielts || ""} parse={(v) => { const n = toNum(v); return n >= 1 && n <= 9 ? n : NaN; }} bad={t("badIelts")} e={e} setE={setE} ok={(v) => next({ ielts: v })} max="3" />}</>}
      {k === "work" && pick("work", [0, 1, 2, 3].map((x) => [x, t("w" + x)]))}
      <div className="wnav">{(i > 0 || one) && <button className="btn quiet" onClick={() => { setE(""); if (one) { setOne(false); setI(-1); } else setI(i - 1); }}>{t("backBtn")}</button>}{!NEEDED.includes(k) && <button className="link" onClick={() => next(clear[k])}>{t("skipQ")}</button>}{NEEDED.includes(k) && m[k] && !one && <button className="btn" onClick={() => next({})}>{t("nextBtn")}</button>}</div>
    </section>{saveBad && <p className="alert" role="alert">{t("notSaved")}</p>}</>;
}
function NumForm({ label, init, parse, bad, show, e, setE, ok, max }) {
  const { t } = use(); const [v, setV] = useState(String(init)); const n = parse(v);
  return <form className="numform" noValidate onSubmit={(x) => { x.preventDefault(); Number.isNaN(n) ? setE(bad) : ok(n); }}><label><span className="sr">{label}</span><input inputMode="decimal" dir="ltr" autoComplete="off" maxLength={max} value={v} aria-invalid={!!e} aria-describedby="numerr" onChange={(x) => { setV(x.target.value); setE(""); }} /></label><button className="btn">{t("nextBtn")}</button><p id="numerr" role="alert" className={e ? "err" : "hint"}>{e || (show && !Number.isNaN(n) ? show(n) : "")}</p></form>;
}
function Summary({ onEdit, onClear }) {
  const { t, lang, me, saveBad, data, setF } = use(); const c = { yes: 0, check: 0 }; data.scholarships.forEach((s) => { const x = check(s, me, data, t, lang); if (x && x.v !== "no") c[x.v]++; }); const pc = lang === "fa" ? "٪" : "%";
  const val = { nat: cname(me.nat, lang), live: me.live && cname(me.live, lang), sex: me.sex && t(me.sex === "f" ? "woman" : "man"), born: me.born && num(me.born, lang), edu: t(me.edu), want: t(me.want), grade: me.mark && (me.scale === "gpa" ? t("cgpa", { n: me.mark }) : num(me.mark, lang) + pc), eng: me.eng && (me.eng === "ielts" ? `IELTS ${me.ielts ? num(me.ielts, lang) : ""}` : t(me.eng === "none" ? "engNo" : "engOther")), work: me.work !== undefined && t("w" + me.work) };
  return <><PageHead title={t("h3")} /><p className="private"><ShieldCheck size={20} aria-hidden="true" /><span>{t("sub3")}</span></p>{saveBad ? <p className="alert" role="alert">{t("notSaved")}</p> : <p className="okline" role="status"><Check size={22} strokeWidth={3} aria-hidden="true" />{t("saved")}</p>}
    <div className="found"><h2>{t("start")}</h2><p>{t("found", { x: t(me.want) })}</p><ul><li><Verdict v="yes" /> <b>{num(c.yes, lang)}</b></li><li><Verdict v="check" /> <b>{num(c.check, lang)}</b></li></ul><a className="btn" href="#/" onClick={() => setF({ ...F0, level: me.want })}>{t("seeResults")}</a></div>
    <dl className="sum">{Q.map((k, i) => <div key={k}><dt>{t(QT[k])}</dt><dd>{val[k] || <span className="nf">{t("noAnswer")}</span>}</dd><button className="link" onClick={() => onEdit(i)}>{t("change")}<span className="sr"> {t(QT[k])}</span></button></div>)}</dl>
    <button className="link danger" onClick={() => { if (confirm(t("delAsk"))) onClear(); }}>{t("del")}</button></>;
}
