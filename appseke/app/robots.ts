import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"

/** O público é indexável; contas, mensagens e páginas privadas não. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/auth/",
          "/configuracoes",
          "/solicitacoes",
          "/propostas",
          "/perfil",
          "/chat",
          "/profissional/",
          "/confirm",
          "/reset-password",
          "/detalhesuser",
          "/pesquisa",
          "/api/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
