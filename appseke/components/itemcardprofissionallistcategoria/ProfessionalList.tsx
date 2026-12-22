"use client"

import { useEffect, useMemo, useState } from "react"
import { AlertCircle, RefreshCcw, Search } from "lucide-react"
import ItemlistcategoriaProfissional from "./itemlistcagoriaprofissional"
import { ProfessionalCardSkeletonGrid } from "./professional-card-skeleton"
import ProfessionalListFilters, {
  ProfessionalListFiltersDrawer,
  ProfessionalListFiltersTrigger,
} from "./professional-list-filters"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getClientGeolocation, type GeoCoords } from "@/lib/geolocation"
import { applyProfessionalFilters } from "@/lib/professional-distance"
import {
  fetchProfessionals,
  sanitizeSearch,
  searchProfessionals,
} from "@/lib/professionals-client"
import type { PublicProfessional } from "@/types/api"

const PAGE_SIZE = 50
const DEFAULT_MAX_DISTANCE_KM = 50
/** Resultados visíveis a partir dos quais não se pedem mais páginas sozinho. */
const MIN_VISIBLE = 6
/** A API permite 30 pedidos por minuto por IP. */
const MAX_AUTO_PAGES = 10
const DEBOUNCE_MS = 400

function parsePrice(value: string): number | null {
  const price = Number(value)
  return value.trim() && Number.isFinite(price) && price >= 0 ? price : null
}

function useDebounced<T>(value: T): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), DEBOUNCE_MS)
    return () => window.clearTimeout(id)
  }, [value])
  return debounced
}

interface Results {
  /** Pesquisa a que os resultados pertencem. */
  key: string
  page: number
  items: PublicProfessional[]
  hasMore: boolean
  error: string | null
}

