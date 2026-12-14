import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { getCrmSession, isAdminConfigured, SESSION_COOKIE } from "@/lib/crm/server";

export default async function AdminLoginPage() {
  if (await getCrmSession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/admin");
  return <AdminLogin configured={isAdminConfigured()} />;
}
