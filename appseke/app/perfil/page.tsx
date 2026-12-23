"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BadgeCheck, CalendarDays, Eye, Loader2, MapPin, Pencil } from "lucide-react"
import { HomeSidebarMetrics } from "@/components/home/home-sidebar-metrics"
import { PersonalInfoForm } from "@/components/profile/personal-info-form"
import { ProfessionalProfileForm } from "@/components/profile/professional-profile-form"
import { ProfileLayoutSkeleton } from "@/components/profile/profile-layout-skeleton"
import {
  ProfileUserPostsCard,
  ProfileUserPostsPanel,
} from "@/components/profile/profile-user-posts-card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { ACCOUNT_ROLE_LABELS } from "@/lib/account-role"
import { refreshCurrentUser } from "@/lib/auth-client"
import { fetchProfessionalProfile, updateCover } from "@/lib/professional-client"
import { fetchProfileStats, updateAvatar } from "@/lib/profile-client"
import { ACCEPTED_IMAGES } from "@/lib/storage-client"
import { useAccountRole } from "@/lib/use-account-role"
import { useAuth } from "@/lib/use-auth"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import type { ProfessionalProfile, ProfileStats, User } from "@/types/api"

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border/45 bg-card p-5 text-card-foreground">
      <h2 className="mb-4 border-b border-border/40 pb-3 text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Botão de lápis que escolhe uma imagem. */
function ImagePicker({
  label,
  busy,
  className,
  onPick,
}: {
  label: string
  busy: boolean
  className: string
  onPick: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <button
        type="button"
        aria-label={label}
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={`absolute cursor-pointer rounded-full border border-border/60 bg-background/90 p-2 shadow-sm transition-colors hover:bg-accent ${className}`}
      >
        {busy ? (
          <Loader2 size={14} className="animate-spin" aria-hidden />
        ) : (
          <Pencil size={14} aria-hidden />
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGES}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) onPick(file)
        }}
      />
    </>
  )
}

function formatDate(iso: string | null | undefined): string | null {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString("pt-PT", { month: "long", year: "numeric" })
}

