import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCrmSession, isCrmConfigured, SESSION_COOKIE } from "@/lib/crm/server";
import { AdminShell, type Area } from "@/components/admin/AdminShell";
import type { CrmSession } from "@/lib/crm/types";

export async function adminArea(area: Area, render: (session: CrmSession, leadsEnabled: boolean) => ReactNode) {
  const session = getCrmSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/admin/login");
  const leadsEnabled = isCrmConfigured();
  if (area === "usuarios" && session.role !== "admin") redirect("/admin");
  if (area === "consultas" && (session.role !== "admin" || !leadsEnabled)) redirect("/admin");
  return <AdminShell area={area} session={session} leadsEnabled={leadsEnabled}>{render(session, leadsEnabled)}</AdminShell>;
}
