// The free letter service (../../worker). It is called only after the student agrees and presses a button.
export const API = "https://letter.scholarai-af.workers.dev/";
const WHY = { you: "aeYou", net: "aeNet", site: "aeSite", few: "aeFew", rule: "aeRule" };
// Long numbers, passport numbers and e-mail addresses are removed here, before anything is sent. The service removes them again.
export const hide = (s) => String(s || "").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[REMOVED]").replace(/\b[A-Z]{1,2}\d{6,9}\b/gi, "[REMOVED]").replace(/(?:[\d۰-۹٠-٩][ -]?){9,}/g, "[REMOVED] ");
export async function letterService(body, onStage = () => {}) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 100000);
  try {
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, agree: true }), signal: stop.signal, credentials: "omit", referrerPolicy: "origin" });
    const read = r.body.getReader(), dec = new TextDecoder(); let buf = "", out = null;
    const line = (x) => { if (!x.trim()) return; const o = JSON.parse(x); if (o.s) onStage(o.s); else out = o; };
    for (;;) { const { done, value } = await read.read(); buf += dec.decode(value || new Uint8Array(), { stream: !done }); const p = buf.split("\n"); buf = p.pop(); p.forEach(line); if (done) break; }
    line(buf); if (!out) return { err: "aeFail" }; return out.e ? { err: WHY[out.e] || "aeFail" } : out;
  } catch { return { err: "aeOff" }; } finally { clearTimeout(t); }
}
