"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ConfirmDialog } from "@/components/confirm-dialog/confirm-dialog"
import { SettingsRow, SettingsSectionCard } from "@/components/settings/settings-ui"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toaster"
import { deactivateAccount, deleteAccount } from "@/lib/auth-client"

const DELETE_WORD = "ELIMINAR"

export function AccountDangerZone() {
  const router = useRouter()
  const [action, setAction] = useState<"deactivate" | "delete" | null>(null)
  const [confirmation, setConfirmation] = useState("")
  const [loading, setLoading] = useState(false)
  const isDelete = action === "delete"

  const close = () => {
    setAction(null)
    setConfirmation("")
  }

  const handleConfirm = async () => {
    setLoading(true)
    const result = isDelete ? await deleteAccount() : await deactivateAccount()
    setLoading(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    toast.success(isDelete ? "Conta eliminada." : "Conta desativada.")
    router.replace("/")
  }

  return (
    <SettingsSectionCard title="Conta">
      <div className="flex flex-col gap-2 py-2">
        <SettingsRow
          label="Desativar conta"
          hint="Só um administrador a pode reativar."
          onClick={() => setAction("deactivate")}
        />
        <SettingsRow
          label="Eliminar conta"
          hint="Os dados pessoais são apagados. Não pode ser anulado."
          onClick={() => setAction("delete")}
        />
      </div>

      <ConfirmDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open) close()
        }}
        title={isDelete ? "Eliminar conta" : "Desativar conta"}
        description={
          isDelete
            ? "Os seus dados pessoais são apagados de forma permanente. Esta ação é irreversível."
            : "Deixa de conseguir entrar e não a consegue reativar sozinho: só um administrador o pode fazer."
        }
        confirmLabel={isDelete ? "Eliminar" : "Desativar"}
        onConfirm={() => void handleConfirm()}
        loading={loading}
        destructive
        confirmDisabled={isDelete && confirmation.trim() !== DELETE_WORD}
      >
        {isDelete ? (
          <div className="space-y-1.5">
            <Label htmlFor="delete-confirmation" className="text-xs">
              Escreva {DELETE_WORD} para confirmar
            </Label>
            <Input
              id="delete-confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              disabled={loading}
            />
          </div>
        ) : null}
      </ConfirmDialog>
    </SettingsSectionCard>
  )
}
