import React, { useEffect, useMemo, useRef, useState } from "react";
import { Ban, Check, ChevronDown, CircleHelp, Copy, ExternalLink, PenLine, Pencil, Printer, ShieldCheck, Sparkles, X } from "lucide-react";
import { cname, countries } from "../countries.js";
import { num } from "../i18n.js";
import { dateLong } from "../logic.js";
import { AI, RULES, SEEN, aiIn, isEssays, parts as partsOf, rule } from "./rules.js";
import { idLike, review, words } from "./review.js";
import { EN, makeL } from "./texts.js";
import "./letter.css";

const KEY = "scholarai:letter", ANY = "any", PER = ["uni", "why", "gain"]; // answers that belong to one scholarship; the rest are shared by all letters
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === "object") return { a: d.a || {}, by: d.by || {} }; } catch {} return { a: {}, by: {} }; };
const store = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } };
const go = (p) => { window.location.hash = p; };
const has = (v) => !!(v && v.trim());

async function toClip(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const e = document.createElement("textarea"); e.value = text; e.style.cssText = "position:fixed;opacity:0"; document.body.append(e); e.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} e.remove(); return ok;
}

// The instruction for an AI service. Always in English, built only from the student's own answers.
function instruction({ s, own, get, qs, level, r }) {
  const max = own.max || r?.max, size = max ? `no more than ${max} words${r?.min ? ` and at least ${r.min}` : ""}` : r?.pages ? `no more than ${r.pages} pages (about 800 words)` : r?.min ? `about ${r.min + 50} to ${r.min + 200} words` : "about 500 words", P = partsOf(s?.id || ANY);
  return `Help me with a first draft of a motivation letter for a scholarship.

Rules:
1. Use only the facts in my answers. Do not invent or improve names, numbers, dates, places, marks, jobs, awards or feelings.
2. If something important is missing, write a blank such as [YEAR] and ask me about it after the letter.
3. My answers may be in Dari. Translate the meaning exactly. Do not make it sound bigger than it is.
4. Use simple, clear English with short sentences. It must sound like a student, not an advertisement.
5. Do not use worn phrases such as "since my childhood", "prestigious", "golden opportunity" or "passionate about".
6. Length: ${size}. Use ${P.length} paragraphs: ${P.map((p) => EN("p." + p.k).toLowerCase()).join("; ")}.
7. End with [MY NAME]. After the letter, list the sentences that I should check or make more personal.

Scholarship: ${s ? `${s.name.en} (${cname(s.country, "en")})` : "[NAME OF THE SCHOLARSHIP]"}${level ? `\nLevel: ${level}` : ""}${r ? `\nWhat it asks for: ${r.ask[0]}` : ""}${has(own.q) ? `\nThe question in the form: ${own.q.trim()}` : ""}

My answers:
${qs.map((k) => (k === "course" ? `- Subject or course: ${get("course") || "(not answered)"}${has(get("uni")) ? `\n- University: ${get("uni").trim()}` : ""}` : `- ${EN("q." + k)}\n  ${(get(k) || "(not answered)").trim().replace(/\s*\n\s*/g, " ")}`)).join("\n")}
`;
}

