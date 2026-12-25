import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Ban, Check, CircleHelp, ExternalLink, GraduationCap, Info, Languages, ListChecks, Search, Share2, ShieldCheck, TriangleAlert, UserRound, X } from "lucide-react";
import { DICT, makeT, num } from "./i18n.js";
import { cname, countries, isSpecial } from "./countries.js";
import { findPlace, plain } from "./find.js";
import { ageText, check, dateBlock, dateLong, eduKey, gradeText, loadMe, natState, saveMe, toNum, toYear, usable, visaFor, when } from "./logic.js";

const Ctx = createContext(); const use = () => useContext(Ctx);
const route = () => window.location.hash.replace(/^#\/?/, "").split("/");
const go = (p) => { window.location.hash = p; };
const firstLang = () => { try { const l = localStorage.getItem("scholarai:lang"); if (l === "en" || l === "fa") return l; } catch {} return /^(fa|ps|prs)/i.test(navigator.language || "") ? "fa" : "en"; };
const F0 = { q: "", level: "", country: "", fund: "", date: "", tag: "", mine: false };

export default function App() {
  const [lang, setLang] = useState(firstLang), [me, setMeState] = useState(loadMe), [r, setR] = useState(route), [data, setData] = useState(null), [err, setErr] = useState(false), [saveBad, setSaveBad] = useState(false);
  const [f, setF] = useState(() => ({ ...F0, level: loadMe()?.want || "" })); const first = useRef(true);
  const t = useMemo(() => makeT(lang), [lang]);
  const load = () => { setErr(false); fetch("./data/scholarships.json", { cache: "no-cache" }).then((x) => { if (!x.ok) throw 0; return x.json(); }).then((d) => setData({ ...d, scholarships: d.scholarships.filter(usable) })).catch(() => setErr(true)); };
  useEffect(load, []);
  useEffect(() => { const h = () => setR(route()); window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h); }, []);
  useEffect(() => { document.documentElement.lang = lang === "fa" ? "fa-AF" : "en"; document.documentElement.dir = lang === "fa" ? "rtl" : "ltr"; try { localStorage.setItem("scholarai:lang", lang); } catch {} }, [lang]);
  useEffect(() => { const h = document.querySelector("main h1"); document.title = (h ? h.textContent + " | " : "") + "ScholarAI"; if (first.current) { if (h) first.current = false; return; } window.scrollTo(0, 0); h?.focus({ preventScroll: true }); }, [r.join("/"), !!data]);
  const setMe = (m) => { setMeState(m); setSaveBad(!saveMe(m)); setF({ ...F0, level: m?.want || "" }); };
  const tab = r[0] === "eligibility" ? 1 : r[0] === "me" ? 2 : 0;
  const nav = [["", "tab1", Search], ["eligibility", "tab2", ListChecks], ["me", "tab3", UserRound]];
  const Nav = ({ cls }) => <nav className={cls} aria-label={t("main")}>{nav.map(([p, k, I], i) => <a key={k} href={`#/${p}`} aria-current={tab === i ? "page" : undefined}><I size={22} aria-hidden="true" /><span>{t(k)}</span></a>)}</nav>;
  return <Ctx.Provider value={{ lang, t, me, setMe, data, f, setF, saveBad }}>
    <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.getElementById("content").focus(); }}>{t("skip")}</a>
    <header className="top"><div className="wrap"><a className="brand" href="#/"><span className="logo"><GraduationCap size={24} aria-hidden="true" /></span><bdi>ScholarAI</bdi></a><Nav cls="tabs" /><button className="lang" onClick={() => setLang(lang === "fa" ? "en" : "fa")} lang={lang === "fa" ? "en" : "fa"}><Languages size={20} aria-hidden="true" />{t("other")}</button></div></header>
    <main id="content" tabIndex="-1" className="wrap">
      {err ? <div className="empty" role="alert"><p>{t("loadErr")}</p><button className="btn" onClick={load}>{t("retry")}</button></div> : !data ? <p className="empty" role="status">{t("loading")}</p>
        : r[0] === "s" ? <Detail key={r[1]} id={r[1]} /> : tab === 1 ? <Rules /> : tab === 2 ? <Me /> : <List />}
    </main>
    <footer className="wrap foot"><p>{t("foot")}</p>{data && <p>{t("updated")}: {dateLong(data.updated, lang)}</p>}</footer>
    <Nav cls="bottom" />
  </Ctx.Provider>;
}

