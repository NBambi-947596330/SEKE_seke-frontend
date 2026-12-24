import "server-only"

import { API_BASE } from "@/lib/seke-api"
import type { FeedPost, PublicProfessional } from "@/types/api"

/**
 * Leituras públicas para metadados, sitemap e imagens de partilha.
 * Só corre no servidor; não envia token nem usa a sessão de ninguém.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const REVALIDATE_SECONDS = 300

async function publicGet<T>(
  fn: string,
  action: string,
  query: Record<string, string | number> = {}
): Promise<T | null> {
  const url = new URL(`${API_BASE}/${fn}`)
  url.searchParams.set("action", action)
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, String(value))
  }
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    })
    if (!res.ok) return null
    const json: unknown = await res.json()
    if (!json || typeof json !== "object") return null
    const root = json as { success?: boolean; data?: T }
    return root.success === true && root.data ? root.data : null
  } catch {
    return null
  }
}

export function isPublicImageUrl(value: string | null | undefined): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim())
}

export async function fetchPublicProfessional(
  id: string
): Promise<PublicProfessional | null> {
  if (!UUID.test(id.trim())) return null
  const data = await publicGet<{ professional?: PublicProfessional }>(
    "iam-professional",
    "get-public-profile",
    { id: id.trim() }
  )
  return data?.professional?.id ? data.professional : null
}

export async function fetchPublicPost(id: string): Promise<FeedPost | null> {
  if (!UUID.test(id.trim())) return null
  const data = await publicGet<{ post?: FeedPost }>("posts", "get", {
    post_id: id.trim(),
  })
  return data?.post?.id ? data.post : null
}

export interface PublicSitemapData {
  professionals: PublicProfessional[]
  posts: FeedPost[]
}

/** Tudo o que o sitemap precisa; falhas de rede dão listas vazias, nunca um erro. */
export async function fetchSitemapData(): Promise<PublicSitemapData> {
  const [professionalsData, feed] = await Promise.all([
    publicGet<{ professionals?: PublicProfessional[] }>(
      "iam-professional",
      "list-professionals",
      { page: 1, limit: 100 }
    ),
    publicGet<{ posts?: FeedPost[] }>("iam-feed", "latest", {
      page: 1,
      limit: 50,
    }),
  ])
  return {
    professionals: professionalsData?.professionals ?? [],
    posts: feed?.posts ?? [],
  }
}
