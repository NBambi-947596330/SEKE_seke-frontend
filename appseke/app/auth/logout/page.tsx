"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { logout } from "@/lib/auth-client"

export default function LogoutPage() {
  const router = useRouter()
  const didRunRef = useRef(false)

  useEffect(() => {
    if (didRunRef.current) return
    didRunRef.current = true
    void logout().then(() => router.replace("/auth/login"))
  }, [router])

  return (
    <div className="w-full max-w-md text-center">
      <h1 className="text-xl font-semibold text-foreground">A terminar sessão…</h1>
      <p className="mt-2 text-sm text-muted-foreground">Só um instante.</p>
    </div>
  )
}
