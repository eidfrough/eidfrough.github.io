import React, { useEffect, useMemo, useRef, useState } from "react";
import { Ban, Check, ChevronDown, CircleHelp, Copy, ExternalLink, Languages, LoaderCircle, PenLine, Pencil, Printer, RotateCcw, ShieldCheck, Sparkles, X } from "lucide-react";
import { Guide } from "../Guide.jsx";
import { cname, countries } from "../countries.js";
import { num } from "../i18n.js";
import { dateLong } from "../logic.js";
import { AI, RULES, SEEN, aiIn, isEssays, parts as partsOf, rule } from "./rules.js";
import { hide, letterService } from "./api.js";
import { idLike, review, words } from "./review.js";
import { letterFilm } from "./LetterGuide.jsx";
import { EN, makeL } from "./texts.js";
import { TRANSLATE, isDari, pack, translateIn, unpack } from "./translate.js";
import { MicBar, useVoice } from "./voice.jsx";
import "./letter.css";

const KEY = "scholarai:letter", ANY = "any", PER = ["uni", "why", "gain"], MAX = 3000; // answers that belong to one scholarship; the rest are shared by all letters
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === "object") return { a: d.a || {}, by: d.by || {}, en: d.en || {}, v: d.v || {} }; } catch {} return { a: {}, by: {}, en: {}, v: {} }; };
const store = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } };
const go = (p) => { window.location.hash = p; };
const has = (v) => !!(v && v.trim());

async function toClip(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const e = document.createElement("textarea"); e.value = text; e.style.cssText = "position:fixed;opacity:0"; document.body.append(e); e.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} e.remove(); return ok;
}

const JOB = { open: "Opening: what I want to study, and the real moment that led me to it.", studies: "My studies: what I learned that prepares me for this course.", exp: "What I have done: something I did myself, and what changed.", fit: "Why this scholarship: why it fits me better than another.", future: "My future: what I will do after my studies, and who it will help." };
// The instruction for an AI service: how to turn a spoken story into a letter. Always in English, built only from the student's own answers.
function instruction({ s, own, get, qs, level, r, lang }) {
  const max = own.max || r?.max, size = max ? `no more than ${max} words${r?.min ? ` and at least ${r.min}` : ""}` : r?.pages ? `no more than ${r.pages} pages (about 800 words)` : r?.min ? `about ${r.min + 50} to ${r.min + 200} words` : "about 500 words", P = partsOf(s?.id || ANY);
  const dari = lang === "fa" || qs.some((k) => isDari(get(k))), talk = dari ? "simple Dari (the Persian of Afghanistan)" : "simple English", one = (k) => (get(k) || "(no answer)").trim().replace(/\s*\n\s*/g, " ");
  return `Turn my story into a motivation letter in English for a scholarship. You are my editor, not the author: the story and every fact must stay mine.

HOW TO READ MY STORY
- I told most of it aloud${dari ? " in Dari" : ""} and a speech tool wrote it down. Expect misheard words, missing punctuation and repeated sentences. Use the context to understand what I meant.
- If a name, number, date or place looks misheard, do not guess. Ask me.

STEP 1. ASK FIRST
Before you write, ask me up to four short questions in ${talk}. Ask only about what is unclear, or missing and important for the letter: a real moment, what I did myself, a result, or why I need this scholarship. Put them in one message and wait for my answers. If nothing is missing, go to step 2.

STEP 2. WRITE THE LETTER IN ENGLISH
1. Find the two or three strongest real moments in my story. Leave out repetition and side stories.
2. Use ${P.length} paragraphs in this order:
${P.map((p, n) => `   ${n + 1}) ${JOB[p.k]}`).join("\n")}
3. Connect the paragraphs, so that each one leads to the next and the last one answers the first.
4. Show what I did, how I did it and what changed. Do not praise me with words such as hard-working, passionate or motivated.
5. Use only facts from my story and my answers to you. Do not invent or enlarge names, numbers, dates, places, marks, jobs, awards or feelings. Do not state anything about the scholarship or university that is not written below. If a fact is missing, write a blank such as [YEAR].
6. Use simple, clear English and short sentences, in my own voice. Keep one of my own images or expressions if it works in English.
7. Do not use worn phrases such as "since my childhood", "prestigious", "golden opportunity" or "I am writing to express my keen interest".
8. Do not include details that could put me or my family at risk, such as addresses or ID numbers.
9. Length: ${size}. End with [MY NAME].${r?.ai === "say" ? "\n10. Under the letter add this line, because this scholarship asks for it: Produced with the aid of [NAME OF THE AI TOOL]." : ""}

STEP 3. HELP ME CHECK IT
After the letter, explain in ${talk} what each paragraph says, so I can see that every sentence is true. Then list each name, number, date and place that you used.

THE SCHOLARSHIP
Name: ${s ? `${s.name.en} (${cname(s.country, "en")})` : "[NAME OF THE SCHOLARSHIP]"}${level ? `\nLevel: ${level}` : ""}${r ? `\nWhat it asks for: ${r.ask[0]}` : ""}${has(own.q) ? `\nThe question in the form: ${own.q.trim()}` : ""}

MY STORY
${qs.map((k) => (k === "course" ? `What I want to study: ${one("course")}${has(get("uni")) ? `, ${get("uni").trim()}` : ""}` : `${EN("q." + k)}\n${one(k)}`)).join("\n\n")}
`;
}

