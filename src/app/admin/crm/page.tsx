import { adminArea } from "../AdminArea";
import { Contacts } from "../tools/Contacts";
export default function CrmPage() {
  return adminArea("crm",(_,enabled)=><Contacts follow={enabled}/>);
}
