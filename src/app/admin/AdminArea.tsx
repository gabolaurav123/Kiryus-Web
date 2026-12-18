import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCrmSession, isCrmConfigured, SESSION_COOKIE } from "@/lib/crm/server";
import { AdminShell, type Area } from "@/components/admin/AdminShell";
import type { CrmSession } from "@/lib/crm/types";

export async function adminArea(area: Area, render: (session: CrmSession, leadsEnabled: boolean) => ReactNode) {
  const session = await getCrmSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/admin/login");
  const leadsEnabled = isCrmConfigured();
  if (area === "consultas" && !leadsEnabled) redirect("/admin");
  if (session.role === "editor" && !["inicio", "contenido", "publicaciones", "eventos", "inventario"].includes(area)) redirect("/admin");
  if (session.role === "sales" && !["inicio", "inventario", "ventas", "compradores", "consultas", "crm"].includes(area)) redirect("/admin");
  return <AdminShell area={area} session={session} leadsEnabled={leadsEnabled}>{render(session, leadsEnabled)}</AdminShell>;
}
