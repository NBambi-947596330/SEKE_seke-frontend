"use client"

import { useCallback, useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  ClipboardList,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCcw,
  Share2,
} from "lucide-react"
import { ItemSolicitacaoCriar } from "@/components/itemsolicitacaocriar/itemsolicitacaocriar"
import { ProfileLayoutSkeleton } from "@/components/profile/profile-layout-skeleton"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { categoryName } from "@/lib/categories"
import { buildMessagesHref } from "@/lib/chat-href"
import { fetchProfessionalById } from "@/lib/professionals-client"
import { useAccountRole } from "@/lib/use-account-role"
import { useAuth } from "@/lib/use-auth"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { sameUserId } from "@/lib/viewer-user-id"
import { cn } from "@/lib/utils"
import type { PublicProfessional } from "@/types/api"

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border/45 bg-card p-5 text-card-foreground">
      {children}
    </div>
  )
}

/** Carrega o perfil pelo ID do utilizador ou do perfil. */
export default function ProfessionalProfileView({
  professionalId,
}: {
  professionalId: string
}) {
  const [professional, setProfessional] = useState<PublicProfessional | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const result = await fetchProfessionalById(professionalId)
    if (result.success) {
      setProfessional(result.data)
      setError(null)
    } else {
      setError(result.error)
    }
  }, [professionalId])

  useEffect(() => {
    // Carga inicial: o estado só muda depois da resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  if (professional) return <ProfessionalProfile professional={professional} />

  if (error) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-12 text-center">
        <AlertCircle className="mx-auto mb-4 size-8 text-destructive" aria-hidden />
        <h1 className="text-lg font-semibold text-foreground">Perfil indisponível</h1>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => void load()}>
            <RefreshCcw className="size-4" aria-hidden />
            Tentar novamente
          </Button>
          <Button variant="outline" asChild>
            <Link href="/categoria-profissional">Voltar à lista</Link>
          </Button>
        </div>
      </div>
    )
  }

  return <ProfileLayoutSkeleton />
}

export function ProfessionalProfile({
  professional,
}: {
  professional: PublicProfessional
}) {
  const router = useRouter()
  const toast = useToast()
  const { user, isAuthenticated } = useAuth()
  const { role } = useAccountRole()
  const [requestOpen, setRequestOpen] = useState(false)

  const avatarSrc = resolveUserAvatarUrl(professional.profile_photo_url)
  const isOwnProfile = sameUserId(user?.id, professional.id)
  const category = categoryName(professional.category)
  const location = [professional.municipality, professional.province]
    .filter(Boolean)
    .join(", ")
  const description = professional.description?.trim()
  const bio = professional.bio?.trim()
  const rate = professional.hourly_rate ?? 0
  const whatsappDigits = professional.whatsapp?.replace(/\D/g, "")

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success("Link copiado.")
    } catch {
      toast.error("Não foi possível copiar o link.")
    }
  }

  const handleMessage = () => {
    if (!isAuthenticated) {
      toast.error("Inicie sessão para enviar mensagens.")
      router.push("/auth/login")
      return
    }
    router.push(buildMessagesHref({ id: professional.id, name: professional.full_name }))
  }

  return (
    <div className="pb-10">
      <Link
        href="/categoria-profissional"
        className="my-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar aos profissionais
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <Image
                src={avatarSrc}
                alt={professional.full_name}
                width={112}
                height={112}
                className="size-24 shrink-0 rounded-2xl bg-secondary object-cover sm:size-28"
                priority
                unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
              />
              <div className="min-w-0 flex-1">
                <h1 className="flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
                  {professional.full_name}
                  {professional.is_verified ? (
                    <BadgeCheck className="size-5 text-primary" aria-label="Verificado" />
                  ) : null}
                </h1>
                {professional.title ? (
                  <p className="mt-1 text-sm text-foreground">{professional.title}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                      professional.is_available
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "bg-secondary"
                    )}
                  >
                    {professional.is_available ? "Disponível" : "Indisponível"}
                  </span>
                  {category ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase size={14} aria-hidden />
                      {category}
                    </span>
                  ) : null}
                  {location ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} aria-hidden />
                      {location}
                    </span>
                  ) : null}
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void handleShare()}>
                <Share2 className="size-4" aria-hidden />
                Partilhar
              </Button>
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-bold">Sobre</h2>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
              {description || bio || "Este profissional ainda não tem descrição."}
            </p>
            {description && bio && bio !== description ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                {bio}
              </p>
            ) : null}
          </Card>

          {professional.skills.length > 0 ? (
            <Card>
              <h2 className="mb-3 font-bold">Competências</h2>
              <ul className="flex flex-wrap gap-2">
                {professional.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <Card>
            <p className="text-xs text-muted-foreground">Tarifa</p>
            <p className="mb-4 text-lg font-semibold">
              {rate > 0 ? `${rate.toLocaleString("pt-PT")} Kz/hora` : "A combinar"}
            </p>
            {isOwnProfile ? (
              <Button variant="outline" className="w-full" asChild>
                <Link href="/perfil">Editar perfil</Link>
              </Button>
            ) : (
              <div className="space-y-2">
                <Button type="button" className="w-full" onClick={handleMessage}>
                  <MessageSquare className="size-4" aria-hidden />
                  Enviar mensagem
                </Button>
                {role === "client" ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setRequestOpen(true)}
                  >
                    <ClipboardList className="size-4" aria-hidden />
                    Publicar um pedido
                  </Button>
                ) : null}
              </div>
            )}
          </Card>

          {professional.phone || professional.email || whatsappDigits ? (
            <Card>
              <h2 className="mb-3 text-sm font-bold">Contacto</h2>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {professional.phone ? (
                  <li>
                    <a
                      href={`tel:${professional.phone}`}
                      className="flex items-center gap-2 hover:text-primary"
                    >
                      <Phone className="size-4 shrink-0" aria-hidden />
                      {professional.phone}
                    </a>
                  </li>
                ) : null}
                {whatsappDigits ? (
                  <li>
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 hover:text-primary"
                    >
                      <MessageCircle className="size-4 shrink-0" aria-hidden />
                      WhatsApp
                    </a>
                  </li>
                ) : null}
                {professional.email ? (
                  <li>
                    <a
                      href={`mailto:${professional.email}`}
                      className="flex items-center gap-2 break-all hover:text-primary"
                    >
                      <Mail className="size-4 shrink-0" aria-hidden />
                      {professional.email}
                    </a>
                  </li>
                ) : null}
              </ul>
            </Card>
          ) : null}
        </aside>
      </div>

      <ItemSolicitacaoCriar
        dialogOnly
        open={requestOpen}
        onOpenChange={setRequestOpen}
        professionalContext={{
          name: professional.full_name,
          category: professional.category,
        }}
        onSuccess={() => router.push("/solicitacoes")}
      />
    </div>
  )
}