export default function Letter({ path, lang, t, me, data, list }) {
  const l = useMemo(() => makeL(lang), [lang]), [d, setD] = useState(load), [bad, setBad] = useState(false), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setBad(!store(d)); }, [d]);
  const id = path[1] === ANY || data.scholarships.some((x) => x.id === path[1]) ? path[1] : "", s = data.scholarships.find((x) => x.id === id), stage = id ? path[2] || "" : "", at = `#/letter/${id}`;
  // The title and focus are set by the app after each step; the first time, this page arrives a moment later than the address.
  useEffect(() => { const h = document.querySelector("main h1"); if (h) { document.title = h.textContent + " | ScholarAI"; if (document.activeElement === document.body) h.focus({ preventScroll: true }); } }, []);
  const mine = d.by[id] || {}, own = mine.own || {}, P = partsOf(id), qs = [...new Set(["course", ...P.flatMap((p) => p.q)])].filter((k) => k !== "course" || P.some((p) => p.q.includes("course")));
  const get = (k) => (PER.includes(k) ? mine[k] : d.a[k]) || "", ek = (k) => (PER.includes(k) ? `${id}:${k}` : k),
    // An answer that changes loses its old translation.
    set = (k, v) => setD((x) => ({ ...(PER.includes(k) ? { ...x, by: { ...x.by, [id]: { ...x.by[id], [k]: v } } } : { ...x, a: { ...x.a, [k]: v } }), en: { ...x.en, [ek(k)]: undefined } })), setEn = (o) => setD((x) => ({ ...x, en: { ...x.en, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [ek(k), v])) } })), eng = (k) => (isDari(get(k)) ? d.en[ek(k)] || "" : get(k)), setMine = (p) => setD((x) => ({ ...x, by: { ...x.by, [id]: { ...x.by[id], ...p } } }));
  const state = (p) => { const v = p.q.map((k) => get(k).trim()), full = v.filter(Boolean).length; return !full ? "bare" : full < v.length || p.q.some((k) => k !== "course" && get(k).trim().length < 40) ? "thin" : "full"; };
  const wipe = () => { if (!confirm(l("delAsk"))) return; try { localStorage.removeItem(KEY); } catch {} first.current = true; setD({ a: {}, by: {}, en: {}, v: {} }); go("/letter"); };
  const c = { l, t, lang, id, s, at, P, qs, get, set, eng, setEn, voice: d.v, setVoice: (p) => setD((x) => ({ ...x, v: { ...x.v, ...p } })), own, mine, setMine, state, r: rule(id), me, data, list, d, name: s ? s.name[lang] : l("any") };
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
  const { l, t, lang, id, s, data, list, d, qs, get, own, setMine, r, at } = c, all = useMemo(() => { const by = new Intl.Collator(lang).compare; return [...data.scholarships].sort((a, b) => by(a.name[lang], b.name[lang])); }, [data, lang]), saved = all.filter((x) => list.includes(x.id)), known = all.filter((x) => RULES[x.id] && !list.includes(x.id)), rest = all.filter((x) => !list.includes(x.id) && !RULES[x.id]);
  const groups = useMemo(() => { const opt = (x) => <option key={x.id} value={x.id}>{x.name[lang]}</option>; return <>{saved.length > 0 && <optgroup label={l("gMine")}>{saved.map(opt)}</optgroup>}<optgroup label={l("gAsk")}>{known.map(opt)}</optgroup><optgroup label={l("gAll")}>{rest.map(opt)}</optgroup></>; }, [all, list, l]);
  const done = id ? qs.filter((k) => has(get(k))).length : 0, next = qs.findIndex((k) => !has(get(k)));
  const old = Object.keys(d.by).filter((k) => k !== id && (k === ANY || data.scholarships.some((x) => x.id === k)) && (Object.values(d.by[k].text || {}).some(has) || has(d.by[k].why) || d.by[k].seen));
  const film = useMemo(() => letterFilm(l, () => document.querySelector(".lchoose select")?.focus()), [l]);
  return <><div className="phead"><h1 tabIndex="-1">{l("h")}</h1><Guide t={t} lang={lang} film={film} /></div><p className="lsub">{l("sub")}</p><p className="lonly"><Languages size={17} aria-hidden="true" /><span>{l("only")}</span></p><Priv l={l} />
    <section className="wizard lchoose"><label className="field"><span>{l("which")}</span><select value={id} onChange={(e) => go(`/letter/${e.target.value}`)}><option value="" disabled>{l("pick")}</option>
      {groups}<option value={ANY}>{l("any")}</option></select></label>
      {id && <><Rule c={c} />
        {(!r || id === "rotary-peace") && <details className="lown" open={has(own.q) || !!own.max || undefined}><summary><ChevronDown size={18} aria-hidden="true" />{l("own")}</summary><label className="field"><span>{l("ownQ")}</span><textarea rows="3" dir="auto" maxLength="3000" value={own.q || ""} onChange={(e) => setMine({ own: { ...own, q: e.target.value } })} /></label><label className="field short"><span>{l("ownMax")}</span><input inputMode="numeric" dir="ltr" maxLength="5" value={own.max || ""} onChange={(e) => setMine({ own: { ...own, max: Number(e.target.value.replace(/[۰-۹]/g, (x) => "۰۱۲۳۴۵۶۷۸۹".indexOf(x)).replace(/\D/g, "")) || undefined } })} /></label></details>}
        {done > 0 && <p className="lreuse" role="status">{l("reuse", { n: done, m: qs.length })}</p>}
        <div className="wnav"><a className="btn" href={`${at}/${next < 0 ? "plan" : next + 1}`} onClick={() => setMine({ seen: 1 })}>{l(next < 0 ? "seePlan" : done ? "goOn" : "begin")}</a>{done > 0 && next >= 0 && <a className="llink" href={`${at}/plan`}>{l("seePlan")}</a>}</div></>}
    </section>
    {old.length > 0 && <section className="lold"><h2>{l("yours")}</h2><ul>{old.map((k) => <li key={k}><a href={`#/letter/${k}/${Object.values(d.by[k].text || {}).some(has) ? "write" : "plan"}`}><PenLine size={18} aria-hidden="true" />{k === ANY ? l("any") : data.scholarships.find((x) => x.id === k).name[lang]}</a></li>)}</ul></section>}</>;
}

