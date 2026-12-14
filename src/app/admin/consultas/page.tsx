import { adminArea } from "../AdminArea";
import { CrmDashboard } from "@/components/admin/CrmDashboard";

export default function LeadsPage() {
  return adminArea("consultas", session => <CrmDashboard admin={session.role === "admin"} />);
}
