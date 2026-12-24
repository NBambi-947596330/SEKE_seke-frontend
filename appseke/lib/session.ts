/**
 * Sessão no browser: tokens e dados do utilizador em `sessionStorage`.
 * É a única fonte de verdade; os hooks subscrevem `subscribeSession`.
 */

const TOKEN_KEY = "auth_token"
const REFRESH_KEY = "refresh_token"
const USER_KEY = "user_data"

export interface Session {
  token: string
  refreshToken: string
}

export interface StoredUser {
  id: string
  name: string
  email: string
  image?: string | null
  roles?: string[]
  /** Papel em uso nesta sessão (`client` ou `professional`). */
  profile_type?: string
}

const listeners = new Set<() => void>()
/** true depois da primeira validação da sessão com `iam-auth/me`. */
let validated = false

function storage(): Storage | null {
  if (typeof window === "undefined") return null
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

function emit(): void {
  listeners.forEach((listener) => listener())
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getToken(): string | null {
  return storage()?.getItem(TOKEN_KEY)?.trim() || null
}

export function getRefreshToken(): string | null {
  return storage()?.getItem(REFRESH_KEY)?.trim() || null
}

export function setSession(session: Session): void {
  const store = storage()
  if (!store) return
  store.setItem(TOKEN_KEY, session.token)
  store.setItem(REFRESH_KEY, session.refreshToken)
  emit()
}

export function clearSession(): void {
  const store = storage()
  if (!store) return
  store.removeItem(TOKEN_KEY)
  store.removeItem(REFRESH_KEY)
  store.removeItem(USER_KEY)
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("seke-session-cleared"))
  }
  emit()
}

function parseUser(raw: string | null): StoredUser | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as Partial<StoredUser> | null
    if (!data || typeof data.id !== "string" || !data.id.trim()) return null
    return {
      id: data.id,
      name: data.name?.trim() || data.email?.split("@")[0] || "Utilizador",
      email: data.email ?? "",
      image: data.image ?? null,
      roles: Array.isArray(data.roles) ? data.roles : undefined,
      profile_type: data.profile_type,
    }
  } catch {
    return null
  }
}

export function getStoredUser(): StoredUser | null {
  return parseUser(storage()?.getItem(USER_KEY) ?? null)
}

export function saveStoredUser(user: StoredUser): void {
  storage()?.setItem(USER_KEY, JSON.stringify(user))
  emit()
}

export function updateStoredUser(partial: Partial<StoredUser>): void {
  const current = getStoredUser()
  if (!current) return
  saveStoredUser({ ...current, ...partial })
}

export function markSessionValidated(): void {
  if (validated) return
  validated = true
  emit()
}

/* Snapshot em texto: estável entre leituras, como `useSyncExternalStore` exige. */

export const SERVER_SNAPSHOT = "server"

export function getSessionSnapshot(): string {
  const raw = storage()?.getItem(USER_KEY) ?? ""
  return `${getToken() ? 1 : 0}${validated ? 1 : 0}${raw}`
}

export function parseSessionSnapshot(snapshot: string): {
  ready: boolean
  hasToken: boolean
  validated: boolean
  user: StoredUser | null
} {
  if (snapshot === SERVER_SNAPSHOT) {
    return { ready: false, hasToken: false, validated: false, user: null }
  }
  return {
    ready: true,
    hasToken: snapshot[0] === "1",
    validated: snapshot[1] === "1",
    user: parseUser(snapshot.slice(2)),
  }
}
