"use client";
// Bottom sheet dialog: slides up over the whole phone screen. Escape or the backdrop closes it (unless busy).
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

export function BottomSheet({ title, open, busy = false, onClose, children }: { title: string; open: boolean; busy?: boolean; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    // A [data-autofocus] control gets focus first (Cancel, for actions that cannot be undone).
    (panel.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panel.current?.querySelector<HTMLElement>("button, [href]"))?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;
  return (
    <div className="ph-sheet-layer">
      <button type="button" className="ph-sheet-backdrop" aria-label="Close" onClick={busy ? undefined : onClose} tabIndex={-1} />
      <div className="ph-sheet" role="dialog" aria-modal="true" aria-labelledby="ph-sheet-title" ref={panel}>
        <span className="ph-sheet-grip" aria-hidden="true" />
        <h2 id="ph-sheet-title" className="ph-sheet-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
