const save = (blob, name) => { const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const slug = (s) => s.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "application";
export const disclosure = (app, policy) => (policy === "disclose" && app.aiTools.trim() ? `Produced with the aid of ${app.aiTools.trim()}` : "");
export function backup(data) { save(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `scholarai-backup-${new Date().toISOString().slice(0, 10)}.json`); }
export async function toWord(app, name, policy) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import("docx");
  const F = "Times New Roman"; const run = (text, o = {}) => new TextRun({ text, font: F, size: 24, color: "000000", ...o });
  const kids = [new Paragraph({ heading: HeadingLevel.TITLE, spacing: { after: 120 }, children: [run(app.name, { size: 32, bold: true })] })];
  const sub = [name, app.programme, app.university].filter(Boolean).join(", "); if (sub) kids.push(new Paragraph({ spacing: { after: 280 }, children: [run(sub)] }));
  app.prompts.filter((p) => p.text.trim()).forEach((p) => {
    kids.push(new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, spacing: { before: 240, after: 120 }, children: [run(p.title, { bold: true, size: 26 })] }));
    p.text.trim().split(/\n+/).forEach((t) => kids.push(new Paragraph({ spacing: { after: 160, line: 300 }, children: [run(t)] })));
  });
  const d = disclosure(app, policy); if (d) kids.push(new Paragraph({ spacing: { before: 320 }, children: [run(d, { italics: true })] }));
  const page = { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } };
  save(await Packer.toBlob(new Document({ title: app.name, creator: name || "ScholarAI", sections: [{ properties: page, children: kids }] })), `${slug(app.name)}.docx`);
}
