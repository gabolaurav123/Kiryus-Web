import { redirect } from "next/navigation";
import { adminArea } from "../AdminArea";
import { VisitDashboard } from "./VisitDashboard";

export default function ReportPage() {
  return adminArea("visitantes", session => {
    if (session.role !== "admin") redirect("/admin");
    return <VisitDashboard />;
  });
}
