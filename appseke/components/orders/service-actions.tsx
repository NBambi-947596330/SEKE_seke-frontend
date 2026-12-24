"use client"

import { useState } from "react"
import { ConfirmDialog } from "@/components/confirm-dialog/confirm-dialog"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { cancelService, completeService } from "@/lib/orders-client"
import type { ServiceStatus } from "@/types/api"

const COPY = {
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
}

export interface ServiceActionsProps {
  serviceId: string
  status: ServiceStatus
  /** Só o dono do pedido o pode cancelar. */
  isOwner: boolean
  onChanged: () => void
  /** Botões compactos para listas, em vez de ocuparem a largura toda. */
  inline?: boolean
}

/**
 * Ação permitida pelo estado do pedido, com confirmação.
 * Não há botão de disputa: a API abre-a, mas ninguém a consegue resolver.
 */
export function ServiceActions({
  serviceId,
  status,
  isOwner,
  onChanged,
  inline = false,
}: ServiceActionsProps) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const action =
    status === "in_progress"
      ? "complete"
      : status === "open" && isOwner
        ? "cancel"
        : null
  if (!action) return null

  const copy = COPY[action]

  const handleConfirm = async () => {
    setLoading(true)
    const result =
      action === "cancel"
        ? await cancelService(serviceId)
        : await completeService(serviceId)
    setLoading(false)

    if (result.success) toast.success(copy.success)
    else toast.error(result.error)
    // 409: o estado mudou entretanto, a lista está desatualizada.
    if (result.success || result.statusCode === 409) {
      setOpen(false)
      onChanged()
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={action === "cancel" ? (inline ? "ghost" : "outline") : "default"}
        className={
          inline
            ? action === "cancel"
              ? "text-destructive hover:text-destructive"
              : undefined
            : action === "cancel"
            ? "w-full text-destructive hover:text-destructive"
            : "w-full"
        }
        onClick={() => setOpen(true)}
      >
        {copy.title}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={copy.title}
        description={copy.description}
        confirmLabel={copy.confirm}
        onConfirm={() => void handleConfirm()}
        loading={loading}
        destructive={action === "cancel"}
      />
    </>
  )
}
