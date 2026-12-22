/** Publicação pronta a mostrar (mapeada de `FeedPost`). */
export interface PostDetail {
  id: string
  content: string
  hashtags: string[]
  media_type: "image" | "video" | null
  media_urls: string[]
  /** ISO 8601. */
  created_at: string
  user: { id: string; name: string; avatar: string | null }
}

/** Destinos de partilha; a partilha é feita só no browser. */
export type PostSharePlatform =
  | "LinkedIn"
  | "Facebook"
  | "WhatsApp"
  | "Twitter"
  | "Telegram"
  | "Copy"
