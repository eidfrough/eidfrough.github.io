import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, CircleHelp, ExternalLink, Pause, PenLine, Play, Pointer, RotateCcw, Search, UserRound, X } from "lucide-react";
import { cname } from "./countries.js";
import { num } from "./i18n.js";

// A short animated guide, drawn with the site's own words and colours. No video file to download.
const STEP = 6500, TICK = 100;
// For each step: when each phase starts (ms), and what the finger points at in that phase
const PLAN = [
  { at: [0, 1300, 2700], tap: ["", "me", "me"] },
  { at: [0, 900, 1900, 3000, 4200], tap: ["", "nat", "nat", "want", "want"] },
  { at: [0, 700, 1700, 2700], tap: [] },
  { at: [0, 900, 2000, 3300], tap: ["", "row", "row", ""] },
  { at: [0, 1000, 2300], tap: ["", "official", "official"] },
  { at: [0, 900, 2000, 2900, 3800, 4700], tap: ["", "let", "let", "", "", ""] },
  { at: [0, 700, 2300, 3300, 4400], tap: ["", "name", "", "place", "place"] },
];
const PRESS = [[2], [2, 4], [], [2], [2], [2], [1, 4]];
const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// The letter page passes its own `film`: { plan, press, Scene, label, cap(i), done, onDone }.
const MAIN = { plan: PLAN, press: PRESS };
export function Guide({ t, lang, film = MAIN }) {
  const box = useRef(), [open, setOpen] = useState(false);
  useEffect(() => { if (open) box.current?.showModal(); }, [open]);
  const shut = () => { box.current?.close(); };
  return <><button className="btn quiet gopen" onClick={() => setOpen(true)}><Play size={16} fill="currentColor" aria-hidden="true" />{film.label || t("guide")}</button>
    {open && <dialog ref={box} className="guide" aria-labelledby="gt" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === box.current) shut(); }}><Player t={t} lang={lang} shut={shut} film={film} /></dialog>}</>;
}

function Player({ t, lang, shut, film }) {
  const { plan, press: taps } = film, View = film.Scene || Scene;
  const [still] = useState(calm), [i, setI] = useState(0), [ms, setMs] = useState(still ? STEP : 0), [on, setOn] = useState(!still), [xy, setXy] = useState(null), stage = useRef();
  const last = i === plan.length - 1, end = last && ms >= STEP;
  useEffect(() => { if (!on) return; const h = setInterval(() => setMs((m) => m + TICK), TICK); return () => clearInterval(h); }, [on]);
  useEffect(() => { if (!on || ms < STEP) return; if (last) setOn(false); else { setI(i + 1); setMs(0); } }, [ms, on, i]);
  const p = plan[i].at.filter((a) => ms >= a).length - 1, tap = plan[i].tap[p] || "", press = taps[i].includes(p);
  useLayoutEffect(() => { const s = stage.current, e = tap && s.querySelector(`[data-tap="${tap}"]`); if (!e) { setXy(null); return; } const a = s.getBoundingClientRect(), b = e.getBoundingClientRect(); setXy([b.left - a.left + b.width / 2, b.top - a.top + b.height * 0.6]); }, [i, tap, lang]);
  const jump = (n) => { setI(n); setMs(still ? STEP : 0); if (!still) setOn(true); };
  const [Prev, Next] = lang === "fa" ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];
  return <div className="gin">
    <div className="ghead"><h2 id="gt">{film.label || t("guide")}</h2><button className="gx" onClick={shut} aria-label={t("gClose")}><X size={24} aria-hidden="true" /></button></div>
    <div className="gwrap"><div className="gstage" ref={stage} aria-hidden="true"><div className="gscreen" key={i}><View i={i} p={p} press={press} t={t} lang={lang} /></div>{xy && <span className={`gfinger${press ? " press" : ""}`} style={{ left: xy[0], top: xy[1] }}><Pointer size={38} strokeWidth={1.8} /></span>}</div>
      {end && <div className="gend">{film.done ? <button className="btn big" onClick={() => { shut(); film.onDone(); }}>{film.done}</button> : <a className="btn big" href="#/me" onClick={shut}>{t("start")}</a>}</div>}</div>
    <div className="gbars" aria-hidden="true">{plan.map((_, n) => <i key={n}><b style={{ width: `${n < i ? 100 : n > i ? 0 : Math.min(100, (ms / STEP) * 100)}%` }} /></i>)}</div>
    <p className="gcap" aria-live="polite"><strong>{num(i + 1, lang)}.</strong> {film.cap ? film.cap(i) : t("g" + (i + 1))}</p>
    <div className="gctl">
      <button className="gbtn" onClick={() => jump(i - 1)} disabled={!i} aria-label={t("backBtn")}><Prev size={26} aria-hidden="true" /></button>
      {end ? <button className="btn quiet" onClick={() => jump(0)}><RotateCcw size={20} aria-hidden="true" />{t("gAgain")}</button> : !still && <button className="btn quiet" onClick={() => setOn(!on)}>{on ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}{t(on ? "gPause" : "gPlay")}</button>}
      <button className="gbtn" onClick={() => jump(i + 1)} disabled={last} aria-label={t("nextBtn")}><Next size={26} aria-hidden="true" /></button>
    </div>
  </div>;
}

