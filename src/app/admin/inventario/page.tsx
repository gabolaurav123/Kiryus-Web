import { adminArea } from "../AdminArea";
import { Inventory } from "@/components/admin/Inventory";

export default function Page() {
  return adminArea("inventario", session => <Inventory mode="inventario" readOnly={session.role === "sales"} />);
}