const ICON = { yes: Check, no: X, check: CircleHelp };
const Verdict = ({ v }) => { const { t } = use(); const I = ICON[v]; return <span className={`verdict ${v}`}><I size={20} strokeWidth={3} aria-hidden="true" />{t(v)}</span>; };
const Select = ({ label, value, onChange, children }) => <label className="field"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select></label>;
const Name = ({ s }) => { const { lang } = use(); return <>{s.name[lang]}{lang === "fa" && <small dir="ltr" lang="en">{s.name.en}</small>}</>; };

function DateBox({ s }) {
  const { t, lang } = use(); const w = when(s); const key = { rolling: "always", varies: "byCourse", unknown: "noDate" }[w.state];
  if (key) return <div className={`date ${w.state}`}><strong className="words">{t(key)}</strong></div>;
  const d = w.state === "soon" ? w.c.opens : w.c.closes; const b = dateBlock(d, lang);
  return <div className={`date ${w.state}${w.state === "open" && w.left <= 14 ? " near" : ""}`}><span>{t(w.state === "soon" ? "opens" : w.state === "closed" ? "closed" : "closes")}</span><strong>{b.day}</strong><span>{b.mon}</span><small>{b.sub}</small>{w.state === "open" && <em>{w.left ? t("daysLeft", { n: w.left }) : t("today")}</em>}</div>;
}