export default function Letter({ path, lang, me, data, list }) {
  const l = useMemo(() => makeL(lang), [lang]), [d, setD] = useState(load), [bad, setBad] = useState(false), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setBad(!store(d)); }, [d]);
  const id = path[1] === ANY || data.scholarships.some((x) => x.id === path[1]) ? path[1] : "", s = data.scholarships.find((x) => x.id === id), stage = id ? path[2] || "" : "", at = `#/letter/${id}`;
  // The title and focus are set by the app after each step; the first time, this page arrives a moment later than the address.
  useEffect(() => { const h = document.querySelector("main h1"); if (h) { document.title = h.textContent + " | ScholarAI"; if (document.activeElement === document.body) h.focus({ preventScroll: true }); } }, []);
  const mine = d.by[id] || {}, own = mine.own || {}, P = partsOf(id), qs = [...new Set(["course", ...P.flatMap((p) => p.q)])].filter((k) => k !== "course" || P.some((p) => p.q.includes("course")));
  const get = (k) => (PER.includes(k) ? mine[k] : d.a[k]) || "", set = (k, v) => setD((x) => (PER.includes(k) ? { ...x, by: { ...x.by, [id]: { ...x.by[id], [k]: v } } } : { ...x, a: { ...x.a, [k]: v } })), setMine = (p) => setD((x) => ({ ...x, by: { ...x.by, [id]: { ...x.by[id], ...p } } }));
  const state = (p) => { const v = p.q.map((k) => get(k).trim()), full = v.filter(Boolean).length; return !full ? "bare" : full < v.length || p.q.some((k) => k !== "course" && get(k).trim().length < 40) ? "thin" : "full"; };
  const wipe = () => { if (!confirm(l("delAsk"))) return; try { localStorage.removeItem(KEY); } catch {} first.current = true; setD({ a: {}, by: {} }); go("/letter"); };
  const c = { l, lang, id, s, at, P, qs, get, set, own, mine, setMine, state, r: rule(id), me, data, list, d, name: s ? s.name[lang] : l("any") };
  const i = Number(stage), page = i >= 1 && i <= qs.length ? "q" : stage === "plan" || stage === "write" ? stage : "";
  return <div className="lpage">
    {page && <Steps c={c} page={page} />}
    {page === "q" ? <Ask key={qs[i - 1]} c={c} i={i - 1} /> : page === "plan" ? <Plan c={c} /> : page === "write" ? <Write c={c} /> : <Choose c={c} />}
    {bad && <p className="alert" role="alert">{l("bad")}</p>}
    {(page === "" || page === "write") && (Object.keys(d.a).length > 0 || Object.keys(d.by).length > 0) && <div className="lend">{page === "write" && <p className="fine">{l("shared")}</p>}<button className="link danger" onClick={wipe}>{l("del")}</button></div>}
  </div>;
}

const Priv = ({ l }) => <p className="private"><ShieldCheck size={20} aria-hidden="true" /><span>{l("priv")} {l("safe")}</span></p>;
const Out = ({ l, href, children, cls }) => <a className={cls} href={href} target="_blank" rel="noopener noreferrer">{children}<ExternalLink size={16} aria-hidden="true" /><span className="sr"> ({l("newTab")})</span></a>;
function Steps({ c, page }) {
  const { l, at, name } = c, now = { q: 1, plan: 2, write: 3 }[page], to = ["", "/1", "/plan", "/write"];
  return <div className="ltop"><p className="lfor"><span>{l("forS", { x: name })}</span> <a href={at}>{l("change")}</a></p><nav aria-label={l("steps")}><ol className="lsteps">{["s1", "s2", "s3", "s4"].map((k, n) => <li key={k} className={n < now ? "past" : n === now ? "now" : ""}><a href={at + to[n]} aria-current={n === now ? "step" : undefined}><i aria-hidden="true">{n < now ? <Check size={13} strokeWidth={3.5} /> : null}</i>{l(k)}</a></li>)}</ol></nav></div>;
}

function Rule({ c }) {
  const { l, r, s, lang } = c;
  return <section className="lrule"><h2>{l("wants")}</h2><p>{r ? r.ask[lang === "fa" ? 1 : 0] : l("noRule")}</p>{r?.ai && <AiRule c={c} />}
    {r ? <p className="fine">{r.src.map((u, n) => <React.Fragment key={u}>{n > 0 && " "}<Out l={l} href={u} cls="src">{l("source")}{r.src.length > 1 ? ` ${num(n + 1, lang)}` : ""}</Out></React.Fragment>)} <span>{l("read", { d: dateLong(SEEN, lang) })}</span></p> : s && <p className="fine"><Out l={l} href={s.url} cls="src">{l("offPage")}</Out></p>}
  </section>;
}
const AiRule = ({ c }) => { const { l, r, lang } = c, no = r.ai !== "say", I = no ? Ban : CircleHelp; return <p className={`lai ${no ? "no" : "tell"}`}><I size={20} aria-hidden="true" /><span><b>{l({ no: "aiNo", avoid: "aiAvoid", say: "aiSay" }[r.ai])}.</b> {r.aiText[lang === "fa" ? 1 : 0]}</span></p>; };

