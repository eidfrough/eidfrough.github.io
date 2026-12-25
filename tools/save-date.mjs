// Saves one round typed by a person in the GitHub form.  node tools/save-date.mjs list.json   (reads NAME, INTAKE, OPENS, CLOSES)
import fs from "fs";
const f = process.argv[2], j = JSON.parse(fs.readFileSync(f)), e = (k) => (process.env[k] || "").trim(), id = e("NAME").match(/\[([a-z0-9-]+)\]$/)?.[1], s = j.scholarships.find((x) => x.id === id), stop = (m) => { console.error("STOP: " + m); process.exit(1); };
if (!s) stop("scholarship not found"); const intake = e("INTAKE"), opens = e("OPENS"), closes = e("CLOSES"), D = /^20\d\d-\d\d-\d\d$/;
if (!/^20\d\d(\/\d\d)?$/.test(intake)) stop("write the study year like 2027/28 or 2027"); for (const d of [opens, closes]) if (d && !D.test(d)) stop(`write dates like 2027-03-04, not ${d.replace(/[^\w/. -]/g, "")}`);
const c = { intake, ...(opens && { opens }), ...(closes && { closes }) };
// A round that ends later in the same intake is a second round. A round that opens on the same day, or was read automatically, is a correction.
s.cycles = [...(s.cycles || []).filter((x) => !x.expected && x.closes && !(x.intake === intake && (x.auto || (opens ? x.opens === opens : !x.opens)))), c].sort((a, b) => (a.closes || "9999").localeCompare(b.closes || "9999"));
delete s.state; s.checked = j.updated = new Date().toISOString().slice(0, 10); fs.writeFileSync(f, JSON.stringify(j, null, 1) + "\n"); console.log(`${s.name.en}: ${JSON.stringify(c)}`);
