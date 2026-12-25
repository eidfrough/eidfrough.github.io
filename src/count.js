// Anonymous counting. It sends one small request a day from each device, and nothing else.
// "new" = first time on this device, "back" = opened again on a later day, "details" = answered the questions once.
// No answers, searches, scholarship names or IDs are ever sent. The owner's dashboard is public/stats/index.html.
const SITE = "https://scholarai-af.goatcounter.com/count";
const KEY = "scholarai:count";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return null; } };
const off = () => {
  if (!location.hostname.endsWith(".github.io") || navigator.webdriver || navigator.globalPrivacyControl) return true;
  try { return !!localStorage.getItem("scholarai:nocount"); } catch { return true; } // No storage: we could not tell a new user from an old one.
};
const send = (name) => fetch(`${SITE}?p=${name}&e=true&ns=true&rnd=${Math.random().toString(36).slice(2, 7)}`, { keepalive: true, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" }).then((r) => r.ok);
let busy = false;
export async function count(hasDetails) {
  if (busy || off()) return; busy = true;
  try {
    const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const put = (x) => localStorage.setItem(KEY, JSON.stringify({ ...read(), ...x }));
    const c = read() || {};
    if (c.day !== day && await send(c.day ? "back" : "new")) put({ day });
    if (hasDetails && !c.details && await send("details")) put({ details: 1 });
  } catch {} // Offline or blocked: try again at the next opening.
  busy = false;
}