// The letter as a sheet of paper. Grey lines wait for words; the student's own answers replace them.
function Sheet({ c, now, full }) {
  const { l, P, get, eng, state, id, name } = c, essays = isEssays(id), all = P.every((p) => state(p) === "full");
  return <div className={`sheet${full ? " big" : ""}`} >{full && all && <span className="stamp" role="img" aria-label={l("stamp")}><Check size={22} strokeWidth={3} aria-hidden="true" /><b aria-hidden="true">{l("stamp")}</b></span>}
    <p className="sto">{name}</p>
    {P.map((p, n) => { const v = p.q.filter((k) => has(get(k))), st = state(p); return <section key={p.k} className={`${st}${p.q.includes(now) ? " now" : ""}`}><header><h2>{full && <small>{l(essays ? "ans" : "para", { n: n + 1 })}</small>}{l("p." + p.k)}</h2>{full && !all && <span className={`lst ${st}`}>{l(st)}</span>}</header>
      {full && <p className="job">{l("d." + p.k)}</p>}
      {v.length ? v.map((k) => { const f = (g) => (k === "course" ? [g("course"), g("uni")].filter(has).join(", ") : g(k)), done = isDari(f(get)) && has(eng(k)); return <React.Fragment key={k}><p className="ink" dir="auto">{done ? f((x) => eng(x) || get(x)) : f(get)}</p>{full && done && <p className="ink old" dir="auto">{f(get)}</p>}</React.Fragment>; }) : <span className="wait" aria-hidden="true"><i /><i /><i /></span>}
      {full && <p className="ledit">{p.q.map((k) => <a key={k} href={`${c.at}/${c.qs.indexOf(k) + 1}`}><Pencil size={14} aria-hidden="true" />{l(has(get(k)) ? "edit" : "add")}: {l("q." + k)}</a>)}</p>}</section>; })}
  </div>;
}

