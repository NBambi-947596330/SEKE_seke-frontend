"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { Sun, Moon, Monitor } from "lucide-react"
import { Button } from "@/components/ui/button"

const subscribe = () => () => {}
/** false no servidor e na hidratação; true depois de montar. */
function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}

export function ThemeToggle() {
  const mounted = useMounted()
  const { theme, setTheme } = useTheme()
  const current = mounted ? theme : undefined

  const cycle = () => {
    if (current === "light") setTheme("dark")
    else if (current === "dark") setTheme("system")
    else setTheme("light")
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={cycle}
      className="size-9 cursor-pointer text-foreground hover:bg-accent"
      title={
        current === "light"
          ? "Tema claro"
          : current === "dark"
            ? "Tema escuro"
            : "Tema do sistema"
      }
      aria-label={
        current === "light"
          ? "Mudar para tema escuro"
          : current === "dark"
            ? "Mudar para tema do sistema"
            : "Mudar para tema claro"
      }
    >
      {current === "light" ? (
        <Sun className="size-[18px]" aria-hidden />
      ) : current === "dark" ? (
        <Moon className="size-[18px]" aria-hidden />
      ) : (
        <Monitor className="size-[18px]" aria-hidden />
      )}
    </Button>
  )
}
