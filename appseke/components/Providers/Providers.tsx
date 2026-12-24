"use client"

import { ThemeProvider } from "next-themes"
import { ReactNode, useEffect } from "react"
import { Toaster } from "@/components/ui/sonner"
import { VideoFeedGalleryProvider } from "@/components/video-feed-gallery/video-feed-gallery-provider"
import { refreshCurrentUser } from "@/lib/auth-client"
import { getToken, markSessionValidated } from "@/lib/session"
import { RoleThemeSync } from "@/components/Providers/role-theme-sync"

export function Providers({ children }: { children: ReactNode }) {
  // No arranque valida a sessão guardada e atualiza os papéis da conta.
  useEffect(() => {
    if (getToken()) void refreshCurrentUser()
    else markSessionValidated()
  }, [])

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <RoleThemeSync />
      <VideoFeedGalleryProvider>
        {children}
      </VideoFeedGalleryProvider>
      <Toaster position="top-right" closeButton />
    </ThemeProvider>
  )
}
