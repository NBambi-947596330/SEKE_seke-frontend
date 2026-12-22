"use client"

import { useState } from "react"
import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { addRole } from "@/lib/auth-client"

/** Para contas só com o papel profissional. */
export function HomeBecomeClientCard({ onActivated }: { onActivated: () => void }) {
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  const handleActivate = async () => {
    setLoading(true)
    const result = await addRole("client")
    setLoading(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    toast.success("Perfil de cliente ativado e em uso.")
    onActivated()
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ShoppingBag className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground">
            Quer também ser cliente?
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Ative o perfil de cliente para contratar serviços.
          </p>
        </div>
      </div>
      <Button
        type="button"
        onClick={() => void handleActivate()}
        disabled={loading}
        size="sm"
        className="w-full"
      >
        {loading ? "A ativar…" : "Ativar perfil de cliente"}
      </Button>
    </div>
  )
}
