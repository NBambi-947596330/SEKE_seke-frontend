"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { toast } from "@/components/ui/toaster"
import {
  completeGoogleAuth,
  takeGoogleFromRegister,
} from "@/lib/google-auth-client"

export default function GoogleCallbackPage() {
  const router = useRouter()
  const didRunRef = useRef(false)

  useEffect(() => {
    // O `code` do Google só pode ser usado uma vez.
    if (didRunRef.current) return
    didRunRef.current = true

    void (async () => {
      const params = new URLSearchParams(window.location.search)
      const code = params.get("code")
      const state = params.get("state")
      const fromRegister = takeGoogleFromRegister()

      if (params.get("error") || !code || !state) {
        toast.error("O login com Google foi cancelado ou recusado.")
        router.replace("/auth/login")
        return
      }

      const result = await completeGoogleAuth(code, state)
      if (!result.success) {
        toast.error(result.error)
        router.replace("/auth/login")
        return
      }
      toast.success("Login com Google realizado com sucesso.")
      const needsAccountType =
        fromRegister && !result.data.roles?.includes("professional")
      router.replace(needsAccountType ? "/auth/register/tipo-conta" : "/")
    })()
  }, [router])

  return (
    <div className="w-full max-w-md text-center">
      <h1 className="text-xl font-semibold text-foreground">Entrar com Google</h1>
      <p className="mt-2 text-sm text-muted-foreground">A concluir a sessão…</p>
    </div>
  )
}
