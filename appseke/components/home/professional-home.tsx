"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Briefcase, Loader2, RefreshCcw } from "lucide-react"
import { HomeBecomeClientCard } from "@/components/home/home-become-client-card"
import { HomeProfessionalAvailability } from "@/components/home/home-professional-availability"
import { ItemPostCriar } from "@/components/itempostcriar/itempostcriar"
import { useMyOrders } from "@/components/profile/profile-marketplace-section"
import { Button } from "@/components/ui/button"
import { formatRelativeTimePt } from "@/lib/format-relative-time"
import { PROPOSAL_STATUS, fetchHomeServices, formatKz } from "@/lib/orders-client"
import { cn } from "@/lib/utils"

/** Início do profissional: oportunidades, disponibilidade e propostas recentes. */
export function ProfessionalHome({
  userId,
  userName,
  canBecomeClient,
}: {
  userId: string | null
  userName: string
  canBecomeClient: boolean
}) {
  const { proposals, loading, error, reload } = useMyOrders("professional", userId)
  const [openCount, setOpenCount] = useState<number | null>(null)
  const [openError, setOpenError] = useState<string | null>(null)
  const [oppsAttempt, setOppsAttempt] = useState(0)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    void fetchHomeServices({
      role: "professional",
      viewerId: userId,
      page: 1,
      limit: 1,
    }).then((result) => {
      if (cancelled) return
      if (result.success) {
        setOpenCount(result.data.total)
        setOpenError(null)
      } else {
        setOpenError(result.error)
      }
    })
    return () => {
      cancelled = true
    }
  }, [userId, oppsAttempt])

  const firstName = userName.trim().split(/\s+/)[0] || "bem-vindo"
  const recent = proposals.slice(0, 3)

  return (
    <div className="mx-auto w-full max-w-4xl pb-12 pt-2">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Área profissional
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Olá, {firstName}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Encontre oportunidades, envie propostas e acompanhe o seu trabalho.
        </p>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <section className="flex flex-col rounded-2xl border border-primary/35 bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Briefcase className="size-4" aria-hidden />
            Oportunidades
          </div>
          {openError ? (
            <div className="mt-4 flex-1">
              <p className="text-sm text-muted-foreground">{openError}</p>
              <button
                type="button"
                onClick={() => setOppsAttempt((value) => value + 1)}
                className="mt-2 inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                <RefreshCcw className="size-3.5" aria-hidden />
                Tentar novamente
              </button>
            </div>
          ) : (
            <>
              <p className="mt-3 text-3xl font-semibold leading-none text-foreground tabular-nums">
                {openCount === null ? "…" : openCount}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {openCount === 1 ? "pedido aberto de clientes" : "pedidos abertos de clientes"}
              </p>
            </>
          )}
          <Button asChild className="mt-5 h-11 w-full">
            <Link href="/oportunidades">
              Ver oportunidades
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </section>

        <HomeProfessionalAvailability />
      </div>

      <section className="mt-9" aria-labelledby="as-minhas-propostas">
        <div className="flex items-center justify-between gap-3">
          <h2 id="as-minhas-propostas" className="text-lg font-semibold text-foreground">
            As minhas propostas
          </h2>
          {proposals.length > 0 ? (
            <Link
              href="/propostas"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Ver todas
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          ) : null}
        </div>

        {loading ? (
          <div className="mt-4 flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            A carregar as suas propostas…
          </div>
        ) : error ? (
          <div className="mt-4 rounded-xl border border-border bg-card px-5 py-7 text-center">
            <p className="text-sm text-muted-foreground" role="alert">
              {error}
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void reload()}>
              <RefreshCcw className="size-3.5" aria-hidden />
              Tentar novamente
            </Button>
          </div>
        ) : recent.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
            Ainda não enviou propostas. Veja os pedidos abertos e responda ao que
            melhor se adapta ao seu trabalho.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
            {recent.map((proposal) => {
              const status = PROPOSAL_STATUS[proposal.status]
              const client = proposal.service?.client
              return (
                <li key={proposal.id}>
                  <Link
                    href="/propostas"
                    className="flex items-center justify-between gap-4 p-4 text-foreground no-underline transition-colors hover:bg-accent/60 hover:no-underline"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-base font-medium leading-snug">
                        {proposal.service?.title ?? "Pedido"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[client?.full_name, formatKz(proposal.price), formatRelativeTimePt(proposal.created_at)]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                          status.className
                        )}
                      >
                        {status.label}
                      </span>
                      <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="mt-9" aria-labelledby="partilhar-trabalho">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="partilhar-trabalho" className="text-lg font-semibold text-foreground">
            Partilhar trabalho
          </h2>
          <Link href="/?filtro=profissionais" className="text-sm font-medium text-primary hover:underline">
            Ver publicações
          </Link>
        </div>
        <ItemPostCriar />
      </section>

      {canBecomeClient ? (
        <div className="mt-8">
          <HomeBecomeClientCard onActivated={() => reload()} />
        </div>
      ) : null}
    </div>
  )
}
