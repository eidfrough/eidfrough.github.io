import React, { useEffect, useRef, useState } from "react";
import { Check, EllipsisVertical, Share, Smartphone, SquarePlus, X } from "lucide-react";
import { num } from "./i18n.js";

// "Add to my phone". Android asks with its own window; iPhone has no such window, so the steps are shown. Never shown on computers or inside the installed app.
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), DROID = /Android/i.test(UA);
const inApp = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// Facebook, Instagram and others open links in a window of their own, which cannot add an app.
const boxed = /FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)/.test(UA);
const KEY = "scholarai:app", was = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
let ask = null; const heard = new Set(), tell = () => heard.forEach((f) => f());
if (DROID && !inApp) {
  // The browser sends this only while the app is not on the phone, so it also brings the button back after the app was removed.
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; try { localStorage.removeItem(KEY); } catch {} tell(); });
  window.addEventListener("appinstalled", () => { ask = null; try { localStorage.setItem(KEY, "1"); } catch {} tell(); });
}
const can = () => (IOS || DROID) && !inApp && !was();
export function useInstall() { const [on, set] = useState(can), [open, setOpen] = useState(false); useEffect(() => { const f = () => set(can()); heard.add(f); return () => { heard.delete(f); }; }, []); return { on, open, show: () => setOpen(true), hide: () => setOpen(false) }; }

export function InstallBox({ t, lang, hide, hasMe }) {
  const box = useRef(), [, again] = useState(0), [copied, setCopied] = useState(false), done = was();
  useEffect(() => { box.current?.showModal(); const f = () => again((n) => n + 1); heard.add(f); return () => { heard.delete(f); }; }, []);
  const shut = () => box.current?.close();
  const add = async () => { const e = ask; ask = null; try { await e.prompt(); const r = await e.userChoice; if (r.outcome !== "accepted") return shut(); } catch {} again((n) => n + 1); };
  const copy = async () => { try { await navigator.clipboard.writeText(new URL("./", window.location.href).href.split("#")[0]); setCopied(true); } catch {} };
  const steps = boxed ? [[null, t("ib1")], [null, t(IOS ? "ib2s" : "ib2c")], [null, t("ib3")]] : IOS ? [[Share, t("is1")], [SquarePlus, t("is2")], [Check, t("is3")]] : [[EllipsisVertical, t("ia1")], [SquarePlus, t("ia2")], [Check, t("ia3")]];
  return <dialog ref={box} className="guide" aria-labelledby="it" onClose={hide} onClick={(e) => { if (e.target === box.current) shut(); }}><div className="gin inst">
    <div className="ghead"><h2 id="it">{t("appH")}</h2><button className="gx" onClick={shut} aria-label={t("gClose")}><X size={24} aria-hidden="true" /></button></div>
    {done ? <p className="okline" role="status"><Check size={22} strokeWidth={3} aria-hidden="true" />{t("appDone")}</p> : <>
      <p>{t("appWhy")}</p>
      {ask && !boxed ? <button className="btn big" onClick={add}><Smartphone size={20} aria-hidden="true" />{t("appAdd")}</button> : <>
        {boxed && <p className="fine">{t("ib0")}</p>}
        <ol>{steps.map(([I, x], i) => <li key={x}><b>{num(i + 1, lang)}</b><span>{x}</span>{I && <I size={22} aria-hidden="true" />}</li>)}</ol>
        {boxed && <button className="btn quiet" onClick={copy}>{t(copied ? "copied" : "appCopy")}</button>}
        {IOS && !boxed && <p className="fine">{t("isMore")}{hasMe && ` ${t("isMe")}`}</p>}</>}</>}
  </div></dialog>;
}
