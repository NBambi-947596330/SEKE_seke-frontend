"use client"

import { useMemo, useState } from "react"
import { ClipboardList, Plus, RefreshCcw } from "lucide-react"
import { ItemPropostasGerir } from "@/components/itempropostasgerir/itempropostasgerir"
import { ItemSolicitacaoCriar } from "@/components/itemsolicitacaocriar/itemsolicitacaocriar"
import { ServiceActions } from "@/components/orders/service-actions"
import { ServiceMediaThumbs } from "@/components/orders/service-media"
import { useMyOrders } from "@/components/profile/profile-marketplace-section"
import { Button } from "@/components/ui/button"
import { categoryName } from "@/lib/categories"
import { formatRelativeTimePt } from "@/lib/format-relative-time"
import { SERVICE_STATUS, formatKz } from "@/lib/orders-client"
import { cn } from "@/lib/utils"
import type { Service } from "@/types/api"

type Filter = "ativos" | "concluidos" | "todos"

/** Página de pedidos do cliente: lista simples, filtros em texto e uma ação principal por pedido. */
export function ClientOrders({ userId }: { userId: string }) {
  const { services, loading, error, reload } = useMyOrders("client", userId)
  const [filter, setFilter] = useState<Filter>("ativos")
  const [createOpen, setCreateOpen] = useState(false)
  const [managing, setManaging] = useState<Service | null>(null)

  const counts = useMemo(() => {
    const concluidos = services.filter((service) => service.status === "completed").length
    const ativos = services.length - concluidos
    return { ativos, concluidos, todos: services.length }
  }, [services])

  const visible = useMemo(() => {
    if (filter === "todos") return services
    if (filter === "concluidos") {
      return services.filter((service) => service.status === "completed")
    }
    return services.filter((service) => service.status !== "completed")
  }, [filter, services])

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "ativos", label: "Ativos", count: counts.ativos },
    { id: "concluidos", label: "Concluídos", count: counts.concluidos },
    { id: "todos", label: "Todos", count: counts.todos },
  ]

  return (
    <div className="mx-auto w-full max-w-4xl pb-10 pt-2">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Os meus pedidos
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acompanhe cada pedido e veja as propostas recebidas.
          </p>
        </div>
        <Button type="button" className="h-10 self-start sm:self-auto" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden />
          Novo pedido
        </Button>
      </header>

      <div className="mt-7 flex gap-6 border-b border-border" role="tablist" aria-label="Filtrar pedidos">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={cn(
              "-mb-px cursor-pointer border-b-2 px-0.5 pb-3 text-sm font-medium transition-colors",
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
          <ClipboardList className="size-7 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            {filter === "ativos"
              ? "Não tem pedidos ativos."
              : filter === "concluidos"
                ? "Ainda não tem pedidos concluídos."
                : "Ainda não publicou nenhum pedido."}
          </p>
          {filter !== "todos" && counts.todos > visible.length ? (
            <button
              type="button"
              onClick={() => setFilter("todos")}
              className="mt-2 cursor-pointer text-sm font-medium text-primary hover:underline"
            >
              Ver todos os pedidos
            </button>
          ) : (
            <Button type="button" size="sm" className="mt-4" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" aria-hidden />
              Pedir um serviço
            </Button>
          )}
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
          {visible.map((service) => {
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
                    <h2 className="text-base font-medium leading-snug text-foreground">{service.title}</h2>
                    {meta.length > 0 ? (
                      <p className="mt-1 text-xs text-muted-foreground">{meta.join(" · ")}</p>
                    ) : null}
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
                  {service.description}
                </p>
                <ServiceMediaThumbs
                  media={service.media}
                  title={service.title}
                  className="mt-3"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Publicado {formatRelativeTimePt(service.created_at)}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {count > 0 || service.status === "open" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant={service.status === "open" ? "default" : "outline"}
                      onClick={() => setManaging(service)}
                    >
                      Ver propostas{count > 0 ? ` (${count})` : ""}
                    </Button>
                  ) : null}
                  <ServiceActions inline serviceId={service.id} status={service.status} isOwner onChanged={() => void reload()} />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ItemSolicitacaoCriar
        dialogOnly
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={() => void reload()}
      />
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
    </div>
  )
}
