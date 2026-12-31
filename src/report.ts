import { jsPDF } from "jspdf";
import { body, bold } from "./typefaces";
export type Report = {
  accent?: string;
  title: string;
  client: string;
  studio: string;
  score: string;
  sections: [string, string][];
};
export function clientPDF(report: Report) {
  const doc = new jsPDF({
    unit: "pt",
    format: "a4",
    compress: true,
    putOnlyUsedFonts: true,
  });
  for (const [style, data] of [
    ["normal", body],
    ["bold", bold],
  ]) {
    doc.addFileToVFS(style + ".ttf", data);
    doc.addFont(style + ".ttf", "DM", style);
  }
  const ink = "#1c1c38",
    violet = report.accent || "#6044da",
    pale = "#eeebff";
  const font = (size: number, color = ink, weight = false) =>
    doc
      .setFont("DM", weight ? "bold" : "normal")
      .setFontSize(size)
      .setTextColor(color);
  let y = 0;
  function start() {
    doc.setFillColor(ink).rect(0, 0, 596, 74, "F");
    doc.setFillColor(violet).rect(0, 74, 596, 4, "F");
    const studio = report.studio.trim() || "BriefReady";
    font(15, "#ffffff", true);
    doc
      .setFontSize(Math.min(15, (15 * 360) / doc.getTextWidth(studio)))
      .text(studio, 44, 44);
    font(10, pale, true).text("DRAFT FOR REVIEW", 550, 43, { align: "right" });
    y = 111;
  }
  const room = (n: number) => {
    if (y + n > 779) {
      doc.addPage();
      start();
    }
  };
  function write(str: string, size = 11, color = ink, weight = false) {
    font(size, color, weight);
    for (const line of str.split("\n")) {
      for (const piece of doc.splitTextToSize(line || " ", 502)) {
        room(size * 1.45);
        font(size, color, weight).text(piece, 44, y);
        y += size * 1.45;
      }
      y += 3;
    }
  }
  start();
  write(report.title.trim() || "Project brief", 23, ink, true);
  if (report.client.trim()) write("Prepared for " + report.client, 12);
  y += 4;
  write(report.score, 11, violet, true);
  y += 9;
  for (const [label, content] of report.sections) {
    if (!content.trim()) continue;
    room(63);
    doc.setDrawColor("#dedfea").line(44, y, 550, y);
    y += 21;
    write(label, 13, violet, true);
    write(content);
    y += 10;
  }
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor("#dedfea").line(44, 793, 550, 793);
    font(9, "#616078").text(
      "BriefReady   /   Review with the client before starting work.",
      44,
      813,
    );
    doc.text(i + " / " + total, 550, 813, { align: "right" });
  }
  return doc;
}
