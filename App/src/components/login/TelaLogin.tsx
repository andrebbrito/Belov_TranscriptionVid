"use client";

import { useRouter } from "next/navigation";
import { BelovSystemBrand } from "@/components/belov/BelovSystemBrand";
import { LoginCard } from "@/components/belov/LoginCard";
import { ThemeToggle } from "@/components/belov/ThemeToggle";
import { useTema } from "@/lib/tema";

export function TelaLogin() {
  const router = useRouter();
  const { tema, alternar } = useTema("login");

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-login-bg px-[clamp(24px,7vw,9vw)] py-20 max-md:px-5 max-md:pt-20 max-md:pb-10">
      <div className="absolute top-5 right-5">
        <ThemeToggle tema={tema} onAlternar={alternar} variante="login" />
      </div>

      <div className="flex w-full items-center justify-center gap-[clamp(48px,calc(26vw-225px),260px)] max-md:flex-col max-md:gap-10">
        <BelovSystemBrand
          slug="transcriptionvid"
          nome="transcriptionvid"
          className="min-w-0 flex-[0_1_760px] max-md:w-full max-md:max-w-[320px] max-md:flex-none"
        />

        <div className="flex w-full flex-[0_0_380px] justify-center max-md:max-w-[380px] max-md:flex-none">
          <LoginCard
            onEntrar={async (_usuario, _senha) => {
              // Ponto de conexão com a autenticação do projeto (RM).
              // No MVP local atual (sem autenticação RM configurada), apenas redireciona para o Dashboard.
              void _usuario;
              void _senha;
              router.push("/dashboard");
              return { tipo: "sucesso", mensagem: "Acesso liberado. Redirecionando..." };
            }}
          />
        </div>
      </div>
    </div>
  );
}
