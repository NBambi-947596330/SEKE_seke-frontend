"use client"

import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import {
  Camera,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Hammer,
  ImageOff,
  Laptop,
  Leaf,
  Loader2,
  Package,
  Paintbrush,
  Scissors,
  Snowflake,
  Sparkles,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { loadChatMediaUrl, loadServiceMediaUrl } from "@/lib/service-media-cache"
import { cn } from "@/lib/utils"
import type { ServiceMedia } from "@/types/api"

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  eletricista: Zap,
  canalizador: Droplets,
  pedreiro: Hammer,
  carpinteiro: Hammer,
  pintor: Paintbrush,
  mecanico: Wrench,
  cabeleireiro: Scissors,
  costureiro: Scissors,
  limpeza: Sparkles,
  jardinagem: Leaf,
  mudancas: Package,
  informatica: Laptop,
  fotografo: Camera,
  cozinheiro: ChefHat,
  climatizacao: Snowflake,
}

/** Placa decorativa com o símbolo da categoria, como no exemplo. */
export function ServiceCategoryTile({
  category,
  className,
  standalone = false,
}: {
  category?: string | null
  className?: string
  standalone?: boolean
}) {
  const Icon = (category && CATEGORY_ICONS[category]) || Wrench
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none flex items-center justify-center text-primary",
        standalone
          ? "h-32 w-24 shrink-0 rounded-md bg-white"
          : "h-32 w-28 bg-gradient-to-r from-transparent via-white/95 to-white",
        className
      )}
    >
      <Icon className="size-12" strokeWidth={1.8} />
    </div>
  )
}

/**
 * Carrega as fotos do pedido por bytes autenticados. O estado contém apenas
 * `blob:` locais; nenhum endereço do servidor é guardado no DOM.
 */
export type MediaKind = "service" | "chat"

export function useServiceMediaUrls(
  media: ServiceMedia[] | null | undefined,
  kind: MediaKind = "service"
) {
  const items = useMemo(() => media ?? [], [media])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState<Record<string, boolean>>({})

  useEffect(() => {
    let active = true
    for (const item of items) {
      const load = kind === "chat" ? loadChatMediaUrl : loadServiceMediaUrl
      void load(item.id)
        .then((url) => {
          if (!active) return
          setUrls((prev) => (prev[item.id] === url ? prev : { ...prev, [item.id]: url }))
        })
        .catch(() => {
          if (active) setFailed((prev) => ({ ...prev, [item.id]: true }))
        })
    }
    return () => {
      active = false
    }
  }, [items, kind])

  return { urls, failed }
}

/** Visualizador embutido: ecrã inteiro, teclado, setas e contador. Sem links para o ficheiro. */
export function MediaGallery({
  media,
  initialIndex = 0,
  title,
  onClose,
  mediaKind = "service",
}: {
  media: ServiceMedia[]
  initialIndex?: number
  title?: string | null
  onClose: () => void
  mediaKind?: MediaKind
}) {
  const items = useMemo(() => media, [media])
  const { urls, failed } = useServiceMediaUrls(items, mediaKind)
  const [index, setIndex] = useState(() =>
    Math.min(Math.max(initialIndex, 0), Math.max(items.length - 1, 0))
  )

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
      if (event.key === "ArrowLeft") setIndex((value) => Math.max(0, value - 1))
      if (event.key === "ArrowRight") {
        setIndex((value) => Math.min(items.length - 1, value + 1))
      }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [items.length, onClose])

  if (items.length === 0 || typeof document === "undefined") return null
  const current = items[index]
  const url = current ? urls[current.id] : undefined
  const didFail = current ? failed[current.id] === true : false

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex flex-col bg-black/95 text-white backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Fotos de ${title}` : "Fotos do pedido"}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">
            {title?.trim() || "Fotos do pedido"}
          </p>
          <p className="mt-0.5 text-xs text-white/60">
            {index + 1} de {items.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar fotos"
          className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-16"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagem vem de um blob autenticado local
          <img
            src={url}
            alt={title ? `Foto de ${title}` : "Foto do pedido"}
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
          />
        ) : didFail ? (
          <div className="flex flex-col items-center gap-2 text-sm text-white/70">
            <ImageOff className="size-6" aria-hidden />
            Não foi possível carregar esta foto.
          </div>
        ) : (
          <Loader2 className="size-7 animate-spin text-white/70" aria-label="A carregar foto" />
        )}

        {items.length > 1 && index > 0 ? (
          <button
            type="button"
            aria-label="Foto anterior"
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            className="absolute left-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-4"
          >
            <ChevronLeft className="size-6" aria-hidden />
          </button>
        ) : null}
        {items.length > 1 && index < items.length - 1 ? (
          <button
            type="button"
            aria-label="Foto seguinte"
            onClick={() => setIndex((value) => Math.min(items.length - 1, value + 1))}
            className="absolute right-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-4"
          >
            <ChevronRight className="size-6" aria-hidden />
          </button>
        ) : null}
      </div>

      {items.length > 1 ? (
        <div className="flex shrink-0 justify-center gap-2 pb-4">
          {items.map((item, position) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Ver foto ${position + 1}`}
              aria-current={position === index}
              className={cn(
                "h-1.5 rounded-full transition-all",
                position === index ? "w-6 bg-white" : "w-1.5 bg-white/35 hover:bg-white/60"
              )}
            />
          ))}
        </div>
      ) : null}
    </div>,
    document.body
  )
}

