"use client"

import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { AlertCircle, Briefcase, PanelLeft, RefreshCcw, Users } from "lucide-react"
import { HomeBecomeClientCard } from "@/components/home/home-become-client-card"
import { ClientHome } from "@/components/home/client-home"
import { ProfessionalHome } from "@/components/home/professional-home"
import {
  HomeFeedPostSkeleton,
  HomeFeedSkeleton,
} from "@/components/home/home-feed-skeleton"
import { HomeFindProfessionalCard } from "@/components/home/home-find-professional-card"
import { HomeProfessionalAvailability } from "@/components/home/home-professional-availability"
import { HomeSidebarMetrics } from "@/components/home/home-sidebar-metrics"
import { HomeSidebarPanel } from "@/components/home/home-sidebar-panel"
import { HomeUserProfileCard } from "@/components/home/home-user-profile-card"
import HeroSection from "@/components/itemheaderpost/itemheaderpost"
import SolicitacaoCliente from "@/components/itempostclients/itempostclient"
import { ItemPostCriar } from "@/components/itempostcriar/itempostcriar"
import ItemPostProfissonal from "@/components/itempostprofissional/itempostprofissional"
import { ItemPropostaEnviar } from "@/components/itempropostaenviar/itempropostaenviar"
import { ItemPropostasGerir } from "@/components/itempropostasgerir/itempropostasgerir"
import { ItemSolicitacaoCriar } from "@/components/itemsolicitacaocriar/itemsolicitacaocriar"
import { Button } from "@/components/ui/button"
import { useVideoFeedGallery } from "@/components/video-feed-gallery/video-feed-gallery-provider"
import { categoryName } from "@/lib/categories"
import { fetchHomeFeed } from "@/lib/feed-client"
import { postToFeedRow, serviceToFeedRow } from "@/lib/feed-map"
import { fetchHomeServices } from "@/lib/orders-client"
import { fetchProfessionals } from "@/lib/professionals-client"
import { useAccountRole } from "@/lib/use-account-role"
import { useAuth } from "@/lib/use-auth"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { cn } from "@/lib/utils"
import type { PublicProfessional, Service } from "@/types/api"
import type { FeedItem } from "@/types/home-feed"
import type { PostDetail } from "@/types/post"

const FEED_LIMIT = 20
const SERVICES_LIMIT = 20

const FILTERS = ["todos", "solicitacoes", "profissionais"] as const
type Filter = (typeof FILTERS)[number]

function FeedErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="py-10 text-center" role="alert">
      <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" aria-hidden />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button type="button" onClick={onRetry} className="mt-5">
        <RefreshCcw className="size-4" aria-hidden />
        Tentar novamente
      </Button>
    </div>
  )
}

