import {
  clearSession,
  getRefreshToken,
  getToken,
  setSession,
  type Session,
} from "@/lib/session"

/**
 * Cliente único das Edge Functions do Seke.
 *
 * Trata do token, da renovação partilhada da sessão e dos três formatos de
 * erro da API. Todos os módulos em `lib/*-client.ts` passam por aqui.
 */
export const API_BASE = (
  process.env.NEXT_PUBLIC_URL_API_AUTH?.trim() ||
  "https://yxgziedppgpgcelpbesf.supabase.co/functions/v1"
).replace(/\/+$/, "")

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public requestId?: string
  ) {
    super(message)
    this.name = "ApiError"
  }
}

export type Outcome<T> =
  | { success: true; data: T }
  | { success: false; error: string; code?: string; statusCode?: number }

/** Converte exceções do cliente no formato `{ success, … }` usado pela UI. */
export async function toOutcome<T>(run: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { success: true, data: await run() }
  } catch (err) {
    if (err instanceof ApiError) {
      return {
        success: false,
        error: err.message,
        code: err.code,
        statusCode: err.status,
      }
    }
    return { success: false, error: "Ocorreu um erro inesperado. Tente novamente." }
  }
}

/* -------------------------------------------------------------------------- */
/* Erros                                                                       */
/* -------------------------------------------------------------------------- */

const MESSAGES_BY_CODE: Record<string, string> = {
  INVALID_CREDENTIALS: "E-mail ou palavra-passe incorretos.",
  INVALID_PASSWORD: "A palavra-passe atual está incorreta.",
  UNAUTHORIZED: "Sessão expirada. Inicie sessão novamente.",
  INVALID_REFRESH_TOKEN: "Sessão expirada. Inicie sessão novamente.",
  INVALID_TOKEN: "O link ou código é inválido ou expirou. Peça outro.",
  FORBIDDEN: "Não tem permissão para esta ação.",
  NOT_FOUND: "Não encontrámos o que procura.",
  PHONE_ALREADY_IN_USE: "Este telefone já está registado noutra conta.",
  ACCOUNT_EXISTS_USE_PASSWORD:
    "Já existe uma conta com este e-mail. Entre com a palavra-passe.",
  NOT_IMPLEMENTED: "Esta funcionalidade ainda não está disponível.",
  RATE_LIMITED: "Demasiadas tentativas. Aguarde alguns minutos.",
  WEAK_PASSWORD:
    "Palavra-passe fraca. Use letras e números, sem sequências nem palavras comuns.",
  INTERNAL_ERROR: "O servidor não conseguiu concluir o pedido. Tente novamente.",
  DB_ERROR: "O servidor não conseguiu concluir o pedido. Tente novamente.",
}

/** Mensagens da API com significado próprio, mais úteis do que a do código. */
const MESSAGES_BY_TEXT: Record<string, string> = {
  "Only professionals can browse open requests":
    "Só profissionais podem ver os pedidos abertos.",
  "Only professionals can submit proposals":
    "Só profissionais podem enviar propostas.",
  "Only clients can create service requests":
    "Só clientes podem publicar pedidos.",
  "You already submitted a proposal for this request":
    "Já enviou uma proposta para este pedido. Só é permitida uma por pedido.",
  "Request is not open or does not exist": "Este pedido já não está aberto.",
  "Service is no longer open for acceptance": "Este pedido já não está aberto.",
  "Service is not in progress": "Este serviço não está em andamento.",
  "Service has no accepted proposal": "Este pedido ainda não tem proposta aceite.",
  "Only open requests can be cancelled": "Só pode cancelar pedidos abertos.",
  "Proposal can no longer be withdrawn": "Esta proposta já não pode ser retirada.",
  "Conversation is archived":
    "A conversa está arquivada. Restaure-a para enviar mensagens.",
  "Cannot create conversation with yourself":
    "Não pode iniciar uma conversa consigo próprio.",
  "Cannot create conversation: user is blocked":
    "Não é possível iniciar conversa com este utilizador.",
  "New password must be different from current password":
    "A nova palavra-passe tem de ser diferente da atual.",
  "Password too weak. Minimum 12 characters, no common patterns.":
    "Palavra-passe fraca. Use pelo menos 12 caracteres, sem padrões comuns.",
  "Password is too common": "Essa palavra-passe é demasiado comum.",
  "Password contains a predictable sequence":
    "A palavra-passe tem uma sequência previsível, como 1234 ou abcd.",
  "Password contains too many repeated characters":
    "A palavra-passe tem demasiados caracteres repetidos.",
  "Invalid email format": "Introduza um e-mail válido.",
  "Post must have text or media": "Escreva algo ou anexe um ficheiro.",
  "OAuth state expired": "O pedido de login com Google expirou. Tente novamente.",
  "OAuth state already used": "Este login com Google já foi usado. Tente novamente.",
  "Invalid OAuth state": "Pedido de login com Google inválido. Tente novamente.",
  "redirect_uri not allowed":
    "O login com Google não está autorizado neste endereço.",
}

