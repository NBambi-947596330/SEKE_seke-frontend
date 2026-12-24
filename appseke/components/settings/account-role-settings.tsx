"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { SettingsSectionCard } from "@/components/settings/settings-ui"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "@/components/ui/toaster"
import {
  ACCOUNT_ROLE_LABELS,
  persistActiveAccountRole,
  type AccountRole,
} from "@/lib/account-role"
import { addRole } from "@/lib/auth-client"
import { useAccountRole } from "@/lib/use-account-role"

export function AccountRoleSettingsCard() {
  const { role: selected, roles, isLoading } = useAccountRole()
  const [adding, setAdding] = useState(false)

  const handleChange = (value: string) => {
    if (value !== "client" && value !== "professional") return
    if (!roles.includes(value)) return

    persistActiveAccountRole(value)
    toast.success(
      `A passar a usar o perfil de ${ACCOUNT_ROLE_LABELS[value]}.`
    )
  }

  const singleRole = roles.length === 1
  const missingRole: AccountRole | null = singleRole
    ? roles[0] === "client"
      ? "professional"
      : "client"
    : null

  const handleAddRole = async (role: AccountRole) => {
    setAdding(true)
    const result = await addRole(role)
    setAdding(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    toast.success(
      role === "professional"
        ? "Perfil profissional ativado. Complete-o na página de perfil."
        : "Perfil de cliente ativado."
    )
  }

  return (
    <SettingsSectionCard
      title="Perfil em uso"
      description="Escolha como quer usar a plataforma. Os menus, a página inicial e as propostas mudam conforme o perfil seleccionado."
    >
      <div className="space-y-3 py-2">
        {isLoading ? (
          <div className="flex items-center gap-2 px-1 py-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            A carregar os seus perfis…
          </div>
        ) : roles.length === 0 ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">
            Não encontrámos perfis associados a esta conta.
          </p>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="account-role">Utilizar como</Label>
            <Select
              value={selected ?? undefined}
              onValueChange={handleChange}
              disabled={singleRole}
            >
              <SelectTrigger
                id="account-role"
                className="h-11 w-full max-w-sm"
                aria-label="Seleccionar perfil em uso"
              >
                <SelectValue placeholder="Seleccione um perfil" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {ACCOUNT_ROLE_LABELS[role]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {singleRole
                ? "A sua conta só tem este perfil."
                : "Pode alternar entre os perfis da sua conta a qualquer momento."}
            </p>
            {missingRole ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={adding}
                onClick={() => void handleAddRole(missingRole)}
              >
                {adding ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
                Ativar perfil de {ACCOUNT_ROLE_LABELS[missingRole].toLowerCase()}
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </SettingsSectionCard>
  )
}
