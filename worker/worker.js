// The only server part of ScholarAI: writes and improves letters with a free AI model on Cloudflare.
// Privacy: no text is stored or logged. It keeps only anonymous counters, and deletes them after each day.
// Money: free plan, free models, and a daily budget below the free allowance.
import { DurableObject } from "cloudflare:workers";
import { BANNED, TASKS, changeLetter, makeLetter } from "./core.js";
const SITE = "https://eidfrough.github.io";
const YOU = { letter: 1, change: 3 }, NET = { letter: 8, change: 24 }; // a day: one student, and one internet connection (a course centre)
const COST = { letter: 150, change: 45 }, BUDGET = 9000; // in Cloudflare's units. The free plan gives 10,000 a day.
const day = () => new Date().toISOString().slice(0, 10);

export class Gate extends DurableObject {
  async take(kind, device, net) {
    const s = this.ctx.storage;
    if ((await s.get("day")) !== day()) { await s.deleteAll(); await s.put({ day: day(), used: 0, salt: crypto.randomUUID() + crypto.randomUUID() }); await s.setAlarm(Date.parse(day()) + 864e5 + 6e4); }
    // A one-way code from a secret that changes every day: nobody can turn it back into an address.
    const salt = await s.get("salt"), code = async (x) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|${x}`))).slice(0, 12))), a = `y:${kind}:${await code(device)}`, b = `n:${kind}:${await code(net)}`;
    const [y = 0, n = 0, used = 0] = [await s.get(a), await s.get(b), await s.get("used")];
    if (y >= YOU[kind]) return { why: "you" }; if (n >= NET[kind]) return { why: "net" }; if (used + COST[kind] > BUDGET) return { why: "site" };
    await s.put({ [a]: y + 1, [b]: n + 1, used: used + COST[kind] }); return { a, b, left: YOU[kind] - y - 1 };
  }
  async settle(kind, t, spent, failed) {
    const s = this.ctx.storage; if ((await s.get(t.a)) === undefined) return;
    await s.put("used", Math.max(0, ((await s.get("used")) || 0) - COST[kind] + Math.ceil(spent)));
    if (failed) await s.put({ [t.a]: Math.max(0, (await s.get(t.a)) - 1), [t.b]: Math.max(0, (await s.get(t.b)) - 1) });
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

const HEAD = { "Access-Control-Allow-Origin": SITE, Vary: "Origin", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const say = (o, status) => new Response(JSON.stringify(o), { status, headers: { ...HEAD, "Content-Type": "application/json" } });
const network = (ip) => (ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip);
const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

export default {
  async fetch(req, env, ctx) {
    if (req.headers.get("Origin") !== SITE) return new Response("ScholarAI letter service", { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...HEAD, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } });
    if (req.method !== "POST") return say({ e: "bad" }, 405);
    if (Number(req.headers.get("Content-Length") || 0) > 1e5) return say({ e: "bad" }, 413);
    let d; try { const t = await req.text(); if (t.length > 1e5) throw 0; d = JSON.parse(t); } catch { return say({ e: "bad" }, 400); }
    const kind = d.task === "letter" ? "letter" : TASKS.includes(d.task) ? "change" : "";
    if (!kind || d.agree !== true || !/^[a-z0-9-]{20,40}$/i.test(d.device || "") || (kind === "change" && str(d.letter, 9001).trim().length < 80)) return say({ e: "bad" }, 400);
    if (BANNED.test(`${str(d.id, 80)} ${str(d.name, 200)}`)) return say({ e: "rule" }, 403);
    const gate = env.GATE.get(env.GATE.idFromName("day")), pass = await gate.take(kind, d.device, network(req.headers.get("CF-Connecting-IP") || "none"));
    if (pass.why) return say({ e: pass.why }, 429);
    let spent = 0; const { readable, writable } = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder(), line = (o) => w.write(enc.encode(JSON.stringify(o) + "\n")).catch(() => {});
    const ai = async (model, input) => { for (let k = 0; ; k++) try { const r = await env.AI.run(model, input); spent += r?.usage?.neurons || 40; return r; } catch (e) { const m = String(e?.message); if (/4006|allocation|neurons/i.test(m)) throw new Error("site"); if (k) throw e; await new Promise((ok) => setTimeout(ok, 1200)); } };
    ctx.waitUntil((async () => {
      let failed = true;
      try {
        const x = { name: str(d.name, 160).replace(/[<>\[\]\n]/g, " "), level: str(d.level, 40).replace(/[<>\n]/g, " "), ask: str(d.ask, 900), question: str(d.question, 1500), words: Math.min(900, Math.max(150, Number(d.words) || 450)), declare: d.declare === true, answers: d.answers };
        const out = kind === "letter" ? await makeLetter(ai, x, (s) => line({ s })) : (line({ s: "write" }), await changeLetter(ai, d.task, str(d.letter, 9000), x.question));
        failed = false; await line(kind === "letter" ? { letter: out.letter, en: out.en, left: pass.left } : { text: out.text, left: pass.left });
      } catch (e) { await line({ e: ["site", "few"].includes(e?.message) ? e.message : "fail" }); }
      await w.close().catch(() => {}); await gate.settle(kind, pass, spent, failed);
    })());
    return new Response(readable, { headers: { ...HEAD, "Content-Type": "application/x-ndjson" } });
  },
};