function Choose({ c }) {
  const { l, lang, id, s, data, list, d, qs, get, own, setMine, r, at } = c, byName = (a, b) => a.name[lang].localeCompare(b.name[lang], lang), all = [...data.scholarships].sort(byName), saved = all.filter((x) => list.includes(x.id)), known = all.filter((x) => RULES[x.id] && !list.includes(x.id)), rest = all.filter((x) => !list.includes(x.id) && !RULES[x.id]);
  const opt = (x) => <option key={x.id} value={x.id}>{x.name[lang]}</option>, done = id ? qs.filter((k) => has(get(k))).length : 0, next = qs.findIndex((k) => !has(get(k)));
  const old = Object.keys(d.by).filter((k) => k !== id && (k === ANY || data.scholarships.some((x) => x.id === k)) && (Object.values(d.by[k].text || {}).some(has) || has(d.by[k].why) || d.by[k].seen));
  return <><h1 tabIndex="-1">{l("h")}</h1><p className="lsub">{l("sub")}</p><Priv l={l} />
    <section className="wizard lchoose"><label className="field"><span>{l("which")}</span><select value={id} onChange={(e) => go(`/letter/${e.target.value}`)}><option value="" disabled>{l("pick")}</option>
      {saved.length > 0 && <optgroup label={l("gMine")}>{saved.map(opt)}</optgroup>}<optgroup label={l("gAsk")}>{known.map(opt)}</optgroup><optgroup label={l("gAll")}>{rest.map(opt)}</optgroup><option value={ANY}>{l("any")}</option></select></label>
      {id && <><Rule c={c} />
        {(!r || id === "rotary-peace") && <details className="lown" open={has(own.q) || !!own.max || undefined}><summary><ChevronDown size={18} aria-hidden="true" />{l("own")}</summary><label className="field"><span>{l("ownQ")}</span><textarea rows="3" dir="auto" maxLength="3000" value={own.q || ""} onChange={(e) => setMine({ own: { ...own, q: e.target.value } })} /></label><label className="field short"><span>{l("ownMax")}</span><input inputMode="numeric" dir="ltr" maxLength="5" value={own.max || ""} onChange={(e) => setMine({ own: { ...own, max: Number(e.target.value.replace(/[۰-۹]/g, (x) => "۰۱۲۳۴۵۶۷۸۹".indexOf(x)).replace(/\D/g, "")) || undefined } })} /></label></details>}
        {done > 0 && <p className="lreuse" role="status">{l("reuse", { n: done, m: qs.length })}</p>}
        <div className="wnav"><a className="btn" href={`${at}/${next < 0 ? "plan" : next + 1}`} onClick={() => setMine({ seen: 1 })}>{l(next < 0 ? "seePlan" : done ? "goOn" : "begin")}</a>{done > 0 && next >= 0 && <a className="llink" href={`${at}/plan`}>{l("seePlan")}</a>}</div></>}
    </section>
    {old.length > 0 && <section className="lold"><h2>{l("yours")}</h2><ul>{old.map((k) => <li key={k}><a href={`#/letter/${k}/${Object.values(d.by[k].text || {}).some(has) ? "write" : "plan"}`}><PenLine size={18} aria-hidden="true" />{k === ANY ? l("any") : data.scholarships.find((x) => x.id === k).name[lang]}</a></li>)}</ul></section>}</>;
}

// The letter as a sheet of paper. Grey lines wait for words; the student's own answers replace them.
function Sheet({ c, now, full }) {
  const { l, P, get, state, id, name } = c, essays = isEssays(id), all = P.every((p) => state(p) === "full");
  return <div className={`sheet${full ? " big" : ""}`} >{full && all && <span className="stamp" role="img" aria-label={l("stamp")}><Check size={22} strokeWidth={3} aria-hidden="true" /><b aria-hidden="true">{l("stamp")}</b></span>}
    <p className="sto">{name}</p>
    {P.map((p, n) => { const v = p.q.filter((k) => has(get(k))), st = state(p); return <section key={p.k} className={`${st}${p.q.includes(now) ? " now" : ""}`}><header><h2>{full && <small>{l(essays ? "ans" : "para", { n: n + 1 })}</small>}{l("p." + p.k)}</h2>{full && !all && <span className={`lst ${st}`}>{l(st)}</span>}</header>
      {full && <p className="job">{l("d." + p.k)}</p>}
      {v.length ? v.map((k) => <p key={k} className="ink" dir="auto">{k === "course" ? [get("course"), get("uni")].filter(has).join(", ") : get(k)}</p>) : <span className="wait" aria-hidden="true"><i /><i /><i /></span>}
      {full && <p className="ledit">{p.q.map((k) => <a key={k} href={`${c.at}/${c.qs.indexOf(k) + 1}`}><Pencil size={14} aria-hidden="true" />{l(has(get(k)) ? "edit" : "add")}: {l("q." + k)}</a>)}</p>}</section>; })}
  </div>;
}

