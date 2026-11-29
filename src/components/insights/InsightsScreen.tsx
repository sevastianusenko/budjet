"use client";

import { useState, type ReactNode } from "react";
import { CalendarDays, HeartHandshake, Scale, TrendingUp, Wallet, Zap, type LucideIcon } from "lucide-react";
import { SectionHero } from "./SectionHero";
import { fmtMoney, fmtPct } from "@/lib/money";
import { monthLabel } from "@/lib/dates";
import { Sheet } from "@/components/ui/Sheet";
import { InsightCards } from "@/components/home/InsightCards";
import { CategoryDetailSheet } from "@/components/plan/CategoryDetailSheet";
import { Icon } from "@/components/ui/Icon";
import { Sparkline } from "./TrendCharts";
import { SubLinesChart, SUB_COLORS, SUB_OTHER } from "./SubLinesChart";
import { Legend, Tile } from "./Shared";
import { WindowChips } from "./WindowChips";
import { TrajectorySection } from "./TrajectorySection";
import { MoneySection } from "./MoneySection";
import { MonthSection } from "./MonthSection";
import { BenchmarkSection } from "./BenchmarkSection";
import { FamilySection } from "./FamilySection";
import type { InsightsData } from "./types";

type TabId = "now" | "month" | "trends" | "money" | "compare" | "ours";

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "now", label: "Now", icon: Zap },
  { id: "month", label: "Month", icon: CalendarDays },
  { id: "trends", label: "Trends", icon: TrendingUp },
  { id: "money", label: "Money", icon: Wallet },
  { id: "compare", label: "Compare", icon: Scale },
  { id: "ours", label: "Ours", icon: HeartHandshake },
];

/**
 * Insights shows one topic at a time. `now` and `categories` are rendered on the server
 * (they are the blocks that used to be the Home tab) and passed in as ready-made nodes.
 */
