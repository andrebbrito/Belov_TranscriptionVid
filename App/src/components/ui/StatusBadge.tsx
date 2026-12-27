import { MEDIA_STATUS_LABEL, type MediaStatus } from "@/lib/constants";

const STYLE: Record<MediaStatus, string> = {
  QUEUED: "bg-slate-100 text-slate-700",
  PROCESSING: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  ERROR: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: MediaStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STYLE[status]}`}>
      {MEDIA_STATUS_LABEL[status]}
    </span>
  );
}
