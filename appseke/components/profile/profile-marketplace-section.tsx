"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  CheckCircle2,
  Clock,
  FileSearch,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  Wrench,
} from "lucide-react"
import { ConfirmDialog } from "@/components/confirm-dialog/confirm-dialog"
import { ItemPropostasGerir } from "@/components/itempropostasgerir/itempropostasgerir"
import { ServiceActions } from "@/components/orders/service-actions"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { categoryName } from "@/lib/categories"
import { buildMessagesHref } from "@/lib/chat-href"
import { formatRelativeTimePt } from "@/lib/format-relative-time"
import {
  PROPOSAL_STATUS,
  SERVICE_STATUS,
  fetchMyProposals,
  fetchMyServices,
  formatKz,
  withdrawProposal,
} from "@/lib/orders-client"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { cn } from "@/lib/utils"
import type { AccountRole } from "@/lib/account-role"
import type { Proposal, Service } from "@/types/api"

export interface OrderMetric {
  label: string
  value: number
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
}

/** Pedidos (cliente) ou propostas (profissional), com métricas calculadas aqui. */
export function useMyOrders(role: AccountRole, userId: string | null) {
  const [services, setServices] = useState<Service[]>([])
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (role === "professional") {
      const result = await fetchMyProposals()
      if (result.success) setProposals(result.data)
      setError(result.success ? null : result.error)
    } else {
      const result = await fetchMyServices()
      if (result.success) setServices(result.data)
      setError(result.success ? null : result.error)
    }
    setLoading(false)
  }, [role])

  useEffect(() => {
    if (!userId) return
    // Carga inicial: o estado só muda depois da resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [userId, load])

  const metrics = useMemo((): OrderMetric[] => {
    if (role === "professional") {
      const count = (status: Proposal["status"]) =>
        proposals.filter((item) => item.status === status).length
      return [
        { label: "Enviadas", value: proposals.length, icon: Send },
        { label: "Pendentes", value: count("pending"), icon: Clock },
        { label: "Aceites", value: count("accepted"), icon: CheckCircle2 },
        {
          label: "Em andamento",
          value: proposals.filter(
            (item) =>
              item.status === "accepted" && item.service?.status === "in_progress"
          ).length,
          icon: Wrench,
        },
      ]
    }
    const count = (status: Service["status"]) =>
      services.filter((item) => item.status === status).length
    return [
      { label: "Total", value: services.length, icon: FileSearch },
      { label: "Abertos", value: count("open"), icon: Clock },
      { label: "Em andamento", value: count("in_progress"), icon: Wrench },
      { label: "Concluídos", value: count("completed"), icon: CheckCircle2 },
    ]
  }, [role, services, proposals])

  return { services, proposals, metrics, loading, error, reload: load }
}

function StatusBadge({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-medium",
        className
      )}
    >
      {label}
    </span>
  )
}

function ServiceCard({
  service,
  onViewProposals,
  onChanged,
}: {
  service: Service
  onViewProposals: () => void
  onChanged: () => void
}) {
  const count = service.proposals_count ?? 0
  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold leading-snug">{service.title}</p>
        <StatusBadge {...SERVICE_STATUS[service.status]} />
      </div>
      <p className="text-xs text-muted-foreground">
        {[
          categoryName(service.category),
          formatKz(service.budget),
          service.location,
          formatRelativeTimePt(service.created_at),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="line-clamp-2 text-sm text-muted-foreground">{service.description}</p>
      {count > 0 || service.status === "open" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={onViewProposals}
        >
          Ver propostas ({count})
        </Button>
      ) : null}
      <ServiceActions
        serviceId={service.id}
        status={service.status}
        isOwner
        onChanged={onChanged}
      />
    </li>
  )
}

