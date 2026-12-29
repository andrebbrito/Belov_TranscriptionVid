import { RotateCw } from "lucide-react";
import { Alert } from "./Alert";

interface ErrorBannerProps {
  mensagem: string;
  onTentarNovamente: () => void;
  carregando?: boolean;
}

/** Banner de erro com ação de recuperação "Tentar Novamente". */
export function ErrorBanner({ mensagem, onTentarNovamente, carregando }: ErrorBannerProps) {
  return (
    <Alert
      tipo="erro"
      titulo="Não foi possível carregar os dados"
      acao={
        <button
          type="button"
          onClick={onTentarNovamente}
          disabled={carregando}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-center rounded-btn border border-current px-2.5 py-1 text-xs font-semibold disabled:opacity-60"
        >
          <RotateCw className={carregando ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
          {carregando ? "Carregando..." : "Tentar Novamente"}
        </button>
      }
    >
      {mensagem}
    </Alert>
  );
}
