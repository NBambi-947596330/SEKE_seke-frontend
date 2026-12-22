import { api, assertUuid, toOutcome, type Outcome } from "@/lib/seke-api"
import type { PublicProfessional } from "@/types/api"

/** Aceita o ID do utilizador ou do perfil. */
export function fetchProfessionalById(
  id: string
): Promise<Outcome<PublicProfessional>> {
  return toOutcome(async () => {
    const { professional } = await api<{ professional: PublicProfessional }>(
      "iam-professional",
      "get-public-profile",
      { auth: false, query: { id: assertUuid(id, "Profissional") } }
    )
    return professional
  })
}

export interface ProfessionalsQuery {
  page: number
  limit: number
  category?: string | null
  max_rate?: number | null
  /** A API só filtra por `true`. */
  onlyAvailable?: boolean
}

/**
 * Lista pública de profissionais. A província não é enviada: a API filtra-a
 * depois de paginar e com texto exato, o que o filtro da UI já faz melhor.
 */
export function fetchProfessionals(
  query: ProfessionalsQuery
): Promise<Outcome<{ professionals: PublicProfessional[]; hasMore: boolean }>> {
  return toOutcome(async () => {
    const data = await api<{
      professionals: PublicProfessional[]
      pagination: { has_more: boolean }
    }>("iam-professional", "list-professionals", {
      auth: false,
      query: {
        page: query.page,
        limit: query.limit,
        category: query.category,
        max_rate: query.max_rate,
        is_available: query.onlyAvailable ? true : undefined,
      },
    })
    return {
      professionals: data.professionals ?? [],
      hasMore: data.pagination?.has_more === true,
    }
  })
}

/** Vírgulas e parênteses partem a pesquisa no servidor (503). */
export function sanitizeSearch(raw: string): string {
  return raw.replace(/[,()]/g, " ").replace(/\s+/g, " ").trim()
}

/** Pesquisa no título e na descrição do perfil, não no nome da pessoa. */
export function searchProfessionals(
  text: string,
  category?: string | null
): Promise<Outcome<PublicProfessional[]>> {
  return toOutcome(async () => {
    const { results } = await api<{ results: PublicProfessional[] }>(
      "iam-professional",
      "search",
      {
        auth: false,
        query: { q: sanitizeSearch(text), limit: 50, category },
      }
    )
    return results ?? []
  })
}
