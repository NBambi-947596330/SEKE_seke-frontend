"use client"

import { Suspense, useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { MessageSquare } from "lucide-react"
import { ProfessionalProfile } from "@/components/itemcardprofissionallistcategoria/professional-profile-view"
import { ProfileLayoutSkeleton } from "@/components/profile/profile-layout-skeleton"
import { Button } from "@/components/ui/button"
import { buildMessagesHref } from "@/lib/chat-href"
import { fetchProfessionalById } from "@/lib/professionals-client"
import { useAuth } from "@/lib/use-auth"
import { sameUserId } from "@/lib/viewer-user-id"
import type { PublicProfessional } from "@/types/api"

type State =
  | { status: "loading" }
  | { status: "professional"; professional: PublicProfessional }
  /** A API só tem perfil público de profissionais. */
  | { status: "private" }
  | { status: "error"; message: string }

function UserDetails({ userId, name }: { userId: string; name: string }) {
  const { user, isAuthenticated } = useAuth()
  const [state, setState] = useState<State>({ status: "loading" })

  const load = useCallback(async () => {
    const result = await fetchProfessionalById(userId)
    if (result.success) {
      setState({ status: "professional", professional: result.data })
    } else if (result.statusCode === 404) {
      setState({ status: "private" })
    } else {
      setState({ status: "error", message: result.error })
    }
  }, [userId])

  useEffect(() => {
    // Carga inicial: o estado só muda depois da resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  if (state.status === "loading") return <ProfileLayoutSkeleton />
  if (state.status === "professional") {
    return <ProfessionalProfile professional={state.professional} />
  }

  const isOwnProfile = sameUserId(user?.id, userId)

  return (
    <div className="mx-auto w-full max-w-md py-16 text-center">
      <h1 className="text-xl font-semibold text-foreground">{name || "Utilizador"}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {state.status === "error"
          ? state.message
          : "Este utilizador não tem um perfil público."}
      </p>
      <div className="mt-6 flex justify-center">
        {state.status === "error" ? (
          <Button type="button" onClick={() => void load()}>
            Tentar novamente
          </Button>
        ) : isOwnProfile ? (
          <Button asChild variant="outline">
            <Link href="/perfil">Ver o meu perfil</Link>
          </Button>
        ) : isAuthenticated ? (
          <Button asChild>
            <Link href={buildMessagesHref({ id: userId, name })}>
              <MessageSquare className="size-4" aria-hidden />
              Enviar mensagem
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function DetalhesUserContent() {
  const searchParams = useSearchParams()
  const userId = searchParams.get("userId")?.trim() ?? ""
  const name = searchParams.get("name")?.trim() ?? ""

  if (!userId) {
    return (
      <p className="py-16 text-center text-muted-foreground">
        Abra um perfil a partir de uma publicação.
      </p>
    )
  }
  return <UserDetails key={userId} userId={userId} name={name} />
}

export default function DetalhesUserPage() {
  return (
    <Suspense fallback={<ProfileLayoutSkeleton />}>
      <DetalhesUserContent />
    </Suspense>
  )
}
