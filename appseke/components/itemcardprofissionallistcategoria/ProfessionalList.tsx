"use client"

import { useEffect, useMemo, useState } from "react"
import { AlertCircle, RefreshCcw, Search, X } from "lucide-react"
import ItemlistcategoriaProfissional from "./itemlistcagoriaprofissional"
import { ProvinceSelect } from "@/components/province-select/province-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { normalizeProvinceSearch } from "@/lib/angola-provinces"
import { CATEGORIES } from "@/lib/categories"
import {
  fetchProfessionals,
  sanitizeSearch,
  searchProfessionals,
} from "@/lib/professionals-client"
import { cn } from "@/lib/utils"
import type { PublicProfessional } from "@/types/api"

const PAGE_SIZE = 50
const DEBOUNCE_MS = 400

function useDebounced<T>(value: T): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), DEBOUNCE_MS)
    return () => window.clearTimeout(id)
  }, [value])
  return debounced
}

interface Results {
  key: string
  page: number
  items: PublicProfessional[]
  hasMore: boolean
  error: string | null
}

/** Lista de profissionais: pesquisa, categoria e localização, sem ruído à volta. */
export default function ProfessionalList() {
  const [searchText, setSearchText] = useState("")
  const [category, setCategory] = useState<string | null>(null)
  const [province, setProvince] = useState("")
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [results, setResults] = useState<Results | null>(null)
  const [requestedPage, setRequestedPage] = useState({ key: "", page: 1 })
  const [attempt, setAttempt] = useState(0)

  const query = sanitizeSearch(useDebounced(searchText))
  const isSearch = query.length >= 2
  const key = JSON.stringify([isSearch ? query : "", category, onlyAvailable])
  const page = requestedPage.key === key ? requestedPage.page : 1

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const outcome = isSearch
        ? await searchProfessionals(query, category)
        : await fetchProfessionals({
            page,
            limit: PAGE_SIZE,
            category,
            onlyAvailable,
          })
      if (cancelled) return

      setResults((previous) => {
        const base = previous?.key === key && page > 1 ? previous.items : []
        if (!outcome.success) {
          return { key, page, items: base, hasMore: false, error: outcome.error }
        }
        const incoming = Array.isArray(outcome.data)
          ? outcome.data
          : outcome.data.professionals
        const known = new Set(base.map((item) => item.id))
        return {
          key,
          page,
          items: [...base, ...incoming.filter((item) => !known.has(item.id))],
          hasMore: Array.isArray(outcome.data) ? false : outcome.data.hasMore,
          error: null,
        }
      })
    })()
    return () => {
      cancelled = true
    }
  }, [key, page, isSearch, query, category, onlyAvailable, attempt])

  const current = results?.key === key ? results : null
  const loading = !current || current.page !== page

  const professionals = useMemo(() => {
    const wantedProvince = normalizeProvinceSearch(province)
    return (current?.items ?? []).filter((item) => {
      if (onlyAvailable && !item.is_available) return false
      if (
        wantedProvince &&
        normalizeProvinceSearch(item.province ?? "") !== wantedProvince
      ) {
        return false
      }
      return true
    })
  }, [current, onlyAvailable, province])

  const hasFilters =
    query.length > 0 || category !== null || province.trim() !== "" || onlyAvailable

  const clearFilters = () => {
    setSearchText("")
    setCategory(null)
    setProvince("")
    setOnlyAvailable(false)
  }

  const retry = () => {
    setResults(null)
    setRequestedPage({ key, page: 1 })
    setAttempt((value) => value + 1)
  }

  const countLabel = loading
    ? "A procurar profissionais…"
    : professionals.length === 1
      ? "1 profissional encontrado"
      : `${professionals.length} profissionais encontrados`

  return (
    <div className="mx-auto w-full max-w-5xl pb-12 pt-2">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Encontrar profissionais
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Pesquise pelo serviço ou escolha uma categoria.
        </p>
      </header>

      <div className="relative mt-6">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="Pesquisar por atividade, ex.: eletricista"
          aria-label="Pesquisar profissionais por atividade"
          className="h-11 bg-card pl-10 text-base"
        />
      </div>

      <div
        className="mt-4 flex flex-wrap gap-2"
        role="group"
        aria-label="Filtrar por categoria"
      >
        <button
          type="button"
          aria-pressed={category === null}
          onClick={() => setCategory(null)}
          className={cn(
            "cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
            category === null
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-accent"
          )}
        >
          Todas
        </button>
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={category === item.id}
            onClick={() => setCategory(category === item.id ? null : item.id)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              category === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent"
            )}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3 border-y border-border py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:max-w-xs">
            <ProvinceSelect
              value={province}
              onChange={setProvince}
              placeholder="Todas as províncias"
              className="[&>button]:h-10 [&>button]:bg-card [&>button]:text-sm"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(event) => setOnlyAvailable(event.target.checked)}
              className="size-4 accent-primary"
            />
            Só disponíveis
          </label>
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex cursor-pointer items-center gap-1 self-start text-sm font-medium text-muted-foreground hover:text-foreground sm:self-auto"
          >
            <X className="size-3.5" aria-hidden />
            Limpar filtros
          </button>
        ) : null}
      </div>

      <p className="mt-5 text-sm text-muted-foreground" aria-live="polite">
        {countLabel}
      </p>

      {current?.error ? (
        <div className="mt-4 rounded-xl border border-border bg-card px-6 py-8 text-center" role="alert">
          <AlertCircle className="mx-auto mb-3 size-6 text-destructive" aria-hidden />
          <p className="text-sm text-muted-foreground">{current.error}</p>
          <Button type="button" className="mt-4" onClick={retry}>
            <RefreshCcw className="size-4" aria-hidden />
            Tentar novamente
          </Button>
        </div>
      ) : loading ? (
        <div className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex animate-pulse items-center gap-4 p-5">
              <div className="size-12 shrink-0 rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded bg-muted" />
                <div className="h-3 w-56 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : professionals.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhum profissional encontrado.
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 cursor-pointer text-sm font-medium text-primary hover:underline"
            >
              Limpar pesquisa e filtros
            </button>
          ) : null}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
          {professionals.map((professional) => (
            <li key={professional.id}>
              <ItemlistcategoriaProfissional professional={professional} />
            </li>
          ))}
        </ul>
      )}

      {current?.hasMore && !loading ? (
        <div className="mt-5 flex justify-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setResults((previous) => (previous ? { ...previous, page: 0 } : previous))
              setRequestedPage({ key, page: page + 1 })
            }}
          >
            Ver mais profissionais
          </Button>
        </div>
      ) : null}
    </div>
  )
}
