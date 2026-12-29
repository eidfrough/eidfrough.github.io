// Makes one plain page for every scholarship, plus list pages, in English and Dari, so that Google can find them.  node tools/search-pages.mjs <folder of the built site>
// It only writes en/, fa/ and sitemap.xml in that folder. It never touches the app. The pages need no JavaScript.
import fs from "fs";
import path from "path";
import { when, natState, ageText, gradeText, dateLong, monthOf } from "../src/logic.js";
import { cname } from "../src/countries.js";
import { makeT, num, DICT } from "../src/i18n.js";
const OUT = process.argv[2], BASE = "https://eidfrough.github.io/scholarai/"; if (!OUT) throw new Error("folder missing");
const data = JSON.parse(fs.readFileSync(path.join(OUT, "data/scholarships.json"))), all = data.scholarships.filter((s) => s.name && s.url);
const h = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const T = { en: makeT("en"), fa: makeT("fa") }, sep = { en: ", ", fa: "، " }, L = (l, en, fa) => (l === "fa" ? fa : en);
const W = new Map(all.map((s) => [s.id, when(s)])), nat = (s) => natState(s, "AF"), afghan = all.filter((s) => nat(s) !== "no");
const YEAR = Math.max(...all.flatMap((s) => (s.cycles || []).map((c) => Number(c.intake.slice(0, 4)))).filter((y) => all.filter((s) => s.cycles?.some((c) => c.intake.startsWith(String(y)))).length > 10));
const RANKS = { open: 0, soon: 1, likely: 2, rolling: 3, next: 4, varies: 5, closed: 6, unknown: 7 };
const byDate = (a, b) => RANKS[W.get(a.id).state] - RANKS[W.get(b.id).state] || String(W.get(a.id).sort).localeCompare(String(W.get(b.id).sort)) || a.id.localeCompare(b.id);

