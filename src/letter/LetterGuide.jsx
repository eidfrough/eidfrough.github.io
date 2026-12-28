import React from "react";
import { Ban, Check, ChevronDown, Copy, ExternalLink, LoaderCircle, Mic, PenLine, Printer, Sparkles, Square, X } from "lucide-react";

// The animation on the letter page. It is played by ../Guide.jsx and uses the page's own words.
// For each step: when each phase starts (ms), and what the finger points at in that phase.
const PLAN = [
  { at: [0, 600, 1300, 1900, 2700, 3400, 4600, 5400], tap: ["", "sel", "sel", "opt", "opt", "", "go", "go"] },
  { at: [0, 900, 1800, 2700, 3700, 4700], tap: ["", "mic", "mic", "", "", ""] },
  { at: [0, 700, 1500, 2500, 3900, 4800], tap: ["mic", "mic", "num", "num", "next", "next"] },
  { at: [0, 600, 1300, 2100, 2900, 3900, 4900], tap: ["", "", "", "next", "next", "", ""] },
  { at: [0, 600, 1200, 1800, 2400, 3000, 3700], tap: [] },
  { at: [0, 600, 1300, 2100, 2800, 3400, 4100, 4800, 5400], tap: ["", "mk", "mk", "ok", "ok", "", "", "", ""] },
  { at: [0, 900, 1700, 2700, 3700, 4500], tap: ["", "pol", "pol", "", "exp", "exp"] },
  { at: [0, 700, 1700, 2900, 3700, 4900], tap: ["", "", "", "name", "name", ""] },
  { at: [0, 700, 1500, 2700, 3700, 4700, 5400], tap: ["copy", "copy", "open", "open", "", "cp", "cp"] },
  { at: [0, 1500, 2400, 3300, 4200, 5000], tap: [] },
];
const PRESS = [[2, 4, 7], [2], [1, 3, 5], [4], [], [2, 4], [2, 5], [4], [1, 3, 6], []];
const PART = ["p.open", "p.studies", "p.exp", "p.fit", "p.future"];

export const letterFilm = (l, onDone) => ({ plan: PLAN, press: PRESS, Scene: (x) => <Scene {...x} l={l} />, label: l("film"), cap: (i) => l("f" + (i + 1)), done: l("begin"), onDone });

