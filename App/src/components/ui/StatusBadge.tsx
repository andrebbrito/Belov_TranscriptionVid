import { MEDIA_STATUS_LABEL, type MediaStatus } from "@/lib/constants";

const STYLE: Record<MediaStatus, string> = {
  QUEUED: "tom-neutro",
  PROCESSING: "tom-atencao",
  COMPLETED: "tom-sucesso",
  ERROR: "tom-perigo",
};

export function StatusBadge({ status }: { status: MediaStatus }) {
  return (
    <span className={`inline-flex rounded-panel border px-2.5 py-0.5 text-xs font-medium ${STYLE[status]}`}>
      {MEDIA_STATUS_LABEL[status]}
    </span>
  );
}
