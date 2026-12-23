"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Briefcase, Loader2, MapPin, RefreshCcw } from "lucide-react"
import { ItemPropostaEnviar } from "@/components/itempropostaenviar/itempropostaenviar"
import {
  MediaGallery,
  ServiceMediaBackdrop,
  ServiceMediaStack,
} from "@/components/orders/service-media"
import { Button } from "@/components/ui/button"
import { categoryName } from "@/lib/categories"
import { formatRelativeTimePt } from "@/lib/format-relative-time"
import { fetchHomeServices, formatKz } from "@/lib/orders-client"
import { useAccountRole } from "@/lib/use-account-role"
import { useAuth } from "@/lib/use-auth"
import type { Service } from "@/types/api"

/** Pedidos abertos de clientes, apresentados ao profissional. */
export function OpportunitiesPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const { role, isLoading: roleLoading } = useAccountRole()
  const [services, setServices] = useState<Service[]>([])
  const [proposedIds, setProposedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [proposalFor, setProposalFor] = useState<Service | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (role !== "professional" || !user?.id) return
    let cancelled = false
    void fetchHomeServices({
      role: "professional",
      viewerId: user.id,
      page: 1,
      limit: 20,
    }).then((result) => {
      if (cancelled) return
      if (result.success) {
        setServices(result.data.services)
        setProposedIds(new Set(result.data.proposedServiceIds))
        setError(null)
      } else {
        setError(result.error)
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [role, user?.id, attempt])

  if (authLoading || roleLoading) {
    return (
      <div className="mx-auto flex max-w-3xl items-center justify-center py-24 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
        A carregar…
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <Briefcase className="mx-auto size-8 text-primary" aria-hidden />
        <h1 className="mt-4 text-xl font-semibold text-foreground">Oportunidades para profissionais</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Inicie sessão com a sua conta profissional para ver os pedidos abertos.
        </p>
        <Button asChild className="mt-5">
          <Link href="/auth/login?callbackUrl=/oportunidades">Entrar</Link>
        </Button>
      </div>
    )
  }

  if (role !== "professional") {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <Briefcase className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <h1 className="mt-4 text-xl font-semibold text-foreground">Esta área é para profissionais</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ative o perfil profissional nas configurações para poder enviar propostas.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/configuracoes/preferencias">Ir para configurações</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl pb-12 pt-2">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Oportunidades
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pedidos abertos de clientes. Escolha os que se adaptam ao seu trabalho.
        </p>
      </header>

      {loading ? (
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-36 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-border bg-card px-5 py-10 text-center">
          <p className="text-sm text-muted-foreground" role="alert">{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setLoading(true)
              setError(null)
              setAttempt((value) => value + 1)
            }}
          >
            <RefreshCcw className="size-3.5" aria-hidden />
            Tentar novamente
          </Button>
        </div>
      ) : services.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <Briefcase className="mx-auto size-7 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            Não há pedidos abertos neste momento.
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {services.map((service) => (
            <OpportunityItem
              key={service.id}
              service={service}
              hasProposal={proposedIds.has(service.id)}
              onProposal={() => setProposalFor(service)}
            />
          ))}
        </ul>
      )}

      {proposalFor ? (
        <ItemPropostaEnviar
          serviceId={proposalFor.id}
          servico={proposalFor.title}
          open
          onOpenChange={(open) => {
            if (!open) setProposalFor(null)
          }}
          onSuccess={() => {
            setProposedIds((previous) => new Set(previous).add(proposalFor.id))
            setProposalFor(null)
          }}
        />
      ) : null}
    </div>
  )
}

function OpportunityItem({
  service,
  hasProposal,
  onProposal,
}: {
  service: Service
  hasProposal: boolean
  onProposal: () => void
}) {
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)
  const media = service.media ?? []
  const meta = [
    categoryName(service.category),
    formatKz(service.budget),
    service.location,
  ].filter(Boolean)

  return (
    <li className="relative overflow-hidden p-4 sm:p-5">
      <ServiceMediaBackdrop media={media} />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-base font-semibold leading-snug text-foreground">
              {service.title}
            </h2>
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatRelativeTimePt(service.created_at)}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {meta.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </p>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {service.description}
          </p>
        </div>

        <ServiceMediaStack
          media={media}
          category={service.category}
          onOpen={setGalleryIndex}
        />
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden />
          {service.client?.full_name?.trim() || "Cliente"}
        </span>
        {hasProposal ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
            Proposta enviada
          </span>
        ) : (
          <Button type="button" size="sm" onClick={onProposal}>
            Enviar proposta
            <ArrowRight className="size-3.5" aria-hidden />
          </Button>
        )}
      </div>

      {galleryIndex !== null ? (
        <MediaGallery
          media={media}
          initialIndex={galleryIndex}
          title={service.title}
          onClose={() => setGalleryIndex(null)}
        />
      ) : null}
    </li>
  )
}
