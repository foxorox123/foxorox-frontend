import fs from "fs";
import path from "path";
import { readLatestReports } from "./TipsNextMonth";

test("the homepage's four most recent reports have real article and image files", () => {
  const publicDir = path.resolve(process.cwd(), "public");
  const reports = readLatestReports(fs.readFileSync(path.join(publicDir, "blog/index.html"), "utf8"));
  const featured = reports.slice(0, 4);
  expect(featured).toHaveLength(4);
  expect(featured[0].date >= "2026-12-18").toBe(true);
  for (const [index, report] of featured.entries()) {
    if (index) expect(featured[index - 1].date >= report.date).toBe(true);
    expect(fs.existsSync(path.join(publicDir, report.path))).toBe(true);
    expect(report.image).toBeTruthy();
    expect(fs.existsSync(path.join(publicDir, report.image))).toBe(true);
  }
});

test("sorts dates and retains distinct same-day articles, without duplicate links", () => {
  const card = (file) => `<div class="card"><img src="images/chart.png"><div class="info"><a href="/blog/${file}.html">Report</a><p>Summary</p></div></div>`;
  const html = [
    "ai-report-2026-12-01",
    "ai-report-2026-12-19-first",
    "ai-report-2026-12-18",
    "ai-report-2026-12-19-second",
    "ai-report-2026-12-19-first",
  ].map(card).join("");
  const reports = readLatestReports(html);
  expect(reports.map(({path}) => path)).toEqual([
    "/blog/ai-report-2026-12-19-first.html",
    "/blog/ai-report-2026-12-19-second.html",
    "/blog/ai-report-2026-12-18.html",
    "/blog/ai-report-2026-12-01.html",
  ]);
  expect(reports[0].image).toBe("/blog/images/chart.png");
});
