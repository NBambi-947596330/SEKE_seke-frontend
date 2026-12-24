import {
  persistActiveAccountRole,
  pickActiveAccountRole,
  toAccountRoles,
  type AccountRole,
} from "@/lib/account-role"
import { ApiError, api, toOutcome, type Outcome } from "@/lib/seke-api"
import {
  clearSession,
  getRefreshToken,
  getStoredUser,
  getToken,
  markSessionValidated,
  saveStoredUser,
  setSession,
  type Session,
} from "@/lib/session"
import type { User } from "@/types/api"

/** Guarda o utilizador da API na sessão, conservando o papel em uso se ainda for válido. */
export function storeUser(user: User): void {
  const previous = getStoredUser()
  const sameUser = previous?.id === user.id
  const roles = user.roles ?? (sameUser ? previous?.roles : undefined)

  saveStoredUser({
    id: user.id,
    name: user.full_name,
    email: user.email,
    image: user.profile_photo_url,
    roles,
    profile_type: sameUser ? previous?.profile_type : undefined,
  })

  const active = pickActiveAccountRole(toAccountRoles(roles))
  saveStoredUser({ ...getStoredUser()!, profile_type: active ?? undefined })
}

export function startSession(data: { user: User } & Session): User {
  setSession({ token: data.token, refreshToken: data.refreshToken })
  storeUser(data.user)
  markSessionValidated()
  return data.user
}

export function login(email: string, password: string): Promise<Outcome<User>> {
  return toOutcome(async () =>
    startSession(
      await api<{ user: User } & Session>("iam-auth", "login", {
        method: "POST",
        auth: false,
        body: { email, password },
      })
    )
  )
}

export interface RegisterInput {
  email: string
  password: string
  full_name: string
  phone?: string
}

/**
 * Cria a conta (sempre como `client`) e inicia sessão.
 * Devolve `null` quando o e-mail ou telefone já existe: a API responde 200 sem
 * token para não revelar que contas existem.
 */
export function register(input: RegisterInput): Promise<Outcome<User | null>> {
  return toOutcome(async () => {
    const data = await api<{ user?: User } & Partial<Session>>(
      "iam-auth",
      "register",
      { method: "POST", auth: false, body: input }
    )
    if (!data.token || !data.refreshToken || !data.user) return null
    return startSession({
      user: data.user,
      token: data.token,
      refreshToken: data.refreshToken,
    })
  })
}

/** Termina esta sessão. O estado local é limpo mesmo que a API falhe. */
export async function logout(): Promise<void> {
  const refreshToken = getRefreshToken()
  try {
    if (getToken() || refreshToken) {
      await api("iam-auth", "logout", {
        method: "POST",
        // Sem refreshToken a API terminaria todas as sessões do utilizador.
        body: refreshToken ? { refreshToken } : {},
      })
    }
  } catch {
    /* a sessão local é limpa de qualquer forma */
  } finally {
    clearSession()
  }
}

/** Valida a sessão com `iam-auth/me` e atualiza os dados e papéis guardados. */
export function refreshCurrentUser(): Promise<Outcome<User>> {
  return toOutcome(async () => {
    try {
      const { user } = await api<{ user: User }>("iam-auth", "me")
      if (getToken()) storeUser(user)
      return user
    } finally {
      markSessionValidated()
    }
  })
}

/** Adiciona um papel à conta e confirma-o no servidor. Já o ter não é erro. */
export function addRole(role: AccountRole): Promise<Outcome<null>> {
  return toOutcome(async () => {
    try {
      await api("iam-roles", "add", { method: "POST", body: { role } })
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 409)) throw err
    }
    const { user } = await api<{ user: User }>("iam-auth", "me")
    if (!user.roles?.includes(role)) {
      throw new ApiError(
        500,
        "INTERNAL_ERROR",
        "O servidor não gravou o tipo de conta. Tente novamente."
      )
    }
    storeUser(user)
    persistActiveAccountRole(role)
    return null
  })
}

/* -------------------------------------------------------------------------- */
/* Palavra-passe, e-mail e conta                                               */
/* -------------------------------------------------------------------------- */

export function requestForgotPassword(email: string): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "forgot-password", {
      method: "POST",
      auth: false,
      body: { email },
    })
    return null
  })
}

export function resetPasswordWithOtp(
  email: string,
  otp: string,
  newPassword: string
): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "reset-password-otp", {
      method: "POST",
      auth: false,
      body: { email, otp, newPassword },
    })
    return null
  })
}

export function resetPasswordWithToken(
  token: string,
  newPassword: string
): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "reset-password", {
      method: "POST",
      auth: false,
      body: { token, newPassword },
    })
    return null
  })
}

export function verifyEmail(token: string): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "verify-email", {
      method: "POST",
      auth: false,
      body: { token },
    })
    return null
  })
}

/** Revoga todas as sessões: em caso de sucesso é preciso novo login. */
export function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
    })
    clearSession()
    return null
  })
}

/** Só um administrador consegue reativar a conta. */
export function deactivateAccount(): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "deactivate-account", { method: "POST" })
    clearSession()
    return null
  })
}

/** Irreversível. */
export function deleteAccount(): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "delete-account", { method: "DELETE" })
    clearSession()
    return null
  })
}
