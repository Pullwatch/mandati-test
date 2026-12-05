// Shared loading / error / empty blocks for live data.
export function LoadingBlock({ label }: { label: string }) {
  return (
    <div className="ph-state" role="status" aria-busy="true">
      <span className="ph-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="ph-state ph-state-error">
      <p role="alert">{message}</p>
      <button type="button" className="ph-btn" aria-label="Retry" onClick={onRetry}>Retry</button>
    </div>
  );
}

export function EmptyBlock({ title, note }: { title: string; note?: string }) {
  return (
    <div className="ph-state">
      <p className="ph-state-title">{title}</p>
      {note ? <p className="ph-state-note">{note}</p> : null}
    </div>
  );
}
