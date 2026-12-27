import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-8 py-24 text-center">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-sm text-slate-500">O conteúdo que você procura não existe ou foi removido.</p>
      <Link href="/" className="btn-primary mt-6">Voltar ao início</Link>
    </div>
  );
}
