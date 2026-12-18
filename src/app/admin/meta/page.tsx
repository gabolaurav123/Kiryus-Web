import { adminArea } from "../AdminArea";
import { Meta } from "../tools/Meta";
export default function MetaPage() {
  return adminArea("meta",()=> <Meta/>);
}
