"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

/**
 * Tema Belov:
 * - Telas logadas: Dark-first (chave "belov-tema", padrão "dark").
 * - Tela de Login: Light-first (chave "belov-tema-login", padrão "light").
 * A classe "light" ou "dark" é aplicada no <html>; os tokens de globals.css fazem o resto.
 */
export type Tema = "dark" | "light";
export type ContextoTema = "app" | "login";

const CHAVES: Record<ContextoTema, string> = { app: "belov-tema", login: "belov-tema-login" };
const PADRAO: Record<ContextoTema, Tema> = { app: "dark", login: "light" };
const EVENTO = "belov-tema-mudou";

/** Script inline executado antes da hidratação para evitar "piscada" de tema. */
export const scriptTemaInicial = `(function(){try{var p=location.pathname;var l=p==='/'||p.indexOf('/login')===0;var t=localStorage.getItem(l?'${CHAVES.login}':'${CHAVES.app}');if(t!=='dark'&&t!=='light')t=l?'${PADRAO.login}':'${PADRAO.app}';var c=document.documentElement.classList;c.remove('light','dark');c.add(t);}catch(e){}})();`;

function lerTema(ctx: ContextoTema): Tema {
  try {
    const v = window.localStorage.getItem(CHAVES[ctx]);
    if (v === "dark" || v === "light") return v;
  } catch {
    /* localStorage indisponível (modo privado): usa o padrão */
  }
  return PADRAO[ctx];
}

export function aplicarTema(tema: Tema) {
  const c = document.documentElement.classList;
  c.remove("light", "dark");
  c.add(tema);
}

function assinar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENTO, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENTO, callback);
  };
}

export function useTema(ctx: ContextoTema) {
  const tema = useSyncExternalStore(
    assinar,
    () => lerTema(ctx),
    () => PADRAO[ctx],
  );

  useEffect(() => {
    aplicarTema(tema);
  }, [tema]);

  const alternar = useCallback(() => {
    const novo: Tema = tema === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(CHAVES[ctx], novo);
    } catch {
      /* sem persistência disponível */
    }
    aplicarTema(novo);
    window.dispatchEvent(new Event(EVENTO));
  }, [tema, ctx]);

  return { tema, alternar };
}