function Ask({ c, i }) {
  const { l, lang, qs, get, set, at, P, state, s } = c, k = qs[i], v = get(k), to = `${at}/${i + 2 > qs.length ? "plan" : i + 2}`.slice(1), ids = idLike(v) || (k === "course" && idLike(get("uni"))), n = v.trim().length;
  return <div className="lask"><section className="wizard">
    <div className="lq"><span className="mini" aria-hidden="true">{P.map((p) => <i key={p.k} className={`${state(p)}${p.q.includes(k) ? " now" : ""}`} />)}</span><div><p className="stepno">{l("q", { a: i + 1, b: qs.length })}</p><h1 tabIndex="-1">{l("q." + k)}</h1></div></div>
    <form onSubmit={(e) => { e.preventDefault(); go(to); }}>
      {k === "course" ? <><label className="field"><span>{l("course")}</span><input dir="auto" maxLength="120" autoComplete="off" value={v} placeholder={l("courseP")} onChange={(e) => set(k, e.target.value)} /></label><label className="field"><span>{l("uni")}</span><input dir="auto" maxLength="160" autoComplete="off" value={get("uni")} placeholder={l("uniP")} onChange={(e) => set("uni", e.target.value)} /></label></>
        : <><div className="lsay" id="lsay"><p>{l("say")}:</p><ul>{l("h." + k).map((x) => <li key={x}>{x}</li>)}</ul></div>{(k === "why" || k === "gain") && s && <p><Out l={l} href={s.url} cls="src">{l("offPage")}</Out></p>}
          <textarea className="lbox" rows="6" dir={v ? "auto" : undefined} maxLength="1500" aria-label={l("answer")} aria-describedby="lsay lhint" value={v} onChange={(e) => set(k, e.target.value)} placeholder={l("lang")} /></>}
      <p id="lhint" className={ids ? "err" : "hint"} role="status">{ids ? l("idWarn") : k !== "course" && n >= 40 && n < 160 && !/[\d۰-۹]/.test(v) ? l("moreWarn") : ""}</p>
      <div className="wnav"><button className="btn">{l(has(v) ? "next" : "skip")}</button><a className="btn quiet" href={i ? `${at}/${i}` : at}>{l("back")}</a></div>
    </form>
    {k !== "course" && <details className="lex"><summary><ChevronDown size={18} aria-hidden="true" />{l("ex")}</summary><blockquote>{l("e." + k)}</blockquote><p className="fine">{l("exNote")}</p></details>}
    <p className="fine lsafe"><ShieldCheck size={17} aria-hidden="true" /><span>{l("safe")}</span></p>
  </section><aside aria-hidden="true"><p>{l("sheet")}</p><Sheet c={c} now={k} /></aside></div>;
}

function Plan({ c }) {
  const { l, r, at, id } = c, no = r?.ai === "no" || r?.ai === "avoid", [open, setOpen] = useState(false);
  return <><h1 tabIndex="-1">{l("planH")}</h1><p className="lsub">{l("planSub")}{isEssays(id) && ` ${l("planEs")}`}</p><Sheet c={c} full />
    <section className="lways"><h2>{l("how")}</h2><div className={no ? "one" : ""}>
      <div className="way"><PenLine size={24} aria-hidden="true" /><h3>{l("self")}</h3><p>{l("selfT")}</p><a className="btn" href={`${at}/write`}>{l("selfB")}</a></div>
      {!no && <div className="way"><Sparkles size={24} aria-hidden="true" /><h3>{l("ai")}</h3><p>{l("aiT")}</p>{r?.ai ? null : <p className="fine">{l("aiUn")}</p>}<button className="btn quiet" aria-expanded={open} aria-controls="laip" onClick={() => setOpen(!open)}>{l("aiB")}</button></div>}
    </div>{r?.ai && <AiRule c={c} />}{open && !no && <Helper c={c} />}</section></>;
}

