"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { requireViewerForAction } from "@/lib/auth";
import { errorMessage, ownedGoal, ownedTransaction } from "@/lib/guards";
import type { ActionResult } from "./auth";

const ruleSchema = z.object({
  goalId: z.string().min(1, "Pick a goal."),
  pct: z.number().int().min(1, "Enter a percent from 1 to 100.").max(100, "Enter a percent from 1 to 100."),
  /** Income categories this applies to; empty means every income. */
  categoryIds: z.array(z.string()).max(50),
});

/** Creates or replaces the set-aside rule of a goal (one rule per goal). */
export async function saveSetAsideRule(raw: unknown): Promise<ActionResult> {
  try {
    const parsed = ruleSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const input = parsed.data;
    const { household } = await requireViewerForAction();
    const goal = await ownedGoal(household.id, input.goalId);
    if (goal.isTithe) return { ok: false, error: "The Tithe fund has its own percent under Household." };
    if (goal.archived) return { ok: false, error: "That goal is archived." };
    const db = await getDb();
    if (input.categoryIds.length) {
      const cats = await db.query.categories.findMany({
        where: and(eq(schema.categories.householdId, household.id), eq(schema.categories.kind, "income"), inArray(schema.categories.id, input.categoryIds)),
      });
      if (cats.length !== new Set(input.categoryIds).size) return { ok: false, error: "Pick income categories only." };
    }
    const values = { pct: input.pct, categoryIds: [...new Set(input.categoryIds)] };
    const existing = await db.query.setAsideRules.findFirst({ where: eq(schema.setAsideRules.goalId, goal.id) });
    if (existing) await db.update(schema.setAsideRules).set(values).where(eq(schema.setAsideRules.id, existing.id));
    else await db.insert(schema.setAsideRules).values({ householdId: household.id, goalId: goal.id, ...values });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}

/** Removes a goal's rule. Entries already set aside stay where they are. */
export async function deleteSetAsideRule(goalId: string): Promise<ActionResult> {
  try {
    const { household } = await requireViewerForAction();
    await ownedGoal(household.id, goalId);
    const db = await getDb();
    await db.delete(schema.setAsideRules).where(and(eq(schema.setAsideRules.goalId, goalId), eq(schema.setAsideRules.householdId, household.id)));
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}

/** The goals (other than the Tithe fund) an income entry currently sets money aside for. */
export async function getIncomeSetAsides(incomeId: string): Promise<{ ok: true; goalIds: string[] } | { ok: false; error: string }> {
  try {
    const { household } = await requireViewerForAction();
    await ownedTransaction(household.id, incomeId);
    const db = await getDb();
    const children = await db.query.transactions.findMany({ where: eq(schema.transactions.parentId, incomeId) });
    return { ok: true, goalIds: children.map((c) => c.goalId).filter((g): g is string => Boolean(g)) };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}
