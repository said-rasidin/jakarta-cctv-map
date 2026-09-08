export type StreamSignalState = "live" | "connecting" | "offline";

const styles: Record<StreamSignalState, { dot: string; label: string }> = {
  live: { dot: "bg-emerald-400", label: "Live" },
  connecting: { dot: "bg-amber-400", label: "Menghubungkan" },
  offline: { dot: "bg-red-500", label: "Tidak tersedia" },
};

export function StreamStatusSignal({
  state,
  label,
  compact = false,
}: {
  state: StreamSignalState;
  label?: string;
  compact?: boolean;
}) {
  const style = styles[state];
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200"
      title={label ?? style.label}
    >
      <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${style.dot}`} />
      </span>
      <span className={compact ? "sr-only" : undefined}>
        {label ?? style.label}
      </span>
    </span>
  );
}