const files = fs.readdirSync(path.join(OUT, "assets")), font = (n) => { const f = files.find((x) => new RegExp(`^${n}-[\\w-]{8}\\.woff2$`).test(x)); if (!f) throw new Error(`font ${n} missing`); return f; };
const F = { latin: font("latin"), dari: font("dari"), signs: files.find((x) => /^dari-signs-.*woff2$/.test(x)) };
F.dari = files.find((x) => /^dari-(?!signs|word).*woff2$/.test(x));
const css = (up) => `@font-face{font-family:M;font-display:swap;font-weight:400 800;src:url(${up}assets/${F.latin}) format("woff2");unicode-range:U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC}@font-face{font-family:V;font-display:swap;font-weight:400 800;src:url(${up}assets/${F.dari}) format("woff2");unicode-range:U+0600-06FF,U+200C-200F}@font-face{font-family:V;font-display:swap;font-weight:400 800;src:url(${up}assets/${F.signs}) format("woff2");unicode-range:U+0020-0040,U+005B-0060,U+007B-007E,U+00A0,U+00AB,U+00B7,U+00BB,U+2013-2014,U+2018-201E,U+2022,U+2026}
*{box-sizing:border-box}body{margin:0;font:17px/1.6 M,V,system-ui,sans-serif;color:#17241f;background:#f4f6f3;-webkit-text-size-adjust:100%}[dir=rtl] body{font-family:V,M,Tahoma,sans-serif;line-height:1.85}[lang=en]{font-family:M,system-ui,sans-serif}h1,h2,p,ul,ol,dl,dd{margin:0;padding:0}a{color:#1d443a;text-underline-offset:4px}:focus-visible{outline:4px solid #d08a50;outline-offset:2px}
.flag{display:grid;grid-template-columns:repeat(3,1fr);height:5px}.flag i:nth-child(1){background:#000}.flag i:nth-child(2){background:#be0027}.flag i:nth-child(3){background:#007a36}.w{width:min(46rem,100% - 2.5rem);margin-inline:auto}
header{background:#fff;border-block-end:1px solid #d5ddd6}header .w{display:flex;align-items:center;justify-content:space-between;min-height:66px}.b{display:flex;align-items:center;gap:.6rem;font-weight:750;font-size:1.15rem;text-decoration:none;font-family:M,sans-serif}.b svg{border-radius:9px}.g{border:1px solid #1d443a;border-radius:8px;padding:.45rem .9rem;background:#fff;font-weight:650;text-decoration:none}
main{padding-block:1.5rem 3rem}.crumb{font-size:.9rem;margin-block-end:1rem}h1{font-size:1.5rem;line-height:1.35;text-wrap:balance}[dir=rtl] h1{line-height:1.6}[dir=rtl] .l span,[dir=rtl] h1 small{text-align:right}h1 small{display:block;font-size:1rem;font-weight:500;color:#4c5a53}h2{font-size:1.1rem;margin-block:1.8rem .5rem}.f{color:#4c5a53;margin-block:.4rem 1.2rem}.f b{color:#1c6b42}.s{font-size:.9rem;color:#4c5a53}
.box{background:#fff;border:1px solid #d5ddd6;border-radius:10px;padding:1rem 1.15rem;margin-block:1rem}.box h2{margin-block:0 .3rem}.ok{border-color:#1c6b42}.ask{border-color:#b98a2e}.no{border-color:#a02c20}.warn{margin-block-start:.6rem;color:#a02c20}
.btn{display:inline-block;padding:.7rem 1.3rem;border-radius:8px;border:1px solid #1d443a;background:#1d443a;color:#fff;font-weight:650;text-decoration:none;margin-block:.3rem;margin-inline-end:.6rem}.btn.q{background:#fff;color:#1d443a}main ul:not(.l),ol{padding-inline-start:1.3rem}li{margin-block:.25rem}dl div{display:flex;flex-wrap:wrap;gap:.2rem 1rem;padding-block:.55rem;border-block-end:1px solid #d5ddd6}dt{color:#4c5a53;min-width:9rem}
.l{list-style:none;background:#fff;border:1px solid #d5ddd6;border-radius:10px}.l li{padding:.8rem 1.1rem;margin:0;border-block-end:1px solid #d5ddd6}.l li:last-child{border:0}.l a{font-weight:650}.l span{display:block;font-size:.92rem;color:#4c5a53}.t{display:flex;flex-wrap:wrap;gap:.5rem 1.1rem}footer{border-block-start:1px solid #d5ddd6;padding-block:1.4rem 2rem;font-size:.9rem;color:#4c5a53}footer p{margin-block:.4rem}`.replace(/\n/g, "");
const LOGO = `<svg width="36" height="36" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="#1d443a"/><path d="M16 8 5 13.500 16 19l11-5.500zM9.500 17v4.500c3 3 10 3 13 0V17L16 20.500z" fill="#fff"/></svg>`;
const ICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%231d443a'/%3E%3Cpath d='M16 8 5 13.500 16 19l11-5.500zM9.500 17v4.500c3 3 10 3 13 0V17L16 20.500z' fill='%23fff'/%3E%3C/svg%3E`;
// The app opens in the language of the page the student came from. The visit is counted once a day, in the same way as in the app (src/count.js).
const script = (l) => `<script>(function(){try{var S=localStorage;S.getItem("scholarai:lang")||S.setItem("scholarai:lang","${l}");if(!/\\.github\\.io$/.test(location.hostname)||navigator.webdriver||navigator.globalPrivacyControl||S.getItem("scholarai:nocount"))return;var d=new Date(),y=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(),c=JSON.parse(S.getItem("scholarai:count")||"{}")||{};if(c.day===y)return;fetch("https://scholarai-af.goatcounter.com/count?p="+(c.day?"back":"new")+"&e=true&ns=true&rnd="+Math.random().toString(36).slice(2,7),{keepalive:true,credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"}).then(function(r){if(r.ok){c.day=y;S.setItem("scholarai:count",JSON.stringify(c))}}).catch(function(){})}catch(e){}})()</script>`;

