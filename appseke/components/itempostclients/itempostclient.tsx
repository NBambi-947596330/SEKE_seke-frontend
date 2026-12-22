"use client"

import Image from "next/image"
import { MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SERVICE_STATUS } from "@/lib/orders-client"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { cn } from "@/lib/utils"
import type { ServiceStatus } from "@/types/api"

export interface SolicitacaoClienteProps {
  /** Ausente nos pedidos do próprio cliente. */
  nome?: string
  avatar?: string | null
  tempoSolicitacao: string
  servico: string
  categoria: string | null
  descricao: string
  localizacao: string | null
  orcamento: string
  totalPropostas?: number
  status: ServiceStatus
}

interface SolicitacaoClienteActions {
  /** Já respondeu a este pedido. */
  hasMyProposal?: boolean
  onSendProposal?: () => void
  onViewProposals?: () => void
}

/** Cartão de um pedido de serviço. */
export default function SolicitacaoCliente({
  nome,
  avatar,
  tempoSolicitacao,
  servico,
  categoria,
  descricao,
  localizacao,
  orcamento,
  totalPropostas,
  status,
  hasMyProposal = false,
  onSendProposal,
  onViewProposals,
}: SolicitacaoClienteProps & SolicitacaoClienteActions) {
  const avatarSrc = resolveUserAvatarUrl(avatar)
  const statusMeta = SERVICE_STATUS[status]

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs text-muted-foreground">
        <span>{tempoSolicitacao}</span>
        <span className={cn("rounded-full border px-2 py-0.5 font-medium", statusMeta.className)}>
          {statusMeta.label}
        </span>
      </div>

      <div className="p-4">
        {nome ? (
          <div className="mb-3 flex items-center gap-3">
            <Image
              src={avatarSrc}
              alt=""
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-full bg-secondary object-cover"
              unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
            />
            <p className="text-xs font-medium text-foreground">{nome}</p>
          </div>
        ) : null}

        <div className="mb-4">
          <h4 className="text-sm font-medium text-foreground">{servico}</h4>
          <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{descricao}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{orcamento}</span>
            {categoria ? <span>{categoria}</span> : null}
            {localizacao ? (
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} aria-hidden />
                {localizacao}
              </span>
            ) : null}
          </p>
        </div>

        {onViewProposals ? (
          <Button type="button" className="w-full" onClick={onViewProposals}>
            {totalPropostas ? `Ver propostas (${totalPropostas})` : "Ver propostas"}
          </Button>
        ) : hasMyProposal ? (
          <p className="w-full rounded-lg bg-emerald-600 py-2 text-center text-sm font-medium text-white">
            Proposta enviada
          </p>
        ) : onSendProposal ? (
          <Button type="button" className="w-full" onClick={onSendProposal}>
            Enviar proposta
          </Button>
        ) : null}
      </div>
    </div>
  )
}
