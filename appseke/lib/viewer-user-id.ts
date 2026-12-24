"use client"

import { useAuth } from "@/lib/use-auth"

export function sameUserId(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  const left = a?.trim()
  return !!left && left === b?.trim()
}

export function useViewerUserId(): string | null {
  return useAuth().user?.id ?? null
}
