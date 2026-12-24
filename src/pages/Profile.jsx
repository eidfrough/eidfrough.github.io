import React, { useEffect, useRef, useState } from "react";
import { uid, useStore } from "../lib/store.jsx";
import { COUNTRIES } from "../data/countries.js";
import { Field, Head } from "../components/ui.jsx";
const C = [["", "Choose"], ...COUNTRIES.map((c) => [c.code, c.name])];
const THEMES = ["Leadership", "Academic work", "Helping others", "Relationship-building", "Work achievement", "Overcoming difficulty"];
const blank = () => ({ id: uid(), title: "", theme: THEMES[0], situation: "", action: "", result: "", proof: "" });
export default function Profile() {
  const { data, setProfile, saveStory, removeStory } = useStore(); const p = data.profile, f = (k) => ({ value: p[k], onChange: (v) => setProfile({ [k]: v }) }); const [draft, setDraft] = useState(null); const ref = useRef();
  useEffect(() => { if (window.location.hash.endsWith("/stories")) ref.current?.scrollIntoView(); }, []);
  const d = (k) => ({ value: draft[k], onChange: (v) => setDraft((x) => ({ ...x, [k]: v })) });
  return <><Head title="Profile and stories">Everything saves as you type and stays in this browser.</Head>
    <section className="panel"><h2>For checking eligibility</h2><div className="grid">
      <Field label="Nationality" {...f("nationality")} options={C} /><Field label="Country you live in" {...f("residence")} options={C} />
      <Field label="Date of birth" type="date" {...f("dob")} hint="Some scholarships have age limits." /><Field label="Degree you want to study" {...f("target")} options={[["", "Choose"], "Bachelor's", "Master's", "PhD", "Postdoctoral"]} />
      <Field label="Hours worked since your first degree" type="number" min="0" {...f("hours")} hint="Two years at 35 hours a week, 40 weeks a year, is 2,800." /><Field label="Highest qualification so far" {...f("highest")} options={[["", "Choose"], "Secondary school", "Bachelor's", "Master's", "PhD"]} /></div></section>
    <section className="panel"><h2>Background</h2><div className="grid">
      <Field label="Full name" {...f("name")} autoComplete="name" /><Field label="Field of study" {...f("field")} />
      <Field label="Grades" {...f("grade")} placeholder="3.70 / 4.00" /><Field label="Language scores" {...f("languages")} placeholder="IELTS 7.0" />
      <Field label="Work and volunteering" area {...f("work")} wide /><Field label="Publications and awards" area {...f("publications")} wide /><Field label="What you want to do after the degree" area {...f("goals")} wide /></div></section>
    <section className="panel" ref={ref}><div className="row spread"><h2>Stories</h2>{!draft && <button className="btn quiet" onClick={() => setDraft(blank())}>Add a story</button>}</div>
      <p>One real event each, with what you did and what changed. You link these to questions as proof.</p>
      {draft && <form className="grid edit" onSubmit={(e) => { e.preventDefault(); saveStory({ ...draft, title: draft.title.trim() }); setDraft(null); }}>
        <Field label="Short title" {...d("title")} required pattern=".*\S.*" title="Enter a title" autoFocus /><Field label="Theme" {...d("theme")} options={THEMES} />
        <Field label="Situation" area {...d("situation")} hint="What was the problem, and who did it affect?" wide /><Field label="What you did" area {...d("action")} hint="Your own part, not the team's." wide />
        <Field label="Result" area {...d("result")} hint="Give a number if you have one." wide /><Field label="Proof" {...d("proof")} hint="A letter, link, certificate or person who can confirm it." wide />
        <div className="row"><button className="btn" type="submit">Save story</button><button className="btn quiet" type="button" onClick={() => setDraft(null)}>Cancel</button></div></form>}
      <ul className="lines">{data.stories.map((s) => <li key={s.id}><div><strong>{s.title}</strong><p>{s.result || "No result added yet."}</p></div><div className="right row"><button className="link" onClick={() => setDraft(s)}>Edit<span className="sr"> {s.title}</span></button><button className="link danger" onClick={() => { if (confirm(`Delete the story “${s.title}”?`)) { removeStory(s.id); if (draft?.id === s.id) setDraft(null); } }}>Delete<span className="sr"> {s.title}</span></button></div></li>)}</ul></section></>;
}
