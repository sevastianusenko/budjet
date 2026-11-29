"use client";

import { useId } from "react";

const BODY = "M32 14 V20 C32 25 14 27 14 41 V100 C14 108 20 114 28 114 H72 C80 114 86 108 86 100 V41 C86 27 68 25 68 20 V14 Z";
/** Inside of the glass, top to bottom, in viewBox units: where the level can sit. */
const TOP = 24;
const BOTTOM = 114;

/**
 * A glass jar that fills with the goal's progress (0..1). Purely a picture: the numbers live
 * in the text next to it, so the jar itself is hidden from screen readers.
 */
export function Jar({ progress, done = false, className = "" }: { progress: number; done?: boolean; className?: string }) {
  const id = useId();
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const level = BOTTOM - p * (BOTTOM - TOP);
  // A small wave on the surface; a full or empty jar is flat.
  const wave = p > 0.02 && p < 0.98 ? 2.5 : 0;
  const liquid = done ? "var(--green)" : "var(--save)";
  const pctLabel = `${p > 0 && p < 0.01 ? "<1" : Math.floor(p * 100)}%`;

  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={BODY} />
        </clipPath>
      </defs>
      <path d={BODY} fill="var(--card-2)" />
      {p > 0 && (
        <g clipPath={`url(#${id})`}>
          <g className="jar-rise" style={{ ["--jar-from" as string]: `${BOTTOM - level}px` }}>
            <path d={`M0 ${level} q12.5 ${-wave} 25 0 t25 0 t25 0 t25 0 V120 H0 Z`} fill={liquid} />
            <path d={`M0 ${level} q12.5 ${-wave} 25 0 t25 0 t25 0 t25 0`} fill="none" stroke="var(--card)" strokeOpacity="0.35" strokeWidth="1.5" />
          </g>
        </g>
      )}
      <path d={BODY} fill="none" stroke="var(--line-strong)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M23 46 V88" fill="none" stroke="var(--card)" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="4" width="44" height="11" rx="3.5" fill="var(--ink-3)" />
      <text
        x="50"
        y="74"
        textAnchor="middle"
        fontSize="17"
        fontWeight="600"
        fill="var(--ink)"
        stroke="var(--card)"
        strokeWidth="4"
        strokeLinejoin="round"
        paintOrder="stroke"
        style={{ fontFamily: "var(--font-plex-mono)" }}
      >
        {pctLabel}
      </text>
    </svg>
  );
}
