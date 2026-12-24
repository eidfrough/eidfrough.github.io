import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { byId, DOCS } from "../data/scholarships.js";

const KEY = "scholarai:v1";
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const EMPTY = {
  version: 1,
  profile: { name: "", nationality: "", residence: "", dob: "", target: "", field: "", highest: "", grade: "", hours: "", languages: "", work: "", publications: "", goals: "" },
  stories: [], applications: [], documents: {},
};
const str = (v, d = "") => (typeof v === "string" ? v : d);
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const STATUSES = ["missing", "requested", "ready"];
const cleanDocs = (d) => Object.fromEntries(Object.entries(obj(d)).filter(([k, v]) => DOCS[k] && STATUSES.includes(v)));

// Rebuilds saved or imported data field by field, so a damaged backup cannot break the app.
export function normalise(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.applications)) throw new Error("not-a-backup");
  const p = obj(raw.profile);
  return {
    version: 1,
    profile: Object.fromEntries(Object.keys(EMPTY.profile).map((k) => [k, str(p[k])])),
    stories: (Array.isArray(raw.stories) ? raw.stories : []).map(obj).map((s) => ({ id: str(s.id) || uid(), title: str(s.title), theme: str(s.theme, "Leadership"), situation: str(s.situation), action: str(s.action), result: str(s.result), proof: str(s.proof) })),
    documents: cleanDocs(raw.documents),
    applications: raw.applications.map(obj).map((a) => ({
      id: str(a.id) || uid(), scholarshipId: byId(a.scholarshipId) ? a.scholarshipId : "", name: str(a.name, "Untitled application"), url: str(a.url), level: str(a.level), university: str(a.university), programme: str(a.programme),
      deadline: /^\d{4}-\d{2}-\d{2}$/.test(a.deadline) ? a.deadline : "", submitted: a.submitted === true, readOfficial: a.readOfficial === true, ownWork: a.ownWork === true, aiTools: str(a.aiTools),
      docList: (Array.isArray(a.docList) ? a.docList : []).filter((k) => DOCS[k]), docs: cleanDocs(a.docs),
      prompts: (Array.isArray(a.prompts) ? a.prompts : []).map(obj).map((q) => ({ id: str(q.id) || uid(), title: str(q.title, "Question"), max: Number(q.max) > 0 ? Number(q.max) : 0, min: Number(q.min) > 0 ? Number(q.min) : 0, unit: q.unit === "characters" ? "characters" : "words", about: q.about === "course" ? "course" : "", guide: (Array.isArray(q.guide) ? q.guide : []).filter((g) => typeof g === "string"), text: str(q.text), stories: (Array.isArray(q.stories) ? q.stories : []).filter((x) => typeof x === "string") })),
      updated: str(a.updated) || new Date().toISOString(),
    })),
  };
}
const read = () => { try { const t = localStorage.getItem(KEY); return t ? normalise(JSON.parse(t)) : EMPTY; } catch { return EMPTY; } };

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
export function StoreProvider({ children }) {
  const [data, setData] = useState(read);
  const [saveError, setSaveError] = useState(false);
  const skip = useRef(true);
  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    try { localStorage.setItem(KEY, JSON.stringify(data)); setSaveError(false); } catch { setSaveError(true); }
  }, [data]);
  useEffect(() => { // Keep a second open tab in step, so it does not overwrite newer work.
    const on = (e) => { if (e.key === KEY || e.key === null) { skip.current = true; setData(read()); } };
    window.addEventListener("storage", on); return () => window.removeEventListener("storage", on);
  }, []);
  const setProfile = useCallback((patch) => setData((d) => ({ ...d, profile: { ...d.profile, ...patch } })), []);
  const saveStory = useCallback((s) => setData((d) => ({ ...d, stories: d.stories.some((x) => x.id === s.id) ? d.stories.map((x) => (x.id === s.id ? s : x)) : [...d.stories, s] })), []);
  const removeStory = useCallback((id) => setData((d) => ({ ...d, stories: d.stories.filter((s) => s.id !== id), applications: d.applications.map((a) => ({ ...a, prompts: a.prompts.map((p) => ({ ...p, stories: p.stories.filter((x) => x !== id) })) })) })), []);
  const addApplication = useCallback((a) => setData((d) => ({ ...d, applications: [a, ...d.applications] })), []);
  const updateApplication = useCallback((id, patch) => setData((d) => ({ ...d, applications: d.applications.map((a) => (a.id === id ? { ...a, ...(typeof patch === "function" ? patch(a) : patch), updated: new Date().toISOString() } : a)) })), []);
  const removeApplication = useCallback((id) => setData((d) => ({ ...d, applications: d.applications.filter((a) => a.id !== id) })), []);
  const setDocument = useCallback((k, v) => setData((d) => ({ ...d, documents: { ...d.documents, [k]: v } })), []);
  return <Ctx.Provider value={{ data, saveError, replace: setData, setProfile, saveStory, removeStory, addApplication, updateApplication, removeApplication, setDocument }}>{children}</Ctx.Provider>;
}

export function newApplication(s, profile) {
  const at = s?.deadline?.state === "open" ? s.deadline.at.slice(0, 10) : "";
  const level = s ? (s.levels.includes(profile.target) ? profile.target : s.levels[0]) : profile.target || "Master's";
  return {
    id: uid(), scholarshipId: s?.id || "", name: s?.name || "New application", url: s?.links[0][1] || "", level, university: s?.id === "gates-cambridge" ? "University of Cambridge" : "", programme: "", deadline: at,
    submitted: false, readOfficial: false, ownWork: false, aiTools: "", docList: s ? [...s.docs] : ["passport", "transcripts", "cv", "references"], docs: {},
    prompts: (s?.prompts || []).map((p) => ({ max: 0, min: 0, about: "", ...p, id: uid(), text: "", stories: [] })), updated: new Date().toISOString(),
  };
}
