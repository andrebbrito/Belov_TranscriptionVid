import type { ApiFailure, ApiSuccess } from "@/lib/dto";

/** Chamada à API interna no cliente: desembrulha `{ data }` e lança Error com a mensagem de `{ error }`. */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const headers: Record<string, string> = {};
  if (!isFormData) headers["Content-Type"] = "application/json";

  const res = await fetch(url, {
    ...init,
    headers: { ...headers, ...(init?.headers ?? {}) },
  });
  if (res.status === 204) return undefined as T;
  const body = (await res.json().catch(() => null)) as ApiSuccess<T> | ApiFailure | null;
  if (!res.ok || !body || "error" in body) {
    const message = body && "error" in body ? body.error.message : `Erro HTTP ${res.status}`;
    throw new Error(message);
  }
  return body.data;
}
