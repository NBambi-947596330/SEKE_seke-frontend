"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Briefcase, Loader2, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useToast } from "@/components/ui/toaster"
import {
  ItemProfessionalRegister,
  type ProfessionalRegisterPayload,
} from "@/components/itemprofessionalregister/itemprofessionalregister"
import { persistActiveAccountRole, type AccountRole } from "@/lib/account-role"
import { addRole } from "@/lib/auth-client"
import { createProfessionalProfile } from "@/lib/professional-client"
import { updateProfile } from "@/lib/profile-client"
import { useAuth } from "@/lib/use-auth"
import { cn } from "@/lib/utils"

const OPTIONS = [
  {
    role: "professional",
    title: "Profissional",
    description: "Ofereça os seus serviços",
    icon: Briefcase,
  },
  {
    role: "client",
    title: "Cliente",
    description: "Contrate profissionais",
    icon: User,
  },
] as const

/** Passo a seguir ao registo, já com sessão: tipo de conta e perfil profissional. */
export function ItemChooseRole() {
  const router = useRouter()
  const toast = useToast()
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const [selected, setSelected] = useState<AccountRole | null>(null)
  const [step, setStep] = useState<"choose" | "profile">("choose")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace("/auth/register")
  }, [authLoading, isAuthenticated, router])

  const finish = (message: string) => {
    router.replace("/")
    toast.success(message)
  }

  const handleContinue = async () => {
    if (!selected) return
    if (selected === "client") {
      // A conta já nasce como cliente.
      persistActiveAccountRole("client")
      finish("Conta de cliente pronta a usar.")
      return
    }

    setSaving(true)
    const result = await addRole("professional")
    setSaving(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    setStep("profile")
  }

  const handleProfile = async (payload: ProfessionalRegisterPayload) => {
    setSaving(true)
    try {
      const { bio, province, municipality, ...profile } = payload
      const profileResult = await createProfessionalProfile(profile)
      if (!profileResult.success) {
        toast.error(profileResult.error)
        return
      }
      const userResult = await updateProfile({ bio, province, municipality })
      if (!userResult.success) {
        toast.error(userResult.error)
        return
      }
      finish("Perfil profissional criado.")
    } finally {
      setSaving(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <Loader2
        className="mx-auto my-16 size-6 animate-spin text-primary"
        aria-label="A carregar"
      />
    )
  }

  if (step === "profile") {
    return (
      <ItemProfessionalRegister
        isLoading={saving}
        onSubmit={(payload) => void handleProfile(payload)}
        onSkip={() =>
          finish("Conta profissional criada. Pode completar o perfil mais tarde.")
        }
      />
    )
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="gap-2">
        <CardTitle className="text-2xl" id="account-type-title">
          Como vai usar a Seke?
        </CardTitle>
        <CardDescription>
          A sua conta está criada. Escolha o tipo de conta para continuar. Pode
          ativar o outro mais tarde nas configurações.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          role="radiogroup"
          aria-labelledby="account-type-title"
        >
          {OPTIONS.map(({ role, title, description, icon: Icon }) => {
            const active = selected === role
            return (
              <button
                key={role}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={saving}
                onClick={() => setSelected(role)}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                  active
                    ? "border-primary bg-primary/5"
                    : "border-border bg-muted/50 hover:border-primary/50"
                )}
              >
                <Icon
                  className={cn(
                    "mt-0.5 size-5 shrink-0",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                  aria-hidden
                />
                <span>
                  <span className="block font-semibold text-foreground">{title}</span>
                  <span className="block text-sm text-muted-foreground">
                    {description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        <Button
          type="button"
          className="w-full"
          disabled={!selected || saving}
          onClick={() => void handleContinue()}
        >
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {saving ? "A guardar…" : "Continuar"}
        </Button>
      </CardContent>
    </Card>
  )
}
