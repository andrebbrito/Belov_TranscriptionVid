"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  textoConfirmar?: string;
  perigoso?: boolean;
  carregando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/** Confirmação explícita para ações destrutivas (proteção contra perda de dados). */
export function ConfirmDialog({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = "Confirmar",
  perigoso = true,
  carregando,
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  return (
    <Modal
      aberto={aberto}
      onFechar={onCancelar}
      titulo={titulo}
      icone={<AlertTriangle className={perigoso ? "size-5 text-danger" : "size-5 text-warning"} aria-hidden />}
      rodape={
        <>
          <Button variante="outline" onClick={onCancelar}>
            Cancelar
          </Button>
          <Button variante={perigoso ? "perigo" : "primario"} onClick={onConfirmar} carregando={carregando} textoCarregando="Excluindo...">
            {textoConfirmar}
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted">{mensagem}</p>
    </Modal>
  );
}
