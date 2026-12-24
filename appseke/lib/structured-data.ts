import { categoryName } from "@/lib/categories"
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site"
import type { PublicProfessional } from "@/types/api"

/** Dados estruturados do perfil público (Google). Sem avaliações inventadas. */
export function professionalJsonLd(professional: PublicProfessional) {
  const activity =
    professional.title?.trim() ||
    categoryName(professional.category) ||
    "Profissional"
  const url = absoluteUrl(`/categoria-profissional/${professional.id}`)

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    inLanguage: "pt-AO",
    mainEntity: {
      "@type": "Person",
      name: professional.full_name,
      url,
      jobTitle: activity,
      description:
        professional.description?.trim() ||
        professional.bio?.trim() ||
        `${professional.full_name} — ${activity} na Seke.`,
      ...(professional.skills.length > 0 ? { knowsAbout: professional.skills } : {}),
      ...(professional.province || professional.municipality
        ? {
            address: {
              "@type": "PostalAddress",
              addressCountry: "AO",
              addressRegion: professional.province ?? undefined,
              addressLocality: professional.municipality ?? undefined,
            },
          }
        : {}),
      ...(professional.hourly_rate !== null
        ? {
            makesOffer: {
              "@type": "Offer",
              priceCurrency: "AOA",
              price: professional.hourly_rate,
              itemOffered: { "@type": "Service", name: activity },
            },
          }
        : {}),
    },
  }
}

/** Identidade do site na página inicial. */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description: SITE_DESCRIPTION,
    inLanguage: "pt-AO",
  }
}

/** Serialização segura para dentro de um <script>. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