export default function PerfilPage() {
  const router = useRouter()
  const toast = useToast()
  const { user: sessionUser, isAuthenticated, isLoading: authLoading } = useAuth()
  const { role } = useAccountRole()

  const [profile, setProfile] = useState<User | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [stats, setStats] = useState<ProfileStats | null>(null)
  const [professional, setProfessional] = useState<ProfessionalProfile | null>(null)
  const [professionalError, setProfessionalError] = useState<string | null>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [coverBusy, setCoverBusy] = useState(false)
  const [showPosts, setShowPosts] = useState(false)

  const isProfessional = role === "professional"

  const loadStats = useCallback(async () => {
    const result = await fetchProfileStats()
    if (result.success) setStats(result.data)
  }, [])

  const loadProfile = useCallback(async () => {
    const result = await refreshCurrentUser()
    if (result.success) setProfile(result.data)
    setProfileError(result.success ? null : result.error)
  }, [])

  const loadProfessional = useCallback(async () => {
    const result = await fetchProfessionalProfile()
    if (result.success) setProfessional(result.data)
    setProfessionalError(result.success ? null : result.error)
  }, [])

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace("/auth/login")
  }, [authLoading, isAuthenticated, router])

  // Cargas iniciais: o estado só muda depois das respostas.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isAuthenticated) return
    void loadProfile()
    void loadStats()
  }, [isAuthenticated, loadProfile, loadStats])

  useEffect(() => {
    if (isProfessional) void loadProfessional()
  }, [isProfessional, loadProfessional])
  /* eslint-enable react-hooks/set-state-in-effect */

  if (authLoading || !sessionUser) return <ProfileLayoutSkeleton />

  if (!profile) {
    return profileError ? (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-sm text-destructive" role="alert">
          {profileError}
        </p>
        <Button type="button" className="mt-4" onClick={() => void loadProfile()}>
          Tentar novamente
        </Button>
      </div>
    ) : (
      <ProfileLayoutSkeleton />
    )
  }

  const handleAvatar = async (file: File) => {
    setAvatarBusy(true)
    const result = await updateAvatar(file, role ?? "client")
    setAvatarBusy(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    toast.success("Foto de perfil atualizada.")
    void loadStats()
  }

  const handleCover = async (file: File) => {
    setCoverBusy(true)
    const result = await updateCover(file)
    setCoverBusy(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    setProfessional((prev) => prev && { ...prev, cover_photo_url: result.data })
    toast.success("Imagem de capa atualizada.")
  }

  const avatarSrc = resolveUserAvatarUrl(sessionUser.image)
  const coverSrc = isProfessional ? professional?.cover_photo_url : null
  const location = [profile.municipality, profile.province].filter(Boolean).join(", ")
  const memberSince = formatDate(stats?.member_since)
  const completion = stats?.profile_completion ?? 0

  if (!isProfessional) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6 pb-10 pt-2">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            O meu perfil
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Mantenha os seus dados atualizados para os profissionais o conhecerem.
          </p>
        </header>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <Image
                src={avatarSrc}
                alt=""
                width={80}
                height={80}
                className="size-20 rounded-full bg-muted object-cover"
                priority
                unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
              />
              <ImagePicker
                label="Alterar foto de perfil"
                busy={avatarBusy}
                className="-right-1 -bottom-1"
                onPick={(file) => void handleAvatar(file)}
              />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">{profile.full_name}</h2>
              <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
              {location ? (
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin size={14} aria-hidden />
                  {location}
                </p>
              ) : null}
            </div>
          </div>

          {stats && completion < 100 ? (
            <div className="mt-5 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Perfil {completion}% completo</span>
                {stats.missing_fields.length > 0 ? (
                  <span>Falta: {stats.missing_fields.map((field) => field.label).join(", ")}</span>
                ) : null}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary" style={{ width: `${completion}%` }} />
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="mb-4 text-base font-semibold">Informações pessoais</h2>
          <PersonalInfoForm
            user={profile}
            showCoordinates={false}
            onSaved={(updated) => {
              setProfile((prev) => ({ ...prev, ...updated }))
              void loadStats()
            }}
          />
        </section>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="order-2 space-y-6 lg:order-1 lg:col-span-3">
        {role ? <HomeSidebarMetrics role={role} userId={profile.id} /> : null}
        {isProfessional ? (
          <ProfileUserPostsCard
            active={showPosts}
            onViewPosts={() => setShowPosts(true)}
          />
        ) : null}
        {stats ? (
          <section className="rounded-2xl border border-border/45 bg-card p-5">
            <div className="mb-2 flex items-center justify-between text-sm">
              <p className="font-semibold">Perfil completo</p>
              <span className="tabular-nums">{completion}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary" style={{ width: `${completion}%` }} />
            </div>
            {stats.missing_fields.length > 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Falta: {stats.missing_fields.map((field) => field.label).join(", ")}.
              </p>
            ) : null}
          </section>
        ) : null}
      </aside>

      <div className="order-1 space-y-6 lg:order-2 lg:col-span-9">
        {showPosts ? (
          <ProfileUserPostsPanel
            userId={profile.id}
            authorName={profile.full_name}
            onBack={() => setShowPosts(false)}
          />
        ) : (
          <>
            <section className="overflow-hidden rounded-2xl border border-border/45 bg-card">
              <div className="relative h-28 bg-primary/15 sm:h-40">
                {coverSrc ? (
                  <Image
                    src={coverSrc}
                    alt=""
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : null}
                {isProfessional ? (
                  <ImagePicker
                    label="Alterar imagem de capa"
                    busy={coverBusy}
                    className="top-3 right-3"
                    onPick={(file) => void handleCover(file)}
                  />
                ) : null}
              </div>
              <div className="px-5 pb-6">
                <div className="flex items-end justify-between gap-3">
                  <div className="relative -mt-12 shrink-0">
                    <Image
                      src={avatarSrc}
                      alt=""
                      width={112}
                      height={112}
                      className="size-24 rounded-2xl border-4 border-card bg-muted object-cover sm:size-28"
                      priority
                      unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
                    />
                    <ImagePicker
                      label="Alterar foto de perfil"
                      busy={avatarBusy}
                      className="-right-2 -bottom-2"
                      onPick={(file) => void handleAvatar(file)}
                    />
                  </div>
                  {isProfessional ? (
                    <Button asChild variant="outline" size="sm" className="mt-3">
                      <Link href={`/categoria-profissional/${profile.id}`}>
                        <Eye className="size-4" aria-hidden />
                        Ver perfil público
                      </Link>
                    </Button>
                  ) : null}
                </div>
                <h1 className="mt-4 flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight">
                  {profile.full_name}
                  {isProfessional && professional?.is_verified ? (
                    <BadgeCheck className="size-5 text-primary" aria-label="Verificado" />
                  ) : null}
                </h1>
                <p className="text-sm text-muted-foreground">{profile.email}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  {role ? <span>{ACCOUNT_ROLE_LABELS[role]}</span> : null}
                  {location ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={14} aria-hidden />
                      {location}
                    </span>
                  ) : null}
                  {memberSince ? (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={14} aria-hidden />
                      Desde {memberSince}
                    </span>
                  ) : null}
                </div>
              </div>
            </section>

            <Card title="Informações pessoais">
              <PersonalInfoForm
                user={profile}
                onSaved={(updated) => {
                  setProfile((prev) => ({ ...prev, ...updated }))
                  void loadStats()
                }}
              />
            </Card>

            {isProfessional ? (
              <Card title="Perfil profissional">
                {professional ? (
                  <ProfessionalProfileForm
                    profile={professional}
                    onSaved={(updated) =>
                      setProfessional((prev) => ({ ...prev, ...updated }))
                    }
                  />
                ) : professionalError ? (
                  <div className="py-6 text-center">
                    <p className="text-sm text-destructive" role="alert">
                      {professionalError}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => void loadProfessional()}
                    >
                      Tentar novamente
                    </Button>
                  </div>
                ) : (
                  <Loader2
                    className="mx-auto my-8 size-5 animate-spin text-muted-foreground"
                    aria-label="A carregar"
                  />
                )}
              </Card>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