const Tag = ({ v, t }) => { const I = { yes: Check, check: CircleHelp, no: X }[v]; return <em className={`verdict ${v}`}><I size={14} strokeWidth={3} />{t(v)}</em>; };
function Scene({ i, p, press, t, lang }) {
  const nav = (me, let_) => <div className="gnav"><span className={me || let_ ? "" : "on"}><Search size={16} />{t("tab1")}</span><span data-tap="me" className={me ? "on" : ""}><UserRound size={16} />{t("tab3")}</span><span data-tap="let" className={let_ ? "on" : ""}><PenLine size={16} />{t("tab4")}</span></div>;
  const TR = lang === "fa" ? "بورسیه ترکیه" : "Türkiye Scholarships", CH = lang === "fa" ? "بورسیه چیوننگ" : "Chevening Scholarships", short = lang === "fa" ? { TR: "ترکیه", GB: "چیوننگ", TW: "تایوان" } : { TR: "Türkiye", GB: "Chevening", TW: "Taiwan" };
  const rows = (marks, tapRow) => [["TR", "yes"], ["GB", "check"], ["TW", "no"]].map(([c, v], k) => <div key={c} className={`grow2 one${tapRow && !k && press ? " hit" : ""}`} data-tap={tapRow && !k ? "row" : undefined}><b>{short[c]}</b>{marks > k && <Tag v={v} t={t} />}</div>);
  if (i === 0) return <><h3>{t("h1")}</h3>{rows(0)}{nav(p >= 2)}</>;
  if (i === 1) { const q2 = p >= 3; return <><small className="gstep">{t("step", { a: q2 ? 6 : 1, b: 9 })}</small><div className="gprog"><b style={{ width: q2 ? "66%" : "11%" }} /></div><h3>{t(q2 ? "qWant" : "qNat")}</h3>{q2 ? <>{["B", "M", "P"].map((l) => <div key={l} data-tap={l === "M" ? "want" : undefined} className={`gopt${l === "M" && p >= 4 ? " hit" : ""}`}>{t(l)}</div>)}</> : <><div data-tap="nat" className={`gopt${p >= 2 ? " hit" : ""}`}>{cname("AF", lang)}</div><div className="gopt">{t("another")}</div></>}</>; }
  if (i === 2) return <><h3>{t("tab1")} <small className="gex">{t("gExample")}</small></h3>{rows(p)}{nav(false)}</>;
  if (i === 3) return p < 3 ? <><h3>{t("tab1")}</h3>{rows(3, true)}{nav(false)}</> : <div className="gpage"><h3>{TR}</h3><Tag v="yes" t={t} />{[["dates"], ["rulesH"], ["covers"], ["docs"]].map(([k]) => <div key={k} className="gline"><Check size={16} strokeWidth={3} />{t(k)}</div>)}</div>;
  if (i === 4) return <><h3>{TR}</h3><Tag v="yes" t={t} /><div data-tap="official" className={`gbig${press ? " hit" : ""}`}>{t("official")}<ExternalLink size={16} /></div><p className="gsafe">{t("free")}</p></>;
  if (i === 5) return <><h3>{t(p < 3 ? "tab1" : "tab4")}</h3>{p < 3 ? rows(3) : <div className="gpaper">{[0, 1, 2].map((k) => <span key={k} className={p >= 3 + k ? "in" : ""}><i /><i /><i /></span>)}</div>}{nav(false, p >= 2)}</>;
  return <><small className="glab">{t("search")}</small><div data-tap="name" className="gfield">{p >= 4 ? "" : p >= 2 ? (lang === "fa" ? "چیوننگ" : "Chevening") : <i className="gcaret" />}</div><small className="gor">{t("or")}</small><small className="glab">{t("country")}</small><div data-tap="place" className={`gfield sel${p >= 4 ? " hit" : ""}`}>{p >= 4 ? cname("TR", lang) : t("all")}</div>{p >= 2 && <div className="grow2 pop" key={p >= 4 ? "b" : "a"}><b>{p >= 4 ? TR : CH}</b><small>{cname(p >= 4 ? "TR" : "GB", lang)}</small></div>}</>;
}