function List() {
  const { t, lang, data, me, f, setF } = use(); const start = { ...F0, level: me?.want || "" };
  // Name search and the choices are two separate ways to look. Using one clears the other, so they can never disagree.
  const set = (k) => (v) => setF((x) => ({ ...x, q: "", [k]: v })); const byName = (v) => setF(v.trim() ? { ...F0, q: v } : { ...start, q: v });
  const rows = useMemo(() => data.scholarships.map((s) => ({ s, w: when(s), res: check(s, me, data, t, lang) })), [data, me, lang]);
  const places = useMemo(() => [...new Set(data.scholarships.map((s) => s.country))].map((c) => [c, cname(c, lang)]).sort((a, b) => isSpecial(b[0]) - isSpecial(a[0]) || a[1].localeCompare(b[1], lang)), [data, lang]);
  const intakes = [...new Set(data.scholarships.flatMap((s) => (s.cycles || []).map((c) => c.intake)))].sort().reverse();
  const O = { open: 0, soon: 1, rolling: 0, varies: 2, unknown: 3, closed: 4 }, V = { yes: 0, check: 1, no: 2 };
  const words = plain(f.q).split(" ").filter(Boolean), place = findPlace(f.q, places.map(([c]) => c));
  const FIT = {
    level: ({ s }, v) => s.levels.includes(v), country: ({ s }, v) => s.country === v, fund: ({ s }, v) => s.fund === v, tag: ({ s }, v) => !!s[v], mine: ({ res }) => !res || res.v !== "no",
    date: ({ s, w }, v) => (v === "open" ? w.state === "open" || w.state === "rolling" : v === "soon" ? w.state === "soon" : v === "notclosed" ? w.state !== "closed" : (s.cycles || []).some((c) => c.intake === v)),
  };
  const fits = (row, skip) => Object.keys(FIT).every((k) => k === skip || !f[k] || FIT[k](row, f[k]));
  // How many results each choice would give with the other choices kept. Choices that give none cannot be picked.
  const Opt = ({ k, v, label }) => { const n = rows.filter((r) => fits(r, k) && FIT[k](r, v)).length; return <option key={v} value={v} disabled={!n && f[k] !== v}>{label} ({num(n, lang)})</option>; };
  const shown = rows.filter((r) => {
    if (words.length) { const h = plain(`${r.s.name.en} ${r.s.name.fa} ${r.s.id}`).split(" "); return words.every((x) => h.some((y) => y.startsWith(x))); }
    return fits(r);
  }).sort((a, b) => (a.res?.v === "no") - (b.res?.v === "no") || O[a.w.state] - O[b.w.state] || a.w.sort.localeCompare(b.w.sort) || (a.res ? V[a.res.v] - V[b.res.v] : 0));
  const count = { yes: 0, check: 0 }; shown.forEach((x) => { if (x.res && x.res.v !== "no") count[x.res.v]++; });
  return <>
    <div className="hero"><h1 tabIndex="-1">{t("h1")}</h1>{me ? <div className="mine"><p>{t("forYou")}: <b>{cname(me.nat, lang)}{lang === "fa" ? "، " : ", "}{t(me.want)}</b> <a href="#/me">{t("change")}</a></p><ul><li><Verdict v="yes" /> <b>{num(count.yes, lang)}</b></li><li><Verdict v="check" /> <b>{num(count.check, lang)}</b></li></ul></div> : <><p>{t("sub1")}</p><a className="btn big" href="#/me">{t("start")}</a></>}</div>
    <div className="finder">
      <section className="byname"><label className="field"><span>{t("search")}</span><input type="search" value={f.q} onChange={(e) => byName(e.target.value)} placeholder={t("searchPh")} /></label></section>
      <p className="or"><span>{t("or")}</span></p>
      <section className="filters" aria-label={t("choices")}><h2>{t("choices")}</h2>
        <Select label={t("degree")} value={f.level} onChange={set("level")}><option value="">{t("all")}</option>{["H", "B", "M", "P", "L"].map((l) => Opt({ k: "level", v: l, label: t(l) }))}</Select>
        <Select label={t("country")} value={f.country} onChange={set("country")}><option value="">{t("all")}</option>{places.map(([c, n]) => Opt({ k: "country", v: c, label: n }))}</Select>
        <Select label={t("funding")} value={f.fund} onChange={set("fund")}><option value="">{t("all")}</option>{["full", "partial", "tuition", "varies"].map((l) => Opt({ k: "fund", v: l, label: t(l) }))}</Select>
        <Select label={t("intake")} value={f.date} onChange={set("date")}><option value="">{t("all")}</option>{[["open", t("openNow")], ["soon", t("soon")], ["notclosed", t("notClosed")], ...intakes.map((i) => [i, `${t("startYear")} ${num(i, lang)}`])].map(([v, l]) => Opt({ k: "date", v, label: l }))}</Select>
        <div className="chips">{["afghan", "women"].map((k) => <button key={k} aria-pressed={f.tag === k} disabled={f.tag !== k && !rows.some((r) => fits(r, "tag") && r.s[k])} onClick={() => set("tag")(f.tag === k ? "" : k)}>{t(k)}</button>)}{me && <button aria-pressed={f.mine} disabled={!f.mine && !rows.some((r) => fits(r, "mine") && FIT.mine(r))} onClick={() => set("mine")(!f.mine)}>{t("onlyMine")}</button>}</div>
      </section>
    </div>
    {place && <button className="btn quiet place" onClick={() => setF({ ...start, level: "", country: place })}>{t("seePlace", { c: cname(place, lang), n: rows.filter((r) => r.s.country === place).length })}</button>}
    <p className="count" role="status">{t("shown", { n: shown.length })}</p>
    {shown.length ? <ul className="rows">{shown.map(({ s, w, res }) => <li key={s.id} className={res ? res.v : "plain"}><a href={`#/s/${s.id}`}>
      <DateBox s={s} />
      <div className="body"><h2><Name s={s} /></h2><p className="facts"><span>{cname(s.country, lang)}</span><span>{s.levels.map((l) => t(l)).join(lang === "fa" ? "، " : ", ")}</span><span className={`fund ${s.fund}`}>{t(s.fund)}</span>{w.c && <span>{t("start2")} {num(w.c.intake, lang)}</span>}</p>{res?.why && <p className="why">{res.why}</p>}</div>
      <div className="end">{res && <Verdict v={res.v} />}<span className="see">{t("see")}</span></div>
    </a></li>)}</ul> : <div className="empty"><h2>{t("none")}</h2><p>{t(f.q ? "noName" : "noneTip")}</p><button className="btn" onClick={() => setF(F0)}>{t("clear")}</button></div>}
  </>;
}

