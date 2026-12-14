import { adminArea } from "./AdminArea";
import { Overview } from "@/components/admin/Overview";

export default function AdminPage() {
  return adminArea("inicio", (session, leadsEnabled) =>
    <Overview role={session.role} leadsEnabled={leadsEnabled} />
  );
}