/** Miniaturas clicáveis com o visualizador incluído. */
export function ServiceMediaThumbs({
  media,
  title,
  className,
}: {
  media: ServiceMedia[] | null | undefined
  title?: string | null
  className?: string
}) {
  const items = useMemo(() => media ?? [], [media])
  const { urls, failed } = useServiceMediaUrls(items)
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  if (items.length === 0) return null

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        {items.slice(0, 4).map((item, position) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setOpenIndex(position)}
            aria-label={`Ver foto ${position + 1} de ${items.length}${title ? ` de ${title}` : ""}`}
            className="relative size-14 cursor-zoom-in overflow-hidden rounded-lg border border-border bg-muted transition-opacity hover:opacity-90"
          >
            {urls[item.id] ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob autenticado local
              <img src={urls[item.id]} alt="" className="size-full object-cover" />
            ) : failed[item.id] ? (
              <ImageOff className="m-auto size-4 text-muted-foreground" aria-hidden />
            ) : (
              <span className="flex size-full items-center justify-center">
                <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />
              </span>
            )}
          </button>
        ))}
        {items.length > 4 ? (
          <button
            type="button"
            onClick={() => setOpenIndex(4)}
            className="flex size-14 cursor-pointer items-center justify-center rounded-lg border border-border bg-muted text-xs font-medium text-muted-foreground hover:bg-accent"
          >
            +{items.length - 4}
          </button>
        ) : null}
      </div>
      {openIndex !== null ? (
        <MediaGallery
          media={items}
          initialIndex={openIndex}
          title={title}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </div>
  )
}

/** Fundo suave com a primeira foto (como no exemplo), sempre por blob autenticado. */
export function ServiceMediaBackdrop({
  media,
}: {
  media: ServiceMedia[] | null | undefined
}) {
  const items = useMemo(() => media ?? [], [media])
  const { urls } = useServiceMediaUrls(items)
  if (items.length === 0) return null
  const url = urls[items[0].id]
  if (!url) return null
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- blob autenticado local */}
      <img src={url} alt="" className="size-full object-cover opacity-30 blur-[1px]" />
      <div className="absolute inset-0 bg-gradient-to-r from-card via-card/90 to-card/40" />
    </div>
  )
}

/** Três fotos empilhadas e inclinadas, como no exemplo do telemóvel. */
export function ServiceMediaStack({
  media,
  onOpen,
  className,
  category,
}: {
  media: ServiceMedia[] | null | undefined
  onOpen: (index: number) => void
  className?: string
  category?: string | null
}) {
  const all = useMemo(() => media ?? [], [media])
  const items = all.slice(0, 3)
  const { urls } = useServiceMediaUrls(all)
  if (items.length === 0) {
    return <ServiceCategoryTile category={category} standalone className={className} />
  }

  return (
    <div className={cn("relative h-36 w-full max-w-[280px] shrink-0 sm:w-[280px]", className)}>
      <ServiceCategoryTile
        category={category}
        className="absolute top-1/2 right-0 -translate-y-1/2"
      />
      {items.map((item, position) => {
        const center = position - (items.length - 1) / 2
        const offset = center * 26
        const angle = center * 5.5
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpen(position)}
            aria-label={`Ver foto ${position + 1} de ${all.length}`}
            style={{
              transform: `translate(-50%, -50%) translateX(${offset}px) rotate(${angle}deg)`,
              zIndex: 10 + position,
            }}
            className="absolute top-1/2 left-[43%] h-32 w-[120px] cursor-zoom-in overflow-hidden rounded-md border-[3px] border-white bg-white shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
          >
            {urls[item.id] ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob autenticado local
              <img src={urls[item.id]} alt="" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center bg-muted">
                <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />
              </span>
            )}
          </button>
        )
      })}
      {all.length > 3 ? (
        <span className="absolute right-0 bottom-0 z-20 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white">
          +{all.length - 3}
        </span>
      ) : null}
    </div>
  )
}
