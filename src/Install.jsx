import React, { useEffect, useRef, useState } from "react";
import { Check, EllipsisVertical, ExternalLink, Share, Smartphone, SquarePlus, X } from "lucide-react";
import { num } from "./i18n.js";

// "Add to my phone". Android asks with its own window; iPhone has no such window, so the steps are shown. Never shown on computers or inside the installed app.
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), DROID = /Android/i.test(UA);
const inApp = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// Facebook, Instagram and others open links in a window of their own, which cannot add an app.
const boxed = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|musical_ly|Bytedance|TikTok|Line\/|GSA\/|; wv\)/.test(UA) || (IOS && !/Safari\//.test(UA));
const canJump = IOS || /FBAN|FBAV|FB_IAB|Instagram/.test(UA); // Other Android apps may show an error page for such a link.
const MAIN = IOS ? "Safari" : "Chrome";
// A link that ends in ?app opens this window by itself, so a student who moved to Safari or Chrome goes straight to the last steps. ?app=fa also keeps the language.
const asked = new URLSearchParams(window.location.search), arrived = asked.has("app"), failed = asked.has("no");
const appLink = (lang, more = "") => `${window.location.origin}${window.location.pathname}?app=${lang}${more}`;
const address = (q) => { try { history.replaceState(null, "", window.location.pathname + q + window.location.hash); } catch {} };
if (arrived) { const l = asked.get("app"); try { if ((l === "en" || l === "fa") && !localStorage.getItem("scholarai:lang")) localStorage.setItem("scholarai:lang", l); } catch {} address(""); }
const KEY = "scholarai:app", was = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
let ask = null; const heard = new Set(), tell = () => heard.forEach((f) => f());
if (DROID && !inApp) {
  // The browser sends this only while the app is not on the phone, so it also brings the button back after the app was removed.
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; try { localStorage.removeItem(KEY); } catch {} tell(); });
  window.addEventListener("appinstalled", () => { ask = null; try { localStorage.setItem(KEY, "1"); } catch {} tell(); });
}
const can = () => (IOS || DROID) && !inApp && !was();
export function useInstall() { const [on, set] = useState(can), [open, setOpen] = useState(() => arrived && can() && (IOS || boxed));
  useEffect(() => { const f = () => set(can()); heard.add(f); return () => { heard.delete(f); }; }, []);
  // Android sends its own "add" window a moment after the page opens. Wait for it, so that the student sees one button and not the steps.
  useEffect(() => { if (!arrived || IOS || boxed || !can()) return; let done = false; const f = () => { if (!done && can()) { done = true; setOpen(true); } }, h = setTimeout(f, 2500); if (ask) f(); else heard.add(f); return () => { clearTimeout(h); heard.delete(f); }; }, []);
  return { on, open, show: () => setOpen(true), hide: () => setOpen(false) }; }

export function InstallBox({ t, lang, hide, hasMe }) {
  const box = useRef(), [, again] = useState(0), [copied, setCopied] = useState(false), [manual, setManual] = useState(!canJump || failed), done = was();
  useEffect(() => { box.current?.showModal(); box.current?.querySelector("h2").focus(); const f = () => again((n) => n + 1); heard.add(f); return () => { heard.delete(f); }; }, []);
  // "Open in browser" in the menu of Facebook or Instagram then also leads to the last steps.
  useEffect(() => { if (!boxed) return; address(`?app=${lang}`); return () => address(""); }, [lang]);
  const jump = () => {
    const to = appLink(lang).replace(/^https?:\/\//, "");
    try { if (IOS) window.open(`x-safari-https://${to}`, "_blank"); else window.location.href = `intent://${to}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(appLink(lang, "&no"))};end`; } catch {}
    setTimeout(() => setManual(true), 1500);
  };
  const shut = () => box.current?.close();
  const add = async () => { const e = ask; ask = null; try { await e.prompt(); const r = await e.userChoice; if (r.outcome !== "accepted") return shut(); } catch {} again((n) => n + 1); };
  const copy = async () => {
    const x = appLink(lang); try { await navigator.clipboard.writeText(x); return setCopied(true); } catch {}
    const e = document.createElement("textarea"); e.value = x; e.readOnly = true; box.current.append(e); e.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} e.remove(); ok ? setCopied(true) : window.prompt(t("appCopy"), x);
  };
  const steps = boxed ? [[null, t("ib1")], [null, t("ib2", { x: MAIN })], [null, t("ib3")]] : IOS ? [[Share, t("is1")], [SquarePlus, t("is2")], [Check, t("is3")]] : [[EllipsisVertical, t("ia1")], [SquarePlus, t("ia2")], [Check, t("ia3")]];
  return <dialog ref={box} className="guide" aria-labelledby="it" onClose={hide} onClick={(e) => { if (e.target === box.current) shut(); }}><div className="gin inst">
    <div className="ghead"><h2 id="it" tabIndex="-1">{t("appH")}</h2><button className="gx" onClick={shut} aria-label={t("gClose")}><X size={24} aria-hidden="true" /></button></div>
    {done ? <p className="okline" role="status"><Check size={22} strokeWidth={3} aria-hidden="true" />{t("appDone")}</p> : <>
      {arrived && !boxed ? <p><b>{t("appLast")}</b></p> : <p>{t("appWhy")}</p>}
      {ask && !boxed ? <button className="btn big" onClick={add}><Smartphone size={20} aria-hidden="true" />{t("appAdd")}</button> : <>
        {boxed && <p className="fine">{t("ib0", { x: MAIN })}</p>}
        {boxed && canJump && <button className="btn big" onClick={jump}><ExternalLink size={20} aria-hidden="true" />{t("ibGo", { x: MAIN })}</button>}
        {boxed && canJump && manual && <p role="status"><b>{t("ibNo")}</b></p>}
        {(!boxed || manual) && <ol>{steps.map(([I, x], i) => <li key={x}><b>{num(i + 1, lang)}</b><span>{x}</span>{I && <I size={22} aria-hidden="true" />}</li>)}</ol>}
        {boxed && manual && <button className="btn quiet" onClick={copy}>{t(copied ? "copied" : "appCopy")}</button>}
        {IOS && !boxed && <p className="fine">{t("isMore")}{hasMe && ` ${t("isMe")}`}</p>}</>}</>}
  </div></dialog>;
}