const urls = []; for (const l of ["en", "fa"]) fs.rmSync(path.join(OUT, l), { recursive: true, force: true });
function page(l, slug, { title, desc, body, crumb, mod }) {
  const up = slug ? "../../" : "../", o = l === "en" ? "fa" : "en", at = (x) => `${BASE}${x}/${slug ? slug + "/" : ""}`, t = T[l];
  const trail = [[L(l, "Scholarships for Afghan students", "بورسیه برای محصلان افغان"), `${BASE}${l}/`], ...(crumb ? [[crumb, at(l)]] : [])];
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: trail.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) };
  const html = `<!doctype html>
<html lang="${l === "fa" ? "fa-AF" : "en"}" dir="${l === "fa" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(title)}</title><meta name="description" content="${h(desc)}"><meta name="theme-color" content="#1d443a">
<link rel="canonical" href="${at(l)}"><link rel="alternate" hreflang="en" href="${at("en")}"><link rel="alternate" hreflang="fa" href="${at("fa")}"><link rel="alternate" hreflang="x-default" href="${at("en")}">
<meta property="og:type" content="website"><meta property="og:site_name" content="ScholarAI"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(desc)}"><meta property="og:url" content="${at(l)}">
<link rel="icon" href="${ICON}"><style>${css(up)}</style>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script></head>
<body><div class="flag" aria-hidden="true"><i></i><i></i><i></i></div>
<header><div class="w"><a class="b" href="${up}">${LOGO}<bdi>ScholarAI</bdi></a><a class="g" lang="${o}" hreflang="${o}" href="${up}${o}/${slug ? slug + "/" : ""}">${L(l, "دری", "English")}</a></div></header>
<main class="w">${crumb ? `<p class="crumb"><a href="${up}${l}/">${h(trail[0][0])}</a></p>` : ""}${body(up)}</main>
<footer><div class="w"><p>${h(t("foot"))}</p><p>${h(t("counted"))}</p><p><bdi lang="en" dir="ltr">© 2026 Dr. Frough</bdi>. ${h(t("rights"))}</p></div></footer>${script(l)}</body></html>
`;
  const dir = path.join(OUT, l, slug); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "index.html"), html); urls.push({ l, slug, mod });
}

const levels = (s, l) => s.levels.map((x) => T[l](x)).join(sep[l]);
function dateLines(s, l) {
  const t = T[l], w = W.get(s.id);
  if (!w.c) return [t({ rolling: "always", varies: "byCourse" }[w.state] || "noDate")];
  if (w.state === "open" || w.state === "soon") return [...(w.c.opens ? [`${t("opens")}: ${dateLong(w.c.opens, l)}`] : []), `${t("closes")}: ${w.c.closes ? dateLong(w.c.closes, l) : t("noEnd")}`, `${t("start2")}: ${num(w.c.intake, l)}`];
  const last = (s.cycles || []).filter((c) => !c.expected && c.closes).pop(), g = w.next || w.c, out = last ? [`${t("lastRound")}: ${t("closed")}, ${dateLong(last.closes, l)}`] : [];
  if (w.state === "likely") out.push(t("likelyLong")); else if (g?.expected) out.push(t(g.opens ? "nextLong" : "nextEndLong", { m: monthOf(g.opens || g.closes, l) }));
  return out;
}
const shortDate = (s, l) => { const w = W.get(s.id), t = T[l]; return w.state === "open" && w.c.closes ? `${t("closes")}: ${dateLong(w.c.closes, l)}` : w.state === "soon" ? `${t("opens")}: ${dateLong(w.c.opens, l)}` : w.state === "likely" ? t("likely") : w.state === "next" ? `${t(w.c.opens ? "around" : "aroundEnd")}: ${monthOf(w.c.opens || w.c.closes, l)}` : w.state === "closed" ? (w.next ? t("nextAbout", { m: monthOf(w.next.opens || w.next.closes, l) }) : t("closed")) : t({ rolling: "always", varies: "byCourse" }[w.state] || "noDate"); };
const item = (s, l, up) => `<li><a href="${up}${l}/${s.id}/">${h(s.name[l])}</a>${l === "fa" ? `<span lang="en" dir="ltr">${h(s.name.en)}</span>` : ""}<span>${h([cname(s.country, l), levels(s, l), T[l](s.fund)].join(L(l, " | ", " | ")))}</span><span>${h(shortDate(s, l))}</span></li>`;

