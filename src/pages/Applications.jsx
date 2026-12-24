import React from "react";
import { useStore } from "../lib/store.jsx";
import { appState, daysText, daysTo, fmtDate } from "../lib/logic.js";
import { Empty, Head } from "../components/ui.jsx";
import { useStartApplication } from "./Scholarships.jsx";
export default function Applications() {
  const { data } = useStore(); const start = useStartApplication();
  const add = <div className="row"><a className="btn" href="#/scholarships">Choose a scholarship</a><button className="btn quiet" onClick={() => start(null)}>Add one not listed</button></div>;
  if (!data.applications.length) return <><Head title="Applications" /><Empty title="No applications yet" action={add}>Pick a scholarship and its questions, limits and documents are set up for you.</Empty></>;
  return <><Head title="Applications" action={add} />
    <ul className="cards">{data.applications.map((a) => { const st = appState(a, data), d = daysTo(a.deadline); return <li key={a.id}>
      <div className="grow"><h2><a href={`#/applications/${a.id}/requirements`}>{a.name}</a></h2><p className="meta">{[a.level, a.programme, a.university].filter(Boolean).join(", ")}</p><p>{a.prompts.length ? `${st.written} of ${a.prompts.length} answers started` : "No questions added"}. {a.docList.length ? `${a.docList.length - st.undocs.length} of ${a.docList.length} documents ready.` : ""}</p></div>
      <div className="due"><span className={`status ${st.status.split(" ")[0].toLowerCase()}`}>{st.status}</span><strong>{a.deadline ? fmtDate(a.deadline) : "No deadline added"}</strong>{!a.submitted && <span>{daysText(d)}</span>}</div></li>; })}</ul></>;
}
