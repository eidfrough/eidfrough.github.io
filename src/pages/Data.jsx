import React, { useRef, useState } from "react";
import { EMPTY, normalise, useStore } from "../lib/store.jsx";
import { backup } from "../lib/export.js";
import { Head } from "../components/ui.jsx";
export default function Data() {
  const { data, replace } = useStore(); const file = useRef(); const [msg, setMsg] = useState("");
  const restore = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const next = normalise(JSON.parse(await f.text())); if (confirm("Replace everything in this browser with the backup?")) { replace(next); setMsg("Backup restored."); } } catch { setMsg("That file is not a ScholarAI backup. Nothing was changed."); } };
  return <><Head title="Backup and privacy">Your work is saved only in this browser, on this device.</Head>
    <section className="panel"><h2>Backup</h2><p>Clearing your browser data deletes your work. Download a backup often, and use it to move to another device.</p><div className="row"><button className="btn" onClick={() => { backup(data); setMsg("Backup downloaded."); }}>Download backup</button><button className="btn quiet" onClick={() => file.current.click()}>Restore from backup</button><input ref={file} type="file" accept="application/json,.json" hidden onChange={restore} /><span role="status">{msg}</span></div></section>
    <section className="panel"><h2>Privacy</h2><p>There is no account, and nothing you type is sent to a server. The site has no analytics or advertising. Anyone who uses this browser can read your work, so delete it on a shared computer.</p><button className="link danger" onClick={() => { if (confirm("Delete your profile, stories and applications from this browser? This cannot be undone.")) { replace(EMPTY); setMsg("Everything was deleted."); } }}>Delete everything</button></section>
    <section className="panel"><h2>About</h2><p>ScholarAI helps you prepare. It does not write for you, submit for you or decide whether you are eligible. The writing checks are simple rules, not artificial intelligence.</p><p>It is an independent project with no link to any funder listed here. If this site and the funder disagree, the funder is right.</p></section></>;
}
