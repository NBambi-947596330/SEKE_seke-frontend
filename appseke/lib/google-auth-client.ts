import { startSession } from "@/lib/auth-client"
import { ApiError, api, toOutcome, type Outcome } from "@/lib/seke-api"
import type { Session } from "@/lib/session"
import type { User } from "@/types/api"

/** Caminho autorizado na API (`https://seke-seke.com/auth/google/callback`). */
const CALLBACK_PATH = "/auth/google/callback"
const STATE_KEY = "seke_google_state"
/** O Google foi aberto a partir do registo: falta escolher o tipo de conta. */
const FROM_REGISTER_KEY = "seke_google_from_register"

function redirectUri(): string {
  return `${window.location.origin}${CALLBACK_PATH}`
}

/** Passo 1: obtém o endereço do Google e guarda o `state` para o confirmar no regresso. */
export function startGoogleAuth(
  options: { fromRegister?: boolean } = {}
): Promise<Outcome<string>> {
  return toOutcome(async () => {
    const { url, state } = await api<{ url: string; state: string }>(
      "iam-auth",
      "oauth-google",
      { auth: false, query: { sub: "url", redirect_uri: redirectUri() } }
    )
    window.sessionStorage.setItem(STATE_KEY, state)
    if (options.fromRegister) window.sessionStorage.setItem(FROM_REGISTER_KEY, "1")
    else window.sessionStorage.removeItem(FROM_REGISTER_KEY)
    return url
  })
}

/** Lê e apaga a indicação de que o login começou no registo. */
export function takeGoogleFromRegister(): boolean {
  const value = window.sessionStorage.getItem(FROM_REGISTER_KEY) === "1"
  window.sessionStorage.removeItem(FROM_REGISTER_KEY)
  return value
}

/** Passo 2: troca o `code` por uma sessão. */
export function completeGoogleAuth(
  code: string,
  state: string
): Promise<Outcome<User>> {
  return toOutcome(async () => {
    const expected = window.sessionStorage.getItem(STATE_KEY)
    window.sessionStorage.removeItem(STATE_KEY)
    if (!expected || expected !== state) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Pedido de login com Google inválido. Tente novamente."
      )
    }
    return startSession(
      await api<{ user: User } & Session>("iam-auth", "oauth-google", {
        method: "POST",
        auth: false,
        query: { sub: "callback" },
        body: { code, state, redirect_uri: redirectUri() },
      })
    )
  })
}
