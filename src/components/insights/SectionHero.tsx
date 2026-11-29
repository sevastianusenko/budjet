import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type HeroTone = "green" | "save" | "need" | "want" | "warn" | "over";

/** Each Insights section opens with its own colour, a big mark, and the one number that sums it up. */
export function SectionHero({
  tone,
  icon: IconCmp,
  eyebrow,
  headline,
  text,
  chips = [],
}: {
  tone: HeroTone;
  icon: LucideIcon;
  eyebrow: string;
  headline: ReactNode;
  text?: ReactNode;
  chips?: { label: string; value: string }[];
}) {
  const hue = `var(--${tone})`;
  return (
    <section
      className="relative overflow-hidden rounded-card p-5 shadow-card"
      style={{ background: `linear-gradient(135deg, color-mix(in oklab, ${hue} 20%, var(--card)), color-mix(in oklab, ${hue} 6%, var(--card)) 70%)` }}
    >
      <IconCmp aria-hidden size={132} strokeWidth={1.25} className="pointer-events-none absolute -right-5 -top-5 rotate-12" style={{ color: hue, opacity: 0.16 }} />
      <div className="relative">
        <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-ink-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-white" style={{ backgroundColor: hue }}>
            <IconCmp aria-hidden size={16} strokeWidth={2.25} />
          </span>
          {eyebrow}
        </p>
        <p className="display num mt-2 text-4xl font-semibold tracking-tight text-ink">{headline}</p>
        {text && <p className="mt-1 text-sm text-ink-2">{text}</p>}
        {chips.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c.label} className="rounded-xl bg-card/80 px-3 py-1.5 backdrop-blur">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-3">{c.label}</span>
                <span className="num block text-sm font-semibold text-ink">{c.value}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
