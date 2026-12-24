"use client"

import { useRouter } from "next/navigation"
import { Briefcase, User } from "lucide-react"
import {
  ACCOUNT_ROLE_LABELS,
  persistActiveAccountRole,
  type AccountRole,
} from "@/lib/account-role"
import { useAccountRole } from "@/lib/use-account-role"
import { cn } from "@/lib/utils"

const ICONS = { client: User, professional: Briefcase } as const

/**
 * Troca Cliente / Profissional no cabeçalho.
 * Só aparece em contas com os dois papéis; a ativação do segundo continua nas
 * Configurações.
 */
export function RoleSwitch() {
  const router = useRouter()
  const { role, roles, isLoading } = useAccountRole()

  if (isLoading || !role || roles.length < 2) return null

  const switchTo = (next: AccountRole) => {
    if (next === role) return
    persistActiveAccountRole(next)
    // A página atual pode ser de outro perfil (ex.: Propostas).
    router.push("/")
  }

  return (
    <div
      role="group"
      aria-label="Perfil em uso"
      className="flex shrink-0 items-center rounded-lg border border-border bg-muted/60 p-0.5"
    >
      {(["client", "professional"] as const).map((option) => {
        const Icon = ICONS[option]
        const active = option === role
        const label = ACCOUNT_ROLE_LABELS[option]
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            aria-label={`Usar como ${label}`}
            title={`Usar como ${label}`}
            onClick={() => switchTo(option)}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium transition-colors lg:px-2.5",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden />
            <span className="hidden xl:inline">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
