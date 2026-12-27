import { ZodError, type ZodType } from "zod";

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "UNSUPPORTED_MEDIA"
  | "PROVIDER_ERROR"
  | "INTERNAL_ERROR";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA: 415,
  PROVIDER_ERROR: 422,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }

  get status(): number {
    return STATUS_BY_CODE[this.code];
  }
}

export function ok<T>(data: T, status = 200): Response {
  return Response.json({ data }, { status });
}

export function created<T>(data: T): Response {
  return ok(data, 201);
}

export function accepted<T>(data: T): Response {
  return ok(data, 202);
}

export function noContent(): Response {
  return new Response(null, { status: 204 });
}

export function fail(code: ErrorCode, message: string, details?: unknown): Response {
  const error: { code: ErrorCode; message: string; details?: unknown } = { code, message };
  if (details !== undefined) error.details = details;
  return Response.json({ error }, { status: STATUS_BY_CODE[code] });
}

type PrismaLikeError = { name?: string; code?: string };

function isPrismaKnownError(err: unknown): err is PrismaLikeError {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as PrismaLikeError).name === "PrismaClientKnownRequestError" &&
    typeof (err as PrismaLikeError).code === "string"
  );
}

/** Converte qualquer erro no envelope padrão definido em specs/projeto/contratos.md (Seção 1.1). */
export function toErrorResponse(err: unknown): Response {
  if (err instanceof AppError) return fail(err.code, err.message, err.details);
  if (err instanceof ZodError) return fail("VALIDATION_ERROR", "Dados inválidos.", err.issues);
  if (isPrismaKnownError(err)) {
    if (err.code === "P2002") return fail("CONFLICT", "Já existe um registro com este valor.");
    if (err.code === "P2025") return fail("NOT_FOUND", "Registro não encontrado.");
    if (err.code === "P2003") return fail("VALIDATION_ERROR", "Referência inválida (registro relacionado inexistente).");
  }
  console.error("[api] erro inesperado:", err);
  return fail("INTERNAL_ERROR", "Erro interno inesperado.");
}

/** Envolve a execução de um Controller garantindo resposta padronizada em caso de erro. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** Lê e valida o corpo JSON da requisição com um schema Zod. */
export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", "Corpo da requisição deve ser um JSON válido.");
  }
  return schema.parse(body);
}

/** Valida os parâmetros de query da URL com um schema Zod. */
export function parseQuery<T>(req: Request, schema: ZodType<T>): T {
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  return schema.parse(params);
}
