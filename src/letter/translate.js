// Dari answers go to Google Translate by the student's own copy and paste, numbered so that they can be put back in place.
export const TRANSLATE = "https://translate.google.com/?sl=fa-AF&tl=en&op=translate";
export const LIMIT = 4600; // Google Translate takes 5,000 characters at a time.
export const translateIn = (c) => c !== "CN"; // Google closed it in mainland China.
export const isDari = (s) => { const a = (String(s || "").match(/[\u0600-\u06ff]/g) || []).length; return a > 2 && a > (String(s).match(/[a-z]/gi) || []).length; };
const west = (s) => s.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
export function pack(items) { const out = [[]]; let n = 0; items.forEach(([, text], i) => { const block = `(${i + 1})\n${text.trim().replace(/\n{2,}/g, "\n")}`; if (n && n + block.length > LIMIT) { out.push([]); n = 0; } out[out.length - 1].push(block); n += block.length + 2; }); return out.map((x) => x.join("\n\n")).filter(Boolean); }
export function unpack(text, items) {
  const t = String(text || ""), marks = [...t.matchAll(/^[ \t]*[([（]\s*([\d۰-۹٠-٩]{1,2})\s*[)\]）][ \t.:]*/gm)], out = {};
  marks.forEach((m, i) => { const k = items[Number(west(m[1])) - 1]?.[0], v = t.slice(m.index + m[0].length, marks[i + 1]?.index).trim(); if (k && v && !isDari(v)) out[k] = v; });
  return out;
}
