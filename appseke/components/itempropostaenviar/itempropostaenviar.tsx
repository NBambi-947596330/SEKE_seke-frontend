"use client"

import { useState } from "react"
import { Loader2, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toaster"
import { submitProposal } from "@/lib/orders-client"

export interface ItemPropostaEnviarProps {
  serviceId: string
  servico?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Também chamado quando a proposta já existia. */
  onSuccess: () => void
}

export function ItemPropostaEnviar({
  serviceId,
  servico,
  open,
  onOpenChange,
  onSuccess,
}: ItemPropostaEnviarProps) {
  const toast = useToast()
  const [price, setPrice] = useState("")
  const [estimatedTime, setEstimatedTime] = useState("")
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const priceNum = Number(price.replace(/\s/g, "").replace(",", "."))
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      toast.error("Informe um preço válido.")
      return
    }
    if (!message.trim()) {
      toast.error("Escreva uma mensagem para o cliente.")
      return
    }

    setSubmitting(true)
    const result = await submitProposal({
      service_id: serviceId,
      price: priceNum,
      message: message.trim(),
      estimated_time: estimatedTime.trim() || undefined,
    })
    setSubmitting(false)

    if (result.success) {
      toast.success("Proposta enviada com sucesso.")
      onSuccess()
      return
    }
    toast.error(result.error)
    if (result.statusCode === 409) onSuccess()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
          <DialogHeader className="gap-1">
            <DialogTitle className="text-base">Enviar proposta</DialogTitle>
            <DialogDescription className="text-xs">
              {servico
                ? `Apresente a sua proposta para «${servico}».`
                : "Apresente a sua proposta para este pedido."}{" "}
              Só pode enviar uma por pedido e não a pode editar depois.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="proposal-price" className="text-xs">
              Preço (Kz)
            </Label>
            <Input
              id="proposal-price"
              inputMode="decimal"
              placeholder="Ex.: 15000"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proposal-time" className="text-xs">
              Tempo estimado (opcional)
            </Label>
            <Input
              id="proposal-time"
              placeholder="Ex.: 2 horas"
              maxLength={100}
              value={estimatedTime}
              onChange={(event) => setEstimatedTime(event.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proposal-message" className="text-xs">
              Mensagem
            </Label>
            <Textarea
              id="proposal-message"
              placeholder="Explique como pode ajudar"
              rows={3}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              disabled={submitting}
            />
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Send className="size-3.5" aria-hidden />
              )}
              {submitting ? "A enviar…" : "Enviar proposta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
