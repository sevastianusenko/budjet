"use client";

import { useMemo, useState } from "react";
import { ReceiptText, Search } from "lucide-react";
import { addDays } from "@/lib/dates";
import { SectionHero } from "@/components/insights/SectionHero";
import type { Transaction } from "@/db/schema";
import { dateLabel } from "@/lib/dates";
import { fmtMoney } from "@/lib/money";
import { Empty, MemberDot } from "@/components/ui/Bits";
import type { Group } from "@/lib/calc";
import { FlowBars } from "./FlowBars";
import { FeedRows } from "./FeedRows";
import type { ItemLite } from "@/lib/items";

type Filter = "all" | "expense" | "income" | "goal";

export function ActivityList({
  txs,
  members,
  categories,
  subcategories,
  goals,
  itemsByTx = {},
  today,
  monthName,
  isCurrentMonth,
}: {
  txs: Transaction[];
  members: { id: string; name: string; color: string }[];
  categories: { id: string; name: string; icon: string; group?: Group }[];
  subcategories: { id: string; name: string }[];
  goals: { id: string; name: string; icon: string; isTithe?: boolean }[];
  itemsByTx?: Record<string, ItemLite[]>;
  today: string;
  monthName: string;
  /** The current month opens on today only; other months show everything. */
  isCurrentMonth: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [member, setMember] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [wholeMonth, setWholeMonth] = useState(!isCurrentMonth);
  // Searching always looks through the whole month.
  const todayOnly = !wholeMonth && !q.trim();

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const catName = (id: string | null) => categories.find((c) => c.id === id)?.name.toLowerCase() ?? "";
    const goalName = (id: string | null) => goals.find((g) => g.id === id)?.name.toLowerCase() ?? "";
    const subName = (id: string | null) => subcategories.find((s) => s.id === id)?.name.toLowerCase() ?? "";
    return txs.filter(
      (t) =>
        (!todayOnly || t.date === today) &&
        (filter === "all" || t.type === filter) &&
        (!member || t.userId === member) &&
        (!needle ||
          t.note.toLowerCase().includes(needle) ||
          catName(t.categoryId).includes(needle) ||
          subName(t.subcategoryId).includes(needle) ||
          goalName(t.goalId).includes(needle) ||
          (t.amountCents / 100).toFixed(2).includes(needle)),
    );
  }, [txs, filter, member, q, categories, subcategories, goals, todayOnly, today]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of visible) map.set(t.date, [...(map.get(t.date) ?? []), t]);
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [visible]);

  // The hero: today's spending while the month is running, the month's total afterwards.
  const hero = useMemo(() => {
    const spent = (list: Transaction[]) => list.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0);
    const whole = (c: number) => fmtMoney(c, { whole: true });
    const byDay = new Map<string, number>();
    for (const t of txs) if (t.type === "expense") byDay.set(t.date, (byDay.get(t.date) ?? 0) + t.amountCents);
    const biggest = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
    if (isCurrentMonth) {
      const todays = txs.filter((t) => t.date === today);
      const weekStart = addDays(today, -6);
      return {
        eyebrow: "Spent today",
        headline: whole(spent(todays)),
        text: todays.length === 0 ? "Nothing logged today yet." : `${todays.length} entr${todays.length === 1 ? "y" : "ies"} today.`,
        chips: [
          { label: "Yesterday", value: whole(byDay.get(addDays(today, -1)) ?? 0) },
          { label: "Last 7 days", value: whole(spent(txs.filter((t) => t.date >= weekStart && t.date <= today))) },
          { label: "Entries this month", value: String(txs.length) },
        ],
      };
    }
    return {
      eyebrow: `Spent in ${monthName}`,
      headline: whole(spent(txs)),
      text: `${txs.length} entr${txs.length === 1 ? "y" : "ies"} logged.`,
      chips: [
        ...(biggest ? [{ label: "Biggest day", value: `${dateLabel(biggest[0], today)} ${whole(biggest[1])}` }] : []),
        ...(byDay.size ? [{ label: "Days with spending", value: String(byDay.size) }] : []),
      ],
    };
  }, [txs, today, isCurrentMonth, monthName]);

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "expense", label: "Spent" },
    { id: "income", label: "Income" },
    { id: "goal", label: "Funds" },
  ];

  return (
    <div className="space-y-4">
      <SectionHero tone="green" icon={ReceiptText} eyebrow={hero.eyebrow} headline={hero.headline} text={hero.text} chips={hero.chips} />
      <FlowBars txs={txs} categories={categories} goals={goals} monthName={monthName} />

      <div className="space-y-2">
        <label className="relative block">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search notes, categories, amounts"
            className="h-11 w-full rounded-2xl border border-line bg-card pl-10 pr-4 text-[15px] placeholder:text-ink-3 focus:border-green focus:outline-none"
          />
        </label>
        <div className="flex items-center gap-2">
          <div role="tablist" className="flex flex-1 rounded-xl bg-card-2 p-1">
            {filters.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`h-8 flex-1 rounded-lg text-[13px] font-medium ${filter === f.id ? "bg-card text-ink shadow-sm" : "text-ink-2"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {members.length > 1 && (
            <div className="flex items-center gap-1 rounded-xl bg-card-2 p-1" role="radiogroup" aria-label="Filter by member">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={member === m.id}
                  title={m.name}
                  onClick={() => setMember(member === m.id ? null : m.id)}
                  className={`rounded-lg p-0.5 transition-opacity ${member === null || member === m.id ? "opacity-100" : "opacity-35"} ${member === m.id ? "bg-card shadow-sm" : ""}`}
                >
                  <MemberDot color={m.color} name={m.name} size="md" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {isCurrentMonth && !q.trim() && (
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-ink-3">{wholeMonth ? monthName : "Today"}</h2>
          <button type="button" onClick={() => setWholeMonth((w) => !w)} className="rounded-lg px-2 py-1 text-sm font-medium text-green-text hover:bg-card-2">
            {wholeMonth ? "Show only today" : "Show the month"}
          </button>
        </div>
      )}

      {groups.length === 0 ? (
        todayOnly && txs.length > 0 ? (
          <Empty title="Nothing logged today" body="Tap + to add an entry, or show the month to see earlier days." />
        ) : (
          <Empty title={txs.length === 0 ? "Nothing logged this month" : "No matches"} body={txs.length === 0 ? "Tap + to add an expense, income, or a transfer to a goal." : "Try a different filter or search."} />
        )
      ) : (
        <div className="space-y-4">
          {groups.map(([date, items]) => {
            const dayOut = items.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0);
            return (
              <section key={date}>
                <div className="mb-1.5 flex items-baseline justify-between px-1">
                  <h2 className="text-[13px] font-semibold text-ink-2">{dateLabel(date, today)}</h2>
                  {dayOut > 0 && <span className="num text-xs text-ink-3">{fmtMoney(dayOut)}</span>}
                </div>
                <ul className="divide-y divide-line rounded-card bg-card shadow-card">
                  <FeedRows txs={items} members={members} categories={categories} subcategories={subcategories} goals={goals} itemsByTx={itemsByTx} today={today} />
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
