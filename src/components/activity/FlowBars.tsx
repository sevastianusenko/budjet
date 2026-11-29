"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { Transaction } from "@/db/schema";
import type { Group } from "@/lib/calc";
import type { PieSlice } from "@/lib/trends";
import { fmtMoney, fmtPct } from "@/lib/money";
import { Sheet } from "@/components/ui/Sheet";
import { SpendingDonut, sliceColors } from "@/components/insights/TrendCharts";

type Flow = "income" | "expense" | "goal";

const FLOWS: { id: Flow; label: string; center: string; title: string; bar: string; text: string }[] = [
  { id: "income", label: "In", center: "Income", title: "Income by source", bar: "bg-green", text: "text-green-text" },
  { id: "expense", label: "Out", center: "Spent", title: "Spending by category", bar: "bg-ink", text: "text-ink" },
  { id: "goal", label: "Saved", center: "Saved", title: "Saved and invested", bar: "bg-save", text: "text-save" },
];

/** Biggest first, at most `max` slices; the tail becomes "Everything else". */
function toSlices(sums: Map<string, { name: string; group: Group | "other"; value: number }>, max = 8): PieSlice[] {
  const rows = [...sums.entries()].map(([id, r]) => ({ id, ...r })).filter((r) => r.value > 0);
  rows.sort((a, b) => b.value - a.value);
  const total = rows.reduce((a, r) => a + r.value, 0);
  const head = rows.length > max ? rows.slice(0, max - 1) : rows;
  const tail = rows.slice(head.length);
  const out: PieSlice[] = head.map((r) => ({ id: r.id, name: r.name, group: r.group, value: r.value, share: total ? r.value / total : 0 }));
  if (tail.length) {
    const value = tail.reduce((a, r) => a + r.value, 0);
    out.push({ id: "other", name: "Everything else", group: "other", value, share: total ? value / total : 0 });
  }
  return out;
}

/**
 * The month as three horizontal bars on one scale: money in, money out, money set aside.
 * Tap a bar for the pie of what is inside it.
 */
export function FlowBars({
  txs,
  categories,
  goals,
  monthName,
}: {
  txs: Transaction[];
  categories: { id: string; name: string; group?: Group }[];
  goals: { id: string; name: string; isTithe?: boolean }[];
  monthName: string;
}) {
  const [open, setOpen] = useState<Flow | null>(null);

  const { totals, slices } = useMemo(() => {
    const totals: Record<Flow, number> = { income: 0, expense: 0, goal: 0 };
    const sums: Record<Flow, Map<string, { name: string; group: Group | "other"; value: number }>> = { income: new Map(), expense: new Map(), goal: new Map() };
    for (const t of txs) {
      // Sorted by what the money did, the way the 50/30/20 check does: the tithe is spending,
      // investing and other saving categories are savings.
      let flow: Flow = t.type;
      let id = (t.type === "goal" ? t.goalId : t.categoryId) ?? "none";
      let name: string;
      let group: Group | "other";
      if (t.type === "goal") {
        const goal = goals.find((g) => g.id === id);
        if (goal?.isTithe) {
          // Counted once, when it is set aside; giving it out of the fund later is not new spending.
          if (t.amountCents <= 0) continue;
          flow = "expense";
          group = "need";
        } else {
          group = "savings";
        }
        name = goal?.name ?? "Fund";
        id = `fund:${id}`;
      } else {
        const cat = categories.find((c) => c.id === id);
        name = cat?.name ?? "Uncategorized";
        group = t.type === "income" ? "income" : (cat?.group ?? "other");
        if (t.type === "expense" && cat?.group === "savings") flow = "goal";
      }
      totals[flow] += t.amountCents;
      const row = sums[flow].get(id) ?? { name, group, value: 0 };
      row.value += t.amountCents;
      sums[flow].set(id, row);
    }
    return { totals, slices: { income: toSlices(sums.income), expense: toSlices(sums.expense), goal: toSlices(sums.goal) } };
  }, [txs, categories, goals]);

  const max = Math.max(totals.income, totals.expense, totals.goal, 1);
  const current = FLOWS.find((f) => f.id === open) ?? null;
  const shown = open ? slices[open] : [];
  const colors = sliceColors(shown);
  const shownTotal = shown.reduce((a, s) => a + s.value, 0);

  return (
    <section className="rounded-card bg-card p-2 shadow-card" aria-label={`${monthName}: in, out and saved`}>
      {FLOWS.map((f) => {
        const value = Math.max(totals[f.id], 0);
        const has = slices[f.id].length > 0;
        return (
          <button
            key={f.id}
            type="button"
            disabled={!has}
            onClick={() => setOpen(f.id)}
            aria-label={`${f.label} ${fmtMoney(totals[f.id], { whole: true })}. Show the breakdown`}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-card-2/60 disabled:cursor-default disabled:hover:bg-transparent"
          >
            <span className="w-11 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-ink-3">{f.label}</span>
            <span className="h-3.5 min-w-0 flex-1 rounded-full bg-card-2">
              <span className={`block h-full rounded-full ${f.bar}`} style={{ width: `${(value / max) * 100}%`, minWidth: value > 0 ? 6 : 0 }} />
            </span>
            <span className={`num w-20 shrink-0 text-right text-[15px] font-semibold ${f.text}`}>{fmtMoney(totals[f.id], { whole: true })}</span>
            <ChevronRight size={16} className={`shrink-0 ${has ? "text-ink-3" : "text-transparent"}`} />
          </button>
        );
      })}

      {current && (
        <Sheet open onClose={() => setOpen(null)} title={`${current.title} · ${monthName}`}>
          <div className="pb-4">
            <SpendingDonut slices={shown} total={shownTotal} label={current.center} />
            <ul className="mt-3">
              {shown.map((s, i) => (
                <li key={s.id} className="flex items-center gap-2 py-1.5 text-sm">
                  <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: colors[i] }} />
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className="num text-xs text-ink-3">{fmtPct(s.share)}</span>
                  <span className="num w-20 text-right font-semibold">{fmtMoney(s.value, { whole: true })}</span>
                </li>
              ))}
            </ul>
          </div>
        </Sheet>
      )}
    </section>
  );
}
