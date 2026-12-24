import { fetchServiceMedia } from "@/lib/orders-client"
import { fetchChatMedia } from "@/lib/chat-client"

/**
 * Cada foto é lida com o token da sessão e convertida num `blob:` local.
 * O endereço original (que inclui identificadores do cliente) nunca é exposto.
 */
const urls = new Map<string, Promise<string>>()

function loadProtectedMediaUrl(kind: "service" | "chat", mediaId: string): Promise<string> {
  const key = `${kind}:${mediaId}`
  const cached = urls.get(key)
  if (cached) return cached

  const request = (kind === "chat" ? fetchChatMedia(mediaId) : fetchServiceMedia(mediaId)).then((outcome) => {
    if (!outcome.success) throw new Error(outcome.error)
    return URL.createObjectURL(outcome.data)
  })
  const tracked = request.catch((error) => {
    urls.delete(key)
    throw error
  })
  urls.set(key, tracked)
  return tracked
}

export function loadServiceMediaUrl(mediaId: string): Promise<string> {
  return loadProtectedMediaUrl("service", mediaId)
}

export function loadChatMediaUrl(mediaId: string): Promise<string> {
  return loadProtectedMediaUrl("chat", mediaId)
}

export function clearServiceMediaUrls(): void {
  for (const pending of urls.values()) {
    void pending.then((url) => URL.revokeObjectURL(url)).catch(() => {})
  }
  urls.clear()
}

if (typeof window !== "undefined") {
  window.addEventListener("seke-session-cleared", clearServiceMediaUrls)
}
