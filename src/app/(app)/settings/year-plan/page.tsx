import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireViewer } from "@/lib/auth";
import { loadHousehold } from "@/lib/queries";
import { addMonths, monthOf } from "@/lib/dates";
import { YearPlanForm } from "@/components/settings/YearPlanForm";

export const metadata = { title: "Year plan" };

export default async function YearPlanPage() {
  const viewer = await requireViewer();
  const data = await loadHousehold(viewer.household.id, viewer.today);
  const h = viewer.household;
  const thisMonth = monthOf(viewer.today);
  const months = [thisMonth, addMonths(thisMonth, 1)];
  // Start from the newest plan each category already has, so the form opens on what the family uses today.
  const latest = new Map<string, { month: string; plannedCents: number }>();
  for (const b of data.budgets) {
    const seen = latest.get(b.categoryId);
    if (b.month <= months[1] && (!seen || b.month > seen.month)) latest.set(b.categoryId, { month: b.month, plannedCents: b.plannedCents });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 pt-2">
        <Link href="/settings" aria-label="Back to settings" className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-card-2">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="display text-2xl font-semibold tracking-tight">Year plan</h1>
      </div>
      <YearPlanForm
        months={months}
        incomeCents={h.expectedIncomeCents}
        titheCents={Math.round((h.expectedIncomeCents * h.tithePct) / 100)}
        tithePct={h.tithePct}
        goalsCents={data.goals.filter((g) => !g.archived && !g.isTithe).reduce((a, g) => a + g.monthlyPlanCents, 0)}
        targets={{ need: h.needsPct, want: h.wantsPct, savings: h.savingsPct }}
        categories={data.categories
          .filter((c) => c.kind === "expense" && !c.archived)
          .map((c) => ({ id: c.id, name: c.name, icon: c.icon, group: c.group, plannedCents: latest.get(c.id)?.plannedCents ?? 0 }))}
      />
    </div>
  );
}