const MARK = { ok: Check, no: X, ask: CircleHelp, info: Info, warn: Ban };
function Detail({ id }) {
  const { t, lang, data, me } = use(); const [msg, setMsg] = useState(""); const s = data.scholarships.find((x) => x.id === id); const Back = lang === "fa" ? ArrowRight : ArrowLeft;
  const back = <a className="back" href="#/"><Back size={20} aria-hidden="true" />{t("back")}</a>;
  if (!s) return <>{back}<h1 tabIndex="-1">{t("notHere")}</h1></>;
  const res = check(s, me, data, t, lang), w = when(s); const i = lang === "fa" ? 1 : 0; const visa = !me && data.visa?.[s.country];
  const share = async () => { const d = { title: s.name[lang], url: window.location.href }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); setMsg(t("copied")); } } catch {} };
  return <article className="detail">{back}
    <h1 tabIndex="-1"><Name s={s} /></h1><p className="facts"><span>{cname(s.country, lang)}</span><span>{s.levels.map((l) => t(l)).join(lang === "fa" ? "، " : ", ")}</span><span className={`fund ${s.fund}`}>{t(s.fund)}</span></p>
    {res ? <section className={`panel result ${res.v}`}><h2 className="sr">{t("result")}</h2><Verdict v={res.v} /><p className="lead">{t(res.v + "Long")}</p><ul className="marks">{res.items.map((x) => { const I = MARK[x.state]; return <li key={x.text} className={x.state}><I size={22} strokeWidth={2.6} aria-hidden="true" /><span>{x.text}</span></li>; })}</ul><p className="fine">{t("decide")}</p></section>
      : <section className="panel cta"><p className="lead">{t("sub1")}</p><a className="btn" href="#/me">{t("start")}</a></section>}
    {visa && <p className="alert"><TriangleAlert size={22} aria-hidden="true" /><span>{visa.text[lang]}</span></p>}
    <div className="two">
      <section><h2>{t("dates")}</h2>{s.cycles ? <ul className="cycles">{s.cycles.map((c) => <li key={c.closes}><b>{t("start2")} {num(c.intake, lang)}</b>{c.opens && <span>{t("opens")}: {dateLong(c.opens, lang)}</span>}<span>{t("closes")}: {dateLong(c.closes, lang)}</span></li>)}</ul> : <p>{t({ rolling: "always", varies: "byCourse" }[w.state] || "noDate")}</p>}{w.state === "closed" && <p className="closedline">{t("closed")}. {t("next")}: {t("noDate")}</p>}</section>
      <section><h2>{t("covers")}</h2>{s.covers ? <ul className="ticks">{s.covers.map((c) => <li key={c}><Check size={20} aria-hidden="true" />{t("c_" + c)}</li>)}</ul> : <p>{t(s.fund + "Hint")}. {t("coversUn")}</p>}</section>
      <section className="wide"><h2>{t("important")}</h2><p>{s.note[lang]}</p></section>
      <section><h2>{t("how")}</h2><ol className="how">{DICT["a_" + s.apply][i].map((x) => <li key={x}>{x}</li>)}</ol></section>
      <section><h2>{t("docs")}</h2>{!s.docs && <p className="fine">{t("docsGeneral")}</p>}<ul className="ticks">{(s.docs || ["passport", "transcripts", "certificates", "english", "cv", "references", "statement"]).map((d) => <li key={d}><Check size={20} aria-hidden="true" />{t("d_" + d)}</li>)}</ul></section>
    </div>
    <div className="act"><a className="btn big" href={s.url} target="_blank" rel="noopener noreferrer">{t("official")}<ExternalLink size={20} aria-hidden="true" /><span className="sr"> ({t("newTab")})</span></a><button className="btn quiet big" onClick={share}><Share2 size={20} aria-hidden="true" />{t("share")}</button><span role="status">{msg}</span></div>
    <p className="safe"><ShieldCheck size={22} aria-hidden="true" />{t("free")}</p><p className="fine">{t(s.src === "official" ? "srcOfficial" : "srcReported")} {t("checked")}: {dateLong(s.checked, lang)}</p>
  </article>;
}