/** Publicações do feed, por páginas. */
function useFeedPosts(sessionKey: string) {
  const [posts, setPosts] = useState<PostDetail[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void fetchHomeFeed(page, FEED_LIMIT).then((result) => {
      if (cancelled) return
      if (result.success) {
        const { posts: items, hasMore: more } = result.data
        setPosts((prev) => {
          if (page === 1) return items
          const known = new Set(prev.map((post) => post.id))
          return [...prev, ...items.filter((post) => !known.has(post.id))]
        })
        setHasMore(more)
        setError(null)
      } else {
        setError(result.error)
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [page, reloadKey, sessionKey])

  return {
    posts,
    page,
    hasMore,
    loading,
    error,
    loadMore: () => {
      setLoading(true)
      setPage((prev) => prev + 1)
    },
    retry: () => {
      setLoading(true)
      setReloadKey((prev) => prev + 1)
    },
    // O feed fica 60 s em cache no servidor: inserir em vez de recarregar.
    prepend: (post: PostDetail) => setPosts((prev) => [post, ...prev]),
    remove: (postId: string) =>
      setPosts((prev) => prev.filter((post) => post.id !== postId)),
  }
}

function HomeInner() {
  const { user, isLoading: authLoading } = useAuth()
  const { role, roles, isLoading: roleLoading } = useAccountRole()
  const searchParams = useSearchParams()
  const showingCommunity = searchParams.get("filtro") === "profissionais"

  if (!authLoading && !roleLoading && !showingCommunity) {
    if (role === "client") {
      return <ClientHome userId={user?.id ?? null} userName={user?.name ?? ""} />
    }
    if (role === "professional") {
      return (
        <ProfessionalHome
          userId={user?.id ?? null}
          userName={user?.name ?? ""}
          canBecomeClient={!roles.includes("client")}
        />
      )
    }
  }

  return <CommunityHome />
}

function CommunityHome() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const { role, roles, isLoading: roleLoading } = useAccountRole()
  const viewerId = user?.id ?? null
  const { syncFromPosts } = useVideoFeedGallery()

  const urlFilter = searchParams.get("filtro")
  const filter: Filter = FILTERS.find((item) => item === urlFilter) ?? "todos"
  const setFilter = (next: Filter) =>
    router.replace(next === "todos" ? "/" : `/?filtro=${next}`, { scroll: false })

  const feed = useFeedPosts(viewerId ?? "visitante")

  const [services, setServices] = useState<Service[]>([])
  const [proposedIds, setProposedIds] = useState<Set<string>>(new Set())
  const [servicesPage, setServicesPage] = useState(1)
  const [servicesTotal, setServicesTotal] = useState(0)
  const [servicesHasMore, setServicesHasMore] = useState(false)
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState<string | null>(null)
  const [servicesReload, setServicesReload] = useState(0)

  const [professionals, setProfessionals] = useState<PublicProfessional[]>([])
  const [proposalFor, setProposalFor] = useState<Service | null>(null)
  const [managing, setManaging] = useState<Service | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!role) return
    let cancelled = false
    void fetchHomeServices({
      role,
      viewerId,
      page: servicesPage,
      limit: SERVICES_LIMIT,
    }).then((result) => {
      if (cancelled) return
      if (result.success) {
        const { services: items, proposedServiceIds, total, hasMore } = result.data
        setServices((prev) => {
          if (servicesPage === 1) return items
          const known = new Set(prev.map((item) => item.id))
          return [...prev, ...items.filter((item) => !known.has(item.id))]
        })
        if (servicesPage === 1) setProposedIds(new Set(proposedServiceIds))
        setServicesTotal(total)
        setServicesHasMore(hasMore)
        setServicesError(null)
      } else {
        setServicesError(result.error)
      }
      setServicesLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [role, viewerId, servicesPage, servicesReload])

  useEffect(() => {
    let cancelled = false
    void fetchProfessionals({ page: 1, limit: 4, onlyAvailable: true }).then(
      (result) => {
        if (!cancelled && result.success) setProfessionals(result.data.professionals)
      }
    )
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    syncFromPosts(feed.posts, { page: feed.page, hasMore: feed.hasMore })
  }, [feed.posts, feed.page, feed.hasMore, syncFromPosts])

  const reloadServices = useCallback(() => {
    setServicesPage(1)
    setServicesReload((prev) => prev + 1)
  }, [])

  // Sem sessão não há pedidos: a API não os lista publicamente.
  const visibleServices = useMemo(() => (role ? services : []), [role, services])

  const items = useMemo((): FeedItem[] => {
    const postItems = feed.posts.map((post): FeedItem => ({
      tipo: "profissional",
      id: post.id,
      data: postToFeedRow(post),
    }))
    const serviceItems = visibleServices.map((service): FeedItem => ({
      tipo: "solicitacao",
      id: service.id,
      data: serviceToFeedRow(service),
    }))
    if (filter === "solicitacoes") return serviceItems
    if (filter === "profissionais") return postItems
    return [...postItems, ...serviceItems]
  }, [feed.posts, visibleServices, filter])

  const showsPosts = filter !== "solicitacoes"
  const showsServices = filter !== "profissionais" && !!role
  const loading =
    (showsPosts && feed.loading) ||
    (showsServices && servicesLoading) ||
    (filter === "solicitacoes" && roleLoading)
  const servicesLabel = role === "client" ? "Pedidos" : "Oportunidades"

  const emptyMessage =
    filter === "solicitacoes" && !role
      ? "Inicie sessão como profissional para ver os pedidos dos clientes."
      : filter === "solicitacoes"
        ? role === "client"
          ? "Ainda não publicou nenhum pedido."
          : "Não há pedidos abertos neste momento."
        : "Ainda não há publicações."

  const filterClass = (active: boolean) =>
    cn(
      "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
      active
        ? "bg-primary text-primary-foreground"
        : "bg-secondary text-secondary-foreground hover:bg-accent"
    )

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="fixed left-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 inline-flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-opacity hover:opacity-90 lg:hidden"
        aria-label="Abrir resumo"
      >
        <PanelLeft className="size-5" aria-hidden />
      </button>

      <HomeSidebarPanel
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isAuthenticated={isAuthenticated}
        authLoading={authLoading}
        accountRole={role}
        accountRoleLoading={roleLoading}
        userId={viewerId}
      />

      <div className="flex items-start gap-6">
        <aside className="sticky top-20 z-10 hidden w-[342px] shrink-0 space-y-4 self-start lg:block">
          <HomeUserProfileCard />
          <HomeFindProfessionalCard variant="sidebar" />
          {role === "professional" ? <HomeProfessionalAvailability /> : null}
          {role ? <HomeSidebarMetrics role={role} userId={viewerId} /> : null}
        </aside>

        <main className="min-w-0 flex-1">
          <div className="rounded-md border border-border bg-card">
            <div className="px-2 py-2">
              <HeroSection />
            </div>

            {role ? (
              <div className="mt-2 mb-6 px-4 sm:px-6">
                {role === "client" ? (
                  <ItemSolicitacaoCriar
                    onSuccess={(service) => {
                      setServices((prev) => [service, ...prev])
                      setServicesTotal((prev) => prev + 1)
                    }}
                  />
                ) : (
                  <ItemPostCriar onSuccess={feed.prepend} />
                )}
              </div>
            ) : null}

            <div className="mt-2 px-4 sm:px-6">
              <h2 className="mb-3 text-base font-semibold text-foreground">Ver</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-pressed={filter === "todos"}
                  onClick={() => setFilter("todos")}
                  className={filterClass(filter === "todos")}
                >
                  Todos
                </button>
                <button
                  type="button"
                  aria-pressed={filter === "solicitacoes"}
                  aria-label={servicesLabel}
                  onClick={() => setFilter("solicitacoes")}
                  className={filterClass(filter === "solicitacoes")}
                >
                  <Users size={16} aria-hidden />
                  <span className="hidden md:inline">{servicesLabel}</span>
                  {role ? <span>({servicesTotal})</span> : null}
                </button>
                <button
                  type="button"
                  aria-pressed={filter === "profissionais"}
                  aria-label="Publicações"
                  onClick={() => setFilter("profissionais")}
                  className={filterClass(filter === "profissionais")}
                >
                  <Briefcase size={16} aria-hidden />
                  <span className="hidden md:inline">Publicações</span>
                </button>
              </div>
            </div>

            <div className="px-4 pb-4 sm:px-6">
              {items.map((item) => (
                <div key={`${item.tipo}-${item.id}`} className="py-4">
                  {item.tipo === "solicitacao" ? (
                    <SolicitacaoCliente
                      {...item.data}
                      hasMyProposal={proposedIds.has(item.id)}
                      onSendProposal={
                        role === "professional"
                          ? () =>
                              setProposalFor(
                                services.find((service) => service.id === item.id) ?? null
                              )
                          : undefined
                      }
                      onViewProposals={
                        role === "client"
                          ? () =>
                              setManaging(
                                services.find((service) => service.id === item.id) ?? null
                              )
                          : undefined
                      }
                    />
                  ) : (
                    <ItemPostProfissonal {...item.data} onPostDeleted={feed.remove} />
                  )}
                </div>
              ))}

              {loading ? (
                items.length === 0 ? (
                  <HomeFeedSkeleton count={3} />
                ) : (
                  <HomeFeedPostSkeleton />
                )
              ) : null}

              {!loading && showsPosts && feed.error ? (
                <FeedErrorState message={feed.error} onRetry={feed.retry} />
              ) : null}
              {!loading && showsServices && servicesError ? (
                <FeedErrorState
                  message={servicesError}
                  onRetry={() => {
                    setServicesLoading(true)
                    setServicesReload((prev) => prev + 1)
                  }}
                />
              ) : null}

              {!loading &&
              items.length === 0 &&
              !(showsPosts && feed.error) &&
              !(showsServices && servicesError) ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  {emptyMessage}
                </p>
              ) : null}

              {!loading ? (
                <div className="flex flex-wrap justify-center gap-3 empty:hidden">
                  {showsPosts && feed.hasMore && !feed.error ? (
                    <Button type="button" variant="outline" onClick={feed.loadMore}>
                      Carregar mais publicações
                    </Button>
                  ) : null}
                  {showsServices && servicesHasMore && !servicesError ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setServicesLoading(true)
                        setServicesPage((prev) => prev + 1)
                      }}
                    >
                      Carregar mais pedidos
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </main>

        <aside className="sticky top-20 z-10 hidden w-[342px] shrink-0 space-y-4 self-start lg:block">
          {role && !roles.includes("client") ? (
            <HomeBecomeClientCard
              onActivated={() => {
                setServices([])
                setServicesLoading(true)
                reloadServices()
              }}
            />
          ) : null}

          <div className="rounded-md border border-border bg-card">
            <h3 className="border-b border-border p-4 text-base font-semibold">
              Profissionais disponíveis
            </h3>
            <div className="space-y-4 p-4">
              {professionals.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Ainda não há profissionais disponíveis.
                </p>
              ) : (
                professionals.map((professional) => {
                  const avatarSrc = resolveUserAvatarUrl(professional.profile_photo_url)
                  return (
                    <div key={professional.id} className="flex items-center gap-3">
                      <Image
                        src={avatarSrc}
                        alt=""
                        width={32}
                        height={32}
                        className="size-8 shrink-0 rounded-full bg-secondary object-cover"
                        unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">
                          {professional.full_name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {professional.title ??
                            categoryName(professional.category) ??
                            "Profissional"}
                        </p>
                      </div>
                      <Link
                        href={`/categoria-profissional/${professional.id}`}
                        className="shrink-0 text-xs font-medium text-primary hover:underline"
                      >
                        Ver perfil
                      </Link>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </aside>
      </div>

      {proposalFor ? (
        <ItemPropostaEnviar
          serviceId={proposalFor.id}
          servico={proposalFor.title}
          open
          onOpenChange={(open) => {
            if (!open) setProposalFor(null)
          }}
          onSuccess={() => {
            setProposedIds((prev) => new Set(prev).add(proposalFor.id))
            setProposalFor(null)
          }}
        />
      ) : null}

      {managing ? (
        <ItemPropostasGerir
          serviceId={managing.id}
          servico={managing.title}
          open
          onOpenChange={(open) => {
            if (!open) setManaging(null)
          }}
          onChanged={reloadServices}
        />
      ) : null}
    </div>
  )
}

export default function Home() {
  return (
    <Suspense
      fallback={<div className="p-6 text-sm text-muted-foreground">A carregar…</div>}
    >
      <HomeInner />
    </Suspense>
  )
}
