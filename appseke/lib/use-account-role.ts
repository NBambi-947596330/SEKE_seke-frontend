"use client"

import { useMemo } from "react"
import {
  resolveAccountRole,
  toAccountRoles,
  type AccountRole,
} from "@/lib/account-role"
import { useSessionState } from "@/lib/use-auth"

export type { AccountRole }

/** Papel em uso e papéis da conta, tal como validados por `iam-auth/me`. */
export function useAccountRole(): {
  role: AccountRole | null
  roles: AccountRole[]
  isLoading: boolean
} {
  const { ready, hasToken, validated, user } = useSessionState()
  const roles = useMemo(() => toAccountRoles(user?.roles), [user])
  const role = hasToken ? resolveAccountRole(user?.profile_type) : null

  return {
    role,
    roles: hasToken ? roles : [],
    isLoading: !ready || (hasToken && !role && !validated),
  }
}