export default function ProfessionalList() {
  const [searchText, setSearchText] = useState("")
  const [category, setCategory] = useState<string | null>(null)
  const [province, setProvince] = useState("")
  const [sortByNearest, setSortByNearest] = useState(false)
  const [maxDistanceKm, setMaxDistanceKm] = useState(DEFAULT_MAX_DISTANCE_KM)
  const [minPrice, setMinPrice] = useState("")
  const [maxPrice, setMaxPrice] = useState("")
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [coords, setCoords] = useState<GeoCoords | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [results, setResults] = useState<Results | null>(null)
  const [requestedPage, setRequestedPage] = useState({ key: "", page: 1 })
  const [attempt, setAttempt] = useState(0)

  const query = sanitizeSearch(useDebounced(searchText))
  const maxRate = parsePrice(useDebounced(maxPrice))
  const isSearch = query.length >= 2

  // Tudo o que vai ao servidor; mudar recomeça na página 1.
  const key = JSON.stringify([isSearch ? query : "", category, maxRate, onlyAvailable])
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
            max_rate: maxRate,
            onlyAvailable,
          })
      if (cancelled) return

      setResults((prev) => {
        const previous = prev?.key === key && page > 1 ? prev.items : []
        if (!outcome.success) {
          return { key, page, items: previous, hasMore: false, error: outcome.error }
        }
        const incoming = Array.isArray(outcome.data)
          ? outcome.data
          : outcome.data.professionals
        const known = new Set(previous.map((item) => item.id))
        return {
          key,
          page,
          items: [...previous, ...incoming.filter((item) => !known.has(item.id))],
          hasMore: Array.isArray(outcome.data) ? false : outcome.data.hasMore,
          error: null,
        }
      })
    })()
    return () => {
      cancelled = true
    }
  }, [key, page, isSearch, query, category, maxRate, onlyAvailable, attempt])

  const current = results?.key === key ? results : null
  const loading = !current || current.page !== page

  const professionals = useMemo(
    () =>
      applyProfessionalFilters(current?.items ?? [], {
        category,
        province,
        minPrice: parsePrice(minPrice),
        maxPrice: parsePrice(maxPrice),
        onlyAvailable,
        near: sortByNearest ? coords : null,
        maxDistanceKm,
      }),
    [
      current,
      category,
      province,
      minPrice,
      maxPrice,
      onlyAvailable,
      sortByNearest,
      coords,
      maxDistanceKm,
    ]
  )

  // Os filtros locais podem esvaziar uma página: continuar a procurar.
  const needsMore =
    !loading &&
    !!current?.hasMore &&
    professionals.length < MIN_VISIBLE &&
    page < MAX_AUTO_PAGES
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (needsMore) setRequestedPage({ key, page: page + 1 })
  }, [needsMore, key, page])

  const refreshLocation = async () => {
    setGeoLoading(true)
    setGeoError(null)
    const result = await getClientGeolocation()
    setGeoLoading(false)
    setCoords(result.success ? result.coords : null)
    if (!result.success) setGeoError(result.message)
  }

  const activeFilterCount = [
    category !== null,
    province.trim() !== "",
    sortByNearest,
    parsePrice(minPrice) !== null,
    parsePrice(maxPrice) !== null,
    onlyAvailable,
  ].filter(Boolean).length

  const clearFilters = () => {
    setSearchText("")
    setCategory(null)
    setProvince("")
    setSortByNearest(false)
    setMaxDistanceKm(DEFAULT_MAX_DISTANCE_KM)
    setMinPrice("")
    setMaxPrice("")
    setOnlyAvailable(false)
    setCoords(null)
    setGeoError(null)
  }

  const filterProps = {
    selectedCategoryId: category,
    onCategoryChange: setCategory,
    province,
    onProvinceChange: setProvince,
    sortByNearest,
    onSortByNearestChange: (value: boolean) => {
      setSortByNearest(value)
      if (value) void refreshLocation()
    },
    maxDistanceKm,
    onMaxDistanceKmChange: setMaxDistanceKm,
    minPrice,
    onMinPriceChange: setMinPrice,
    maxPrice,
    onMaxPriceChange: setMaxPrice,
    onlyAvailable,
    onOnlyAvailableChange: setOnlyAvailable,
    geoLoading,
    geoError,
    onRefreshLocation: () => void refreshLocation(),
    onClearFilters: clearFilters,
    hasActiveFilters: activeFilterCount > 0,
    activeFilterCount,
  }

  const busy = loading || needsMore

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <ProfessionalListFilters {...filterProps} />
        </aside>

        <div className="flex flex-col gap-6 lg:col-span-9">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Pesquisar por atividade, ex.: eletricista"
                aria-label="Pesquisar profissionais por atividade"
                className="pl-9"
              />
            </div>
            <div className="lg:hidden">
              <ProfessionalListFiltersTrigger
                onClick={() => setFiltersOpen(true)}
                activeFilterCount={activeFilterCount}
              />
            </div>
          </div>

          {professionals.length > 0 ? (
            <>
              <p className="text-sm font-semibold text-foreground">
                {professionals.length === 1
                  ? "1 profissional"
                  : `${professionals.length} profissionais`}
              </p>
              <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {professionals.map((professional) => (
                  <ItemlistcategoriaProfissional
                    key={professional.id}
                    professional={professional}
                  />
                ))}
              </div>
            </>
          ) : busy ? (
            <ProfessionalCardSkeletonGrid count={6} />
          ) : current?.error ? null : (
            <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
              <p className="text-sm text-muted-foreground">
                Nenhum profissional encontrado.
              </p>
              {activeFilterCount > 0 || isSearch ? (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4"
                  onClick={clearFilters}
                >
                  Limpar pesquisa e filtros
                </Button>
              ) : null}
            </div>
          )}

          {current?.error ? (
            <div
              className="rounded-lg border border-border bg-card px-6 py-8 text-center"
              role="alert"
            >
              <AlertCircle className="mx-auto mb-3 size-6 text-destructive" aria-hidden />
              <p className="text-sm text-muted-foreground">{current.error}</p>
              <Button
                type="button"
                className="mt-4"
                onClick={() => {
                  setResults(null)
                  setRequestedPage({ key, page: 1 })
                  setAttempt((prev) => prev + 1)
                }}
              >
                <RefreshCcw className="size-4" aria-hidden />
                Tentar novamente
              </Button>
            </div>
          ) : null}

          {current?.hasMore && !needsMore ? (
            <Button
              type="button"
              variant="outline"
              className="self-center"
              disabled={loading}
              onClick={() => setRequestedPage({ key, page: page + 1 })}
            >
              {loading ? "A carregar…" : "Ver mais profissionais"}
            </Button>
          ) : null}
        </div>
      </div>

      <ProfessionalListFiltersDrawer
        {...filterProps}
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
      />
    </div>
  )
}