function Rules() {
  const { t, lang, data, me } = use(); const [nat, setNat] = useState(me?.nat || "AF"), [lv, setLv] = useState(me?.want || "M"), [ct, setCt] = useState(""); const sep = lang === "fa" ? "، " : ", ";
  const list = data.scholarships.filter((s) => s.levels.includes(lv) && (!ct || s.country === ct)); const places = [...new Set(data.scholarships.map((s) => s.country))].map((c) => [c, cname(c, lang)]).sort((a, b) => a[1].localeCompare(b[1], lang));
  const O = { ok: 0, ask: 1, no: 2 }; const ns = (s) => (s.nat.levels && !s.nat.levels.includes(lv) ? "ask" : natState(s, nat)); const rank = (s) => O[ns(s)] + (ns(s) !== "no" && visaFor(data, s, { nat }) ? 1.5 : 0); list.sort((a, b) => rank(a) - rank(b) || a.name[lang].localeCompare(b.name[lang], lang));
  const Cell = ({ label, x }) => <td data-label={label} className={x ? undefined : "blank"}>{x || <span className="nf"><span aria-hidden="true">–</span><span className="sr">{t("notFound")}</span></span>}</td>;
  return <><h1 tabIndex="-1">{t("h2")}</h1><p className="intro">{t("sub2")}</p>
    <section className="filters three"><Select label={t("myCountry")} value={nat} onChange={setNat}>{countries(lang).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select><Select label={t("degree")} value={lv} onChange={setLv}>{["H", "B", "M", "P", "L"].map((l) => <option key={l} value={l}>{t(l)}</option>)}</Select><Select label={t("country")} value={ct} onChange={setCt}><option value="">{t("all")}</option>{places.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select></section>
    <p className="count" role="status">{t("shown", { n: list.length })}</p><p className="fine legend">{t("legend")}</p>
    {list.length ? <table className="rules"><thead><tr>{["cSch", "cNat", "cAge", "cEdu", "cGrade", "cEng", "cWork", "cOther"].map((k) => <th key={k} scope="col">{t(k)}</th>)}</tr></thead><tbody>{list.map((s) => { const n = ns(s), I = { ok: Check, ask: CircleHelp, no: X }[n], v = n !== "no" && visaFor(data, s, { nat });
      const other = [s.women && t("womenOnly"), s.refugee && t("refugees"), s.live && t("liveIn", { c: s.live.map((c) => cname(c, lang)).join(sep) }), s.apply === "nomination" && t("nominate"), s.noHigher && t("noHigher")].filter(Boolean);
      return <tr key={s.id}><th scope="row"><a href={`#/s/${s.id}`}>{s.name[lang]}</a><small>{cname(s.country, lang)}</small></th><td data-label={t("cNat")}><span className={`nat ${n}`}><I size={20} strokeWidth={3} aria-hidden="true" />{t({ ok: "can", ask: "ask", no: "cannot" }[n])}</span>{v && <span className="nat visa"><Ban size={18} aria-hidden="true" />{t("visaStop")}</span>}</td><Cell label={t("cAge")} x={ageText(s, lv, t)} /><Cell label={t("cEdu")} x={t(eduKey[lv])} /><Cell label={t("cGrade")} x={gradeText(s, lv, t, lang)} /><Cell label={t("cEng")} x={s.ielts && `IELTS ${num(s.ielts.toFixed(1), lang)}`} /><Cell label={t("cWork")} x={s.work && t("yearsWork", { n: s.work })} /><Cell label={t("cOther")} x={other.length > 0 && <ul>{other.map((o) => <li key={o}>{o}</li>)}</ul>} /></tr>; })}</tbody></table> : <div className="empty"><h2>{t("none")}</h2><p>{t("noneTip")}</p></div>}
  </>;
}

const Q = ["nat", "live", "sex", "born", "edu", "want", "grade", "eng", "work"], QT = { nat: "qNat", live: "qLive", sex: "qSex", born: "qBorn", edu: "qEdu", want: "qWant", grade: "qGrade", eng: "qEng", work: "qWork" }, HINT = { sex: "hSex", born: "hBorn", edu: "hEdu", grade: "hGrade" }, NEEDED = ["nat", "edu", "want"];
function Me() {
  const { t, lang, me, setMe, saveBad } = use(); const [m, setM] = useState(me || {}), [i, setI] = useState(me ? -1 : 0), [one, setOne] = useState(false), [e, setE] = useState(""), h = useRef(), was = useRef(i);
  useEffect(() => { if (was.current !== i) { was.current = i; h.current?.focus(); } }, [i]);
  if (i < 0 && me) return <Summary onEdit={(k) => { setM(me); setOne(true); setI(k); }} onClear={() => { setMe(null); setM({}); setOne(false); setI(0); }} />;
  const k = Q[Math.max(i, 0)], last = i === Q.length - 1;
  const finish = (n) => { setMe(n); setOne(false); setI(-1); window.scrollTo(0, 0); };
  const next = (patch) => { const n = { ...m, ...patch }; setM(n); setE(""); if (one) finish(n); else if (last) finish(n); else setI(i + 1); };
  const pick = (key, opts, cols) => <div className={`opts ${cols || ""}`}>{opts.map(([v, l]) => <button type="button" key={String(v)} aria-pressed={m[key] === v} onClick={() => next({ [key]: v })}>{l}</button>)}</div>;
  const land = (key, quick) => { const other = m[key] && !quick.includes(m[key]); return <>{pick(key, quick.map((c) => [c, cname(c, lang)]))}<Select label={t("another")} value={other ? m[key] : ""} onChange={(v) => v && next({ [key]: v })}><option value="">{t("choose")}</option>{countries(lang).filter(([c]) => !quick.includes(c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select></>; };
  const wantOpts = ["B", "M", "P", "H", "L"].map((x) => [x, t(x)]);
  const clear = { live: { live: undefined }, sex: { sex: undefined }, born: { born: undefined }, grade: { mark: undefined, scale: undefined }, eng: { eng: undefined, ielts: undefined }, work: { work: undefined } };
  return <><h1 tabIndex="-1">{t("h3")}</h1><p className="private"><ShieldCheck size={24} aria-hidden="true" /><span>{t("sub3")}</span></p>
    <section className="wizard">{!one && <><p className="stepno">{t("step", { a: i + 1, b: Q.length })}</p><progress max={Q.length} value={i + 1} aria-hidden="true" /></>}
      <h2 tabIndex="-1" ref={h}>{t(QT[k])}</h2>{HINT[k] && <p className="hint" id="hint">{t(HINT[k])}</p>}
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
  return <form className="numform" noValidate onSubmit={(x) => { x.preventDefault(); Number.isNaN(n) ? setE(bad) : ok(n); }}><label><span className="sr">{label}</span><input inputMode="decimal" dir="ltr" autoComplete="off" maxLength={max} value={v} aria-invalid={!!e} aria-describedby="numerr" onChange={(x) => { setV(x.target.value); setE(""); }} /></label><button className="btn big">{t("nextBtn")}</button><p id="numerr" role="alert" className={e ? "err" : "hint"}>{e || (show && !Number.isNaN(n) ? show(n) : "")}</p></form>;
}
function Summary({ onEdit, onClear }) {
  const { t, lang, me, saveBad } = use(); const pc = lang === "fa" ? "٪" : "%";
  const val = { nat: cname(me.nat, lang), live: me.live && cname(me.live, lang), sex: me.sex && t(me.sex === "f" ? "woman" : "man"), born: me.born && num(me.born, lang), edu: t(me.edu), want: t(me.want), grade: me.mark && (me.scale === "gpa" ? t("cgpa", { n: me.mark }) : num(me.mark, lang) + pc), eng: me.eng && (me.eng === "ielts" ? `IELTS ${me.ielts ? num(me.ielts, lang) : ""}` : t(me.eng === "none" ? "engNo" : "engOther")), work: me.work !== undefined && t("w" + me.work) };
  return <><h1 tabIndex="-1">{t("h3")}</h1><p className="private"><ShieldCheck size={24} aria-hidden="true" /><span>{t("sub3")}</span></p>{saveBad ? <p className="alert" role="alert">{t("notSaved")}</p> : <p className="okline" role="status"><Check size={22} strokeWidth={3} aria-hidden="true" />{t("saved")}</p>}
    <a className="btn big" href="#/">{t("seeResults")}</a>
    <dl className="sum">{Q.map((k, i) => <div key={k}><dt>{t(QT[k])}</dt><dd>{val[k] || <span className="nf">{t("noAnswer")}</span>}</dd><button className="link" onClick={() => onEdit(i)}>{t("change")}<span className="sr"> {t(QT[k])}</span></button></div>)}</dl>
    <button className="link danger" onClick={() => { if (confirm(t("delAsk"))) onClear(); }}>{t("del")}</button></>;
}
