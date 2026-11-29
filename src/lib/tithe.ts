import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** The household's Tithe fund goal, if tithing is set up. */
export async function findTitheGoal(householdId: string) {
  const db = await getDb();
  return db.query.goals.findFirst({
    where: and(eq(schema.goals.householdId, householdId), eq(schema.goals.isTithe, true), eq(schema.goals.archived, false)),
  });
}

/** Creates the Tithe fund goal when missing. Returns it either way. */
export async function ensureTitheGoal(householdId: string) {
  const existing = await findTitheGoal(householdId);
  if (existing) return existing;
  const db = await getDb();
  const [row] = await db
    .insert(schema.goals)
    .values({ householdId, name: "Tithe fund", icon: "Church", targetCents: 0, monthlyPlanCents: 0, isTithe: true, sortOrder: -1 })
    .returning();
  return row;
}

export interface SetAside {
  goalId: string;
  amountCents: number;
}

/**
 * Keeps the automatic set-asides in step with an income entry. Each one is a goal entry on the
 * same date by the same member, linked to the income through parentId:
 *  - the Tithe fund gets tithePct of every income;
 *  - other goals get their rule's percent when the rule covers this income's category and the goal
 *    is in `selectedGoalIds` (every covering rule when omitted; the current ones when editing).
 * Called after an income is added, edited, or restored. Removes the entries that no longer apply.
 */
export async function syncSetAsides(
  household: { id: string; tithePct: number },
  income: schema.Transaction,
  incomeCategoryName?: string,
  selectedGoalIds?: string[],
): Promise<SetAside[]> {
  const db = await getDb();
  const children = await db.query.transactions.findMany({ where: eq(schema.transactions.parentId, income.id) });
  const desired = new Map<string, { amountCents: number; note: string }>();
  const label = incomeCategoryName ?? "income";

  if (income.type === "income") {
    if (household.tithePct > 0) {
      const tithe = await findTitheGoal(household.id);
      if (tithe) desired.set(tithe.id, { amountCents: Math.round((income.amountCents * household.tithePct) / 100), note: `${household.tithePct}% of ${label}` });
    }
    const keep = selectedGoalIds ? new Set(selectedGoalIds) : children.length ? new Set(children.map((c) => c.goalId)) : null;
    const [rules, goals] = await Promise.all([
      db.query.setAsideRules.findMany({ where: eq(schema.setAsideRules.householdId, household.id) }),
      db.query.goals.findMany({ where: and(eq(schema.goals.householdId, household.id), eq(schema.goals.archived, false)) }),
    ]);
    for (const rule of rules) {
      const goal = goals.find((g) => g.id === rule.goalId);
      if (!goal || goal.isTithe || desired.has(goal.id)) continue;
      const covers = rule.categoryIds.length === 0 || (income.categoryId !== null && rule.categoryIds.includes(income.categoryId));
      if (!covers || (keep && !keep.has(goal.id))) continue;
      const amountCents = Math.round((income.amountCents * rule.pct) / 100);
      if (amountCents > 0) desired.set(goal.id, { amountCents, note: `${rule.pct}% of ${label}` });
    }
  }

  const out: SetAside[] = [];
  for (const [goalId, want] of desired) {
    const existing = children.find((c) => c.goalId === goalId);
    if (existing) {
      await db
        .update(schema.transactions)
        .set({ amountCents: want.amountCents, date: income.date, userId: income.userId, note: want.note, updatedAt: new Date() })
        .where(eq(schema.transactions.id, existing.id));
    } else {
      await db.insert(schema.transactions).values({
        householdId: household.id,
        userId: income.userId,
        goalId,
        parentId: income.id,
        type: "goal",
        amountCents: want.amountCents,
        date: income.date,
        note: want.note,
      });
    }
    out.push({ goalId, amountCents: want.amountCents });
  }
  const stale = children.filter((c) => !desired.has(c.goalId ?? ""));
  if (stale.length) await db.delete(schema.transactions).where(inArray(schema.transactions.id, stale.map((c) => c.id)));
  return out;
}

/** Deletes automatic entries that hang off a parent (used when the parent is deleted). */
export async function deleteChildren(parentId: string) {
  const db = await getDb();
  await db.delete(schema.transactions).where(eq(schema.transactions.parentId, parentId));
}
