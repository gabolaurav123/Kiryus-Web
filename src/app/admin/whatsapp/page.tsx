import { adminArea } from "../AdminArea";
import { WhatsAppPanel } from "@/components/admin/WhatsAppPanel";

export default function WhatsAppPage() {
  return adminArea("whatsapp", () => <WhatsAppPanel />);
}
