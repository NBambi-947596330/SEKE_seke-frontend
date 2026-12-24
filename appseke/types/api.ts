/** Contratos das Edge Functions do Seke (ver docs/API-FRONTEND.md no repositório da API). */

export type Role = "client" | "professional" | "admin"

/** Utilizador devolvido por `iam-auth` (`me`, `login`, `register`). */
export interface User {
  id: string
  full_name: string
  email: string
  phone: string | null
  province?: string | null
  municipality?: string | null
  bio?: string | null
  /** Ausente na resposta de `update-profile`. */
  roles?: Role[]
  profile_photo_url: string | null
  email_verified: boolean
}

export interface MiniUser {
  id: string
  full_name: string
  profile_photo_url: string | null
}

export type ServiceStatus =
  | "open"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "disputed"

/** Foto de um pedido. O identificador é opaco; o caminho no servidor nunca chega ao browser. */
export interface ServiceMedia {
  id: string
  mime_type: string
  size_bytes: number
  position?: number
  created_at?: string
}

/** Pedido de serviço criado por um cliente (`iam-orders`). */
export interface Service {
  id: string
  client_id: string
  category: string
  title: string
  description: string
  budget: number | null
  location: string | null
  status: ServiceStatus
  accepted_proposal_id: string | null
  created_at: string
  updated_at: string
  client?: MiniUser | null
  proposals_count?: number
  media?: ServiceMedia[] | null
}

export type ProposalStatus = "pending" | "accepted" | "rejected" | "withdrawn"

export interface Proposal {
  id: string
  service_id: string
  /** ID do utilizador (serve para o chat e para o perfil público). */
  professional_id: string
  price: number
  estimated_time: string | null
  message: string
  status: ProposalStatus
  created_at: string
  updated_at: string
  professional?: MiniUser | null
  service?: Partial<Service> | null
}

export interface PublicProfessional {
  /** ID do utilizador. */
  id: string
  full_name: string
  bio: string | null
  profile_photo_url: string | null
  province: string | null
  municipality: string | null
  title: string | null
  description: string | null
  category: string | null
  skills: string[]
  hourly_rate: number | null
  is_verified: boolean
  is_available: boolean
  rating_avg: number
  total_reviews: number
  phone?: string
  email?: string
  whatsapp?: string
  latitude?: number | null
  longitude?: number | null
  location_precision?: "exact" | "approximate"
}

/** Perfil profissional do próprio (`iam-professional?action=me`). */
export interface ProfessionalProfile {
  /** ID do perfil; para chat e perfil público usar `user_id`. */
  id: string
  user_id: string
  title: string | null
  description: string | null
  category: string | null
  skills: string[]
  hourly_rate: number | null
  is_available: boolean
  is_verified: boolean
  cover_photo_url: string | null
}

export interface ProfessionalProfileInput {
  title?: string | null
  description?: string | null
  category?: string | null
  skills?: string[] | null
  hourly_rate?: number | null
  cover_photo_url?: string | null
  is_available?: boolean
}

export interface ProfileStats {
  member_since: string | null
  roles: Role[]
  is_verified: boolean
  profile_completion: number
  missing_fields: { key: string; label: string }[]
}

export interface FeedPost {
  id: string
  content_text: string | null
  media_urls: string[] | null
  hashtags: string[] | null
  created_at: string
  author_id: string
  author_name: string | null
  author_avatar: string | null
  author_verified: boolean
}

export interface UploadResult {
  path: string
  publicUrl: string
  size: number
  mimetype: string
}

export interface PagePagination {
  page: number
  limit: number
  total: number
}
