"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, MessageSquare, Plus, RefreshCcw } from "lucide-react"
import { ConfirmDialog } from "@/components/confirm-dialog/confirm-dialog"
import { ServiceActions } from "@/components/orders/service-actions"
import { useMyOrders } from "@/components/profile/profile-marketplace-section"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { buildMessagesHref } from "@/lib/chat-href"
import { formatRelativeTimePt } from "@/lib/format-relative-time"
import { PROPOSAL_STATUS, formatKz, withdrawProposal } from "@/lib/orders-client"
import { cn } from "@/lib/utils"
import type { Proposal } from "@/types/api"

type Filter = "ativas" | "concluidas" | "recusadas" | "todas"

function isAtiva(proposal: Proposal): boolean {
  return (
    (proposal.status === "pending" && proposal.service?.status === "open") ||
    (proposal.status === "accepted" && proposal.service?.status === "in_progress")
  )
}

/** Página de propostas do profissional: lista simples, estado claro e ação principal por proposta. */
export function ProfessionalProposals({ userId }: { userId: string }) {
  const toast = useToast()
  const { proposals, loading, error, reload } = useMyOrders("professional", userId)
  const [filter, setFilter] = useState<Filter>("ativas")
  const [withdrawing, setWithdrawing] = useState<Proposal | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const counts = useMemo(() => {
    const ativas = proposals.filter(isAtiva).length
    const concluidas = proposals.filter(
      (proposal) =>
        proposal.status === "accepted" && proposal.service?.status === "completed"
    ).length
    const recusadas = proposals.filter((proposal) => proposal.status === "rejected").length
    return { ativas, concluidas, recusadas, todas: proposals.length }
  }, [proposals])

  const visible = useMemo(() => {
    if (filter === "todas") return proposals
    if (filter === "concluidas") {
      return proposals.filter(
        (proposal) =>
          proposal.status === "accepted" && proposal.service?.status === "completed"
      )
    }
    if (filter === "recusadas") {
      return proposals.filter((proposal) => proposal.status === "rejected")
    }
    return proposals.filter(isAtiva)
  }, [filter, proposals])

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "ativas", label: "Ativas", count: counts.ativas },
    { id: "concluidas", label: "Concluídas", count: counts.concluidas },
    { id: "recusadas", label: "Recusadas", count: counts.recusadas },
    { id: "todas", label: "Todas", count: counts.todas },
  ]

  const handleWithdraw = async () => {
    if (!withdrawing) return
    setSubmitting(true)
    const result = await withdrawProposal(withdrawing.id)
    setSubmitting(false)
    setWithdrawing(null)
    if (result.success) toast.success("Proposta retirada.")
    else toast.error(result.error)
    await reload()
  }

  return (
    <div className="mx-auto w-full max-w-4xl pb-10 pt-2">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            As minhas propostas
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acompanhe o estado das propostas que enviou.
          </p>
        </div>
        <Button asChild className="h-10 self-start sm:self-auto">
          <Link href="/oportunidades">
            Ver oportunidades
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </header>

      <div className="mt-7 flex gap-6 overflow-x-auto border-b border-border" role="tablist" aria-label="Filtrar propostas">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={cn(
              "-mb-px shrink-0 cursor-pointer border-b-2 px-0.5 pb-3 text-sm font-medium transition-colors",
              filter === tab.id
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}{" "}
            <span className="tabular-nums opacity-70">({tab.count})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 space-y-3">
          {[0, 1].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-border bg-card px-5 py-10 text-center">
          <p className="text-sm text-muted-foreground" role="alert">
            {error}
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void reload()}>
            <RefreshCcw className="size-3.5" aria-hidden />
            Tentar novamente
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-border px-5 py-12 text-center">
          <Plus className="size-7 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            {filter === "ativas"
              ? "Não tem propostas ativas."
              : filter === "concluidas"
                ? "Ainda não tem propostas concluídas."
                : filter === "recusadas"
                  ? "Não tem propostas recusadas."
                  : "Ainda não enviou propostas."}
          </p>
          {filter !== "todas" && counts.todas > visible.length ? (
            <button
              type="button"
              onClick={() => setFilter("todas")}
              className="mt-2 cursor-pointer text-sm font-medium text-primary hover:underline"
            >
              Ver todas as propostas
            </button>
          ) : (
            <Button asChild size="sm" className="mt-4">
              <Link href="/oportunidades">
                Encontrar oportunidades
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
          {visible.map((proposal) => {
            const status = PROPOSAL_STATUS[proposal.status]
            const service = proposal.service
            const client = service?.client
            const canWithdraw = proposal.status === "pending" && service?.status === "open"
            return (
              <li key={proposal.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-medium leading-snug text-foreground">
                      {service?.title ?? "Pedido indisponível"}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[client?.full_name, formatKz(proposal.price), proposal.estimated_time]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                      status.className
                    )}
                  >
                    {status.label}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {proposal.message}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Enviada {formatRelativeTimePt(proposal.created_at)}
                  {proposal.status === "accepted" && service?.status
                    ? ` · Serviço ${service.status === "completed" ? "concluído" : service.status === "in_progress" ? "em andamento" : "cancelado"}`
                    : ""}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {proposal.status === "accepted" && client ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={buildMessagesHref({ id: client.id, name: client.full_name })}>
                        <MessageSquare className="size-3.5" aria-hidden />
                        Mensagem ao cliente
                      </Link>
                    </Button>
                  ) : null}
                  {canWithdraw ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setWithdrawing(proposal)}
                    >
                      Retirar proposta
                    </Button>
                  ) : null}
                  {proposal.status === "accepted" && service?.status ? (
                    <ServiceActions
                      inline
                      serviceId={proposal.service_id}
                      status={service.status}
                      isOwner={false}
                      onChanged={() => void reload()}
                    />
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDialog
        open={withdrawing !== null}
        onOpenChange={(open) => {
          if (!open) setWithdrawing(null)
        }}
        title="Retirar proposta"
        description="Não poderá enviar outra proposta para o mesmo pedido."
        confirmLabel="Retirar"
        onConfirm={() => void handleWithdraw()}
        loading={submitting}
        destructive
      />
    </div>
  )
}
