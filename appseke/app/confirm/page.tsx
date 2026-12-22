"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { refreshCurrentUser, verifyEmail } from "@/lib/auth-client"
import { getToken } from "@/lib/session"

/** Destino do link de confirmação enviado por e-mail (`/confirm?token=…`). */
export default function ConfirmEmailPage() {
  const didRunRef = useRef(false)
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)

  useEffect(() => {
    if (didRunRef.current) return
    didRunRef.current = true

    void (async () => {
      const token = new URLSearchParams(window.location.search).get("token")?.trim()
      if (!token) {
        setResult({ ok: false, message: "O link de confirmação está incompleto." })
        return
      }
      const outcome = await verifyEmail(token)
      if (outcome.success && getToken()) void refreshCurrentUser()
      setResult(
        outcome.success
          ? { ok: true, message: "O seu e-mail está confirmado." }
          : { ok: false, message: outcome.error }
      )
    })()
  }, [])

  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-md flex-col items-center justify-center text-center">
      <h1 className="text-xl font-semibold text-foreground">Confirmação de e-mail</h1>
      {result ? (
        <>
          <p
            role={result.ok ? "status" : "alert"}
            className={`mt-2 text-sm ${result.ok ? "text-muted-foreground" : "text-destructive"}`}
          >
            {result.message}
          </p>
          <Button asChild className="mt-6">
            <Link href="/">Ir para o início</Link>
          </Button>
        </>
      ) : (
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          A confirmar…
        </p>
      )}
    </div>
  )
}
