import React, { useState } from "react";
import { CircleCheck, Pencil, TriangleAlert, Trash2 } from "lucide-react";
import { uid, useStore } from "../lib/store.jsx";
import { byId, DOCS } from "../data/scholarships.js";
import { appState, checkAnswer, count, daysText, daysTo, deadlineOf, docStatus, eligibility, fmtDate, safeUrl } from "../lib/logic.js";
import { disclosure, toWord } from "../lib/export.js";
import { AiRule, AiTag, Empty, Field, go, Head, Note, Out, RuleList, Tick } from "../components/ui.jsx";
const STEPS = [["requirements", "Requirements"], ["evidence", "Evidence"], ["write", "Write"], ["review", "Review"]];
export const DOC_STATES = [["missing", "Not started"], ["requested", "Requested"], ["ready", "Ready"]];

export default function Workspace({ id, step }) {
  const { data, updateApplication } = useStore(); const app = data.applications.find((a) => a.id === id);
  if (!app) return <Empty title="Application not found" action={<a className="btn" href="#/applications">See your applications</a>}>It may have been deleted, or saved in a different browser.</Empty>;
  const s = byId(app.scholarshipId), st = appState(app, data), up = (p) => updateApplication(id, p), cur = STEPS.some(([k]) => k === step) ? step : "requirements";
  const props = { app, s, st, up, data }; const i = STEPS.findIndex(([k]) => k === cur);
  return <>
    <a className="back" href="#/applications">All applications</a>
    <Head title={app.name}>{app.deadline ? `${fmtDate(app.deadline)}. ${app.submitted ? "Submitted" : daysText(daysTo(app.deadline))}.` : "No deadline added yet."}</Head>
    <nav className="steps" aria-label="Application steps"><ol>{STEPS.map(([k, l]) => { const n = st.todo.filter((t) => t.step === k).reduce((x, t) => x + 1 + (t.more || 0), 0); return <li key={k}><a href={`#/applications/${id}/${k}`} aria-current={k === cur ? "step" : undefined}><span>{l}</span><small>{n ? `${n} to do` : k === "review" ? "Final check" : "Nothing missing"}</small></a></li>; })}</ol></nav>
    {{ requirements: <Requirements {...props} />, evidence: <Evidence {...props} />, write: <Write {...props} />, review: <Review {...props} /> }[cur]}
    <div className="pager">{i > 0 ? <a className="btn quiet" href={`#/applications/${id}/${STEPS[i - 1][0]}`}>Back to {STEPS[i - 1][1].toLowerCase()}</a> : <span />}{i < 3 && <a className="btn" href={`#/applications/${id}/${STEPS[i + 1][0]}`}>Continue to {STEPS[i + 1][1].toLowerCase()}</a>}</div>
  </>;
}
const setQ = (up, qid, patch) => up((a) => ({ prompts: a.prompts.map((p) => (p.id === qid ? { ...p, ...patch } : p)) }));

