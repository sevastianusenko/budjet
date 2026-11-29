"use client";

import Link from "next/link";
import { useState } from "react";
import { PiggyBank, Plus } from "lucide-react";
import { HeroChips, HeroEyebrow, HeroShell } from "@/components/insights/SectionHero";
import type { GoalLite } from "@/lib/calc";
import { monthLabel } from "@/lib/dates";
import { fmtMoney } from "@/lib/money";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Bar, Empty, Money, Pill } from "@/components/ui/Bits";
import { Explain } from "@/components/ui/Explain";
import { useAddSheet } from "@/components/shell/AppShell";
import { GoalSheet } from "./GoalSheet";
import { Jar } from "./Jar";
import { TitheFundCard } from "@/components/home/TitheFundCard";
import type { TitheStats } from "@/lib/tithe-stats";

export interface GoalItem {
  goal: GoalLite;
  saved: number;
  remaining: number;
  progress: number;
  contributedThisMonth: number;
  monthsToDeadline: number | null;
  monthlyNeeded: number | null;
  avgContribution: number;
  etaMonth: string | null;
  done: boolean;
  emergencyMonths: number | null;
}

export function GoalsScreen({
  items,
  plannedThisMonth,
  contributedThisMonth,
  monthlyNeeds,
  today,
  tithe,
}: {
  items: GoalItem[];
  plannedThisMonth: number;
  contributedThisMonth: number;
  monthlyNeeds: number;
  today: string;
  tithe: {
    stats: TitheStats;
    goal: GoalLite;
    pct: number;
    church: { categoryId?: string; subcategoryId?: string };
    help: { categoryId?: string; subcategoryId?: string };
  } | null;
}) {
  const { openNew } = useAddSheet();
  const [editing, setEditing] = useState<GoalLite | null | "new">(null);
  const active = items.filter((i) => !i.goal.archived);
  const archived = items.filter((i) => i.goal.archived);
  const totalSaved = active.reduce((a, i) => a + i.saved, 0);
  const totalTarget = active.reduce((a, i) => a + i.goal.targetCents, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pt-2">
        <h1 className="display text-2xl font-semibold tracking-tight">Funds</h1>
        <Button size="sm" variant="secondary" onClick={() => setEditing("new")}>
          <Plus size={16} /> New fund
        </Button>
      </div>

      <HeroShell tone="save" icon={PiggyBank}>
        <HeroEyebrow
          tone="save"
          icon={PiggyBank}
          aside={
          <Explain title="Funds">
            <p>Saved = starting amount + every &quot;To fund&quot; entry and automatic set-aside, minus what was withdrawn or spent from the fund. Progress is saved ÷ target.</p>
            <p>&quot;Needs per month&quot; divides what&apos;s left by the months until the deadline. ETA uses your average contribution over the last few months, or the monthly plan if you&apos;re just starting.</p>
            <p>The Emergency Fund shows how many months of essential (needs) spending it covers, based on your 3-month average.</p>
          </Explain>
          }
        >
          In your funds
        </HeroEyebrow>
        <p className="display mt-2 text-4xl font-semibold tracking-tight">
          <Money cents={totalSaved} whole plain />
          {totalTarget > 0 && <span className="ml-2 text-lg font-medium text-ink-3">of {fmtMoney(totalTarget, { whole: true, compact: true })}</span>}
        </p>
        <div className="mt-3">
          <Bar value={totalSaved} max={totalTarget} tone="save" />
        </div>
        <p className="mt-3 text-sm text-ink-2">
          This month: <span className="num font-semibold text-ink">{fmtMoney(contributedThisMonth, { whole: true })}</span>
          {plannedThisMonth > 0 && (
            <>
              {" "}of <span className="num">{fmtMoney(plannedThisMonth, { whole: true })}</span> planned
              {contributedThisMonth >= plannedThisMonth ? <Pill tone="green">done</Pill> : null}
            </>
          )}
        </p>
        <HeroChips
          chips={[
            { label: "Jars", value: String(active.length) },
            ...(active.some((i) => i.done) ? [{ label: "Full", value: String(active.filter((i) => i.done).length) }] : []),
            ...(tithe ? [{ label: "Tithe fund", value: fmtMoney(tithe.stats.balance, { whole: true }) }] : []),
          ]}
        />
      </HeroShell>

      {tithe && (
        <div className="space-y-2">
          <TitheFundCard stats={tithe.stats} tithePct={tithe.pct} churchDefaults={tithe.church} helpDefaults={tithe.help} />
          <div className="flex items-center justify-between px-1 text-xs text-ink-3">
            <span>
              Given this year: <span className="num font-medium text-ink-2">{fmtMoney(tithe.stats.givenYear, { whole: true })}</span>
              {tithe.stats.byLabelYear.length > 0 && <> · {tithe.stats.byLabelYear.map((r) => `${r.label} ${fmtMoney(r.cents, { whole: true })}`).join(", ")}</>}
            </span>
            <button type="button" onClick={() => setEditing(tithe.goal)} className="shrink-0 font-medium text-green-text">
              Edit name or icon
            </button>
          </div>
        </div>
      )}

      {active.length === 0 ? (
        <Empty
          title="No funds yet"
          body="Start with an emergency fund: three months of essential spending is the cushion most planners recommend."
          action={<Button onClick={() => setEditing("new")}>Create a fund</Button>}
        />
      ) : (
        <div className="flex justify-end px-1">
          <Link href="/settings#set-asides" className="text-sm font-medium text-green-text">
            Set the percent for each jar
          </Link>
        </div>
      )}
      {active.length === 0 ? null : (
        <ul className="grid grid-cols-2 gap-3">
          {active.map((i) => (
            <GoalCard key={i.goal.id} item={i} monthlyNeeds={monthlyNeeds} onEdit={() => setEditing(i.goal)} onAdd={() => openNew({ type: "goal", goalId: i.goal.id })} onSpend={() => openNew({ type: "expense", fundId: i.goal.id })} />
          ))}
        </ul>
      )}

      {archived.length > 0 && (
        <details className="px-1 text-sm text-ink-3">
          <summary className="cursor-pointer py-2 font-medium">Archived ({archived.length})</summary>
          <ul className="mt-2 space-y-2">
            {archived.map((i) => (
              <li key={i.goal.id}>
                <button type="button" onClick={() => setEditing(i.goal)} className="flex w-full items-center gap-3 rounded-card bg-card px-4 py-3 text-left shadow-card">
                  <Icon name={i.goal.icon} size={18} className="text-ink-3" />
                  <span className="flex-1 text-ink-2">{i.goal.name}</span>
                  <span className="num text-ink-2">{fmtMoney(i.saved, { whole: true })}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <GoalSheet open={editing !== null} onClose={() => setEditing(null)} goal={editing === "new" ? null : editing} today={today} monthlyNeeds={monthlyNeeds} />
    </div>
  );
}

function GoalCard({ item: i, monthlyNeeds, onEdit, onAdd, onSpend }: { item: GoalItem; monthlyNeeds: number; onEdit: () => void; onAdd: () => void; onSpend: () => void }) {
  const g = i.goal;
  let status: string;
  if (i.done) status = "Funded";
  else if (g.deadline && i.monthlyNeeded !== null)
    status = `${fmtMoney(i.monthlyNeeded, { whole: true })}/mo to finish by ${monthLabel(g.deadline.slice(0, 7), "short")} ${g.deadline.slice(0, 4)}`;
  else if (i.etaMonth) status = `At this pace, done ${monthLabel(i.etaMonth)}`;
  else status = g.monthlyPlanCents > 0 ? `Plan: ${fmtMoney(g.monthlyPlanCents, { whole: true })}/mo` : "Set a monthly plan to see an ETA";

  const behind = g.deadline && i.monthlyNeeded !== null && g.monthlyPlanCents > 0 && i.monthlyNeeded > g.monthlyPlanCents * 1.1;

  return (
    <li className="flex flex-col rounded-card bg-card p-3 shadow-card">
      <button type="button" onClick={onEdit} className="flex min-w-0 flex-1 flex-col items-center text-center" aria-label={`Edit ${g.name}`}>
        <Jar progress={g.targetCents > 0 ? i.saved / g.targetCents : 0} done={i.done} className="h-32 w-auto" />
        <h3 className="mt-2 flex max-w-full items-center gap-1.5 text-[15px] font-semibold">
          <Icon name={g.icon} size={16} className="shrink-0 text-save" />
          <span className="truncate">{g.name}</span>
        </h3>
        <p className="num mt-0.5 text-sm text-ink-2">
          <span className="font-semibold text-ink">{fmtMoney(i.saved, { whole: true })}</span> / {fmtMoney(g.targetCents, { whole: true, compact: true })}
        </p>
        <p className={`mt-1 text-xs ${behind ? "text-warn" : "text-ink-3"}`}>{status}</p>
        {g.isEmergency && i.emergencyMonths !== null && (
          <p className="mt-1 text-xs text-ink-2">
            Covers <span className="num font-semibold">{i.emergencyMonths.toFixed(1)}</span> months of essentials
            {monthlyNeeds > 0 && <span className="text-ink-3"> · ~{fmtMoney(monthlyNeeds, { whole: true })}/mo</span>}
          </p>
        )}
        {(i.contributedThisMonth > 0 || g.monthlyPlanCents > 0) && (
          <p className="mt-1 text-xs text-ink-3">
            {i.contributedThisMonth > 0 ? `+${fmtMoney(i.contributedThisMonth, { whole: true })} this month` : `${fmtMoney(g.monthlyPlanCents, { whole: true })} planned this month`}
          </p>
        )}
      </button>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button size="sm" className="px-0" variant={i.done ? "secondary" : "primary"} onClick={onAdd}>
          <Plus size={16} /> Add
        </Button>
        <Button size="sm" className="px-0" variant="outline" disabled={i.saved <= 0} onClick={onSpend}>
          Spend
        </Button>
      </div>
    </li>
  );
}
