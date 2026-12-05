import { PhoneApp } from "./PhoneApp.tsx";
import { PhoneFrame } from "./PhoneFrame.tsx";
import { parseView } from "./nav.ts";

export default async function PhonePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { tab, feature, mandate } = await searchParams;
  return (
    <PhoneFrame>
      <PhoneApp initialView={parseView({ tab, feature })} mandateParam={typeof mandate === "string" ? mandate : undefined} />
    </PhoneFrame>
  );
}