function Ask({ c, i }) {
  const { l, lang, qs, get, set, at, P, state, s, voice: v0, setVoice } = c, k = qs[i], v = get(k), to = `${at}/${i + 2 > qs.length ? "plan" : i + 2}`.slice(1), ids = idLike(v) || (k === "course" && idLike(get("uni"))), n = v.trim().length, tongue = v0.lang || (lang === "fa" ? "fa" : "en");
  const voice = useVoice({ lang: tongue, value: v, max: MAX, onText: (t) => set(k, t) }), nums = [...new Set(v.match(/[\d۰-۹٠-٩]+/g) || [])].slice(0, 6), tip = ids ? l("idWarn") : k === "course" || voice.on ? "" : voice.undo ? `${l("vRead")}${nums.length ? ` ${l("vNums", { x: nums.join(lang === "fa" ? "، " : ", ") })}` : ""}` : n >= 40 && n < 160 && !nums.length ? l("moreWarn") : "";
  const box = useRef(); useEffect(() => { if (voice.on && box.current) box.current.scrollTop = box.current.scrollHeight; }, [v, voice.on]);
  return <div className="lask"><section className="wizard">
    <div className="lq"><span className="mini" aria-hidden="true">{P.map((p) => <i key={p.k} className={`${state(p)}${p.q.includes(k) ? " now" : ""}`} />)}</span><div><p className="stepno">{l("q", { a: i + 1, b: qs.length })}</p><h1 tabIndex="-1">{l("q." + k)}</h1></div></div>
    <form onSubmit={(e) => { e.preventDefault(); voice.stop(); go(to); }}>
      {k === "course" ? <><label className="field"><span>{l("course")}</span><input dir="auto" maxLength="120" autoComplete="off" value={v} placeholder={l("courseP")} onChange={(e) => set(k, e.target.value)} /></label><label className="field"><span>{l("uni")}</span><input dir="auto" maxLength="160" autoComplete="off" value={get("uni")} placeholder={l("uniP")} onChange={(e) => set("uni", e.target.value)} /></label></>
        : <><div className="lsay" id="lsay"><p>{l("say")}:</p><ul>{l("h." + k).map((x) => <li key={x}>{x}</li>)}</ul></div>{(k === "why" || k === "gain") && s && <p><Out l={l} href={s.url} cls="src">{l("offPage")}</Out></p>}
          <MicBar l={l} ui={lang} voice={voice} lang={tongue} setLang={(x) => setVoice({ lang: x })} agreed={!!v0.ok} agree={() => setVoice({ ok: 1 })} />
          <textarea ref={box} className={`lbox${voice.on ? " live" : ""}`} rows="6" dir={v ? "auto" : undefined} maxLength={MAX} readOnly={voice.on} aria-label={l("answer")} aria-describedby="lsay lhint" value={v} onChange={(e) => set(k, e.target.value)} placeholder={l("lang")} /></>}
      <p id="lhint" className={ids ? "err" : "hint"} role="status">{tip}</p>
      <div className="wnav"><button className="btn">{l(has(v) ? "next" : "skip")}</button><a className="btn quiet" href={i ? `${at}/${i}` : at}>{l("back")}</a></div>
    </form>
    {k !== "course" && <details className="lex"><summary><ChevronDown size={18} aria-hidden="true" />{l("ex")}</summary><blockquote>{l("e." + k)}</blockquote><p className="fine">{l("exNote")}</p></details>}
    <p className="fine lsafe"><ShieldCheck size={16} aria-hidden="true" /><span>{l("safe")}</span></p>
  </section><aside aria-hidden="true"><p>{l("sheet")}</p><Sheet c={c} now={k} /></aside></div>;
}

