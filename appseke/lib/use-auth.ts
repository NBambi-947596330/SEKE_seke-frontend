"use client"

import { useMemo, useSyncExternalStore } from "react"
import {
  SERVER_SNAPSHOT,
  getSessionSnapshot,
  parseSessionSnapshot,
  subscribeSession,
  type StoredUser,
} from "@/lib/session"

export function useSessionState() {
  const snapshot = useSyncExternalStore(
    subscribeSession,
    getSessionSnapshot,
    () => SERVER_SNAPSHOT
  )
  return useMemo(() => parseSessionSnapshot(snapshot), [snapshot])
}

export function useAuth(): {
  isAuthenticated: boolean
  user: StoredUser | null
  isLoading: boolean
} {
  const { ready, hasToken, user } = useSessionState()
  const isAuthenticated = hasToken && user !== null
  return {
    isAuthenticated,
    user: isAuthenticated ? user : null,
    isLoading: !ready,
  }
}
