import React, { useEffect, useRef, useState } from "react";
import { Mic, RotateCcw, Square } from "lucide-react";
import { num } from "../i18n.js";

// Speaking instead of typing. It uses the browser's own speech tool: no key, no cost, nothing sent to ScholarAI.
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const canSpeak = () => !!SR();
const CODE = { fa: "fa-IR", en: "en-US" }; // Browsers have Persian, not Dari on its own.
const phone = () => /android/i.test(navigator.userAgent);
// Some phones send the same sentence again with more words, so a longer copy replaces the shorter one.
export const joinHeard = (list) => list.map((x) => x.trim()).filter(Boolean).reduce((a, x) => { const p = a[a.length - 1]; if (p && x.startsWith(p)) a[a.length - 1] = x; else if (!(p && p.startsWith(x))) a.push(x); return a; }, []).join(" ");
const add = (a, b) => (a && b ? `${a.replace(/\s+$/, "")} ${b}` : a || b);

export function useVoice({ lang, value, max, onText }) {
  const [on, setOn] = useState(false), [err, setErr] = useState(""), [sec, setSec] = useState(0), [undo, setUndo] = useState(null), r = useRef({});
  const put = useRef(onText); put.current = onText;
  const stop = (why = "") => { const x = r.current; if (!x.on) return; x.on = false; clearInterval(x.t); setOn(false); if (why) setErr(why); try { x.rec.stop(); } catch {} };
  const listen = () => {
    const x = r.current, rec = new (SR())(); x.rec = rec; rec.lang = CODE[lang]; rec.continuous = !phone(); rec.interimResults = true; rec.maxAlternatives = 1; let heard = "";
    rec.onresult = (e) => { if (x.rec !== rec) return; x.quiet = 0; heard = joinHeard([...e.results].map((y) => y[0].transcript)); const all = add(x.base, heard).slice(0, max); put.current(all); if (all.length >= max) stop("vMax"); };
    rec.onerror = (e) => { const k = { "not-allowed": "vBlocked", "service-not-allowed": "vBlocked", "audio-capture": "vNoMic", network: "vNet", "language-not-supported": "vLang" }[e.error]; if (k) stop(k); };
    rec.onend = () => { if (x.rec !== rec) return; if (heard) x.base = add(x.base, heard).slice(0, max); else x.quiet++; if (!x.on) return; if (x.quiet > 2) return stop("vQuiet"); setTimeout(() => { if (x.on) listen(); }, 120); };
    try { rec.start(); } catch { stop("vNet"); }
  };
  const start = () => { if (!SR()) return; setErr(""); setSec(0); setUndo(value); r.current = { on: true, base: value.trim(), quiet: 0, t: setInterval(() => setSec((s) => s + 1), 1000) }; setOn(true); listen(); };
  useEffect(() => { const h = () => document.hidden && stop(); document.addEventListener("visibilitychange", h); return () => { document.removeEventListener("visibilitychange", h); const x = r.current; x.on = false; clearInterval(x.t); try { x.rec?.abort(); } catch {} }; }, []);
  return { on, err, sec, start, stop: () => stop(), undo: undo !== null && !on && undo !== value ? () => { put.current(undo); setUndo(null); } : null };
}

export function MicBar({ l, ui, voice, lang, setLang, agreed, agree }) {
  const [ask, setAsk] = useState(false), { on, sec, err } = voice, time = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  if (!canSpeak()) return <p className="fine vno">{l("vNone")}</p>;
  return <div className={`vbar${on ? " on" : ""}`}>
    <div className="vrow"><button type="button" className="mic" aria-pressed={on} aria-label={l(on ? "vStop" : "vStart")} onClick={() => (on ? voice.stop() : agreed ? voice.start() : setAsk(true))}>{on ? <Square size={24} fill="currentColor" aria-hidden="true" /> : <Mic size={30} aria-hidden="true" />}</button>
      <div className="vtext"><b role="status">{l(on ? "vOn" : "vStart")}</b>{on ? <span className="vtime" dir="ltr">{num(time, ui)}</span> : <div className="vlang" role="group" aria-label={l("vWhich")}>{[["fa", "دری"], ["en", "English"]].map(([k, n]) => <button type="button" key={k} lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{n}</button>)}</div>}</div>
      {voice.undo && <button type="button" className="link vundo" onClick={voice.undo}><RotateCcw size={16} aria-hidden="true" />{l("vUndo")}</button>}</div>
    {ask && !agreed && <div className="vask" role="alert"><p>{l("vPriv")}</p><button type="button" className="btn" onClick={() => { agree(); setAsk(false); voice.start(); }}>{l("vAgree")}</button><button type="button" className="link" onClick={() => setAsk(false)}>{l("vType")}</button></div>}
    {err && <p className="err" role="alert">{l(err)}</p>}
  </div>;
}
