"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { applyYearPlan } from "@/actions/budgets";
import type { Group } from "@/lib/calc";
import { addMonths, monthLabel } from "@/lib/dates";
import { centsToInput, fmtMoney, parseAmountToCents } from "@/lib/money";
import { Button } from "@/components/ui/Button";
import { ErrorText, Select, inputClass } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";

interface Cat {
  id: string;
  name: string;
  icon: string;
  group: Group;
  plannedCents: number;
}

const GROUPS: { id: Group; label: string }[] = [
  { id: "need", label: "Needs" },
  { id: "want", label: "Wants" },
  { id: "savings", label: "Savings" },
  { id: "business", label: "Business" },
];

/** "15%" or "0.4%": one decimal only when the share is small enough to need it. */
function pct(part: number, whole: number): string {
  if (whole <= 0) return "–";
  const v = (part / whole) * 100;
  return `${v > 0 && v < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v)}%`;
}

/** One monthly amount per category, written into twelve months at once, with each line's share of the budget. */
export function YearPlanForm({
  months,
  incomeCents,
  titheCents,
  tithePct,
  goalsCents,
  targets,
  categories,
}: {
  /** Months the plan may start from: this one and the next. */
  months: string[];
  /** Planned monthly take-home income; 0 when the household has not set it. */
  incomeCents: number;
  /** Tithe set aside per month at the planned income, and the monthly plans of the goals: both come off the top. */
  titheCents: number;
  tithePct: number;
  goalsCents: number;
  targets: { need: number; want: number; savings: number };
  categories: Cat[];
}) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [startMonth, setStartMonth] = useState(months[0]);
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(categories.map((c) => [c.id, c.plannedCents ? centsToInput(c.plannedCents) : ""])));
  const [error, setError] = useState<string | null>(null);

  const cents = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, values[c.id]?.trim() ? parseAmountToCents(values[c.id]) ?? 0 : 0])), [categories, values]);
  const total = categories.reduce((a, c) => a + cents[c.id], 0);
  // Shares are of the planned income; without one they fall back to the planned total.
  const base = incomeCents > 0 ? incomeCents : total;
  const left = incomeCents - total - titheCents - goalsCents;
  const endMonth = addMonths(startMonth, 11);

  function save() {
    setError(null);
    start(async () => {
      const res = await applyYearPlan({ startMonth, plans: categories.map((c) => ({ categoryId: c.id, plannedCents: cents[c.id] })) });
      if (!res.ok) return setError(res.error);
      toast({ message: `Plan saved for ${monthLabel(startMonth, "short")} to ${monthLabel(endMonth, "short")}` });
    });
  }

  return (
    <div className="space-y-4">
      <p className="px-1 text-sm text-ink-2">
        Enter what each category gets per month. The same amounts go into twelve months, and every line shows its share of the budget. A single month can still be changed on the Plan tab.
      </p>

      <section className="rounded-card bg-card p-4 shadow-card">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-ink-3">Per month</p>
          <p className="text-xs text-ink-3">
            {incomeCents > 0 ? (
              <>
                % of {fmtMoney(incomeCents, { whole: true })} income ·{" "}
                <Link href="/settings" className="font-medium text-green-text">
                  change
                </Link>
              </>
            ) : (
              <>
                % of the planned total ·{" "}
                <Link href="/settings" className="font-medium text-green-text">
                  set your income
                </Link>
              </>
            )}
          </p>
        </div>
        <p className="display mt-1 text-3xl font-semibold tracking-tight">
          {fmtMoney(total, { whole: true })}
          {incomeCents > 0 && <span className="text-lg font-medium text-ink-3"> · {pct(total, incomeCents)} of income</span>}
        </p>
        {incomeCents > 0 && (
          <p className={`mt-1 text-sm ${left < 0 ? "font-semibold text-over" : "text-ink-2"}`}>
            {left < 0 ? `${fmtMoney(-left, { whole: true })} more than the income covers` : `${fmtMoney(left, { whole: true })} (${pct(left, incomeCents)}) not planned yet`}
          </p>
        )}
        {(titheCents > 0 || goalsCents > 0) && (
          <p className="mt-1 text-xs text-ink-3">
            Also each month:{" "}
            {[titheCents > 0 ? `Tithe fund ${fmtMoney(titheCents, { whole: true })} (${tithePct}%)` : null, goalsCents > 0 ? `goals ${fmtMoney(goalsCents, { whole: true })} (${pct(goalsCents, base)})` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        <p className="mt-1 text-xs text-ink-3">
          {fmtMoney(total * 12, { whole: true })} over the year{incomeCents > 0 && ` of ${fmtMoney(incomeCents * 12, { whole: true })} income`}
        </p>
      </section>

      {GROUPS.map((g) => {
        const cats = categories.filter((c) => c.group === g.id);
        if (cats.length === 0) return null;
        const sum = cats.reduce((a, c) => a + cents[c.id], 0);
        const target = g.id === "business" ? null : targets[g.id as "need" | "want" | "savings"];
        return (
          <section key={g.id}>
            <div className="mb-1.5 flex items-baseline justify-between px-1">
              <h2 className="text-[13px] font-semibold text-ink-2">{g.label}</h2>
              <span className="num text-xs text-ink-3">
                {fmtMoney(sum, { whole: true })} · {pct(sum, base)}
                {target !== null && incomeCents > 0 && ` of ${target}% target`}
              </span>
            </div>
            <ul className="divide-y divide-line rounded-card bg-card shadow-card">
              {cats.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card-2 text-ink-2">
                    <Icon name={c.icon} size={18} />
                  </span>
                  <label htmlFor={`yp-${c.id}`} className="min-w-0 flex-1 text-[15px] font-medium leading-tight">
                    {c.name}
                  </label>
                  <span className="num w-12 shrink-0 text-right text-sm text-ink-2" aria-label={`${c.name} share`}>
                    {cents[c.id] > 0 ? pct(cents[c.id], base) : ""}
                  </span>
                  <div className="w-24 shrink-0">
                    <input
                      id={`yp-${c.id}`}
                      inputMode="decimal"
                      placeholder="0"
                      value={values[c.id] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [c.id]: e.target.value }))}
                      className={`${inputClass} num h-10 px-3 text-right`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section className="space-y-3 rounded-card bg-card p-4 shadow-card">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-ink-2">Start from</span>
          <Select value={startMonth} onChange={(e) => setStartMonth(e.target.value)}>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </Select>
        </label>
        <p className="text-xs text-ink-3">
          Fills {monthLabel(startMonth)} through {monthLabel(endMonth)}. Plans already set in those months are replaced; what you spent is not touched.
        </p>
        <ErrorText>{error}</ErrorText>
        <Button className="w-full" size="lg" disabled={pending || total === 0} onClick={save}>
          {pending ? "Saving…" : "Save the plan for 12 months"}
        </Button>
      </section>
    </div>
  );
}
