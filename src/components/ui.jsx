import React, { useId } from "react";
import { Ban, Check, CircleAlert, CircleHelp, Info, MessageSquareQuote, X } from "lucide-react";
import { AI_LABEL } from "../data/scholarships.js";

export const go = (path) => { window.location.hash = path; };
export const Head = ({ title, children, action }) => <header className="page-head"><div><h1 tabIndex="-1">{title}</h1>{children && <p>{children}</p>}</div>{action}</header>;
export function Field({ label, hint, area, options, onChange, wide, ...rest }) {
  const id = useId(); const h = hint ? id + "h" : undefined; const p = { id, "aria-describedby": h, onChange: (e) => onChange(e.target.value), ...rest };
  return <div className={`field${wide ? " wide" : ""}`}><label htmlFor={id}>{label}</label>
    {options ? <select {...p}>{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}</select> : area ? <textarea rows="3" {...p} /> : <input type="text" {...p} />}
    {hint && <small id={h}>{hint}</small>}</div>;
}
export const Tick = ({ checked, onChange, children }) => <label className="tick"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;
const ICON = { banned: Ban, disclose: MessageSquareQuote, "none-found": CircleHelp, unknown: CircleHelp };
export const AiTag = ({ policy }) => { const I = ICON[policy]; return <span className={`ai-tag ${policy}`}><I size={15} aria-hidden="true" />{AI_LABEL[policy]}</span>; };
export const AiRule = ({ ai }) => <div className={`ai-rule ${ai.policy}`}><AiTag policy={ai.policy} /><p>{ai.text}</p></div>;
const MARK = { ok: [Check, "Met"], no: [X, "Not met"], ask: [CircleHelp, "Check yourself"], missing: [CircleAlert, "Missing from profile"] };
export const RuleList = ({ items }) => <ul className="rules">{items.map((i) => { const [I, l] = MARK[i.state]; return <li key={i.text} className={i.state}><I size={18} aria-hidden="true" /><span><span className="sr">{l}: </span>{i.text}</span></li>; })}</ul>;
export const Note = ({ children }) => <p className="note"><Info size={17} aria-hidden="true" /><span>{children}</span></p>;
export const Empty = ({ title, children, action }) => <div className="empty"><h2>{title}</h2><p>{children}</p>{action}</div>;
export const Out = ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}<span className="sr"> (opens in a new tab)</span></a>;