function Requirements({ app, s, up, data }) {
  const { setDocument } = useStore(); const el = s && eligibility(s, { ...data.profile, target: app.level }); const url = safeUrl(app.url); const dl = s && deadlineOf(s);
  return <>
    {s ? <AiRule ai={s.ai} /> : <AiRule ai={{ policy: "unknown", text: "Find the funder's rule on AI before you write. If it bans AI, write everything yourself. If you can't find one, ask." }} />}
    <section className="panel"><h2>Details</h2><div className="grid">
      <Field label="Scholarship" value={app.name} onChange={(v) => up({ name: v })} wide />
      <Field label="Level" value={app.level} onChange={(v) => up({ level: v })} options={["Bachelor's", "Master's", "PhD", "Postdoctoral"]} />
      <Field label="Your deadline" type="date" value={app.deadline} onChange={(v) => up({ deadline: v })} hint={dl ? (dl.state === "open" ? `Funder's date: ${dl.label}. ${dl.note}` : dl.note) : "Use the date from the official page."} />
      <Field label="University" value={app.university} onChange={(v) => up({ university: v })} />
      <Field label="Programme" value={app.programme} onChange={(v) => up({ programme: v })} />
      {!s && <Field label="Official page" type="url" value={app.url} onChange={(v) => up({ url: v })} placeholder="https://" wide />}
    </div>{url && <p><Out href={url}>Open the official page</Out></p>}
      <Tick checked={app.readOfficial} onChange={(v) => up({ readOfficial: v })}>I have read the current rules on the official page</Tick></section>
    {el && <section className="panel"><h2>Can you apply?</h2><p className={`fit ${el.verdict}`}>{el.label}</p><RuleList items={el.items} />{el.verdict === "missing" && <a href="#/profile">Fill in your profile</a>}</section>}
    <section className="panel"><h2>Documents</h2>{s && <p>{s.docsNote}</p>}
      <ul className="docs">{app.docList.map((k) => <li key={k}><span>{DOCS[k].label}{DOCS[k].shared && <small>Shared by all your applications</small>}</span>
        <select aria-label={`${DOCS[k].label} status`} value={docStatus(k, app, data)} onChange={(e) => (DOCS[k].shared ? setDocument(k, e.target.value) : up((a) => ({ docs: { ...a.docs, [k]: e.target.value } })))}>{DOC_STATES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button className="icon" aria-label={`Remove ${DOCS[k].label} from this application`} onClick={() => up((a) => ({ docList: a.docList.filter((x) => x !== k) }))}><Trash2 size={17} /></button></li>)}</ul>
      {app.docList.length < Object.keys(DOCS).length && <Field label="Add a document" value="" onChange={(v) => v && up((a) => ({ docList: [...a.docList, v] }))} options={[["", "Choose"], ...Object.entries(DOCS).filter(([k]) => !app.docList.includes(k)).map(([k, d]) => [k, d.label])]} />}</section>
  </>;
}

function Evidence({ app, up, data }) {
  if (!data.stories.length) return <Empty title="Add your first story" action={<a className="btn" href="#/profile/stories">Add a story</a>}>A story is one real thing you did, with a result. Two or three good ones can support most applications.</Empty>;
  if (!app.prompts.length) return <Empty title="Add the questions first" action={<a className="btn" href={`#/applications/${app.id}/write`}>Add questions</a>}>Once the funder's questions are in, you can match a story to each one.</Empty>;
  const uses = (id) => app.prompts.filter((p) => p.stories.includes(id)).length;
  return <><p className="lead">Tick the stories that prove each answer. Try not to lean on one story for everything.</p>
    {app.prompts.map((p) => <fieldset className="panel" key={p.id}><legend>{p.title}</legend>{data.stories.map((x) => <Tick key={x.id} checked={p.stories.includes(x.id)} onChange={(v) => setQ(up, p.id, { stories: v ? [...p.stories, x.id] : p.stories.filter((y) => y !== x.id) })}><strong>{x.title}</strong> <span className="muted">{x.theme}{x.result && `. ${x.result}`}{uses(x.id) > 1 && ` Used in ${uses(x.id)} answers.`}</span></Tick>)}</fieldset>)}
    <a href="#/profile/stories">Add or edit stories</a></>;
}

function Write({ app, s, up, data }) {
  const [sel, setSel] = useState(app.prompts[0]?.id); const [edit, setEdit] = useState(false); const q = app.prompts.find((p) => p.id === sel) || app.prompts[0];
  const add = () => { const n = { id: uid(), title: "New question", max: 0, min: 0, unit: "words", about: "", guide: [], text: "", stories: [] }; up((a) => ({ prompts: [...a.prompts, n] })); setSel(n.id); setEdit(true); };
  if (!q) return <Empty title="Add the funder's questions" action={<button className="btn" onClick={add}>Add a question</button>}>Copy each question and its limit from the official form.</Empty>;
  const n = count(q.text, q.unit), checks = checkAnswer(q, app), linked = data.stories.filter((x) => q.stories.includes(x.id)), over = q.max > 0 && n > q.max;
  return <>
    <div className="qbar" role="group" aria-label="Questions">{app.prompts.map((p) => <button key={p.id} aria-pressed={p.id === q.id} onClick={() => { setSel(p.id); setEdit(false); }}>{p.title}</button>)}<button className="add" onClick={add}>Add a question</button></div>
    <div className="writer">
      <section className="panel sheet">
        <div className="row spread"><h2>{q.title}</h2><button className="link" aria-expanded={edit} onClick={() => setEdit(!edit)}><Pencil size={15} aria-hidden="true" /> {edit ? "Done" : "Edit question"}</button></div>
        {edit && <div className="grid edit"><Field label="Question" value={q.title} onChange={(v) => setQ(up, q.id, { title: v })} wide /><Field label="Maximum" type="number" min="0" value={q.max || ""} onChange={(v) => setQ(up, q.id, { max: Math.max(0, Number(v) || 0) })} hint="Leave empty for no limit." /><Field label="Counted in" value={q.unit} onChange={(v) => setQ(up, q.id, { unit: v })} options={[["words", "Words"], ["characters", "Characters"]]} />
          <button className="link danger" onClick={() => { if (!q.text.trim() || confirm(`Delete “${q.title}” and its answer?`)) { up((a) => ({ prompts: a.prompts.filter((p) => p.id !== q.id) })); setEdit(false); } }}>Delete question</button></div>}
        <textarea className="answer" aria-label={`Your answer: ${q.title}`} value={q.text} onChange={(e) => setQ(up, q.id, { text: e.target.value })} placeholder="Write in your own words. Start with what happened." spellCheck="true" />
        <p className={`count${over ? " over" : ""}`}>{n.toLocaleString("en-GB")}{q.max ? ` of ${q.max.toLocaleString("en-GB")}` : ""} {q.unit}{q.min ? `, at least ${q.min.toLocaleString("en-GB")} needed` : ""}</p>
      </section>
      <aside>
        <AiTag policy={s ? s.ai.policy : "unknown"} />
        {q.guide.length > 0 && <section><h3>Ask yourself</h3><ul>{q.guide.map((g) => <li key={g}>{g}</li>)}</ul></section>}
        <section><h3>Your evidence</h3>{linked.length ? linked.map((x) => <details key={x.id}><summary>{x.title}</summary>{[["Situation", x.situation], ["What you did", x.action], ["Result", x.result], ["Proof", x.proof]].filter(([, v]) => v).map(([l, v]) => <p key={l}><strong>{l}.</strong> {v}</p>)}</details>) : <p><a href={`#/applications/${app.id}/evidence`}>Link a story</a> to see it here while you write.</p>}</section>
        <section><h3>Checks</h3><div role="status">{!q.text.trim() ? <p>Checks appear once you start writing.</p> : checks.length ? <ul className="checks">{checks.map((c) => <li key={c.text} className={c.level}><TriangleAlert size={17} aria-hidden="true" /><span>{c.level === "fix" && <strong>Fix: </strong>}{c.text}</span></li>)}</ul> : <p className="good"><CircleCheck size={17} aria-hidden="true" /> No problems found by these checks.</p>}</div><p className="fine">Simple rules run in your browser. No AI reads or writes your text.</p></section>
      </aside>
    </div></>;
}

function Review({ app, s, st, up, data }) {
  const { removeApplication } = useStore(); const [msg, setMsg] = useState(""); const policy = s?.ai.policy; const has = app.prompts.some((p) => p.text.trim()); const d = disclosure(app, policy);
  const copy = async () => { const t = app.prompts.filter((p) => p.text.trim()).map((p) => `${p.title}\n\n${p.text.trim()}`).join("\n\n\n") + (d ? `\n\n${d}` : ""); try { await navigator.clipboard.writeText(t); setMsg("Copied."); } catch { setMsg("Your browser blocked copying. Export to Word instead."); } };
  const word = async () => { setMsg("Preparing the Word file."); try { await toWord(app, data.profile.name, policy); setMsg("Word file downloaded."); } catch { setMsg("The Word file could not be made. Check your connection and try again."); } };
  return <>
    <section className="panel"><h2>{st.todo.length ? "Before you submit" : "Nothing is missing"}</h2>{st.todo.length ? <ul className="lines">{st.todo.map((t) => <li key={t.text}><a href={`#/applications/${app.id}/${t.step}`}>{t.text}</a>{t.more > 0 && <span className="right">and {t.more} more</span>}</li>)}</ul> : <p>Read everything once more, then submit on the funder's own site.</p>}
      {policy === "banned" && <Tick checked={app.ownWork} onChange={(v) => up({ ownWork: v })}>I wrote every answer myself, without AI</Tick>}
      {policy === "disclose" && <Field label="AI tools you used, if any" value={app.aiTools} onChange={(v) => up({ aiTools: v })} hint={d ? `Your export will end with: “${d}”.` : "This funder requires you to name them. Leave empty if you used none."} />}
      {policy !== "banned" && policy !== "disclose" && <Note>No AI rule is confirmed for this funder. If you used AI, ask them before you submit.</Note>}</section>
    <section className="panel"><h2>Your answers</h2>{app.prompts.map((p) => <article key={p.id} className="read"><h3>{p.title}</h3><p className="muted">{count(p.text, p.unit).toLocaleString("en-GB")}{p.max ? ` of ${p.max.toLocaleString("en-GB")}` : ""} {p.unit}</p>{p.text.trim() ? p.text.trim().split(/\n+/).map((t, i) => <p key={i}>{t}</p>) : <p className="muted">Not written yet.</p>}</article>)}
      {!app.prompts.length && <p>No questions have been added.</p>}
      <div className="row"><button className="btn" disabled={!has} onClick={word}>Export to Word</button><button className="btn quiet" disabled={!has} onClick={copy}>Copy all answers</button><span role="status">{msg}</span></div></section>
    <section className="panel"><Tick checked={app.submitted} onChange={(v) => up({ submitted: v })}>I have submitted this application on the funder's site</Tick>
      <button className="link danger" onClick={() => { if (confirm(`Delete “${app.name}” and all its answers? This cannot be undone.`)) { go("/applications"); removeApplication(app.id); } }}>Delete this application</button></section>
  </>;
}
