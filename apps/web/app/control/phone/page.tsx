import { PhoneApp } from "./PhoneApp.tsx";
import { PhoneFrame } from "./PhoneFrame.tsx";
import { isFeatureId } from "./features.ts";

export default async function PhonePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { feature } = await searchParams;
  return (
    <PhoneFrame>
      <PhoneApp initialFeature={isFeatureId(feature) ? feature : null} />
    </PhoneFrame>
  );
}
