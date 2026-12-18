"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Stable anchors for linking to a chart: /stations/<id>#<anchor>. */
export const CHART_ANCHORS = {
  temperature: "temperatura-roczna",
  monthlyDistribution: "rozklad-miesieczny",
  warmDays: "cieple-dni",
  frostDays: "dni-z-przymrozkiem",
  precipitation: "opady",
} as const;

export type ChartAnchor = (typeof CHART_ANCHORS)[keyof typeof CHART_ANCHORS];

/**
 * Chart heading with a "#" link to its own anchor. Clicking it puts the anchor in the URL
 * and copies the full link to the clipboard.
 */
export default function ChartTitle({ anchor, children }: { anchor: ChartAnchor; children: ReactNode }) {
  const [copied, setCopied] = useState(false);

  // The charts stream in after the page shell, so the browser's own jump to #anchor on load
  // happens before the section exists. Scroll once it is mounted.
  useEffect(() => {
    if (window.location.hash === `#${anchor}`) {
      document.getElementById(anchor)?.scrollIntoView({ block: "start" });
    }
  }, [anchor]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${anchor}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard unavailable (e.g. plain http on another host); the URL bar still has the link.
    }
  };

  return (
    <h2 className="chart-title">
      {children}
      <a
        href={`#${anchor}`}
        className="anchor-link"
        aria-label="Link do wykresu (kopiuje adres)"
        title="Kopiuj link do wykresu"
        onClick={copyLink}
      >
        #
      </a>
      {copied && (
        <span className="anchor-copied" role="status">
          Skopiowano link
        </span>
      )}
    </h2>
  );
}