function Plan({ c }) {
  const { l, r, at, id, me, qs, get } = c, no = r?.ai === "no" || r?.ai === "avoid", [open, setOpen] = useState(""), flip = (k) => () => setOpen(open === k ? "" : k);
  const dari = [...qs, "uni"].some((k) => isDari(get(k))), tr = dari && r?.tr !== false && translateIn(me?.live);
  return <><h1 tabIndex="-1">{l("planH")}</h1><p className="lsub">{l("planSub")}{isEssays(id) && ` ${l("planEs")}`}</p><Sheet c={c} full />
    <section className="lways"><h2>{l("how")}</h2>{r?.ai && <AiRule c={c} />}{!no && <Maker c={c} />}<div className={no ? "one" : ""}>

      <div className="way"><PenLine size={24} aria-hidden="true" /><h3>{l("self")}</h3><p>{l("selfT")}</p>{tr && <><p className="fine">{l("trT")}</p><button className="btn quiet" aria-expanded={open === "tr"} aria-controls="ltrp" onClick={flip("tr")}><Languages size={18} aria-hidden="true" />{l("tr")}</button></>}<a className={tr ? "llink" : `btn${no ? "" : " quiet"}`} href={`${at}/write`}>{l("selfB")}</a></div>
      {!no && <div className="way"><ExternalLink size={24} aria-hidden="true" /><h3>{l("ai")}</h3><p>{l("aiT")}</p><button className="btn quiet" aria-expanded={open === "ai"} aria-controls="laip" onClick={flip("ai")}>{l("aiB")}</button></div>}
    </div>{open === "ai" && !no && <Helper c={c} toTr={tr ? () => setOpen("tr") : null} />}{open === "tr" && tr && <Translate c={c} notes={no} />}</section></>;
}

// What the student agrees to before the first word is sent.
function Agree({ l, go, onGo, onNo }) { const b = useRef(); useEffect(() => { b.current?.focus(); }, []); return <div className="lagree" role="group" aria-labelledby="lagh"><h4 id="lagh"><ShieldCheck size={18} aria-hidden="true" />{l("okH")}</h4><ul><li>{l("ok1")}</li><li>{l("ok2")}</li><li>{l("ok3")}</li></ul><p className="lrow"><button className="btn" ref={b} onClick={onGo}>{l(go)}</button><button className="link" onClick={onNo}>{l("okNo")}</button></p></div>; }
const LEVEL = { B: "Bachelor's", M: "Master's", P: "PhD", H: "High school", L: "Language course" };
const device = (c) => { const v = c.voice.dev || crypto.randomUUID?.() || `d-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}0000000000`.slice(0, 36); if (!c.voice.dev) c.setVoice({ dev: v }); return v; };
const about = (c) => ({ device: device(c), id: c.id, name: c.s?.name.en || "", question: c.own.q || "" });

// The built-in AI: the student's answers become a letter.
function Maker({ c }) {
  const { l, r, s, me, P, qs, get, state, own, mine, setMine, setEn, at } = c, [ask, setAsk] = useState(false), [st, setSt] = useState(""), [err, setErr] = useState(""), few = P.filter((p) => p.q.some((k) => k !== "course" && has(get(k)))).length < 2, thin = P.some((p) => state(p) !== "full"), old = mine.text?.letter, live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const run = async () => {
    setAsk(false); setErr(""); setSt("translate"); const max = own.max || r?.max, words = max ? Math.round(max * 0.85) : r?.pages ? 600 : r?.min ? r.min + 100 : 450;
    const x = await letterService({ ...about(c), task: "letter", level: me?.want && (!s || s.levels.includes(me.want)) ? LEVEL[me.want] : "", ask: r?.ask[0] || "", words, declare: r?.ai === "say", answers: Object.fromEntries([...qs, "uni"].map((k) => [k, hide(get(k))])) }, (z) => live.current && setSt(z));
    if (live.current) setSt(""); if (x.err) return live.current && setErr(x.err);
    if (x.en) setEn(x.en); setMine({ text: { ...mine.text, letter: x.letter }, prev: old || "", ai: 1 }); if (live.current) go(`${at}/write`.slice(1));
  };
  const G = [["translate", "g1"], ["write", "g2"], ["check", "g3"]], now = G.findIndex(([k]) => k === st);
  return <div className="lmake"><h3><Sparkles size={22} aria-hidden="true" />{l("mk")}</h3><p>{l("mkT")}</p>{!r?.ai && <p className="fine">{l("aiUn")}</p>}
    {st ? <div role="status"><ol className="lstage">{G.map(([k, t], n) => <li key={k} className={n < now ? "past" : n === now ? "now" : ""}>{n < now ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <LoaderCircle size={18} aria-hidden="true" />}{l(t)}</li>)}</ol><p className="fine">{l("gWait")}</p></div>
      : few ? <p className="lwarn">{l("mkFew")}</p> : <>{thin && <p className="lwarn">{l("mkThin")}</p>}{has(old) && <p className="fine">{l("mkOver")}</p>}{ask ? <Agree l={l} go="okGo" onGo={run} onNo={() => setAsk(false)} /> : <button className="btn big" onClick={() => setAsk(true)}>{l("mk")}</button>}</>}
    {err && <p className="err" role="alert">{l(err)}</p>}<p className="fine">{l("mkFree")}</p></div>;
}

