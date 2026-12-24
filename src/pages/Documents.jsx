import React from "react";
import { useStore } from "../lib/store.jsx";
import { DOCS } from "../data/scholarships.js";
import { docStatus } from "../lib/logic.js";
import { Head, Note } from "../components/ui.jsx";
import { DOC_STATES } from "./Workspace.jsx";
const Status = ({ label, value, onChange }) => <select aria-label={`${label} status`} value={value} onChange={(e) => onChange(e.target.value)}>{DOC_STATES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
export default function Documents() {
  const { data, setDocument, updateApplication } = useStore(); const live = data.applications.filter((a) => !a.submitted);
  return <><Head title="Documents">Track what is ready and which applications need it.</Head>
    <section className="panel"><h2>Used in every application</h2><ul className="docs">{Object.entries(DOCS).filter(([, d]) => d.shared).map(([k, d]) => { const n = live.filter((a) => a.docList.includes(k)); return <li key={k}><span>{d.label}<small>{n.length ? `Needed for ${n.map((a) => a.name).join(", ")}` : "Not needed yet"}</small></span><Status label={d.label} value={data.documents[k] || "missing"} onChange={(v) => setDocument(k, v)} /></li>; })}</ul></section>
    {live.map((a) => { const own = a.docList.filter((k) => !DOCS[k].shared); return own.length > 0 && <section className="panel" key={a.id}><h2><a href={`#/applications/${a.id}/requirements`}>{a.name}</a></h2><ul className="docs">{own.map((k) => <li key={k}><span>{DOCS[k].label}</span><Status label={`${DOCS[k].label} for ${a.name}`} value={docStatus(k, a, data)} onChange={(v) => updateApplication(a.id, (x) => ({ docs: { ...x.docs, [k]: v } }))} /></li>)}</ul></section>; })}
    <Note>This is a checklist. ScholarAI does not store your files, so keep passports and transcripts somewhere secure.</Note></>;
}
