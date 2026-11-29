import { redirect } from "next/navigation";
import type { SearchParams } from "@/lib/queries";

/** The Home tab is gone: its blocks live at the top of Insights. Old links land on Activity. */
export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const m = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? `?m=${sp.m}` : "";
  redirect(`/activity${m}`);
}
