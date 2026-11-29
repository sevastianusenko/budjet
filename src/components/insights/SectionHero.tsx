import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type HeroTone = "green" | "save" | "need" | "want" | "warn" | "over";

/** The tinted card every screen opens with: its own hue and a large faded mark in the corner. */
export function HeroShell({ tone, icon: IconCmp, children, className = "" }: { tone: HeroTone; icon: LucideIcon; children: ReactNode; className?: string }) {
  const hue = `var(--${tone})`;
  return (
    <section
      className={`relative overflow-hidden rounded-card p-5 shadow-card ${className}`}
      style={{ background: `linear-gradient(135deg, color-mix(in oklab, ${hue} 20%, var(--card)), color-mix(in oklab, ${hue} 6%, var(--card)) 70%)` }}
    >
      <IconCmp aria-hidden size={132} strokeWidth={1.25} className="pointer-events-none absolute -right-5 -top-5 rotate-12" style={{ color: hue, opacity: 0.16 }} />
      <div className="relative">{children}</div>
    </section>
  );
}

/** The small coloured badge + label line at the top of a hero. */
export function HeroEyebrow({ tone, icon: IconCmp, children, aside }: { tone: HeroTone; icon: LucideIcon; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="flex min-w-0 items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-ink-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white" style={{ backgroundColor: `var(--${tone})` }}>
          <IconCmp aria-hidden size={16} strokeWidth={2.25} />
        </span>
        <span className="truncate">{children}</span>
      </p>
      {aside}
    </div>
  );
}

export function HeroChips({ chips }: { chips: { label: string; value: string }[] }) {
  if (chips.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {chips.map((c) => (
        <li key={c.label} className="rounded-xl bg-card/80 px-3 py-1.5 backdrop-blur">
          <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-3">{c.label}</span>
          <span className="num block text-sm font-semibold text-ink">{c.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** Eyebrow, one big number, a sentence and a few supporting figures. */
export function SectionHero({
  tone,
  icon,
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
  return (
    <HeroShell tone={tone} icon={icon}>
      <HeroEyebrow tone={tone} icon={icon}>
        {eyebrow}
      </HeroEyebrow>
      <p className="display num mt-2 text-4xl font-semibold tracking-tight text-ink">{headline}</p>
      {text && <p className="mt-1 text-sm text-ink-2">{text}</p>}
      <HeroChips chips={chips} />
    </HeroShell>
  );
}