// Small changes to a letter that is already there. Each can be undone.
function Improve({ c, v, put }) {
  const { l, mine, setMine, voice, setVoice } = c, [busy, setBusy] = useState(""), [ask, setAsk] = useState(""), [err, setErr] = useState(""), [left, setLeft] = useState(null), [says, setSays] = useState("");
  const run = async (task) => {
    setAsk(""); setErr(""); setBusy(task); const x = await letterService({ ...about(c), task, letter: hide(v) }); setBusy("");
    if (x.err) return setErr(x.err); setLeft(x.left); if (task === "explain") return setSays(x.text); setSays(""); setMine({ text: { ...mine.text, letter: x.text }, prev: v, ai: 1 });
  };
  return <div className="lup"><h3>{l("up")}{left !== null && <small>{l("left", { n: left })}</small>}</h3><div className="lrow">{["polish", "shorter", "simpler", "explain"].map((k) => <button key={k} className="btn quiet" disabled={!!busy} aria-busy={busy === k} onClick={() => (voice.ai ? run(k) : setAsk(k))}>{busy === k ? <LoaderCircle className="spin" size={16} aria-hidden="true" /> : null}{l(k)}</button>)}{has(mine.prev) && mine.prev !== v && <button className="link lundo" disabled={!!busy} onClick={() => { put("letter", mine.prev, { prev: v }); setSays(""); }}><RotateCcw size={16} aria-hidden="true" />{l("undo")}</button>}</div>
    <p className="fine" role="status">{busy ? l("working") : ""}</p>{ask && <Agree l={l} go="okGo2" onGo={() => { setVoice({ ai: 1 }); run(ask); }} onNo={() => setAsk("")} />}{err && <p className="err" role="alert">{l(err)}</p>}
    {says && <div className="lsays" role="region" aria-labelledby="lsy"><h4 id="lsy">{l("saysH")}</h4><p dir="rtl" lang="fa">{says}</p><p className="fine">{l("saysN")}</p><button className="link" onClick={() => setSays("")}>{l("hideIt")}</button></div>}</div>;
}

// Dari answers to English by the student's own copy and paste. The numbers bring each answer back to its place.
function Translate({ c, notes }) {
  const { l, at, qs, get, setEn } = c, items = [...qs, "uni"].filter((k) => isDari(get(k))).map((k) => [k, get(k)]), packs = pack(items), [msg, setMsg] = useState(""), [v, setV] = useState(""), got = Object.keys(unpack(v, items)).length;
  return <div className="lhelp" id="ltrp">{notes && <p className="lpriv">{l("trNotes")}</p>}<ol className="how">
    <li><div><p>{l("tr1")}</p><p className="lrow">{packs.map((x, n) => <button key={n} className="btn" onClick={async () => setMsg(l((await toClip(x)) ? "copied" : "noCopy"))}><Copy size={18} aria-hidden="true" />{packs.length > 1 ? l("trCopyN", { n: n + 1 }) : l("trCopy")}</button>)}<span role="status">{msg}</span></p><p className="lpriv">{l("aiPriv")}</p></div></li>
    <li><div><p>{l("tr2")}</p><p className="lrow"><Out l={l} href={TRANSLATE} cls="btn quiet">{l("trOpen")}</Out></p><p className="fine">{l("trNet")}</p></div></li>
    <li><div><p>{l("tr3")}</p><textarea rows="6" dir="ltr" lang="en" maxLength="24000" aria-label={l("trBox")} value={v} onChange={(e) => { setV(e.target.value); setEn(unpack(e.target.value, items)); }} />
      <div role="status">{has(v) && (got ? <><p className="lreuse">{l("trGot", { n: got, m: items.length })}</p><p className="fine">{l("trShe")}</p></> : <p className="err">{l("trBad")}</p>)}</div>{got > 0 && <p className="lrow"><a className="btn" href={`${at}/write`}>{l("selfB")}</a></p>}</div></li></ol></div>;
}

