import { adminArea } from "../AdminArea";
import { CrmDashboard } from "@/components/admin/CrmDashboard";

export default function LeadsPage() {
  return adminArea("consultas", () => <CrmDashboard />);
}
