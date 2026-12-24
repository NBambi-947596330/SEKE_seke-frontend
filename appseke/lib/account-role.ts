import { getStoredUser, updateStoredUser } from "@/lib/session"

/** Papel em uso na interface. Uma conta pode ter os dois. */
export type AccountRole = "client" | "professional"

/** Uma preferência por conta: o navegador pode ser usado por várias. */
function preferredRoleKey(userId: string): string {
  return `seke_active_account_role:${userId}`
}

export const ACCOUNT_ROLE_LABELS: Record<AccountRole, string> = {
  client: "Cliente",
  professional: "Profissional",
}

export function resolveAccountRole(value?: string | null): AccountRole | null {
  return value === "client" || value === "professional" ? value : null
}

export function readStoredProfileType(): string | null {
  return getStoredUser()?.profile_type ?? null
}

function readPreferredRole(): AccountRole | null {
  const userId = getStoredUser()?.id
  if (!userId) return null
  try {
    return resolveAccountRole(window.localStorage.getItem(preferredRoleKey(userId)))
  } catch {
    return null
  }
}

export function toAccountRoles(roles: readonly string[] | undefined): AccountRole[] {
  return (roles ?? [])
    .map((role) => resolveAccountRole(role))
    .filter((role): role is AccountRole => role !== null)
}

/**
 * Escolhe o papel a usar: o da sessão, depois o último escolhido nesta conta.
 * Sem escolha, prefere `professional`: todas as contas nascem como cliente, por
 * isso ter o papel profissional já foi uma decisão do utilizador.
 */
export function pickActiveAccountRole(available: AccountRole[]): AccountRole | null {
  const candidates = [resolveAccountRole(readStoredProfileType()), readPreferredRole()]
  for (const role of candidates) {
    if (role && available.includes(role)) return role
  }
  return available.includes("professional") ? "professional" : (available[0] ?? null)
}

export function persistActiveAccountRole(role: AccountRole): void {
  const userId = getStoredUser()?.id
  if (userId) {
    try {
      window.localStorage.setItem(preferredRoleKey(userId), role)
    } catch {
      /* armazenamento indisponível */
    }
  }
  updateStoredUser({ profile_type: role })
}
