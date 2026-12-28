// The letter check. It runs on the device, looks only at words, and says why for each point.
const flat = (s) => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").toLowerCase();
const west = (s) => String(s || "").replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
export const words = (s) => (String(s || "").trim().match(/\S+/g) || []).length;
export const sentences = (s) => (String(s || "").replace(/\s+/g, " ").match(/[^.!?؟]+[.!?؟]*/g) || []).map((x) => x.trim()).filter((x) => words(x) > 1);
// Long numbers (tazkira, phone, account) and passport numbers
export const idLike = (s) => { const w = west(s); return /(?:\d[ -]?){9,}/.test(w) || /\b[A-Z]{1,2}\d{6,9}\b/i.test(w) || /\b\d{4}-\d{4}-\d{5}\b/.test(w); };

const BLANK = /\[[^\]\n]{1,60}\]|_{3,}|\bX{3,}\b|<[^>\n]{2,40}>|…|\.{3,}/g;
const ROBOT = /as an ai|language model|here('|’)?s (a|your|the)\b|here is (a|your|the)\b.{0,30}(letter|draft|version)|^(certainly|sure|of course)[!,]|feel free to|let me know if/im;
const WORN = ["since my childhood", "since childhood", "ever since i was", "from a young age", "golden opportunity", "prestigious", "keen interest", "hard-working", "hardworking", "bright future", "dream come true", "humbly", "esteemed", "ever-changing world", "passionate about", "i am writing this letter to"];
const FUND = { chevening: /chevening/, "daad-epos": /\bdaad\b/, "erasmus-mundus": /erasmus/, "mext-research": /\bmext\b|monbukagakusho/, "gks-graduate": /\bgks\b|global korea/, "stipendium-hungaricum": /stipendium/, "gates-cambridge": /gates cambridge/, schwarzman: /schwarzman/, "turkiye-burslari": /burslari|turkiye scholarship|turkey scholarship/, "commonwealth-masters": /commonwealth scholarship/, "rotary-peace": /rotary/, kaust: /\bkaust\b/, "mis-malaysia": /malaysia international scholarship/, "mtcp-malaysia": /\bmtcp\b/, fulbright: /fulbright/, rhodes: /rhodes scholar/, "france-eiffel": /eiffel/ };
const PLAIN = new Set("scholarship scholarships international programme program programmes graduate undergraduate excellence government the of for and at in to with students student study studies master masters bachelor bachelors phd women afghan fellowship fellowships financial aid scholars research language degree university full award awards online joint opportunity development related courses special science".split(" "));
const keysOf = (name) => flat(name).split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !PLAIN.has(x));

const RE = {
  studies: /\b(stud(y|ied|ies)|degree|bachelor|master|diploma|university|school|graduat\w*|grade|gpa|marks|courses?|subject|semester|thesis|exam)\b/,
  exp: /\b(work(ed|ing)?|volunteer\w*|taught|teach(ing)?|led|organi[sz]\w*|project|help(ed|ing)?|built|managed|started|created|trained|supported|designed|wrote|collected|repaired|ran)\b/,
  lead: /\b(led|lead(ing|er|ership)?|organi[sz]\w*|started|founded|convinc\w*|persuad\w*|managed|team|decided|initiat\w*|brought)\b/,
  net: /\b(network\w*|contacts?|relationships?|colleagues?|partners?|community|alumni|together|connect\w*|group|members?)\b/,
  others: /\b(help(ed|ing)?|taught|support(ed|ing)?|volunteer\w*|community|children|patients|families|people|others|lives)\b/,
  future: /\b(after (my|the|this|completing|finishing|graduat\w*)|i (will|plan|want|hope|aim|intend)|i would like to|my (goal|plan|aim)|in (five|ten|\d+) years|return)\b/,
  because: /\b(because|offers?|module|modules|professor|curriculum|taught|teaches|focus\w*|known for|allows?|lab|laboratory|experience in|unlike|so that|need)\b/,
};
const COUNT = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|fifty|hundred|thousand|first)\b/;

