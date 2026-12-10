import { adminArea } from "../AdminArea";
import { TeamManager } from "@/components/admin/TeamManager";

export default function TeamPage() {
  return adminArea("usuarios", session => <TeamManager currentId={session.userId} />);
}
