"use client";

import { useId, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from "react";
import { Eye, EyeOff, Keyboard, Loader2 } from "lucide-react";
import { Alert, type TipoAlerta } from "./Alert";

export interface ResultadoLogin {
  tipo: TipoAlerta;
  mensagem: string;
}

interface LoginCardProps {
  /**
   * Callback do PROJETO que faz a autenticação real (hoje via RM). Retorne o alerta a exibir
   * (erro/atenção) ou sucesso. A skill NÃO autentica, NÃO guarda credenciais e NÃO gerencia sessão.
   */
  onEntrar: (usuario: string, senha: string) => Promise<ResultadoLogin>;
  rotuloUsuario?: string;
}

/**
 * Card de Acesso padrão Belov (380px, raio 14px, padding 36/30/32px) — componente APENAS de UI/UX:
 * título "Acesso", alerta inline semântico, campos Usuário/Senha com placeholders oficiais e olho 40x40,
 * aviso de Caps Lock (teclado/mouse) e botão "Entrar" com estado "Validando...".
 * A autenticação é responsabilidade do projeto.
 */
export function LoginCard({ onEntrar, rotuloUsuario = "Usuário" }: LoginCardProps) {
  const idUsuario = useId();
  const idSenha = useId();
  const idCaps = useId();
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [alerta, setAlerta] = useState<ResultadoLogin | null>(null);

  const verificarCaps = (e: KeyboardEvent<HTMLFormElement> | MouseEvent<HTMLFormElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLock(e.getModifierState("CapsLock"));
    }
  };

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!usuario.trim() || !senha) {
      setAlerta({ tipo: "atencao", mensagem: "Informe usuário e senha para continuar." });
      return;
    }
    setEnviando(true);
    setAlerta(null);
    try {
      const resultado = await onEntrar(usuario.trim(), senha);
      setAlerta(resultado);
      if (resultado.tipo !== "sucesso") setEnviando(false);
    } catch (erro) {
      const mensagem =
        erro instanceof Error && erro.message.trim()
          ? erro.message
          : "Não foi possível conectar. Verifique sua rede e tente novamente.";
      setAlerta({ tipo: "erro", mensagem });
      setEnviando(false);
    }
  }

  const classeInput =
    "w-full rounded-input border border-login-input-border bg-login-input px-[14px] py-[13px] text-[15px] text-login-text outline-none transition-colors " +
    "placeholder:text-login-muted placeholder:opacity-100 focus:border-login-focus focus:ring-1 focus:ring-login-focus disabled:opacity-70";

  return (
    <main
      aria-labelledby={`${idUsuario}-titulo`}
      className="w-full max-w-[380px] rounded-modal bg-login-card px-[30px] pt-9 pb-8"
      style={{ boxShadow: "var(--login-shadow)" }}
    >
      <h1 id={`${idUsuario}-titulo`} className="mb-7 text-center text-[28px] font-bold text-login-title">
        Acesso
      </h1>

      <form onSubmit={enviar} onKeyUp={verificarCaps} onMouseDown={verificarCaps} noValidate>
        {alerta && (
          <Alert tipo={alerta.tipo} className="mb-5 justify-center px-[18px] py-[14px] text-center text-sm">
            {alerta.mensagem}
          </Alert>
        )}

        <label htmlFor={idUsuario} className="mb-2 block text-sm font-semibold text-login-label">
          {rotuloUsuario}
        </label>
        <div className="mb-5">
          <input
            id={idUsuario}
            name="usuario"
            type="text"
            autoComplete="username"
            required
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            disabled={enviando}
            className={classeInput}
            placeholder="Digite seu usuário"
          />
        </div>

        <label htmlFor={idSenha} className="mb-2 block text-sm font-semibold text-login-label">
          Senha
        </label>
        <div className="relative mb-5">
          <input
            id={idSenha}
            name="senha"
            type={mostrarSenha ? "text" : "password"}
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            disabled={enviando}
            aria-describedby={capsLock ? idCaps : undefined}
            className={`${classeInput} pr-12`}
            placeholder="Digite sua senha"
          />
          <button
            type="button"
            onClick={() => setMostrarSenha((v) => !v)}
            aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={mostrarSenha}
            className="absolute top-1/2 right-1 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-input text-login-muted transition-colors hover:text-login-title"
          >
            {mostrarSenha ? <Eye className="size-[18px]" aria-hidden /> : <EyeOff className="size-[18px]" aria-hidden />}
          </button>
        </div>

        {capsLock && (
          <p id={idCaps} role="status" className="mb-5 flex items-center gap-1.5 text-[13px] font-medium text-caps-lock">
            <Keyboard className="size-4 shrink-0" aria-hidden />
            Aviso: Caps Lock está ativado!
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="mt-[5px] inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-input bg-login-btn px-4 py-[14px] text-[15px] font-semibold text-white transition-colors hover:bg-login-btn-hover disabled:cursor-not-allowed disabled:opacity-70"
        >
          {enviando && <Loader2 className="size-[18px] animate-spin" aria-hidden />}
          {enviando ? "Validando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