function translate(code: string, message: string): string {
  if (MESSAGES_BY_TEXT[message]) return MESSAGES_BY_TEXT[message]
  if (/^Invalid phone number/.test(message)) {
    return "Telefone inválido. Use 9 dígitos começados por 9."
  }
  return MESSAGES_BY_CODE[code] ?? message
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** Normaliza os três formatos de erro descritos no guia da API. */
export function parseApiError(status: number, body: unknown): ApiError {
  const root = record(body)
  const nested = record(root?.error)

  if (nested) {
    const requestId =
      typeof nested.requestId === "string" ? nested.requestId : undefined
    const message = String(nested.message ?? "")
    const rawCode = String(nested.code ?? "")

    // Formato trocado: `code` traz a mensagem e `message` o número HTTP.
    if (/^\d{3}$/.test(message)) {
      const real = Number(message)
      const code =
        real === 429
          ? "RATE_LIMITED"
          : real >= 500
            ? "INTERNAL_ERROR"
            : "VALIDATION_ERROR"
      return new ApiError(real, code, translate(code, rawCode), requestId)
    }
    return new ApiError(status, rawCode, translate(rawCode, message), requestId)
  }

  const flat = [root?.error, root?.message, root?.msg].find(
    (value): value is string => typeof value === "string" && value.trim() !== ""
  )
  const code =
    status === 401
      ? "UNAUTHORIZED"
      : status === 403
        ? "FORBIDDEN"
        : status === 404
          ? "NOT_FOUND"
          : status >= 500
            ? "INTERNAL_ERROR"
            : "ERROR"
  return new ApiError(status, code, translate(code, flat ?? `Erro HTTP ${status}`))
}

/* -------------------------------------------------------------------------- */
/* Pedidos                                                                     */
/* -------------------------------------------------------------------------- */

export interface CallOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
  query?: Record<string, string | number | boolean | null | undefined>
  body?: unknown
  form?: FormData
  /** `false` para não enviar o token (login, registo, refresh…). */
  auth?: boolean
}

async function send<T>(
  fn: string,
  action: string,
  options: CallOptions
): Promise<T> {
  const url = new URL(`${API_BASE}/${fn}`)
  url.searchParams.set("action", action)
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value === undefined || value === null || value === "") continue
    url.searchParams.set(key, String(value))
  }

  const headers: Record<string, string> = {}
  const token = options.auth === false ? null : getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body !== undefined) headers["Content-Type"] = "application/json"

  let res: Response
  try {
    res = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body:
        options.form ??
        (options.body !== undefined ? JSON.stringify(options.body) : undefined),
    })
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Não foi possível contactar o servidor. Verifique a ligação à internet."
    )
  }

  const json: unknown = await res.json().catch(() => null)
  const root = record(json)
  if (!res.ok || root?.success !== true) throw parseApiError(res.status, json)
  return root.data as T
}

let refreshing: Promise<void> | null = null

/**
 * Renova a sessão. O refresh token só pode ser usado uma vez, por isso todos
 * os pedidos em curso partilham a mesma renovação.
 */
function refreshSession(): Promise<void> {
  refreshing ??= (async () => {
    const refreshToken = getRefreshToken()
    try {
      if (!refreshToken) {
        throw new ApiError(401, "UNAUTHORIZED", MESSAGES_BY_CODE.UNAUTHORIZED)
      }
      const next = await send<Session>("iam-auth", "refresh", {
        method: "POST",
        auth: false,
        body: { refreshToken },
      })
      // Um logout durante a renovação não pode ressuscitar a sessão.
      if (getRefreshToken() === refreshToken) setSession(next)
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 401 &&
        getRefreshToken() === refreshToken
      ) {
        clearSession()
      }
      throw err
    }
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

export async function api<T>(
  fn: string,
  action: string,
  options: CallOptions = {}
): Promise<T> {
  const used = getToken()
  try {
    return await send<T>(fn, action, options)
  } catch (err) {
    const expired =
      err instanceof ApiError &&
      err.status === 401 &&
      err.code === "UNAUTHORIZED"
    if (!expired || options.auth === false || !used) throw err
    // Outro pedido pode já ter renovado a sessão entretanto.
    if (getToken() === used) await refreshSession()
    return send<T>(fn, action, options)
  }
}

async function sendBlob(
  fn: string,
  action: string,
  query: Record<string, string | number | boolean | null | undefined> = {}
): Promise<Blob> {
  const url = new URL(`${API_BASE}/${fn}`)
  url.searchParams.set("action", action)
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue
    url.searchParams.set(key, String(value))
  }
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(url, { headers })
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Não foi possível contactar o servidor. Verifique a ligação à internet."
    )
  }
  if (!res.ok) {
    const json: unknown = await res.json().catch(() => null)
    throw parseApiError(res.status, json)
  }
  return res.blob()
}

/** Lê bytes protegidos (fotos, documentos) com o token da sessão e renovação única. */
export async function apiBlob(
  fn: string,
  action: string,
  options: { query?: Record<string, string | number | boolean | null | undefined> } = {}
): Promise<Blob> {
  const used = getToken()
  try {
    return await sendBlob(fn, action, options.query)
  } catch (err) {
    const expired =
      err instanceof ApiError && err.status === 401 && err.code === "UNAUTHORIZED"
    if (!expired || !used) throw err
    if (getToken() === used) await refreshSession()
    return sendBlob(fn, action, options.query)
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A API responde 500 a IDs mal formados: validar antes de enviar. */
export function assertUuid(value: string, label: string): string {
  const id = value.trim()
  if (!UUID.test(id)) {
    throw new ApiError(400, "VALIDATION_ERROR", `${label} inválido.`)
  }
  return id
}
