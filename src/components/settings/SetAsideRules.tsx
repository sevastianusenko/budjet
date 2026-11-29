"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteSetAsideRule, saveSetAsideRule } from "@/actions/set-asides";
import { Button } from "@/components/ui/Button";
import { ErrorText, inputClass } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";

interface GoalOpt {
  id: string;
  name: string;
  icon: string;
}
interface Rule {
  goalId: string;
  pct: number;
  categoryIds: string[];
}
interface IncomeCat {
  id: string;
  name: string;
}

/**
 * Settings: every fund (jar) with the percent of income it gets. Type a percent to switch a jar on,
 * clear it to switch it off; tap the line under the name to limit it to certain kinds of income.
 */
export function SetAsideRules({ goals, rules, incomeCategories, tithePct }: { goals: GoalOpt[]; rules: Rule[]; incomeCategories: IncomeCat[]; tithePct: number }) {
  const toast = useToast();
  const [, start] = useTransition();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(goals.map((g) => [g.id, String(rules.find((r) => r.goalId === g.id)?.pct ?? "")])));
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rule = (id: string) => rules.find((r) => r.goalId === id);
  const pctOf = (id: string) => Math.max(0, Math.min(100, Math.round(Number(values[id]) || 0)));
  const total = goals.reduce((a, g) => a + pctOf(g.id), 0) + tithePct;
  const appliesTo = (r: Rule | undefined) => (!r || r.categoryIds.length === 0 ? "Every income" : r.categoryIds.map((id) => incomeCategories.find((c) => c.id === id)?.name ?? "?").join(", "));

  /** Saves one jar's percent when the field loses focus. Empty or 0 switches the jar off. */
  function commit(goalId: string) {
    const pct = pctOf(goalId);
    const current = rule(goalId);
    if ((current?.pct ?? 0) === pct) return;
    setError(null);
    start(async () => {
      const res = pct === 0 ? await deleteSetAsideRule(goalId) : await saveSetAsideRule({ goalId, pct, categoryIds: current?.categoryIds ?? [] });
      if (!res.ok) return setError(res.error);
      setValues((v) => ({ ...v, [goalId]: pct === 0 ? "" : String(pct) }));
      toast({ message: pct === 0 ? "Jar switched off" : `${pct}% of income goes to this jar` });
    });
  }

  return (
    <div id="set-asides" className="scroll-mt-24 space-y-3">
      <p className="px-1 text-sm text-ink-2">
        The percent of each income that goes into every jar. When you add income, each jar shows as a tick you can switch off for that one income. Entries already logged are not changed.
      </p>
      {goals.length === 0 && tithePct === 0 ? (
        <p className="px-1 text-sm text-ink-3">
          No funds yet. <Link href="/goals" className="font-medium text-green-text">Create one on the Funds tab</Link>, then come back to set a percent.
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-card bg-card shadow-card">
          {tithePct > 0 && (
            <li className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card-2 text-ink-2">
                <Icon name="Church" size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">Tithe fund</span>
                <span className="block text-xs text-ink-3">Every income · change it under Household</span>
              </span>
              <span className="num w-20 pr-3 text-right text-[15px] font-semibold">{tithePct}%</span>
            </li>
          )}
          {goals.map((g) => {
            const r = rule(g.id);
            return (
              <li key={g.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card-2 ${pctOf(g.id) > 0 ? "text-save" : "text-ink-3"}`}>
                  <Icon name={g.icon} size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <label htmlFor={`jar-${g.id}`} className="block truncate text-[15px] font-medium">
                    {g.name}
                  </label>
                  {r ? (
                    <button type="button" onClick={() => setEditing(g.id)} className="block max-w-full truncate text-left text-xs font-medium text-green-text">
                      {appliesTo(r)} · change
                    </button>
                  ) : (
                    <span className="block text-xs text-ink-3">Off</span>
                  )}
                </span>
                <span className="relative w-20 shrink-0">
                  <input
                    id={`jar-${g.id}`}
                    inputMode="numeric"
                    placeholder="0"
                    value={values[g.id] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [g.id]: e.target.value.replace(/[^\d]/g, "").slice(0, 3) }))}
                    onBlur={() => commit(g.id)}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                    aria-label={`${g.name}: percent of income`}
                    className={`${inputClass} num h-10 pl-3 pr-7 text-right`}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-3">%</span>
                </span>
              </li>
            );
          })}
          <li className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1 text-sm text-ink-2">
              Goes to jars from each income
              <span className={`block text-xs ${total > 100 ? "text-warn" : "text-ink-3"}`}>{total > 100 ? "That is more than the income itself." : `${100 - total}% stays for spending and the plan.`}</span>
            </span>
            <span className={`num w-20 pr-3 text-right text-[15px] font-semibold ${total > 100 ? "text-warn" : ""}`}>{total}%</span>
          </li>
        </ul>
      )}
      <ErrorText>{error}</ErrorText>
      {editing && rule(editing) && (
        <IncomeSheet key={editing} onClose={() => setEditing(null)} rule={rule(editing)!} name={goals.find((g) => g.id === editing)?.name ?? "Fund"} incomeCategories={incomeCategories} />
      )}
    </div>
  );
}

/** Which kinds of income feed one jar. */
function IncomeSheet({ onClose, rule, name, incomeCategories }: { onClose: () => void; rule: Rule; name: string; incomeCategories: IncomeCat[] }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [cats, setCats] = useState<string[]>(rule.categoryIds);
  const [error, setError] = useState<string | null>(null);
  const toggle = (id: string) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <Sheet
      open
      onClose={onClose}
      title={`${name}: which income`}
      footer={
        <Button
          className="w-full"
          size="lg"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await saveSetAsideRule({ goalId: rule.goalId, pct: rule.pct, categoryIds: cats });
              if (!res.ok) return setError(res.error);
              onClose();
              toast({ message: "Saved" });
            })
          }
        >
          Save
        </Button>
      }
    >
      <div className="space-y-3 pb-2 pt-1">
        <p className="text-sm text-ink-2">
          {rule.pct}% goes to {name} from:
        </p>
        <div className="flex flex-wrap gap-2">
          <Chip active={cats.length === 0} onClick={() => setCats([])}>
            Every income
          </Chip>
          {incomeCategories.map((c) => (
            <Chip key={c.id} active={cats.includes(c.id)} onClick={() => toggle(c.id)}>
              {c.name}
            </Chip>
          ))}
        </div>
        <p className="text-xs text-ink-3">{cats.length === 0 ? "Offered on every income you add." : "Offered only on the incomes you picked."}</p>
        <ErrorText>{error}</ErrorText>
      </div>
    </Sheet>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-9 rounded-full border px-3.5 text-sm font-medium ${active ? "border-green bg-green-soft text-green-text" : "border-line text-ink-2 hover:border-line-strong"}`}
    >
      {children}
    </button>
  );
}