export function InsightsScreen({ d, now, categories }: { d: InsightsData; now: ReactNode; categories: ReactNode }) {
  const [tab, setTab] = useState<TabId>("now");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [trendId, setTrendId] = useState<string | null>(null);
  const [moreInsights, setMoreInsights] = useState(false);
  const t = d.tiles;
  const trend = d.categoryTrends.find((x) => x.id === trendId) ?? null;
  const shownInsights = moreInsights ? d.insights : d.insights.slice(0, 3);
  const hasOurs = Boolean(d.giving || d.business);
  const oursLabel = d.giving && d.business ? "Giving & business" : d.business ? "Business" : "Giving";
  const tabs = TABS.filter((x) => x.id !== "ours" || hasOurs).map((x) => (x.id === "ours" ? { ...x, label: oursLabel } : x));

  // The one number each section opens with.
  const whole = (c: number) => fmtMoney(c, { whole: true });
  const monthName = monthLabel(d.month);
  const bal = d.balance.points[d.balance.points.length - 1] ?? null;
  const topCat = d.categoryRows[0] ?? null;
  const topSource = d.income.sources[0] ?? null;
  const y = d.year.totals;
  const cmp = d.comparison;
  const cmpDiff = cmp.youTotal - cmp.typicalTotal;

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Insights sections" className="no-print sticky top-0 z-20 -mx-4 flex gap-1.5 overflow-x-auto bg-paper/95 px-4 py-2 backdrop-blur [scrollbar-width:none]">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => {
              setTab(x.id);
              window.scrollTo({ top: 0 });
            }}
            className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium ${tab === x.id ? "border-green bg-green text-green-ink" : "border-line bg-card text-ink-2 hover:bg-card-2"}`}
          >
            <x.icon aria-hidden size={16} />
            {x.label}
          </button>
        ))}
      </div>

      {tab === "now" && now}

      {tab === "month" && (
        <>
          {bal && (
            <SectionHero
              tone={bal.net < 0 ? "over" : "green"}
              icon={CalendarDays}
              eyebrow={d.monthStatus === "current" ? `${monthName} so far` : monthName}
              headline={fmtMoney(bal.net, { whole: true, signed: true })}
              text={bal.net < 0 ? "More has gone out than come in." : "Income minus spending: the month is in the plus."}
              chips={[
                { label: "In", value: whole(bal.income) },
                { label: "Out", value: whole(bal.spent) },
                ...(topCat ? [{ label: "Biggest", value: `${topCat.name} ${whole(topCat.spent)}` }] : []),
              ]}
            />
          )}
          <MonthSection d={d} onDetail={setDetailId} />
          {categories}
        </>
      )}

      {tab === "trends" && (
        <>
          <SectionHero
            tone="save"
            icon={TrendingUp}
            eyebrow={`Savings rate · ${t.fullMonthCount || 0} full months`}
            headline={t.avgRate !== null ? fmtPct(t.avgRate) : "—"}
            text={t.avgRate === null ? "Log a full month of income to see where you are heading." : t.avgRate >= t.targetSavingsShare ? `At or above your ${fmtPct(t.targetSavingsShare)} target.` : `Your target is ${fmtPct(t.targetSavingsShare)}.`}
            chips={[
              { label: `Kept in ${t.ytd.year}`, value: fmtMoney(t.ytd.kept, { whole: true, signed: true }) },
              ...(t.efMonths !== null ? [{ label: "Emergency fund", value: `${t.efMonths.toFixed(1)} months` }] : []),
              ...(t.goalsCount ? [{ label: "In funds", value: whole(t.balanceNow) }] : []),
            ]}
          />
      <WindowChips value={d.window} />

      <div className="grid grid-cols-2 gap-2">
        <Tile
          label={`Savings rate · ${t.fullMonthCount || 0} mo`}
          value={t.avgRate !== null ? fmtPct(t.avgRate) : "—"}
          hint={t.avgRate === null ? "Log income to see this" : t.avgRate >= t.targetSavingsShare ? `At or above your ${fmtPct(t.targetSavingsShare)} target` : `Target ${fmtPct(t.targetSavingsShare)}`}
          tone={t.avgRate === null ? "neutral" : t.avgRate >= t.targetSavingsShare ? "good" : "watch"}
          extra={<Sparkline values={t.rateSeries} color={t.avgRate !== null && t.avgRate >= t.targetSavingsShare ? "var(--save)" : "var(--warn)"} width={64} height={24} baseline={t.targetSavingsShare} />}
        />
        {t.efMonths !== null ? (
          <Tile
            label="Emergency fund"
            value={`${t.efMonths >= 10 ? Math.round(t.efMonths) : t.efMonths.toFixed(1)} mo`}
            hint={t.efMonths >= 6 ? "6+ months of needs: fully funded" : t.efMonths >= 3 ? "3–6 months of needs: solid" : "Planners suggest 3–6 months of needs"}
            tone={t.efMonths >= 3 ? "good" : "watch"}
          />
        ) : (
          <Tile label="Savings balance" value={t.goalsCount ? fmtMoney(t.balanceNow, { whole: true }) : "—"} hint={t.goalsCount ? `${t.goalsCount} goal${t.goalsCount === 1 ? "" : "s"} · no emergency fund yet` : "Add a goal on the Goals tab"} />
        )}
        <Tile
          label="Fixed bills"
          value={t.fixedShare !== null ? fmtPct(t.fixedShare) : "—"}
          hint={t.fixedShare === null ? "Share of income, after a full month" : t.fixedShare > 0.6 ? "of income · above the 60% ceiling" : t.fixedShare > 0.5 ? "of income · at the 50–60% ceiling" : "of income · under the 50% guideline"}
          tone={t.fixedShare === null ? "neutral" : t.fixedShare > 0.6 ? "bad" : t.fixedShare > 0.5 ? "watch" : "good"}
        />
        <Tile
          label={`Kept in ${t.ytd.year}`}
          value={fmtMoney(t.ytd.kept, { whole: true, signed: true })}
          hint={t.ytd.months ? `${t.ytd.months} month${t.ytd.months === 1 ? "" : "s"} · ${fmtMoney(t.ytd.toGoals, { whole: true })} put into goals` : "Nothing logged this year yet"}
          tone={t.ytd.months === 0 ? "neutral" : t.ytd.kept >= 0 ? "good" : "bad"}
        />
      </div>

      {d.insights.length > 0 && (
        <div>
          <InsightCards insights={shownInsights} title="What changed" />
          {d.insights.length > 3 && (
            <button type="button" onClick={() => setMoreInsights((v) => !v)} className="mt-2 px-1 text-sm font-medium text-green-text">
              {moreInsights ? "Show fewer" : `Show ${d.insights.length - 3} more`}
            </button>
          )}
        </div>
      )}

      <TrajectorySection d={d} onTrend={setTrendId} />
        </>
      )}

      {tab === "money" && (
        <>
          <SectionHero
            tone="need"
            icon={Wallet}
            eyebrow={`Income in ${y.year}`}
            headline={whole(y.income)}
            text={y.months ? `${y.months} month${y.months === 1 ? "" : "s"} logged, about ${whole(Math.round(y.income / y.months))} a month.` : "No income logged this year yet."}
            chips={[
              { label: "Spent", value: whole(y.spent) },
              { label: "Kept", value: fmtMoney(y.kept, { whole: true, signed: true }) },
              ...(topSource ? [{ label: "Top source", value: topSource.name }] : []),
            ]}
          />
          <WindowChips value={d.window} />
          <MoneySection d={d} onDetail={setDetailId} />
        </>
      )}

      {tab === "compare" && (
        <>
          <SectionHero
            tone="want"
            icon={Scale}
            eyebrow={`You vs ${cmp.ref.short}`}
            headline={cmp.youTotal > 0 ? whole(Math.abs(cmpDiff)) : "—"}
            text={cmp.youTotal > 0 ? `${cmpDiff > 0 ? "more" : "less"} a month than a similar household in the same categories.` : "Log a month of spending to compare."}
            chips={[
              { label: "You", value: `${whole(cmp.youTotal)}/mo` },
              { label: cmp.ref.short, value: `${whole(cmp.typicalTotal)}/mo` },
            ]}
          />
          <BenchmarkSection d={d} onDetail={setDetailId} />
        </>
      )}

      {tab === "ours" && hasOurs && (
        <>
          {d.giving ? (
            <SectionHero
              tone="warn"
              icon={HeartHandshake}
              eyebrow={`Given · last ${d.months.length} months`}
              headline={whole(d.giving.totals.given)}
              text={d.giving.totals.income > 0 ? `${fmtPct(d.giving.totals.given / d.giving.totals.income)} of the income in that time.` : undefined}
              chips={[
                { label: "Set aside", value: whole(d.giving.totals.setAside) },
                ...(d.giving.tithePct > 0 ? [{ label: "Tithe", value: `${d.giving.tithePct}%` }] : []),
              ]}
            />
          ) : d.business ? (
            <SectionHero
              tone="warn"
              icon={Wallet}
              eyebrow={`Business · ${d.business.year}`}
              headline={fmtMoney(d.business.totals.net, { whole: true, signed: true })}
              chips={[
                { label: "Income", value: whole(d.business.totals.income) },
                { label: "Expenses", value: whole(d.business.totals.expenses) },
              ]}
            />
          ) : null}
          <WindowChips value={d.window} />
          <FamilySection d={d} />
        </>
      )}

      <CategoryDetailSheet detail={d.details.find((x) => x.id === detailId) ?? null} onClose={() => setDetailId(null)} today={d.today} />

      <Sheet open={trend !== null} onClose={() => setTrendId(null)} title={trend ? trend.name : ""}>
        {trend && (
          <div className="space-y-3 pb-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-ink-2">
                <Icon name={trend.icon} size={20} />
              </span>
              <p className="text-sm text-ink-2">
                <span className="num font-semibold text-ink">{fmtMoney(trend.total, { whole: true })}</span> over {d.months.length} months, <span className="num font-semibold text-ink">{fmtMoney(trend.avg, { whole: true })}</span> a month on average.
                {trend.deltaPct !== null && ` Last full month ${trend.deltaPct > 0 ? "+" : ""}${fmtPct(trend.deltaPct)} vs that average.`}
                {trend.streak >= 2 && ` Up ${trend.streak} months in a row.`}
              </p>
            </div>
            {trend.subs.length > 1 || (trend.subs.length === 1 && trend.subs[0].id !== null) ? (
              <>
                <Legend
                  items={[
                    ...trend.subs.slice(0, SUB_COLORS.length).map((s, i) => ({ label: s.name, color: SUB_COLORS[i] })),
                    ...(trend.subs.length > SUB_COLORS.length ? [{ label: "Other", color: SUB_OTHER, dashed: true }] : []),
                  ]}
                />
                <SubLinesChart months={d.months} subs={trend.subs} />
                <ul className="divide-y divide-line text-sm">
                  {trend.subs.map((s, i) => (
                    <li key={s.id ?? "none"} className="flex items-center gap-2 py-2">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: i < SUB_COLORS.length ? SUB_COLORS[i] : SUB_OTHER }} />
                      <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                      <span className="num text-xs text-ink-3">{fmtMoney(Math.round(s.total / Math.max(1, d.months.length)), { whole: true })}/mo</span>
                      <span className="num w-20 text-right font-semibold">{fmtMoney(s.total, { whole: true })}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <SubLinesChart months={d.months} subs={[{ id: null, name: trend.name, series: trend.series, total: trend.total }]} />
                <p className="text-sm text-ink-3">No subcategories here yet. Add some in Settings → Categories to see which part of {trend.name} is moving.</p>
              </>
            )}
            <p className="text-xs text-ink-3">
              {d.months.map((m) => monthLabel(m, "short")).join(" · ")}
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
