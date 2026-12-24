"use client"

import { useCallback, useEffect, useState } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import Link from "next/link"
import { Loader2, MapPin, MessageSquare, X } from "lucide-react"
import { ConfirmDialog } from "@/components/confirm-dialog/confirm-dialog"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { buildMessagesHref } from "@/lib/chat-href"
import { ServiceMediaThumbs } from "@/components/orders/service-media"
import {
  PROPOSAL_STATUS,
  acceptProposal,
  fetchProposals,
  fetchService,
  formatKz,
} from "@/lib/orders-client"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { cn } from "@/lib/utils"
import type { Proposal, Service } from "@/types/api"

export interface ItemPropostasGerirProps {
  serviceId: string
  servico?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** O pedido mudou de estado (proposta aceite ou dados desatualizados). */
  onChanged: () => void
}

/** Painel do cliente com as propostas recebidas num pedido. */
export function ItemPropostasGerir({
  serviceId,
  servico,
  open,
  onOpenChange,
  onChanged,
}: ItemPropostasGerirProps) {
  const toast = useToast()
  const [service, setService] = useState<Service | null>(null)
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState<Proposal | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const close = useCallback(() => onOpenChange(false), [onOpenChange])

  const load = useCallback(async () => {
    const [detail, list] = await Promise.all([
      fetchService(serviceId),
      fetchProposals(serviceId),
    ])
    if (detail.success && list.success) {
      setService(detail.data.service)
      setProposals(list.data)
      setError(null)
    } else {
      setError(
        !detail.success ? detail.error : !list.success ? list.error : null
      )
    }
    setLoading(false)
  }, [serviceId])

  useEffect(() => {
    if (!open) return
    // Carga inicial: o estado só muda depois da resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [open, load])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (!open || accepting) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, accepting, close])

  const handleAccept = async () => {
    if (!accepting) return
    setSubmitting(true)
    const result = await acceptProposal(accepting.id)
    setSubmitting(false)
    setAccepting(null)

    if (result.success) toast.success("Proposta aceite. O serviço está em andamento.")
    else toast.error(result.error)

    if (result.success || result.statusCode === 409) {
      await load()
      onChanged()
    }
  }

  if (!open) return null

  const title = service?.title ?? servico ?? "Pedido"

  return createPortal(
    <div
      className="fixed inset-0 z-100"
      role="dialog"
      aria-modal="true"
      aria-labelledby="propostas-panel-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-pointer bg-black/40"
        aria-label="Fechar painel"
        onClick={close}
      />

      <aside className="absolute top-0 right-0 z-10 flex h-full w-full max-w-md flex-col bg-card shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4">
          <div className="min-w-0">
            <h2 id="propostas-panel-title" className="text-lg font-semibold text-foreground">
              Propostas recebidas
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Profissionais interessados em «{title}».
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            className="cursor-pointer rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Fechar"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-5 animate-spin" aria-hidden />
              A carregar propostas…
            </div>
          ) : error ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
              <Button type="button" variant="outline" onClick={() => void load()}>
                Tentar novamente
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {service ? (
                <div className="rounded-lg border border-border bg-muted/80 p-3 text-sm">
                  <p className="font-medium text-foreground">{service.title}</p>
                  <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">
                    {service.description}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>Orçamento: {formatKz(service.budget)}</span>
                    {service.location ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        {service.location}
                      </span>
                    ) : null}
                  </div>
                  <ServiceMediaThumbs
                    media={service.media}
                    title={service.title}
                    className="mt-3"
                  />
                </div>
              ) : null}

              {proposals.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Ainda não há propostas para este pedido.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {proposals.map((proposal) => {
                    const name = proposal.professional?.full_name ?? "Profissional"
                    const avatarSrc = resolveUserAvatarUrl(
                      proposal.professional?.profile_photo_url
                    )
                    const status = PROPOSAL_STATUS[proposal.status]
                    // A API aceitaria propostas retiradas: só mostrar nas pendentes.
                    const canAccept =
                      service?.status === "open" && proposal.status === "pending"

                    return (
                      <li
                        key={proposal.id}
                        className="rounded-lg border border-border bg-muted/80 p-3"
                      >
                        <div className="flex items-start gap-3">
                          <Image
                            src={avatarSrc}
                            alt=""
                            width={40}
                            height={40}
                            className="size-10 shrink-0 rounded-md object-cover ring-1 ring-border"
                            unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">
                              {name}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {formatKz(proposal.price)}
                              {proposal.estimated_time
                                ? ` · ${proposal.estimated_time}`
                                : ""}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                              status.className
                            )}
                          >
                            {status.label}
                          </span>
                        </div>

                        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                          {proposal.message}
                        </p>

                        <div className="mt-2 flex items-center gap-4 text-xs font-medium text-primary">
                          <Link
                            href={`/categoria-profissional/${proposal.professional_id}`}
                            onClick={close}
                            className="hover:underline"
                          >
                            Ver perfil
                          </Link>
                          <Link
                            href={buildMessagesHref({ id: proposal.professional_id, name })}
                            onClick={close}
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            <MessageSquare className="size-3" aria-hidden />
                            Enviar mensagem
                          </Link>
                        </div>

                        {canAccept ? (
                          <Button
                            type="button"
                            size="sm"
                            className="mt-3 w-full"
                            onClick={() => setAccepting(proposal)}
                          >
                            Aceitar proposta
                          </Button>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={accepting !== null}
        onOpenChange={(next) => {
          if (!next) setAccepting(null)
        }}
        title="Aceitar proposta"
        description={
          accepting
            ? `Aceitar a proposta de ${accepting.professional?.full_name ?? "este profissional"} por ${formatKz(accepting.price)}? As restantes propostas são rejeitadas e o pedido já não pode ser cancelado.`
            : ""
        }
        confirmLabel="Aceitar"
        onConfirm={() => void handleAccept()}
        loading={submitting}
      />
    </div>,
    document.body
  )
}
