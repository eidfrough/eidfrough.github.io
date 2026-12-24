import React from "react";
import { useStore } from "../lib/store.jsx";
import { SCHOLARSHIPS } from "../data/scholarships.js";
import { appState, daysText, daysTo, deadlineOf, fmtDate, profileProgress } from "../lib/logic.js";
import { AiTag, Head } from "../components/ui.jsx";
import { example } from "../data/example.js";

export default function Overview() {
  const { data, replace } = useStore();
  const pr = profileProgress(data);
  const live = data.applications.filter((a) => !a.submitted).map((a) => ({ a, st: appState(a, data), d: daysTo(a.deadline) })).sort((x, y) => (x.d === null) - (y.d === null) || (x.d < 0) - (y.d < 0) || x.d - y.d);
  const closing = SCHOLARSHIPS.map((s) => ({ s, dl: deadlineOf(s) })).filter((x) => x.dl.state === "open").sort((x, y) => x.dl.days - y.dl.days);
  const blank = !live.length && !data.applications.length;
  return <>
    <Head title={blank ? "Write scholarship applications that are yours" : "What to do next"}>{blank ? "Check the funder's rules, collect your evidence, then write in your own words. ScholarAI shows what is missing at each step." : "Your applications, nearest deadline first."}</Head>
    {blank ? <>
      <ol className="start">
        <li><h2>Fill in your profile</h2><p>Your nationality, degree level and work hours let the app check each scholarship's rules.</p><a className="btn" href="#/profile">Fill in profile</a></li>
        <li><h2>Choose a scholarship</h2><p>Compare deadlines, what you must write, and whether AI help is allowed.</p><a className="btn quiet" href="#/scholarships">Browse scholarships</a></li>
        <li><h2>Build the application</h2><p>Work through requirements, evidence, writing and review. Export to Word when you are done.</p>{!pr.done && !data.stories.length && <button className="btn quiet" onClick={() => replace(example())}>Load an example</button>}</li>
      </ol></> :
      live.length ? <ul className="tasks">{live.map(({ a, st, d }) => <li key={a.id}>
        <div className={`when${d !== null && d <= 14 ? " soon" : ""}`}>{d === null ? <><strong>No date</strong><span>Add a deadline</span></> : d < 0 ? <><strong>Passed</strong><span>{fmtDate(a.deadline)}</span></> : <><strong>{d}</strong><span>{d === 1 ? "day left" : "days left"}</span></>}</div>
        <div className="grow"><h2><a href={`#/applications/${a.id}/${st.todo[0]?.step || "review"}`}>{a.name}</a></h2><p>{[a.programme, a.university].filter(Boolean).join(", ") || "Programme not added yet"}</p></div>
        <div className="next"><span>{st.todo.length ? "Next" : "Status"}</span><a href={`#/applications/${a.id}/${st.todo[0]?.step || "review"}`}>{st.todo[0]?.text || "Ready for a final review"}</a></div>
      </li>)}</ul> : <p>Everything here is submitted. <a href="#/scholarships">Find another scholarship</a>.</p>}
    <div className="split">
      <section><h2>Closing soon</h2>
        {closing.length ? <ul className="lines">{closing.map(({ s, dl }) => <li key={s.id}><div><a href={`#/scholarships/${s.id}`}>{s.name}</a><AiTag policy={s.ai.policy} /></div><div className="right"><strong>{dl.label}</strong><span>{daysText(dl.days)}</span></div></li>)}</ul> : <p>None of the listed scholarships has a confirmed open deadline today.</p>}
        <p className="fine">Only dates confirmed on the funder's own site appear here.</p>
      </section>
      <section><h2>Your profile</h2><progress max={pr.total} value={pr.done} aria-label="Profile progress">{pr.done}</progress>
        <p>{pr.done} of {pr.total} parts done.{pr.missing.length > 0 && ` Still to add: ${pr.missing.slice(0, 3).join(", ")}${pr.missing.length > 3 ? ` and ${pr.missing.length - 3} more` : ""}.`}</p><a href="#/profile">{pr.missing.length ? "Continue your profile" : "Review your profile"}</a></section>
    </div>
  </>;
}
