"use client"

import Link from "next/link"
import { FileSearch, Loader2, Send } from "lucide-react"
import { useMyOrders } from "@/components/profile/profile-marketplace-section"
import type { AccountRole } from "@/lib/account-role"

export function HomeSidebarMetrics({
  role,
  userId,
}: {
  role: AccountRole
  userId: string | null
}) {
  const { metrics, loading, error } = useMyOrders(role, userId)
  const isProfessional = role === "professional"
  const Icon = isProfessional ? Send : FileSearch

  return (
    <div className="rounded-md border border-border bg-card p-4">
      <div className="mb-3 flex items-start gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-3.5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-tight">
            {isProfessional ? "Propostas" : "Pedidos"}
          </h3>
          <p className="mt-0.5 text-xs leading-tight text-muted-foreground">
            {isProfessional ? "Resumo das suas propostas" : "Resumo dos seus pedidos"}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-4 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          <span className="sr-only">A carregar…</span>
        </div>
      ) : error ? (
        <p className="text-xs text-muted-foreground">{error}</p>
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          {metrics.map(({ label, value }) => (
            <div key={label} className="rounded-lg bg-muted px-2.5 py-2">
              <p className="truncate text-[10px] font-medium leading-tight text-muted-foreground">
                {label}
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums leading-tight">
                {value}
              </p>
            </div>
          ))}
        </div>
      )}

      <Link
        href={isProfessional ? "/propostas" : "/solicitacoes"}
        className="mt-2.5 block text-center text-xs font-medium text-primary hover:underline"
      >
        {isProfessional ? "Ver propostas" : "Ver pedidos"}
      </Link>
    </div>
  )
}
