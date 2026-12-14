import { adminArea } from "../AdminArea";
import { Inventory } from "@/components/admin/Inventory";

export default function Page() {
  return adminArea("eventos", session => <Inventory mode="eventos" readOnly={session.role === "sales"} />);
}
