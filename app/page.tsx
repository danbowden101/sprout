import { getHistory } from "@/app/actions/history";
import ColourSheet from "@/app/components/ColourSheet";

export default async function Home() {
  const history = await getHistory();
  return <ColourSheet initialHistory={history} />;
}