function Helper({ c }) {
  const { l, lang, me, s, own, get, qs, r, at, data } = c, [live, setLive] = useState(me?.live || ""), [msg, setMsg] = useState(""), level = me?.want && (!s || s.levels.includes(me.want)) ? { B: "Bachelor's", M: "Master's", P: "PhD", H: "High school", L: "Language course" }[me.want] : "";
  const text = instruction({ s, own, get, qs, level, r }), can = live ? aiIn(live) : [], where = cname(live, lang);
  return <div className="lhelp" id="laip"><label className="field"><span>{l("live")}</span><select value={live} onChange={(e) => setLive(e.target.value)}><option value="">{l("choose")}</option>{["AF", "PK", "IR", "TR", "TJ", "UZ"].map((x) => <option key={x} value={x}>{cname(x, lang)}</option>)}<option disabled>──</option>{countries(lang).filter(([x]) => !["AF", "PK", "IR", "TR", "TJ", "UZ"].includes(x)).map(([x, n]) => <option key={x} value={x}>{n}</option>)}</select></label>
    {live && (can.length ? <><ol className="how"><li><div><p>{l("ai1")}</p><p className="lrow"><button className="btn" onClick={async () => setMsg(l((await toClip(text)) ? "copied" : "noCopy"))}><Copy size={18} aria-hidden="true" />{l("copyP")}</button><span role="status">{msg}</span></p><p className="lpriv">{l("aiPriv")}</p><details><summary><ChevronDown size={18} aria-hidden="true" />{l("seeP")}</summary><pre dir="ltr" lang="en">{text}</pre></details></div></li>
      <li><div><p>{l("ai2", { c: where })}</p><p className="lrow">{can.map((x) => <Out key={x.name} l={l} href={x.url} cls="btn quiet"><bdi>{x.name}</bdi>{x.adult && <small>{l("adult")}</small>}</Out>)}</p><p className="fine">{l("aiList", { d: dateLong(SEEN, lang) })}</p></div></li>
      <li><div><p>{l("ai3")}</p><p className="lrow"><a className="btn quiet" href={`${at}/write`}>{l("toCheck")}</a></p></div></li></ol></> : <p className="lnone">{l("aiNone", { c: where })} <a href={`${at}/write`}>{l("selfB")}</a></p>)}
  </div>;
}

const ALSO = { GB: "uk britain british", US: "usa america american", DE: "german", KR: "korea korean", CH: "swiss", HU: "hungarian", FR: "french", CN: "chinese", JP: "japanese", MY: "malaysian", TR: "turkey turkish", SA: "saudi kaust" };
function Write({ c }) {
  const { l, id, P, r, own, mine, setMine } = c, essays = isEssays(id), text = mine.text || {}, put = (k, v) => setMine({ text: { ...text, [k]: v } });
  return <><h1 tabIndex="-1">{l("writeH")}</h1><p className="lsub">{l("writeSub")}</p>{r?.ai && <AiRule c={c} />}{has(own.q) && <blockquote className="lownq" dir="auto">{own.q}</blockquote>}
    <div className="lwrite"><div>{essays ? P.map((p, n) => <Box key={p.k} c={c} k={p.k} title={`${num(n + 1, c.lang)}. ${l("p." + p.k)}`} job={l("d." + p.k)} v={text[p.k] || ""} put={put} lim={{ max: p.max, chars: p.chars }} look={[p]} small />)
      : <Box c={c} k="letter" title={l("letter")} v={text.letter || ""} put={put} lim={{ min: own.max ? undefined : r?.min, max: own.max || r?.max || (r?.pages ? r.pages * 500 : undefined), chars: r?.chars }} look={P} />}
      <div className="act">{!essays && <CopyBtn l={l} text={text.letter} label={l("copy")} />}<button className="btn quiet big" disabled={!Object.values(text).some(has)} onClick={() => window.print()}><Printer size={20} aria-hidden="true" />{l("print")}</button><a className="llink" href={`${c.at}/plan`}>{l("backPlan")}</a></div></div>
      <Side c={c} /></div>
    <div className="printout" aria-hidden="true">{essays ? P.filter((p) => has(text[p.k])).map((p) => <section key={p.k}><b>{EN("p." + p.k)}</b><p dir="auto">{text[p.k]}</p></section>) : <p dir="auto">{text.letter}</p>}</div></>;
}
const CopyBtn = ({ l, text, label, quiet }) => { const [m, setM] = useState(""); return <span className="lcopy"><button className={`btn ${quiet ? "quiet" : "big"}`} disabled={!has(text)} onClick={async () => { setM(l((await toClip(text)) ? "copied" : "noCopy")); setTimeout(() => setM(""), 4000); }}><Copy size={quiet ? 18 : 20} aria-hidden="true" />{label}</button><span role="status">{m}</span></span>; };
function Side({ c }) { const [wide] = useState(() => matchMedia("(min-width:901px)").matches); return <details className="lside" open={wide}><summary><ChevronDown size={18} aria-hidden="true" />{c.l("mine")}</summary><Sheet c={c} /></details>; }

