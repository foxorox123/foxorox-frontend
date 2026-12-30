import React, { useEffect, useState } from "react";

const reviewedOutlooks = {
  "2026-12-06": {
    title: "Quantum Computing vs. Bitcoin",
    sentiment: "No directional call",
    summary: "The report assesses long-term cryptographic risk. It gives no near-term Bitcoin price forecast.",
  },
  "2026-12-05": {
    title: "Tesla–SpaceX Merger",
    sentiment: "Conditional",
    summary: "The outlook for Tesla shareholders depends on the exchange ratio and the relative value of the two companies.",
  },
  "2026-12-04": {
    title: "HCA Healthcare",
    sentiment: "Bullish",
    summary: "The historical report gave a 70.47% bullish-candle model score for a short-term horizon; calibration is not established here.",
  },
  "2026-11-23": {
    title: "ExxonMobil",
    sentiment: "Bullish",
    summary: "The historical report gave a 75.35% bullish-candle model score; calibration is not established here. The longer-term outlook depends on the oil cycle.",
  },
  "2026-11-18": {
    title: "KGHM vs. Cyfrowy Polsat",
    sentiment: "Conditional",
    summary: "The report looks for stronger free cash flow at KGHM and clearer progress on debt reduction at Cyfrowy Polsat.",
  },
};

export function readLatestReports(html) {
  const blog = new DOMParser().parseFromString(html, "text/html");
  const reports = new Map();

  blog.querySelectorAll(".card").forEach((card) => {
    const link = card.querySelector('.info a[href]');
    const path = link?.getAttribute("href") || "";
    const date = path.match(/^\/blog\/ai-report-(\d{4}-\d{2}-\d{2})(?:-[\w-]+)?\.html$/)?.[1];
    if (!date || reports.has(path)) return;

    const summary = card.querySelector(".info p")?.textContent.trim() || "";
    const directions = [...summary.matchAll(/\b(?:shows?|signals?|remains?)\s+(bullish|bearish)\b|\b(bullish|bearish)\s+\d+(?:[.,]\d+)?%/gi)];
    const distinct = new Set(directions.map((match) => (match[1] || match[2]).toLowerCase()));
    const sentiment = distinct.size > 1 ? "Mixed"
      : distinct.has("bullish") ? "Bullish"
      : distinct.has("bearish") ? "Bearish"
      : "No directional call";
    const source = card.querySelector("img")?.getAttribute("src") || "";
    const image = /^\/blog\/images\/[\w.-]+\.(?:png|webp|jpe?g|svg)$/i.test(source) ? source
      : /^images\/[\w.-]+\.(?:png|webp|jpe?g|svg)$/i.test(source) ? `/blog/${source}` : null;

    reports.set(path, {
      date,
      path,
      image,
      title: link.textContent.trim(),
      summary,
      sentiment,
      ...(path === `/blog/ai-report-${date}.html` ? reviewedOutlooks[date] : undefined),
    });
  });

  return [...reports.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function useBlogReports() {
  const [reports, setReports] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/blog/index.html", { signal: controller.signal, cache: "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("Blog index is unavailable");
        return response.text();
      })
      .then((html) => {
        const latest = readLatestReports(html);
        if (!latest.length) throw new Error("No reports in the blog index");
        if (!controller.signal.aborted) setReports(latest);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });

    return () => controller.abort();
  }, []);

  return { reports, failed };
}

export default function TipsNextMonth() {
  const { reports, failed } = useBlogReports();

  return (
    <main className="foxorox-page foxorox-outlook">
      <div className="foxorox-shell">
        <nav className="foxorox-nav" aria-label="Page navigation">
          <a href="/">← Foxorox home</a>
          <a href="/blog/index.html">Open the blog</a>
        </nav>

        <h1>Latest Foxorox Market Outlook</h1>
        <p>Five recent research reports. Reported estimates are forecasts, not observed outcomes or personalized investment advice.</p>

        {failed && <p role="status">Could not load the latest reports. <a href="/blog/index.html">Open the blog</a>.</p>}
        {!failed && !reports && <p role="status">Loading the latest reports…</p>}

        {reports && (
          <ul className="foxorox-outlook-list">
            {reports.slice(0, 5).map(({ date, path, image, title, summary, sentiment }) => (
              <li key={path}>
                {image && <img src={image} alt="" loading="lazy" decoding="async" />}
                <div>
                  <div className="foxorox-outlook-meta">
                    <time dateTime={date}>{date}</time>
                    <span data-sentiment={sentiment}>{sentiment}</span>
                  </div>
                  <h2><a href={path}>{title}</a></h2>
                  <p>{summary}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
