import { adminArea } from "../AdminArea";
import { Inventory } from "@/components/admin/Inventory";

export default function Page() {
  return adminArea("publicaciones", session => <Inventory mode="publicaciones" readOnly={session.role === "sales"} />);
}
