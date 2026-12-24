import React, { useEffect, useRef, useState } from "react";
import { CalendarClock, FileText, FolderCheck, GraduationCap, Menu, Search, Settings, UserRound, X } from "lucide-react";
import { useStore } from "./lib/store.jsx";
import Overview from "./pages/Overview.jsx";
import { ScholarshipList, ScholarshipDetail } from "./pages/Scholarships.jsx";
import Applications from "./pages/Applications.jsx";
import Workspace from "./pages/Workspace.jsx";
import Profile from "./pages/Profile.jsx";
import Documents from "./pages/Documents.jsx";
import Data from "./pages/Data.jsx";
import { Empty } from "./components/ui.jsx";

const NAV = [["", "Overview", CalendarClock], ["scholarships", "Scholarships", Search], ["applications", "Applications", FileText], ["profile", "Profile and stories", UserRound], ["documents", "Documents", FolderCheck], ["data", "Backup and privacy", Settings]];
const parse = () => window.location.hash.replace(/^#\/?/, "").split("/").map((x) => { try { return decodeURIComponent(x); } catch { return x; } });

export default function App() {
  const { data, saveError } = useStore();
  const [route, setRoute] = useState(parse); const [open, setOpen] = useState(false); const first = useRef(true);
  const [section, id, step] = route;
  useEffect(() => { const on = () => { setRoute(parse()); setOpen(false); }; window.addEventListener("hashchange", on); return () => window.removeEventListener("hashchange", on); }, []);
  useEffect(() => {
    const h = document.querySelector("main h1"); document.title = h ? `${h.textContent} | ScholarAI` : "ScholarAI";
    if (first.current) { first.current = false; return; }
    window.scrollTo(0, 0); h?.focus({ preventScroll: true });
  }, [section, id, step]);
  useEffect(() => { if (!open) return; const k = (e) => e.key === "Escape" && setOpen(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  const live = data.applications.filter((a) => !a.submitted).length;
  const pages = { "": <Overview />, scholarships: id ? <ScholarshipDetail id={id} /> : <ScholarshipList />, applications: id ? <Workspace key={id} id={id} step={step || "requirements"} /> : <Applications />, profile: <Profile />, documents: <Documents />, data: <Data /> };
  return <div className="shell">
    <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.getElementById("content").focus(); }}>Skip to content</a>
    <div className="mobile-bar"><button className="icon" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button><a className="brand" href="#/"><Logo /></a></div>
    {open && <div className="scrim" onClick={() => setOpen(false)} />}
    <aside id="menu" className={open ? "side open" : "side"}>
      <a className="brand" href="#/"><Logo /></a>
      <nav aria-label="Main">{NAV.map(([key, label, Icon]) => <a key={key} href={`#/${key}`} aria-current={section === key ? "page" : undefined}><Icon size={19} aria-hidden="true" /><span>{label}</span>{key === "applications" && live > 0 && <b>{live}<span className="sr"> in progress</span></b>}</a>)}</nav>
      <div className="side-foot"><strong>{data.profile.name || "Your workspace"}</strong><span>Saved in this browser only</span></div>
    </aside>
    <main id="content" tabIndex="-1">
      {saveError && <p className="alert" role="alert">Your browser is not saving changes. Download a backup under Backup and privacy before you close this page.</p>}
      {pages[section] || <Empty title="Page not found" action={<a className="btn" href="#/">Go to overview</a>}>This address does not match any page.</Empty>}
    </main>
  </div>;
}
const Logo = () => <><span className="logo"><GraduationCap size={22} aria-hidden="true" /></span><span className="word">scholar<i>ai</i></span></>;
