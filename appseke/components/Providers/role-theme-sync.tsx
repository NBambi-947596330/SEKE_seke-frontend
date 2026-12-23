"use client"

import { useEffect } from "react"
import { useAccountRole } from "@/lib/use-account-role"

/**
 * Marca o papel ativo no <html>. O CSS usa isso para mudar a paleta:
 * azul para cliente e azul-noite/dourado para profissional.
 */
export function RoleThemeSync() {
  const { role } = useAccountRole()

  useEffect(() => {
    const root = document.documentElement
    if (role === "professional" || role === "client") {
      root.dataset.accountRole = role
    } else {
      delete root.dataset.accountRole
    }
    return () => {
      delete root.dataset.accountRole
    }
  }, [role])

  return null
}