function Helper({ c, toTr }) {
  const { l, lang, me, s, own, get, qs, r, at, data } = c, [live, setLive] = useState(me?.live || ""), [msg, setMsg] = useState(""), level = me?.want && (!s || s.levels.includes(me.want)) ? { B: "Bachelor's", M: "Master's", P: "PhD", H: "High school", L: "Language course" }[me.want] : "";
  const text = instruction({ s, own, get, qs, level, r, lang }), can = live ? aiIn(live) : [], where = cname(live, lang);
  return <div className="lhelp" id="laip"><label className="field"><span>{l("live")}</span><select value={live} onChange={(e) => setLive(e.target.value)}><option value="">{l("choose")}</option>{["AF", "PK", "IR", "TR", "TJ", "UZ"].map((x) => <option key={x} value={x}>{cname(x, lang)}</option>)}<option disabled>──</option>{countries(lang).filter(([x]) => !["AF", "PK", "IR", "TR", "TJ", "UZ"].includes(x)).map(([x, n]) => <option key={x} value={x}>{n}</option>)}</select></label>
    {live && (can.length ? <><ol className="how"><li><div><p>{l("ai1")}</p><p className="lrow"><button className="btn" onClick={async () => setMsg(l((await toClip(text)) ? "copied" : "noCopy"))}><Copy size={18} aria-hidden="true" />{l("copyP")}</button><span role="status">{msg}</span></p><p className="lpriv">{l("aiPriv")}</p><details><summary><ChevronDown size={18} aria-hidden="true" />{l("seeP")}</summary><pre dir="ltr" lang="en">{text}</pre></details></div></li>
      <li><div><p>{l("ai2", { c: where })}</p><p className="lrow">{can.map((x) => <Out key={x.name} l={l} href={x.url} cls="btn quiet"><bdi>{x.name}</bdi>{x.adult && <small>{l("adult")}</small>}</Out>)}</p><p className="fine">{l("aiList", { d: dateLong(SEEN, lang) })}</p></div></li>
      <li><div><p>{l("ai3")}</p><p className="lrow"><a className="btn quiet" href={`${at}/write`}>{l("toCheck")}</a></p></div></li></ol></> : <p className="lnone">{l("aiNone", { c: where })} {toTr ? <button className="link" onClick={toTr}>{l("tr")}</button> : <a href={`${at}/write`}>{l("selfB")}</a>}</p>)}
  </div>;
}

