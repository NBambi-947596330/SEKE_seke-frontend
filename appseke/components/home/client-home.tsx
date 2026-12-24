"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, ClipboardList, Loader2, Plus, RefreshCcw, Search } from "lucide-react"
import { ItemPropostasGerir } from "@/components/itempropostasgerir/itempropostasgerir"
import { ItemSolicitacaoCriar } from "@/components/itemsolicitacaocriar/itemsolicitacaocriar"
import { ServiceMediaThumbs } from "@/components/orders/service-media"
import { Button } from "@/components/ui/button"
import { categoryName } from "@/lib/categories"
import { formatRelativeTimePt } from "@/lib/format-relative-time"
import { SERVICE_STATUS, fetchHomeServices, formatKz } from "@/lib/orders-client"
import { cn } from "@/lib/utils"
import type { Service } from "@/types/api"

/** Início do cliente: uma ação principal e os seus pedidos, sem ruído à volta. */
export function ClientHome({
  userId,
  userName,
}: {
  userId: string | null
  userName: string
}) {
  const [services, setServices] = useState<Service[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)
  const [managing, setManaging] = useState<Service | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    void fetchHomeServices({
      role: "client",
      viewerId: userId,
      page: 1,
      limit: 5,
    }).then((result) => {
      if (cancelled) return
      if (result.success) {
        setServices(result.data.services)
        setTotal(result.data.total)
        setError(null)
      } else {
        setError(result.error)
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const reload = useCallback(() => {
    setLoading(true)
    setReloadKey((value) => value + 1)
  }, [])

  const firstName = userName.trim().split(/\s+/)[0] || "bem-vindo"

  return (
    <div className="mx-auto w-full max-w-3xl pb-10 pt-2">
      <header>
        <p className="text-sm text-muted-foreground">Área do cliente</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Olá, {firstName}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Descreva o que precisa. Receba propostas e escolha o profissional.
        </p>
      </header>

      <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-7">
        <h2 className="text-lg font-semibold text-foreground">
          Precisa de um profissional?
        </h2>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Publique um pedido gratuito. Os profissionais da sua zona enviam
          propostas e escolhe a que preferir.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            className="h-11 px-5"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="size-4" aria-hidden />
            Pedir um serviço
          </Button>
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href="/categoria-profissional">
              <Search className="size-4" aria-hidden />
              Encontrar profissionais
            </Link>
          </Button>
        </div>
      </section>

      <section className="mt-9" aria-labelledby="os-meus-pedidos">
        <div className="flex items-center justify-between gap-3">
          <h2 id="os-meus-pedidos" className="text-lg font-semibold text-foreground">
            Os meus pedidos
          </h2>
          {total > 0 ? (
            <Link
              href="/solicitacoes"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Ver todos
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          ) : null}
        </div>

        {loading ? (
          <div className="mt-4 flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            A carregar os seus pedidos…
          </div>
        ) : error ? (
          <div className="mt-4 rounded-xl border border-border bg-card px-5 py-7 text-center">
            <p className="text-sm text-muted-foreground" role="alert">
              {error}
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-4" onClick={reload}>
              <RefreshCcw className="size-3.5" aria-hidden />
              Tentar novamente
            </Button>
          </div>
        ) : services.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
            <ClipboardList className="size-5 shrink-0" aria-hidden />
            <p>Ainda não tem pedidos. Use o botão acima para publicar o primeiro.</p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
            {services.map((service) => {
              const status = SERVICE_STATUS[service.status]
              const count = service.proposals_count ?? 0
              const meta = [
                categoryName(service.category),
                formatKz(service.budget),
                service.location,
              ].filter(Boolean)
              return (
                <li key={service.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-medium leading-snug text-foreground">
                        {service.title}
                      </h3>
                      {meta.length > 0 ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {meta.join(" · ")}
                        </p>
                      ) : null}
                      <ServiceMediaThumbs
                        media={service.media}
                        title={service.title}
                        className="mt-3"
                      />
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
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTimePt(service.created_at)}
                    </span>
                    {service.status === "open" ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setManaging(service)}
                      >
                        Ver propostas{count > 0 ? ` (${count})` : ""}
                      </Button>
                    ) : (
                      <Link
                        href="/solicitacoes"
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Ver pedido
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {!loading && !error && total > services.length ? (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Tem mais {total - services.length}{" "}
            {total - services.length === 1 ? "pedido" : "pedidos"}.{" "}
            <Link href="/solicitacoes" className="font-medium text-primary hover:underline">
              Ver todos
            </Link>
          </p>
        ) : null}
      </section>

      <ItemSolicitacaoCriar
        dialogOnly
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={(service) => {
          setServices((previous) => [service, ...previous].slice(0, 5))
          setTotal((value) => value + 1)
          setError(null)
        }}
      />

      {managing ? (
        <ItemPropostasGerir
          serviceId={managing.id}
          servico={managing.title}
          open
          onOpenChange={(open) => {
            if (!open) setManaging(null)
          }}
          onChanged={reload}
        />
      ) : null}
    </div>
  )
}
