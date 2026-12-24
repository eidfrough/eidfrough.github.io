import React, { useMemo, useState } from "react";
import { newApplication, useStore } from "../lib/store.jsx";
import { byId, DOCS, SCHOLARSHIPS } from "../data/scholarships.js";
import { countryName } from "../data/countries.js";
import { daysText, deadlineOf, eligibility, fmtDate } from "../lib/logic.js";
import { AiRule, AiTag, Empty, Field, go, Head, Note, Out, RuleList, Tick } from "../components/ui.jsx";

const START = { q: "", level: "", dest: "", ai: "", hide: false };
const ORDER = { open: 0, varies: 1, unknown: 2, closed: 3 };
const dests = [...new Set(SCHOLARSHIPS.map((s) => s.destination))].sort();
export function useStartApplication() { const { data, addApplication } = useStore(); return (s) => { const a = newApplication(s, data.profile); addApplication(a); go(`/applications/${a.id}/requirements`); }; }

export function ScholarshipList() {
  const { data } = useStore(); const [f, setF] = useState(START); const set = (k) => (v) => setF((x) => ({ ...x, [k]: v })); const start = useStartApplication();
  const rows = useMemo(() => SCHOLARSHIPS.map((s) => ({ s, dl: deadlineOf(s), el: eligibility(s, data.profile), hay: [s.name, s.funder, s.destination, s.summary, s.writing, ...s.levels].join(" ").toLowerCase() })), [data.profile]);
  const shown = rows.filter(({ s, el, hay }) => f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w)) && (!f.level || s.levels.includes(f.level)) && (!f.dest || s.destination === f.dest) && (!f.ai || s.ai.policy === f.ai) && !(f.hide && el.verdict === "no"))
    .sort((a, b) => ORDER[a.dl.state] - ORDER[b.dl.state] || (a.dl.days ?? 0) - (b.dl.days ?? 0) || a.s.name.localeCompare(b.s.name));
  return <>
    <Head title="Scholarships" action={<button className="btn quiet" onClick={() => start(null)}>Add one not listed</button>}>Rules read on each funder's own site on {fmtDate(SCHOLARSHIPS[0].checked)}. Funders change them, so confirm before you apply.</Head>
    <div className="filters">
      <Field label="Search" type="search" value={f.q} onChange={set("q")} placeholder="Name, country or level" />
      <Field label="Level" value={f.level} onChange={set("level")} options={[["", "Any level"], "Bachelor's", "Master's", "PhD", "Postdoctoral"]} />
      <Field label="Destination" value={f.dest} onChange={set("dest")} options={[["", "Anywhere"], ...dests]} />
      <Field label="AI rule" value={f.ai} onChange={set("ai")} options={[["", "Any rule"], ["banned", "Banned"], ["disclose", "Must disclose"], ["none-found", "No rule found"]]} />
    </div>
    <div className="filter-foot"><Tick checked={f.hide} onChange={set("hide")}>Hide scholarships with a rule I don't meet</Tick><span role="status">{shown.length} of {SCHOLARSHIPS.length} shown</span></div>
    {shown.length ? <ul className="cards">{shown.map(({ s, dl, el }) => <li key={s.id}>
      <div className="grow"><h2><a href={`#/scholarships/${s.id}`}>{s.name}</a></h2><p className="meta">{s.funder}. {s.levels.join(", ")} in {s.destination === "Europe" ? "several European countries" : s.destination}.</p><p>{s.summary}</p><div className="tags"><AiTag policy={s.ai.policy} /><span className={`fit ${el.verdict}`}>{el.label}</span></div></div>
      <div className={`due ${dl.state}`}><strong>{dl.label}</strong>{dl.days !== undefined && <span>{daysText(dl.days)}</span>}<a href={`#/scholarships/${s.id}`}>See the rules<span className="sr"> for {s.name}</span></a></div>
    </li>)}</ul> : <Empty title="No scholarship matches" action={<button className="btn" onClick={() => setF(START)}>Clear filters</button>}>Try fewer words or a different level. You can also add a scholarship that is not listed.</Empty>}
  </>;
}

export function ScholarshipDetail({ id }) {
  const { data } = useStore(); const s = byId(id); const start = useStartApplication();
  if (!s) return <Empty title="Scholarship not found" action={<a className="btn" href="#/scholarships">See all scholarships</a>}>It may have been renamed or removed.</Empty>;
  const dl = deadlineOf(s), el = eligibility(s, data.profile), mine = data.applications.find((a) => a.scholarshipId === s.id);
  return <>
    <a className="back" href="#/scholarships">All scholarships</a>
    <Head title={s.name} action={mine ? <a className="btn" href={`#/applications/${mine.id}/requirements`}>Open your application</a> : <button className="btn" onClick={() => start(s)}>Start application</button>}>{s.summary}</Head>
    <AiRule ai={s.ai} />
    <div className="split detail">
      <div>
        <section><h2>Can you apply?</h2><p className={`fit ${el.verdict}`}>{el.label}</p><RuleList items={el.items} />{el.verdict === "missing" && <a href="#/profile">Fill in your profile</a>}<p className="fine">Question marks are rules only you can check. The funder makes the final decision.</p></section>
        <section><h2>What you write</h2><p>{s.writing}</p>{s.prompts.length > 0 && <ul className="lines">{s.prompts.map((p) => <li key={p.id}><span>{p.title}</span><span className="right">{p.max ? `Up to ${p.max.toLocaleString("en-GB")} ${p.unit}` : p.min ? `At least ${p.min.toLocaleString("en-GB")} ${p.unit}` : "No limit found"}</span></li>)}</ul>}</section>
      </div>
      <div>
        <section><h2>Deadline</h2><p className="big">{dl.label}</p>{dl.days !== undefined && <p>{daysText(dl.days)}</p>}<p>{dl.note}</p></section>
        <section><h2>Documents</h2><ul className="plain">{s.docs.map((d) => <li key={d}>{DOCS[d].label}</li>)}</ul><p className="fine">{s.docsNote}</p></section>
        <section><h2>Official sources</h2><ul className="plain">{s.links.map(([l, u]) => <li key={u}><Out href={u}>{l}</Out></li>)}</ul><p className="fine">Checked {fmtDate(s.checked)}.</p></section>
        <section><h2>Not confirmed</h2><ul className="plain">{s.unconfirmed.map((u) => <li key={u}>{u}</li>)}</ul></section>
      </div>
    </div>
    {data.profile.nationality && <Note>Checked for a citizen of {countryName(data.profile.nationality)}. ScholarAI is independent and has no link to {s.funder}.</Note>}
  </>;
}
