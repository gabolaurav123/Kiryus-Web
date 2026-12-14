import { adminArea } from "../AdminArea";
import { SalesManager } from "@/components/admin/SalesManager";

export default function Page() {
  return adminArea("compradores", session => <SalesManager admin={session.role === "admin"} buyers={true} />);
}
