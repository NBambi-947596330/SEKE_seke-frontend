"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"
import { toast } from "@/components/ui/toaster"
import { resetPasswordWithToken } from "@/lib/auth-client"
import { validatePassword } from "@/lib/validation"

function ResetPasswordForm() {
  const router = useRouter()
  const token = useSearchParams().get("token")?.trim() ?? ""
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const problem = validatePassword(password)
    if (problem) {
      toast.error(problem)
      return
    }
    if (password !== confirm) {
      toast.error("As senhas não coincidem.")
      return
    }

    setSaving(true)
    const result = await resetPasswordWithToken(token, password)
    setSaving(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    toast.success("Senha atualizada. Inicie sessão com a nova senha.")
    router.replace("/auth/login")
  }

  if (!token) {
    return (
      <div className="text-center">
        <p className="text-sm text-destructive" role="alert">
          O link de recuperação está incompleto.
        </p>
        <Button asChild className="mt-6">
          <Link href="/auth/sendphone">Pedir novo código</Link>
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="reset-password">Nova senha</Label>
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={saving}
          required
        />
        <p className="text-xs text-muted-foreground">
          Mínimo 8 caracteres, com letras e números.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="reset-password-confirm">Confirmar senha</Label>
        <PasswordInput
          id="reset-password-confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          disabled={saving}
          required
        />
      </div>
      <Button type="submit" disabled={saving}>
        {saving ? "A atualizar…" : "Atualizar senha"}
      </Button>
    </form>
  )
}

/** Destino do link de recuperação enviado por e-mail (`/reset-password?token=…`). */
export default function ResetPasswordPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-sm flex-col justify-center">
      <h1 className="mb-6 text-center text-xl font-semibold text-foreground">
        Redefinir senha
      </h1>
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
