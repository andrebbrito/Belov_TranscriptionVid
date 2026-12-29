"use client";

import { Check, Copy, Link2, Link2Off } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api-client";
import type { ShareDTO } from "@/lib/dto";

type Props = {
  open: boolean;
  onClose: () => void;
  mediaId: string;
  isShared: boolean;
  canShare: boolean;
  onChange: (shared: boolean) => void;
};

export function ShareModal({ open, onClose, mediaId, isShared, canShare, onChange }: Props) {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await apiFetch<ShareDTO>(`/api/media/${mediaId}/share`, { method: "POST" });
      setShareUrl(data.shareUrl);
      onChange(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }, [mediaId, onChange]);

  // Link já existente: recupera a URL ao abrir (POST é idempotente e retorna o token atual).
  useEffect(() => {
    if (!open || !isShared || shareUrl) return;
    const t = setTimeout(() => void generate(), 0);
    return () => clearTimeout(t);
  }, [open, isShared, shareUrl, generate]);

  const revoke = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch<void>(`/api/media/${mediaId}/share`, { method: "DELETE" });
      setShareUrl(null);
      onChange(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Não foi possível copiar automaticamente. Selecione e copie o link manualmente.");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Compartilhar transcrição">
      <p className="text-sm text-muted">
        Qualquer pessoa com o link poderá <strong className="text-main">ver e ouvir</strong> a transcrição em modo somente leitura, sem acesso às
        ações de edição, exportação ou ao restante da biblioteca.
      </p>

      {!canShare && (
        <p className="tom-atencao mt-4 rounded-input border px-3 py-2 text-sm">
          O compartilhamento fica disponível quando a transcrição estiver concluída.
        </p>
      )}

      {canShare && shareUrl && (
        <div className="mt-4 flex gap-2">
          <input className="input font-mono text-xs" readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="btn-primary shrink-0" onClick={() => void copy()}>
            {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "COPIADO" : "COPIAR LINK"}
          </button>
        </div>
      )}

      {error && <p className="tom-perigo mt-4 rounded-input border px-3 py-2 text-sm">{error}</p>}

      <div className="mt-5 flex justify-end gap-2">
        {canShare && shareUrl && (
          <button type="button" className="btn-secondary text-danger-text" onClick={() => void revoke()} disabled={busy}>
            <Link2Off size={16} /> Revogar link
          </button>
        )}
        {canShare && !shareUrl && (
          <button type="button" className="btn-primary" onClick={() => void generate()} disabled={busy}>
            <Link2 size={16} /> {busy ? "Gerando..." : "Gerar link público"}
          </button>
        )}
      </div>
    </Modal>
  );
}