// What one part of the letter says: ok, weak or no, the reason, and the sentence it was read from
function look(k, text, x) {
  const all = sentences(text).map((s) => [s, flat(west(s))]), pick = (re) => all.filter(([, f]) => re.test(f)), long = (l) => words(l.map(([s]) => s).join(" ")), cut = (l) => l[0]?.[0];
  const named = (list) => list.length && all.filter(([, f]) => list.some((n) => f.includes(n)));
  if (k === "open") { const c = keysOf(x.course), start = all.slice(0, Math.max(3, Math.ceil(all.length / 3))), hit = c.length ? start.filter(([, f]) => c.some((n) => f.includes(n))) : start.filter(([, f]) => RE.studies.test(f)); if (!hit.length) return ["no", "openNo"]; return start.some(([, f]) => RE.because.test(f) || COUNT.test(f) || /\b(when|saw|learned|realised|realized|decided)\b/.test(f)) ? ["ok", "openOk", cut(hit)] : ["weak", "openWeak", cut(hit)]; }
  if (k === "fit" || k === "courses" || k === "purpose") { const hit = named([...x.name, ...keysOf(x.uni), ...(k === "fit" ? [] : keysOf(x.course))]) || []; if (!hit.length) return ["no", k === "courses" ? "courseNo" : "fitNo"]; const i = hit.map(([s]) => all.findIndex((y) => y[0] === s)); return i.some((n) => [n, n + 1].some((m) => all[m] && RE.because.test(all[m][1]))) ? ["ok", "fitOk", cut(hit)] : ["weak", "fitWeak", cut(hit)]; }
  if (k === "future") { const hit = pick(RE.future); return !hit.length ? ["no", "futureNo"] : long(hit) < 18 ? ["weak", "futureWeak", cut(hit)] : ["ok", "futureOk", cut(hit)]; }
  const key = { excel: "studies" }[k] || k, hit = pick(RE[key]); if (!hit.length) return ["no", key + "No"];
  if (key === "studies") return long(hit) < 12 ? ["weak", "studiesWeak", cut(hit)] : ["ok", "studiesOk", cut(hit)];
  const real = hit.filter(([, f]) => COUNT.test(f)); return real.length ? ["ok", key + "Ok", cut(real)] : ["weak", "detail", cut(hit)];
}

// x: { id, parts, nameEn, countryEn, uni, course, answers, min, max, chars, ask }
export function review(text, x) {
  const n = words(text), out = [], add = (state, k, v, quote) => out.push({ state, k, v, quote }), f = flat(west(text)), latin = (text.match(/[a-z]/gi) || []).length > (text.match(/[\u0600-\u06ff]/g) || []).length;
  const len = [...text.trim()].length;
  if (x.chars) len > x.chars ? add("no", "charsOver", { n: len - x.chars }) : add("ok", "charsOk", { n: len, m: x.chars });
  if (x.max && n > x.max) add("no", "over", { n, m: x.max, d: n - x.max }); else if (x.min && n < x.min) add("weak", "under", { n, m: x.min }); else if (x.max || x.min) add("ok", "lenOk", { n });
  else if (!x.chars && n > 700) add("weak", "maybeLong", { n }); else if (!x.chars && n < 250 && !x.small) add("weak", "maybeShort", { n }); else if (!x.chars) add("ok", "lenOk", { n });
  const blanks = [...new Set(text.match(BLANK) || [])]; if (blanks.length) add("no", "blanks", { x: blanks.slice(0, 4).join("  ") });
  if (idLike(text)) add("no", "ids");
  const bot = text.match(ROBOT); if (bot) add("no", "robot", { x: bot[0].trim() });
  if (!latin) { add("weak", "notEnglish"); return out; }
  const name = [...keysOf(x.nameEn), ...keysOf(x.countryEn)]; if (name.includes("turkiye")) name.push("turkey", "turkish"); const own = flat(x.nameEn);
  for (const re of Object.values(FUND)) { const m = f.match(re); if (m && !re.test(own)) add("no", "other", { x: m[0].toUpperCase() }); }
  for (const p of x.parts) { const [s, why, quote] = look(p.k, text, { ...x, name }); add(s, why, undefined, quote); out[out.length - 1].part = p.k; }
  const known = flat(west(`${Object.values(x.answers).join(" ")} ${x.nameEn} ${x.ask || ""}`)), nums = (s) => (s.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) || []), mine = new Set(nums(known)), odd = [...new Set(nums(f))].filter((d) => !mine.has(d));
  if (odd.length && !idLike(text)) add("weak", "numbers", { x: odd.slice(0, 5).join(", ") });
  const worn = WORN.filter((w) => f.includes(w)); if (worn.length) add("weak", "worn", { x: worn.slice(0, 3).join("”, “") });
  const heavy = sentences(text).filter((s) => words(s) > 35); if (heavy.length) add("weak", "heavy", { n: heavy.length }, heavy[0]);
  if (n > 200 && text.trim().split(/\n+/).length < 3 && !x.small) add("weak", "block");
  return out;
}
