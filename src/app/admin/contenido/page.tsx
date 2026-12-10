import { adminArea } from "../AdminArea";
import { ContentManager } from "@/components/admin/ContentManager";

export default function ContentPage() {
  return adminArea("contenido", () => <ContentManager />);
}
