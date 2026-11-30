type Tone = "neutral" | "progress" | "success" | "danger";

const tones: Record<Tone, { pill: string; dot: string }> = {
  neutral: {
    pill: "border-line bg-paper-2 text-neutral-700",
    dot: "bg-neutral-400",
  },
  progress: {
    pill: "border-ink bg-ink text-paper",
    dot: "bg-white",
  },
  success: {
    pill: "border-emerald-700/20 bg-emerald-50 text-emerald-900",
    dot: "bg-emerald-600",
  },
  danger: {
    pill: "border-red-200 bg-red-50 text-red-800",
    dot: "bg-red-600",
  },
};

export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: Tone;
}) {
  const style = tones[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium tracking-[-0.005em] ${style.pill}`}
    >
      <span className={`size-1.5 rounded-full ${style.dot}`} aria-hidden />
      {label}
    </span>
  );
}

export function fulfillmentTone(status: string): Tone {
  if (status === "delivered") return "success";
  if (status === "sent" || status === "packed") return "progress";
  return "neutral";
}

export function bookingTone(status: string): Tone {
  if (status === "cancelled") return "danger";
  if (status === "completed") return "success";
  if (status === "confirmed") return "progress";
  return "neutral";
}
