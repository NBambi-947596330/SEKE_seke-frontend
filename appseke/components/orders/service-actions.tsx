"use client"

import { useState } from "react"
import { ConfirmDialog } from "@/components/confirm-dialog/confirm-dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toaster"
import { cancelService, completeService, openDispute } from "@/lib/orders-client"
import type { ServiceStatus } from "@/types/api"

type Action = "cancel" | "complete" | "dispute"

const MIN_REASON = 10

const COPY: Record<
  Action,
  { title: string; description: string; confirm: string; success: string }
> = {
  cancel: {
    title: "Cancelar pedido",
    description: "O pedido deixa de receber propostas. Não é possível reabri-lo.",
    confirm: "Cancelar pedido",
    success: "Pedido cancelado.",
  },
  complete: {
    title: "Concluir serviço",
    description:
      "Confirme que o serviço foi realizado. A outra parte não precisa de confirmar e a ação não pode ser anulada.",
    confirm: "Concluir",
    success: "Serviço concluído.",
  },
  dispute: {
    title: "Abrir disputa",
    description:
      "O serviço fica bloqueado para revisão e não pode ser retomado na aplicação. Descreva o problema.",
    confirm: "Abrir disputa",
    success: "Disputa aberta.",
  },
}

export interface ServiceActionsProps {
  serviceId: string
  status: ServiceStatus
  /** Só o dono do pedido o pode cancelar. */
  isOwner: boolean
  onChanged: () => void
}

/** Ações permitidas pelo estado do pedido, com confirmação. */
export function ServiceActions({
  serviceId,
  status,
  isOwner,
  onChanged,
}: ServiceActionsProps) {
  const toast = useToast()
  const [action, setAction] = useState<Action | null>(null)
  const [reason, setReason] = useState("")
  const [loading, setLoading] = useState(false)

  const canCancel = isOwner && status === "open"
  const inProgress = status === "in_progress"
  if (!canCancel && !inProgress) return null

  const handleConfirm = async () => {
    if (!action) return
    setLoading(true)
    const result =
      action === "cancel"
        ? await cancelService(serviceId)
        : action === "complete"
          ? await completeService(serviceId)
          : await openDispute(serviceId, reason.trim())
    setLoading(false)

    if (result.success) {
      toast.success(COPY[action].success)
      setAction(null)
      setReason("")
      onChanged()
      return
    }
    toast.error(result.error)
    // 409: o estado mudou entretanto, a lista está desatualizada.
    if (result.statusCode === 409) {
      setAction(null)
      onChanged()
    }
  }

  const copy = action ? COPY[action] : null

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {inProgress ? (
          <>
            <Button type="button" size="sm" className="flex-1" onClick={() => setAction("complete")}>
              Concluir serviço
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="flex-1 text-destructive hover:text-destructive"
              onClick={() => setAction("dispute")}
            >
              Abrir disputa
            </Button>
          </>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="flex-1 text-destructive hover:text-destructive"
            onClick={() => setAction("cancel")}
          >
            Cancelar pedido
          </Button>
        )}
      </div>

      {copy ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setAction(null)
          }}
          title={copy.title}
          description={copy.description}
          confirmLabel={copy.confirm}
          onConfirm={() => void handleConfirm()}
          loading={loading}
          destructive={action !== "complete"}
          confirmDisabled={action === "dispute" && reason.trim().length < MIN_REASON}
        >
          {action === "dispute" ? (
            <div className="space-y-1">
              <Textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={4}
                disabled={loading}
                aria-label="Motivo da disputa"
                placeholder="O que aconteceu?"
              />
              <p className="text-xs text-muted-foreground">
                Mínimo {MIN_REASON} caracteres.
              </p>
            </div>
          ) : null}
        </ConfirmDialog>
      ) : null}
    </>
  )
}
