import type { MetadataRoute } from "next"
import { fetchSitemapData } from "@/lib/public-api"
import { absoluteUrl } from "@/lib/site"

// É recalculado a partir das leituras públicas em cache (5 min).
export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { professionals, posts } = await fetchSitemapData()
  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    {
      url: absoluteUrl("/categoria-profissional"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/termos-de-uso"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: absoluteUrl("/politica-de-privacidade"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ]

  return [
    ...staticPages,
    ...professionals.map((professional) => ({
      url: absoluteUrl(`/categoria-profissional/${professional.id}`),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/posts/${post.id}`),
      lastModified: new Date(post.created_at),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ]
}
