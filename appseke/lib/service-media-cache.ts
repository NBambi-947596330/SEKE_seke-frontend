import { fetchServiceMedia } from "@/lib/orders-client"

/**
 * Cada foto é lida com o token da sessão e convertida num `blob:` local.
 * O endereço original (que inclui identificadores do cliente) nunca é exposto.
 */
const urls = new Map<string, Promise<string>>()

export function loadServiceMediaUrl(mediaId: string): Promise<string> {
  const cached = urls.get(mediaId)
  if (cached) return cached

  const request = fetchServiceMedia(mediaId).then((outcome) => {
    if (!outcome.success) throw new Error(outcome.error)
    return URL.createObjectURL(outcome.data)
  })
  const tracked = request.catch((error) => {
    urls.delete(mediaId)
    throw error
  })
  urls.set(mediaId, tracked)
  return tracked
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