const ALSO = { GB: "uk britain british", US: "usa america american", DE: "german", KR: "korea korean", CH: "swiss", HU: "hungarian", FR: "french", CN: "chinese", JP: "japanese", MY: "malaysian", TR: "turkey turkish", SA: "saudi kaust" };
function Write({ c }) {
  const { l, id, P, r, own, mine, setMine } = c, essays = isEssays(id), text = mine.text || {}, put = (k, v, more) => setMine({ text: { ...text, [k]: v }, ...more });
  return <><h1 tabIndex="-1">{l("writeH")}</h1><p className="lsub">{l("writeSub")}</p>{r?.ai && <AiRule c={c} />}{mine.ai && has(text.letter) && <p className="lai tell"><Sparkles size={20} aria-hidden="true" /><span>{l("draft")}</span></p>}{has(own.q) && <blockquote className="lownq" dir="auto">{own.q}</blockquote>}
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
  const { l, id, s, own, get, eng, r, d, mine, lang } = c, n = words(v), len = [...v.trim()].length, over = (lim.max && n > lim.max) || (lim.chars && len > lim.chars), no = r?.ai === "no" || r?.ai === "avoid";
  const res = useMemo(() => (n < 20 ? null : review(v, { id, parts: look, small, ...lim, nameEn: s?.name.en || "", countryEn: s ? `${cname(s.country, "en")} ${ALSO[s.country] || ""}` : "", uni: get("uni"), course: get("course"), answers: { ...d.a, why: mine.why, gain: mine.gain, uni: mine.uni, ...d.en }, ask: own.q })), [v, d, id]);
  const starters = () => put(k, look.map((p) => ({ open: `I am applying for ${s ? s.name.en : "___"} to study ${get("course") || "___"}. I chose this subject because ___.`, studies: "I studied ___ at ___. My strongest subject was ___, where I learned ___.", exp: "In ___, I ___. As a result, ___.", fit: `${s ? s.name.en : "This scholarship"} is the right choice for me because ___. I need to learn ___.`, future: "After my studies, I will ___. This will help ___ because ___." })[p.k]).join("\n\n"));
  // The student's own English answers in the order of a letter: a rough first page without any AI.
  const dot = (x) => (/[.!?]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`), ready = !small && look.flatMap((p) => p.q).filter((q) => q !== "course" && has(eng(q))).length >= 3;
  const fill = () => put(k, [...look.map((p) => [p.k === "open" ? `I am applying for ${s ? s.name.en : "[NAME OF THE SCHOLARSHIP]"} to study ${eng("course") || "[COURSE]"}${has(eng("uni")) ? ` at ${eng("uni").trim()}` : ""}.` : "", ...p.q.filter((q) => q !== "course" && has(eng(q))).map((q) => dot(eng(q)))].filter(Boolean).join(" ")).filter(Boolean), "[MY NAME]"].join("\n\n"));
  const show = (st, h) => { const x = res.filter((y) => y.state === st); return x.length > 0 && <><h3>{l(h)}</h3><ul className="marks">{x.map((y) => { const I = MARK[y.state]; return <li key={y.k + (y.part || "") + (y.v?.x || "")} className={CLS[y.state]}><I size={20} strokeWidth={2.8} aria-hidden="true" /><span>{y.part && !small && <b>{l("p." + y.part)}: </b>}{l(y.k, y.v)}{y.quote && st !== "no" && <q dir="ltr" lang="en">{y.quote.length > 95 ? y.quote.slice(0, 92).replace(/\s\S*$/, "") + "…" : y.quote}</q>}</span></li>; })}</ul></>; };
  return <section className="lbx"><label><span className="lt">{title}</span>{job && <span className="job">{job}</span>}<textarea className={`lbox${small ? "" : " tall"}`} rows={small ? 9 : 18} dir={v ? "auto" : "ltr"} lang="en" maxLength="24000" spellCheck="true" value={v} onChange={(e) => put(k, e.target.value)} /></label>
    <p className={`lwc${over ? " over" : ""}`}><span>{lim.chars ? l("cc", { n: len, m: lim.chars }) : lim.max ? l("wcOf", { n, m: lim.max }) : l("wc", { n })}</span>{(lim.max || lim.chars) && <progress max={lim.chars || lim.max} value={Math.min(lim.chars ? len : n, lim.chars || lim.max)} aria-hidden="true" />}</p>
    {!small && !no && n >= 20 && !isDari(v) && <Improve c={c} v={v} put={put} />}
    {!small && !v.trim() && !no && <Maker c={c} />}{!small && !v.trim() && !no && <p className="lstart">{ready && <><button className="btn quiet" onClick={fill}><PenLine size={18} aria-hidden="true" />{l("fill")}</button><span className="fine">{l("fillNote")}</span></>}<button className="btn quiet" onClick={starters}>{l("starters")}</button><span className="fine">{l("startNote")}</span></p>}
    <div className="lres">{res ? <><h2>{l("check")}</h2>{show("no", "fix")}{show("weak", "better")}{show("ok", "good")}<p className="fine">{l("checkNote")}</p></> : n > 0 || !small ? <p className="hint">{l("early")}</p> : null}</div>
    {small && has(v) && <CopyBtn l={l} text={v} label={l("copyA")} quiet />}
  </section>;
}
