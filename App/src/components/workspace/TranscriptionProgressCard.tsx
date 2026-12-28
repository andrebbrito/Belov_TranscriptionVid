"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Loader2,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { MediaStatus } from "@/lib/constants";
import type { MediaStatusDTO, PipelineStepDTO } from "@/lib/dto";

type Props = {
  mediaId: string;
  initialStatus: MediaStatus;
  initialProgress: number;
  initialError: string | null;
  language: string;
  translateTo: string | null;
  diarization: boolean;
};

function StepIcon({ status }: { status: PipelineStepDTO["status"] }) {
  if (status === "done") return <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />;
  if (status === "active") return <Loader2 size={16} className="shrink-0 animate-spin text-brand-600" />;
  if (status === "error") return <AlertCircle size={16} className="shrink-0 text-red-600" />;
  return <Circle size={16} className="shrink-0 text-slate-300" />;
}

/**
 * Painel de progresso em tempo real da transcrição:
 * - Barra iniciando em 0% até 100% com etapa atual;
 * - Botão para encolher/expandir detalhes (checklist de etapas + log ao vivo);
 * - Polling leve em `/api/media/[id]/status` e atualização automática ao concluir.
 */
export function TranscriptionProgressCard({
  mediaId,
  initialStatus,
  initialProgress,
  initialError,
  language,
  translateTo,
  diarization,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<MediaStatus>(initialStatus);
  const [progress, setProgress] = useState<number>(Math.max(0, Math.min(100, initialProgress)));
  const [stage, setStage] = useState<string>(
    initialStatus === "QUEUED" ? "Na fila aguardando início..." : "Processando mídia...",
  );
  const [steps, setSteps] = useState<PipelineStepDTO[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [expanded, setExpanded] = useState(true);
  const [retrying, setRetrying] = useState(false);

  const logBoxRef = useRef<HTMLDivElement | null>(null);
  const refreshedRef = useRef(false);

  const inProgress = status === "QUEUED" || status === "PROCESSING";

  useEffect(() => {
    if (!inProgress) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const data = await apiFetch<MediaStatusDTO>(`/api/media/${mediaId}/status`);
        if (cancelled) return;
        setStatus(data.status);
        setProgress(Math.max(0, Math.min(100, data.progress)));
        setErrorMessage(data.errorMessage);
        if (data.stage) setStage(data.stage);
        if (data.steps) setSteps(data.steps);
        if (data.logs) setLogs(data.logs);

        if (data.status === "COMPLETED" && !refreshedRef.current) {
          refreshedRef.current = true;
          router.refresh();
        }
      } catch {
        // Mantém o próximo ciclo de polling em caso de oscilação momentânea
      }
    };

    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [inProgress, mediaId, router]);

  useEffect(() => {
    if (expanded && logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [logs, expanded]);

  async function retry() {
    setRetrying(true);
    setErrorMessage(null);
    try {
      await apiFetch(`/api/media/${mediaId}/transcribe`, {
        method: "POST",
        body: JSON.stringify({ language, translateTo, diarization }),
      });
      refreshedRef.current = false;
      setProgress(0);
      setStatus("QUEUED");
      setStage("Reenfileirado para transcrição...");
      setSteps([]);
      setLogs(["Reiniciando transcrição..."]);
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setRetrying(false);
    }
  }

  if (status === "ERROR") {
    return (
      <div className="card border-red-200 bg-red-50/50 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
            <div>
              <h2 className="text-base font-semibold text-red-900">Falha na transcrição</h2>
              <p className="mt-1 text-sm text-red-700">{errorMessage ?? "Erro desconhecido durante o processamento."}</p>
            </div>
          </div>
          <button type="button" className="btn-primary shrink-0" disabled={retrying} onClick={() => void retry()}>
            <RefreshCw size={15} className={retrying ? "animate-spin" : ""} />
            {retrying ? "Reiniciando..." : "Tentar novamente"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Loader2 size={20} className="shrink-0 animate-spin text-brand-600" />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">
              Transcrição em andamento <span className="font-mono text-brand-600">({progress}%)</span>
            </p>
            <p className="truncate text-sm text-slate-500">{stage}</p>
          </div>
        </div>

        <button
          type="button"
          className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? (
            <>
              <ChevronUp size={14} /> Ocultar detalhes
            </>
          ) : (
            <>
              <ChevronDown size={14} /> Ver detalhes do processo
            </>
          )}
        </button>
      </div>

      {/* Barra de progresso iniciando do zero até 100% */}
      <div
        className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <p className="mt-2 text-xs text-slate-400">
        Esta página será atualizada automaticamente assim que a transcrição concluir.
      </p>

      {expanded && (
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 lg:grid-cols-2">
          {/* Checklist de etapas */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Etapas do processamento
            </h3>
            {steps.length > 0 ? (
              <ol className="space-y-2">
                {steps.map((step) => (
                  <li
                    key={step.id}
                    className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-sm ${
                      step.status === "active"
                        ? "bg-brand-50/70 font-medium text-slate-900"
                        : step.status === "done"
                          ? "text-slate-700"
                          : step.status === "error"
                            ? "bg-red-50 text-red-800"
                            : "text-slate-400"
                    }`}
                  >
                    <span className="mt-0.5">
                      <StepIcon status={step.status} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block">{step.label}</span>
                      {step.detail && (
                        <span className="block truncate text-xs font-normal text-slate-500">{step.detail}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-slate-400">Aguardando início das etapas...</p>
            )}
          </div>

          {/* Log ao vivo */}
          <div className="flex flex-col">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Terminal size={13} /> Acompanhamento em tempo real
            </h3>
            <div
              ref={logBoxRef}
              className="h-48 overflow-y-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-200"
            >
              {logs.length > 0 ? (
                logs.map((line, i) => (
                  <div key={`${i}-${line.slice(0, 20)}`} className="break-words">
                    {line}
                  </div>
                ))
              ) : (
                <span className="text-slate-500">Aguardando saída do processador...</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