const Paper = ({ l, n, stamp }) => <div className="fpap">{PART.map((k, i) => <span key={k} className={i < n ? "in" : ""}>{l(k)}<i /></span>)}{stamp && <b className="fst">{l("stamp")}</b>}</div>;
const Btn = ({ tap, hit, quiet, children }) => <span data-tap={tap} className={`fbtn${quiet ? " q" : ""}${hit ? " hit" : ""}`}>{children}</span>;
function Scene({ i, p, press, l, lang }) {
  const fa = lang === "fa", hu = fa ? "بورسیه هنگری" : "Stipendium Hungaricum", say = fa ? ["در سال ۲۰۲۱", "کلینیک قریه ما", "برای ۳۰۰ نفر یک نرس داشت"] : ["In 2021", "our village clinic", "had one nurse for 300 people"];
  const q = (n, k) => <><small className="fsm">{l("q", { a: n, b: 8 })}</small><h3>{l("q." + k)}</h3></>;
  if (i === 0) return <div className="fs"><h3>{l("which")}</h3><div data-tap="sel" className={`fsel${p === 2 ? " hit" : ""}`}><span>{p >= 5 ? hu : l("pick")}</span><ChevronDown size={16} /></div>
    {p >= 3 && p < 5 && <div className="flist"><b>{fa ? "بورسیه ترکیه" : "Türkiye Scholarships"}</b><b data-tap="opt" className={p === 4 ? "hit" : ""}>{hu}</b><b>{fa ? "بورسیه چیوننگ" : "Chevening"}</b></div>}
    {p >= 5 && <div className="fask"><b>{l("wants")}</b><br />{fa ? "کم از کم ۱ صفحه، به انگلیسی" : "At least 1 full page, in English"}<br /><Btn tap="go" hit={p === 7}>{l("begin")}</Btn></div>}</div>;
  if (i === 1) { const on = p >= 2; return <div className="fs">{q(2, "spark")}<div className={`fmic${on ? " on" : ""}`}><i data-tap="mic">{on ? <Square size={17} fill="currentColor" /> : <Mic size={21} />}</i><span>{l(on ? "vOn" : "vStart")}{!on && <em className="ftog"><em className={fa ? "y" : ""}>دری</em><em className={fa ? "" : "y"}>English</em></em>}</span></div><div className={`ftxt${on ? " on" : ""}`}>{say.slice(0, Math.max(0, p - 2)).join(" ")}</div></div>; }
  if (i === 2) { const on = p < 1, ok = p >= 3, [a, b] = say[2].split(fa ? "۳۰۰" : "300"); return <div className="fs">{q(2, "spark")}<div className={`fmic${on ? " on" : ""}`}><i data-tap="mic">{on ? <Square size={17} fill="currentColor" /> : <Mic size={21} />}</i><span>{l(on ? "vOn" : "vStart")}</span></div><div className={`ftxt${on ? " on" : ""}`}>{say[0]} {say[1]} {a}<mark data-tap="num" className={ok ? "k" : ""}>{fa ? (ok ? "۳۰۰۰" : "۳۰۰") : ok ? "3,000" : "300"}</mark>{b}</div><Btn tap="next" hit={p === 5}>{l("next")}</Btn></div>; }
  if (i === 3) { const t = fa ? ["به ۱۴ طفل", "ریاضی درس دادم؛", "۹ نفر کامیاب شدند."] : ["I taught maths", "to 14 children;", "nine passed the test."]; if (p >= 5) return <div className="fs" key="b"><small className="fsm">{l("q", { a: p === 5 ? 6 : 8, b: 8 })}</small><h3>{l("sheet")}</h3><Paper l={l} n={p === 5 ? 3 : 5} /></div>; return <div className="fs" key="a">{q(4, "did")}<small className="fsm">{l("answer")}</small><div className="ftxt">{t.slice(0, p + 1).join(" ")}{p < 3 && <i className="gcaret" style={{ display: "inline-block", verticalAlign: "middle", marginInline: 3 }} />}</div><Btn tap="next" hit={p === 4}>{l("next")}</Btn></div>; }
  if (i === 4) return <div className="fs"><h3>{l("planH")}</h3><Paper l={l} n={p} stamp={p >= 6} /></div>;
  const en = "In 2021 our village clinic had one nurse for 3,000 people…";
  if (i === 5) return p < 3 ? <div className="fs" key="a"><h3>{l("how")}</h3><Btn tap="mk" hit={p === 2}><Sparkles size={15} />{l("mk")}</Btn><br /><Btn quiet><PenLine size={15} />{l("self")}</Btn></div>
    : p < 5 ? <div className="fs" key="b"><h3>{l("okH")}</h3><div className="ftxt">{l("ok1")}</div><Btn tap="ok" hit={p === 4}>{l("okGo")}</Btn></div>
    : p < 8 ? <div className="fs" key="c"><h3>{l("mk")}</h3>{["g1", "g2", "g3"].map((k, n) => <div key={k} className={`fmk${n < p - 5 ? " ok" : ""}`} style={{ opacity: n > p - 5 ? 0.45 : 1 }}>{n < p - 5 ? <Check size={16} strokeWidth={3} /> : <LoaderCircle size={16} />}<span>{l(k)}</span></div>)}</div>
    : <div className="fs" key="d"><h3>{l("letter")}</h3><div className="ftxt fen">Dear Selection Committee,<br />{en}</div></div>;
  if (i === 6) return <div className="fs"><h3>{l("up")}</h3><div className="ftxt fen">{p >= 3 ? "In 2021, one nurse served 3,000 people." : en}</div><div className="frow"><Btn quiet tap="pol" hit={p === 2}>{l("polish")}</Btn><Btn quiet tap="exp" hit={p === 5}>{l("explain")}</Btn></div>{p >= 5 && <div className="ftxt fpop" dir="rtl" lang="fa">در سال ۲۰۲۱ برای ۳۰۰۰ نفر یک نرس بود.</div>}</div>;
  if (i === 7) { const ok = p >= 4; return <div className="fs"><h3>{l("writeH")}</h3><div className="ftxt fen">{p >= 1 && <>In 2021 our village clinic had one nurse for 3,000 people…<br /><mark data-tap="name" className={ok ? "k" : ""}>{ok ? "Ahmad" : "[MY NAME]"}</mark></>}</div>{p >= 2 && <><div className={`fmk ${ok ? "ok" : "no"}`}>{ok ? <Check size={15} strokeWidth={3} /> : <X size={15} strokeWidth={3} />}<span>{ok ? l("good") : l("blanks", { x: "[MY NAME]" })}</span></div><div className="fmk ok"><Check size={15} strokeWidth={3} /><span>{l("openOk")}</span></div></>}{p >= 5 && <div className="frow"><Btn><Copy size={14} />{fa ? "کاپی" : "Copy"}</Btn><Btn quiet><Printer size={14} />PDF</Btn></div>}</div>; }
  if (i === 8) return p < 4 ? <div className="fs" key="a"><h3>{l("ai")}</h3><Btn tap="copy" hit={p === 1}>{p > 1 ? <Check size={15} strokeWidth={3} /> : <Copy size={15} />}{l(p > 1 ? "copied" : "copyP")}</Btn><div className="frow"><Btn quiet tap="open" hit={p === 3}>ChatGPT<ExternalLink size={13} /></Btn><Btn quiet>Claude<ExternalLink size={13} /></Btn><Btn quiet>Gemini<ExternalLink size={13} /></Btn></div></div>
    : <div className="fs fchat" key="b"><p className="me fen">Turn my story into a letter…</p><p className="it fen">{en}</p><div><Btn quiet tap="cp" hit={p === 6}><Copy size={14} />{fa ? "کاپی" : "Copy"}</Btn></div></div>;
  return <div className="fs"><div className="fno"><Ban size={18} /><span>{fa ? "چیوننگ" : "Chevening"}: {l("aiNo")}</span></div><div className="fduo"><Paper l={l} n={5} /><div className="ftxt fen">{["I led eight friends", "who shared one laptop.", "Each of us had one hour", "a day, and all finished."].slice(0, p).join(" ")}<i className="gcaret" style={{ display: "inline-block", verticalAlign: "middle", marginInline: 3 }} /></div></div></div>;
}
