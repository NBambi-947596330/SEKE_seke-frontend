"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import { ImagePlus, Loader2, Send, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ProvinceSelect } from "@/components/province-select/province-select"
import { useToast } from "@/components/ui/toaster"
import { CATEGORIES, isCategoryId } from "@/lib/categories"
import { createService, uploadServicePhoto } from "@/lib/orders-client"
import {
  MAX_SERVICE_PHOTOS,
  SERVICE_PHOTO_ACCEPT,
  prepareServicePhoto,
  validateServicePhoto,
} from "@/lib/service-photos"
import { useAuth } from "@/lib/use-auth"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { cn } from "@/lib/utils"
import type { Service, ServiceMedia } from "@/types/api"

interface PhotoDraft {
  id: string
  file: File
  previewUrl: string
}

export interface ItemSolicitacaoCriarProps {
  onSuccess?: (service: Service) => void
  className?: string
  /** Só o diálogo, sem o cartão do feed (ex.: perfil do profissional). */
  dialogOnly?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Pedido iniciado a partir do perfil de um profissional. */
  professionalContext?: { name: string; category?: string | null }
}

export function ItemSolicitacaoCriar({
  onSuccess,
  className,
  dialogOnly = false,
  open: controlledOpen,
  onOpenChange,
  professionalContext,
}: ItemSolicitacaoCriarProps) {
  const toast = useToast()
  const { user, isAuthenticated } = useAuth()
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const [isLoading, setIsLoading] = useState(false)

  const suggestedCategory = professionalContext?.category
  const defaultCategory =
    suggestedCategory && isCategoryId(suggestedCategory) ? suggestedCategory : ""
  const [category, setCategory] = useState(defaultCategory)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [budget, setBudget] = useState("")
  const [location, setLocation] = useState("")
  const [photos, setPhotos] = useState<PhotoDraft[]>([])
  const photosRef = useRef<PhotoDraft[]>([])

  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  useEffect(() => {
    return () => {
      photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
    }
  }, [])

  const resetForm = useCallback(() => {
    setCategory(defaultCategory)
    setTitle("")
    setDescription("")
    setBudget("")
    setLocation("")
    setPhotos((previous) => {
      previous.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
      return []
    })
  }, [defaultCategory])

  const addPhotos = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const next = [...photos]
    for (const file of Array.from(fileList)) {
      if (next.length >= MAX_SERVICE_PHOTOS) {
        toast.error(`Pode adicionar no máximo ${MAX_SERVICE_PHOTOS} fotos.`)
        break
      }
      const problem = validateServicePhoto(file)
      if (problem) {
        toast.error(`${file.name}: ${problem}`)
        continue
      }
      next.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }
    setPhotos(next)
  }

  const removePhoto = (id: string) => {
    setPhotos((previous) => {
      const removed = previous.find((photo) => photo.id === id)
      if (removed) URL.revokeObjectURL(removed.previewUrl)
      return previous.filter((photo) => photo.id !== id)
    })
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!category) {
      toast.error("Selecione uma categoria.")
      return
    }
    if (!title.trim() || !description.trim()) {
      toast.error("Indique o título e a descrição do que precisa.")
      return
    }
    const budgetNum = budget.trim() ? Number(budget) : null
    if (budgetNum !== null && (!Number.isFinite(budgetNum) || budgetNum < 0)) {
      toast.error("Informe um orçamento válido.")
      return
    }

    setIsLoading(true)
    const result = await createService({
      title: title.trim(),
      category,
      description: description.trim(),
      budget: budgetNum,
      location: location.trim() || undefined,
    })
    if (!result.success) {
      setIsLoading(false)
      toast.error(result.error)
      return
    }

    const media: ServiceMedia[] = []
    let failed = 0
    for (const photo of photos) {
      try {
        const prepared = await prepareServicePhoto(photo.file)
        const upload = await uploadServicePhoto(result.data.id, prepared)
        if (upload.success) media.push(upload.data)
        else failed += 1
      } catch {
        failed += 1
      }
    }
    setIsLoading(false)

    if (failed === 0) {
      toast.success("Pedido publicado com sucesso.")
    } else if (media.length > 0) {
      toast.error(
        `Pedido publicado, mas ${failed} ${failed === 1 ? "foto não foi enviada" : "fotos não foram enviadas"}.`
      )
    } else {
      toast.error("Pedido publicado, mas não foi possível enviar as fotos.")
    }
    resetForm()
    setOpen(false)
    onSuccess?.({ ...result.data, media })
  }

  if (!isAuthenticated && !dialogOnly) return null

  const avatarSrc = resolveUserAvatarUrl(user?.image)

  const dialog = (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isLoading) return
        setOpen(next)
        if (!next) resetForm()
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={(event) => void handleSubmit(event)}>
          <DialogHeader>
            <DialogTitle>Solicitar um serviço</DialogTitle>
            <DialogDescription>
              {professionalContext
                ? `O pedido fica visível para ${professionalContext.name} e para os outros profissionais, que podem enviar propostas.`
                : "Descreva o que precisa. Os profissionais podem enviar-lhe propostas."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="sr-category">Categoria</Label>
              <Select value={category} onValueChange={setCategory} disabled={isLoading}>
                <SelectTrigger id="sr-category" className="w-full">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.icon} {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="sr-title">Título</Label>
              <Input
                id="sr-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ex.: Reparar torneira da cozinha"
                maxLength={150}
                disabled={isLoading}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="sr-description">Descrição</Label>
            <Textarea
                id="sr-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Descreva o trabalho, quando precisa e o que for importante saber"
                rows={4}
                disabled={isLoading}
              required
            />
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="sr-photos">Fotos (opcional)</Label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {photos.length}/{MAX_SERVICE_PHOTOS}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- pré-visualização local */}
                  <img
                    src={photo.previewUrl}
                    alt="Pré-visualização da foto"
                    className="size-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remover foto"
                    disabled={isLoading}
                    onClick={() => removePhoto(photo.id)}
                    className="absolute top-1 right-1 inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white transition-colors hover:bg-black/80 disabled:opacity-50"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </div>
              ))}
              {photos.length < MAX_SERVICE_PHOTOS ? (
                <label
                  htmlFor="sr-photos"
                  className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-muted/30 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <ImagePlus className="size-5" aria-hidden />
                  Adicionar
                  <input
                    id="sr-photos"
                    type="file"
                    accept={SERVICE_PHOTO_ACCEPT}
                    multiple
                    disabled={isLoading}
                    className="sr-only"
                    onChange={(event) => {
                      addPhotos(event.target.files)
                      event.target.value = ""
                    }}
                  />
                </label>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Mostre o problema aos profissionais. As fotos são reduzidas e os
              dados de localização removidos antes do envio.
            </p>
          </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="sr-budget">Orçamento em Kz (opcional)</Label>
                <Input
                  id="sr-budget"
                  type="number"
                  min={0}
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  placeholder="Ex.: 15000"
                  disabled={isLoading}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="sr-location">Localização (opcional)</Label>
                <ProvinceSelect
                  id="sr-location"
                  value={location}
                  onChange={setLocation}
                  disabled={isLoading}
                  placeholder="Ex.: Luanda"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
              {isLoading ? "A publicar…" : "Publicar pedido"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )

  if (dialogOnly) return dialog

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground",
        className
      )}
    >
      <div className="flex items-center gap-3 p-4">
        <Image
          src={avatarSrc}
          alt=""
          width={44}
          height={44}
          className="size-11 shrink-0 rounded-full bg-muted object-cover ring-1 ring-border/60"
          unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
        />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-11 w-full cursor-pointer rounded-full border border-border/70 bg-muted/30 px-4 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/50"
        >
          Precisa de um profissional? Descreva o serviço…
        </button>
      </div>
      {dialog}
    </div>
  )
}
