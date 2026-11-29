"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { deleteSetAsideRule, saveSetAsideRule } from "@/actions/set-asides";
import { Button } from "@/components/ui/Button";
import { ErrorText, Field, Input, Select } from "@/components/ui/Field";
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

/** Settings: which goals get a percent of which income. They show up as ticks when income is added. */
export function SetAsideRules({ goals, rules, incomeCategories, tithePct }: { goals: GoalOpt[]; rules: Rule[]; incomeCategories: IncomeCat[]; tithePct: number }) {
  const [editing, setEditing] = useState<Rule | "new" | null>(null);
  const live = rules.filter((r) => goals.some((g) => g.id === r.goalId));
  const free = goals.filter((g) => !live.some((r) => r.goalId === g.id));
  const total = live.reduce((a, r) => a + r.pct, 0) + tithePct;
  const goal = (id: string) => goals.find((g) => g.id === id);
  const appliesTo = (r: Rule) => (r.categoryIds.length === 0 ? "every income" : r.categoryIds.map((id) => incomeCategories.find((c) => c.id === id)?.name ?? "?").join(", "));

  return (
    <div className="space-y-3">
      <p className="px-1 text-sm text-ink-2">
        When you add income, Hearth offers to put a percent into these goals. You can untick one for a single income. Existing entries are not changed.
      </p>
      {(live.length > 0 || tithePct > 0) && (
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
              <span className="num text-[15px] font-semibold">{tithePct}%</span>
            </li>
          )}
          {live.map((r) => {
            const g = goal(r.goalId);
            return (
              <li key={r.goalId}>
                <button type="button" onClick={() => setEditing(r)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-card-2/60">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card-2 text-ink-2">
                    <Icon name={g?.icon ?? "PiggyBank"} size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{g?.name}</span>
                    <span className="block truncate text-xs text-ink-3">{appliesTo(r)}</span>
                  </span>
                  <span className="num text-[15px] font-semibold">{r.pct}%</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {total > 100 && <p className="px-1 text-xs text-warn">These add up to {total}% of an income, which is more than the income itself.</p>}
      {goals.length === 0 ? (
        <p className="px-1 text-sm text-ink-3">
          No goals yet. <Link href="/goals" className="font-medium text-green-text">Create one on the Goals tab</Link>, then come back to set a percent.
        </p>
      ) : (
        <Button variant="secondary" className="w-full" disabled={free.length === 0} onClick={() => setEditing("new")}>
          <Plus size={18} /> {free.length === 0 ? "Every goal has a rule" : "Add a set-aside"}
        </Button>
      )}
      {editing !== null && <RuleSheet onClose={() => setEditing(null)} rule={editing === "new" ? null : editing} goals={editing === "new" ? free : goals.filter((g) => g.id === editing.goalId)} incomeCategories={incomeCategories} />}
    </div>
  );
}

function RuleSheet({ onClose, rule, goals, incomeCategories }: { onClose: () => void; rule: Rule | null; goals: GoalOpt[]; incomeCategories: IncomeCat[] }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [goalId, setGoalId] = useState(rule?.goalId ?? goals[0]?.id ?? "");
  const [pct, setPct] = useState(rule ? String(rule.pct) : "10");
  const [cats, setCats] = useState<string[]>(rule?.categoryIds ?? []);
  const [error, setError] = useState<string | null>(null);

  const toggle = (id: string) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <Sheet
      open
      onClose={onClose}
      title={rule ? "Edit set-aside" : "New set-aside"}
      footer={
        <div className="flex gap-2">
          {rule && (
            <Button
              variant="danger"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await deleteSetAsideRule(rule.goalId);
                  if (!res.ok) return setError(res.error);
                  onClose();
                  toast({ message: "Set-aside removed. Entries already set aside stay." });
                })
              }
            >
              Remove
            </Button>
          )}
          <Button
            className="flex-1"
            size="lg"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await saveSetAsideRule({ goalId, pct: Math.round(Number(pct)), categoryIds: cats });
                if (!res.ok) return setError(res.error);
                onClose();
                toast({ message: rule ? "Set-aside updated" : "Set-aside added" });
              })
            }
          >
            {rule ? "Save changes" : "Add set-aside"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pb-2 pt-1">
        <Field label="Goal">
          <Select value={goalId} onChange={(e) => setGoalId(e.target.value)} disabled={Boolean(rule)}>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Percent of each income" hint="For example 10 puts $10 aside from every $100.">
          <Input type="number" inputMode="numeric" min={1} max={100} className="num" value={pct} onChange={(e) => setPct(e.target.value)} />
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-2">Which income</p>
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
          <p className="mt-1.5 text-xs text-ink-3">{cats.length === 0 ? "Offered on every income you add." : "Offered only on the incomes you picked."}</p>
        </div>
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