const MARK = { ok: Check, weak: CircleHelp, no: X }, CLS = { ok: "ok", weak: "wk", no: "no" };
function Box({ c, k, title, job, v, put, lim, look, small }) {
  const { l, id, s, own, get, r, d, mine, lang } = c, n = words(v), len = [...v.trim()].length, over = (lim.max && n > lim.max) || (lim.chars && len > lim.chars), no = r?.ai === "no" || r?.ai === "avoid";
  const res = useMemo(() => (n < 20 ? null : review(v, { id, parts: look, small, ...lim, nameEn: s?.name.en || "", countryEn: s ? `${cname(s.country, "en")} ${ALSO[s.country] || ""}` : "", uni: get("uni"), course: get("course"), answers: { ...d.a, why: mine.why, gain: mine.gain, uni: mine.uni }, ask: own.q })), [v, d, id]);
  const starters = () => put(k, look.map((p) => ({ open: `I am applying for ${s ? s.name.en : "___"} to study ${get("course") || "___"}. I chose this subject because ___.`, studies: "I studied ___ at ___. My strongest subject was ___, where I learned ___.", exp: "In ___, I ___. As a result, ___.", fit: `${s ? s.name.en : "This scholarship"} is the right choice for me because ___. I need to learn ___.`, future: "After my studies, I will ___. This will help ___ because ___." })[p.k]).join("\n\n"));
  const show = (st, h) => { const x = res.filter((y) => y.state === st); return x.length > 0 && <><h3>{l(h)}</h3><ul className="marks">{x.map((y) => { const I = MARK[y.state]; return <li key={y.k + (y.part || "") + (y.v?.x || "")} className={CLS[y.state]}><I size={20} strokeWidth={2.8} aria-hidden="true" /><span>{y.part && !small && <b>{l("p." + y.part)}: </b>}{l(y.k, y.v)}{y.quote && st !== "no" && <q dir="ltr" lang="en">{y.quote.length > 95 ? y.quote.slice(0, 92).replace(/\s\S*$/, "") + "…" : y.quote}</q>}</span></li>; })}</ul></>; };
  return <section className="lbx"><label><span className="lt">{title}</span>{job && <span className="job">{job}</span>}<textarea className={`lbox${small ? "" : " tall"}`} rows={small ? 9 : 18} dir={v ? "auto" : "ltr"} lang="en" maxLength="24000" spellCheck="true" value={v} onChange={(e) => put(k, e.target.value)} /></label>
    <p className={`lwc${over ? " over" : ""}`}><span>{lim.chars ? l("cc", { n: len, m: lim.chars }) : lim.max ? l("wcOf", { n, m: lim.max }) : l("wc", { n })}</span>{(lim.max || lim.chars) && <progress max={lim.chars || lim.max} value={Math.min(lim.chars ? len : n, lim.chars || lim.max)} aria-hidden="true" />}</p>
    {!small && !v.trim() && !no && <p className="lstart"><button className="btn quiet" onClick={starters}><PenLine size={18} aria-hidden="true" />{l("starters")}</button><span className="fine">{l("startNote")}</span></p>}
    <div className="lres">{res ? <><h2>{l("check")}</h2>{show("no", "fix")}{show("weak", "better")}{show("ok", "good")}<p className="fine">{l("checkNote")}</p></> : n > 0 || !small ? <p className="hint">{l("early")}</p> : null}</div>
    {small && has(v) && <CopyBtn l={l} text={v} label={l("copyA")} quiet />}
  </section>;
}