// List pages
const places = [...new Set(afghan.map((s) => s.country))].filter((c) => /^[A-Z]{2}$/.test(c) && c !== "EU" && afghan.filter((s) => s.country === c).length >= 3);
const topics = [
  { slug: "bachelors", f: (s) => s.levels.includes("B"), en: "Bachelor's scholarships for Afghan students", fa: "بورسیه لیسانس برای محصلان افغان", so: ["B"] },
  { slug: "masters", f: (s) => s.levels.includes("M"), en: "Master's scholarships for Afghan students", fa: "بورسیه ماستری برای محصلان افغان" },
  { slug: "phd", f: (s) => s.levels.includes("P"), en: "PhD scholarships for Afghan students", fa: "بورسیه دوکتورا برای محصلان افغان" },
  { slug: "fully-funded", f: (s) => s.fund === "full", en: "Fully funded scholarships for Afghan students", fa: "بورسیه کامل برای محصلان افغان" },
  { slug: "for-afghans", f: (s) => s.afghan, en: "Scholarships only for Afghans", fa: "بورسیه‌های مخصوص افغان‌ها" },
  { slug: "for-women", f: (s) => s.women, en: "Scholarships for Afghan women", fa: "بورسیه برای زنان و دختران افغان" },
  { slug: "erasmus", f: (s) => /^em-|^erasmus/.test(s.id), en: "Erasmus Mundus scholarships for Afghan students", fa: "بورسیه ایراسموس موندوس برای محصلان افغان" },
  ...places.map((c) => ({ slug: `in-${cname(c, "en").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}`, c, f: (s) => s.country === c, en: `Scholarships in ${/^(NL|GB|US|AE)$/.test(c) ? "the " : ""}${cname(c, "en")} for Afghan students`, fa: `بورسیه ${cname(c, "fa")} برای محصلان افغان` })),
];
if (topics.some((x) => all.some((s) => s.id === x.slug)) || new Set(topics.map((x) => x.slug)).size !== topics.length) throw new Error("two pages have the same address: " + topics.map((x) => x.slug).join(" "));
const links = (l, up, skip) => `<h2>${L(l, "See by type or country", "نظر به نوع یا کشور")}</h2><p class="t">${topics.filter((x) => x.slug !== skip).map((x) => `<a href="${up}${l}/${x.slug}/">${h(x.c ? cname(x.c, l) : x.slug === "erasmus" ? L(l, "Erasmus Mundus", "ایراسموس موندوس") : { bachelors: T[l]("B"), masters: T[l]("M"), phd: T[l]("P"), "fully-funded": T[l]("full"), "for-afghans": T[l]("afghan"), "for-women": T[l]("women") }[x.slug])}</a>`).join("")}</p>`;
const start = (l, up, id) => `<div class="box"><h2>${h(T[l]("askMe"))}</h2><p>${h(T[l]("askMe2"))}</p><a class="btn" href="${up}#/me${id ? "/" + id : ""}">${h(T[l]("go1"))}</a></div>`;
const free = (l) => `<p class="s">${h(T[l]("free"))}</p>`;
for (const l of ["en", "fa"]) {
  const t = T[l], upd = `<p class="s">${h(t("updated"))}: ${h(dateLong(data.updated, l))}</p>`, y = num(YEAR, l), n = num(afghan.length, l);
  page(l, "", { mod: data.updated, title: L(l, `Scholarships for Afghan Students ${YEAR}: Dates and Rules | ScholarAI`, `بورسیه‌های تحصیلی برای محصلان افغان ${y} | ScholarAI`),
    desc: L(l, `${afghan.length} scholarships that Afghan students can check: DAAD, Erasmus Mundus, MIS, Türkiye and more. Closing dates, documents and rules in simple English and Dari. Free.`, `${n} بورسیه تحصیلی برای محصلان افغانستان: DAAD، ایراسموس موندوس، مالیزیا MIS، ترکیه و دیگران. تاریخ ختم، اسناد و شرایط به زبان ساده دری. رایگان.`),
    body: (up) => `<h1>${L(l, `Scholarships for Afghan students ${YEAR}`, `بورسیه‌های تحصیلی برای محصلان افغان ${y}`)}</h1><p class="f">${L(l, `${afghan.length} scholarships for students from Afghanistan, with dates, documents and rules. Some still need you to check this year's country list; each page says so. This site is free.`, `${n} بورسیه برای محصلان افغانستان، با تاریخ، اسناد و شرایط. در بعضی‌ها باید لست کشورهای امسال را ببینید؛ در هر صفحه نوشته است. این سایت رایگان است.`)}</p>${start(l, up)}${links(l, up)}<h2>${L(l, "All scholarships", "همه بورسیه‌ها")}</h2><ul class="l">${[...afghan].sort(byDate).map((s) => item(s, l, up)).join("")}</ul>${upd}${free(l)}` });
  for (const x of topics) {
    const list = afghan.filter(x.f).sort(byDate), m = num(list.length, l), v = x.c && data.visa?.[x.c]?.nat.includes("AF") ? data.visa[x.c].text[l] : "", few = list.slice(0, 3).map((s) => s.name[l]).join(sep[l]);
    page(l, x.slug, { mod: data.updated, crumb: x[l], title: `${x[l]} ${y} | ScholarAI`, desc: L(l, `${list.length} scholarships with dates, documents and rules: ${few} and more. Check if you are eligible. Free, in English and Dari.`, `${m} بورسیه با تاریخ، اسناد و شرایط: ${few} و دیگران. ببینید واجد شرایط هستید یا نه. رایگان، به دری و انگلیسی.`),
      body: (up) => `<h1>${h(x[l])} ${y}</h1><p class="f">${L(l, `${list.length} scholarships. Press a name to see who can apply, the dates and the documents.`, `${m} بورسیه. یک نام را فشار دهید تا شرایط، تاریخ و اسناد را ببینید.`)}</p>${v ? `<div class="box no"><p>${h(v)}</p></div>` : ""}<ul class="l">${list.map((s) => item(s, l, up)).join("")}</ul>${start(l, up)}${links(l, up, x.slug)}${upd}${free(l)}` });
  }
  for (const s of all) {
    const st = nat(s), visa = st !== "no" && data.visa?.[s.country]?.nat.includes("AF") ? data.visa[s.country].text[l] : "", name = s.name[l], w = W.get(s.id), A = cname("AF", l);
    const answer = { ok: L(l, "Yes. Citizens of Afghanistan can apply. Check the other rules below too.", "بلی. اتباع افغانستان درخواست داده می‌توانند. شرایط دیگر را هم در پایین ببینید."), ask: L(l, "Maybe. It is open to some countries, and we could not confirm Afghanistan. Look at this year's country list on the official page.", "شاید. این بورسیه برای بعضی کشورها است و ما افغانستان را تأیید نتوانستیم. لست کشورهای امسال را در صفحه رسمی ببینید."), no: L(l, "No. Afghanistan is not on its list of countries.", "نه. افغانستان در لست کشورهای آن نیست.") }[st];
    const per = (f) => { const x = s.levels.map((lv) => [lv, f(lv)]).filter(([, v]) => v); return !x.length ? "" : new Set(x.map(([, v]) => v)).size === 1 && x.length === s.levels.length ? x[0][1] : x.map(([lv, v]) => `${t(lv)}: ${v}`).join(sep[l]); };
    const age = per((lv) => ageText(s, lv, t)), grade = per((lv) => gradeText(s, lv, t, l));
    const rules = [[t("lLevel"), levels(s, l)], [t("lEdu"), per((lv) => t({ H: "eduH", L: "eduL", B: "eduB", M: "eduM", P: "eduP" }[lv])) + (s.noHigher ? `. ${t("noHigher")}` : "")], [t("cAge"), age], [t("cGrade"), grade], [t("cEng"), s.ielts ? t("rEngAsk", { x: num(s.ielts.toFixed(1), l) }) : ""], [t("cWork"), s.work ? t("yearsWork", { n: s.work }) : ""], [t("lWho"), s.women ? t("womenOnly") : s.refugee ? t("refugees") : ""], [t("lLive"), s.live ? s.live.map((c) => cname(c, l)).join(sep[l]) : s.liveHome ? t("liveHome") : ""]].filter(([, v]) => v);
    const docs = s.docs || ["passport", "transcripts", "certificates", "english", "cv", "references", "statement"];
    const near = afghan.filter((x) => x.id !== s.id && x.levels.some((lv) => s.levels.includes(lv))).sort((a, b) => (b.country === s.country) - (a.country === s.country) || (b.fund === s.fund) - (a.fund === s.fund) || byDate(a, b)).slice(0, 5), mine = topics.filter((x) => st !== "no" && x.f(s));
    const when1 = shortDate(s, l);
    page(l, s.id, { mod: s.checked, crumb: name, title: L(l, `${name}: Can Afghans Apply? Dates and Documents`, `${name}: شرایط برای افغان‌ها، تاریخ و اسناد`),
      desc: L(l, `${name} (${cname(s.country, l)}, ${levels(s, l)}, ${t(s.fund).toLowerCase()}). ${when1}. See if students from Afghanistan can apply, the documents and the steps.`, `${name} (${cname(s.country, l)}، ${levels(s, l)}، ${t(s.fund)}). ${when1}. ببینید محصلان افغانستان درخواست داده می‌توانند یا نه، با اسناد و مراحل.`),
      body: (up) => `<h1>${h(name)}${l === "fa" ? `<small lang="en" dir="ltr">${h(s.name.en)}</small>` : ""}</h1><p class="f">${h(cname(s.country, l))} | ${h(levels(s, l))} | <b>${h(t(s.fund))}</b></p>
<div class="box ${st}"><h2>${L(l, "Can Afghan students apply?", "محصلان افغان درخواست داده می‌توانند؟")}</h2><p>${h(answer)}</p>${visa ? `<p class="warn">${h(visa)}</p>` : ""}</div>
<h2>${h(t("dates"))}</h2>${dateLines(s, l).map((x) => `<p>${h(x)}</p>`).join("")}${w.c?.auto && ["open", "soon"].includes(w.state) ? `<p class="s">${h(t("autoRead"))}</p>` : ""}
<h2>${h(t("important"))}</h2><p>${h(s.note[l])}</p>
<h2>${h(t("covers"))}</h2>${s.covers ? `<ul>${s.covers.map((c) => `<li>${h(t("c_" + c))}</li>`).join("")}</ul>` : `<p>${h(t(s.fund + "Hint"))}. ${h(t("coversUn"))}</p>`}
<h2>${h(t("rulesH"))}</h2><dl>${rules.map(([a, b]) => `<div><dt>${h(a)}</dt><dd>${h(b)}</dd></div>`).join("")}</dl>
${start(l, up, s.id)}
<h2>${h(t("docs"))}</h2>${s.docs ? "" : `<p class="s">${h(t("docsGeneral"))}</p>`}<ul>${docs.map((d) => `<li>${h(t("d_" + d))}</li>`).join("")}</ul>
<h2>${h(t("how"))}</h2><ol>${DICT["a_" + s.apply][l === "fa" ? 1 : 0].map((x) => `<li>${h(x)}</li>`).join("")}</ol>
<p><a class="btn" href="${h(s.url)}" rel="noopener">${h(t("official"))}</a>${docs.includes("statement") ? `<a class="btn q" href="${up}#/letter/${s.id}">${h(t("writeL"))}</a>` : ""}</p>
${free(l)}<p class="s">${h(t(s.src === "official" ? "srcOfficial" : "srcReported"))} ${h(t("checked"))}: ${h(dateLong(s.checked, l))}</p>
<h2>${h(t("moreAny"))}</h2><ul class="l">${near.map((x) => item(x, l, up)).join("")}</ul>${mine.length ? `<p class="t s" style="margin-block-start:.8rem">${mine.map((x) => `<a href="${up}${l}/${x.slug}/">${h(x[l])}</a>`).join("")}</p>` : ""}` });
  }
}
const loc = (l, slug) => `${BASE}${l}/${slug ? slug + "/" : ""}`;
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${BASE}</loc><lastmod>${data.updated}</lastmod></url>\n${urls.map((u) => `<url><loc>${loc(u.l, u.slug)}</loc><lastmod>${u.mod}</lastmod></url>`).join("\n")}\n</urlset>\n`);
console.log(`${urls.length} pages, ${topics.length} lists, ${afghan.length} of ${all.length} open to Afghans or to be checked, year ${YEAR}`);
