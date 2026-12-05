"use client";
// Screen state for the phone. Until the home screen exists, ?feature=<id> opens a feature directly.
import { useState } from "react";
import { UnderDevelopment } from "./UnderDevelopment.tsx";
import { isReady } from "./features.ts";
import type { FeatureId } from "./features.ts";

export function PhoneApp({ initialFeature }: { initialFeature: FeatureId | null }) {
  const [open, setOpen] = useState<FeatureId | null>(initialFeature);
  const back = () => {
    setOpen(null);
    window.history.replaceState(null, "", window.location.pathname);
  };
  if (open && !isReady(open)) return <UnderDevelopment feature={open} onBack={back} />;
  return <div className="ph-empty" />;
}