function ProposalCard({
  proposal,
  onWithdraw,
  onChanged,
}: {
  proposal: Proposal
  onWithdraw: () => void
  onChanged: () => void
}) {
  const service = proposal.service
  const client = service?.client
  const avatarSrc = resolveUserAvatarUrl(client?.profile_photo_url)
  const canWithdraw = proposal.status === "pending" && service?.status === "open"

  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <Image
          src={avatarSrc}
          alt=""
          width={40}
          height={40}
          className="size-10 shrink-0 rounded-full bg-muted object-cover"
          unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">
            {service?.title ?? "Pedido indisponível"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {client ? `Cliente: ${client.full_name}` : null}
          </p>
        </div>
        <StatusBadge {...PROPOSAL_STATUS[proposal.status]} />
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg border border-border bg-muted/60 px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Valor proposto
          </dt>
          <dd className="font-semibold">{formatKz(proposal.price)}</dd>
        </div>
        <div className="rounded-lg border border-border bg-muted/60 px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Tempo estimado
          </dt>
          <dd className="font-semibold">{proposal.estimated_time || "—"}</dd>
        </div>
      </dl>

      <p className="line-clamp-3 text-sm text-muted-foreground">{proposal.message}</p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Orçamento: {formatKz(service?.budget)}
          {proposal.status === "accepted" && service?.status
            ? ` · Serviço ${SERVICE_STATUS[service.status].label.toLowerCase()}`
            : ""}
        </span>
        <span>Enviada {formatRelativeTimePt(proposal.created_at)}</span>
      </div>

      {proposal.status === "accepted" && client ? (
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link href={buildMessagesHref({ id: client.id, name: client.full_name })}>
            <MessageSquare className="size-3.5" aria-hidden />
            Enviar mensagem ao cliente
          </Link>
        </Button>
      ) : null}
      {canWithdraw ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full text-destructive hover:text-destructive"
          onClick={onWithdraw}
        >
          Retirar proposta
        </Button>
      ) : null}
      {proposal.status === "accepted" && service?.status ? (
        <ServiceActions
          serviceId={proposal.service_id}
          status={service.status}
          isOwner={false}
          onChanged={onChanged}
        />
      ) : null}
    </li>
  )
}

export function MyOrdersPanel({
  role,
  userId,
}: {
  role: AccountRole
  userId: string | null
}) {
  const toast = useToast()
  const { services, proposals, metrics, loading, error, reload } = useMyOrders(
    role,
    userId
  )
  const [managing, setManaging] = useState<Service | null>(null)
  const [withdrawing, setWithdrawing] = useState<Proposal | null>(null)
  const [submitting, setSubmitting] = useState(false)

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-5 animate-spin" aria-hidden />
        A carregar…
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-8 text-center">
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
          <RefreshCw className="size-3.5" aria-hidden />
          Tentar novamente
        </Button>
      </div>
    )
  }

  const isProfessional = role === "professional"
  const isEmpty = isProfessional ? proposals.length === 0 : services.length === 0

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-lg border border-border bg-card p-3 sm:p-5">
            <p className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Icon className="size-4 text-primary" aria-hidden />
              {label}
            </p>
            <p className="text-2xl font-semibold tabular-nums leading-tight">{value}</p>
          </div>
        ))}
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-muted/50 py-14 text-center text-muted-foreground">
          <Send size={40} strokeWidth={1} className="mb-3 opacity-25" aria-hidden />
          <p className="max-w-sm text-sm">
            {isProfessional
              ? "Ainda não enviou propostas."
              : "Ainda não solicitou nenhum serviço."}
          </p>
          <Link
            href={isProfessional ? "/?filtro=solicitacoes" : "/"}
            className="mt-4 text-sm font-medium text-primary hover:underline"
          >
            {isProfessional ? "Ver pedidos abertos" : "Publicar um pedido"}
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {isProfessional
            ? proposals.map((proposal) => (
                <ProposalCard
                  key={proposal.id}
                  proposal={proposal}
                  onWithdraw={() => setWithdrawing(proposal)}
                  onChanged={() => void reload()}
                />
              ))
            : services.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onViewProposals={() => setManaging(service)}
                  onChanged={() => void reload()}
                />
              ))}
        </ul>
      )}

      {managing ? (
        <ItemPropostasGerir
          serviceId={managing.id}
          servico={managing.title}
          open
          onOpenChange={(open) => {
            if (!open) setManaging(null)
          }}
          onChanged={() => void reload()}
        />
      ) : null}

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
