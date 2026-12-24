/** Módulo de mensagens — Edge Function `chat`. */

export type ChatMessageType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "location"

/** Conversa entre dois utilizadores. */
export interface ChatConversation {
  id: string
  /** ID de utilizador do interlocutor. */
  participantId: string | null
  participantName: string
  participantAvatar: string | null
  /** Pré-visualização da última mensagem. */
  lastMessage: string
  /** ISO da última mensagem — a API ordena as conversas por este campo. */
  lastMessageAt: string | null
  unreadCount: number
  archived: boolean
  /** Contexto da conversa (ex.: título do pedido). */
  contextTitle: string | null
}

export interface ChatMessage {
  id: string
  conversationId: string | null
  senderId: string | null
  type: ChatMessageType
  content: string
  /** ID opaco da imagem privada (nunca um URL). */
  mediaId?: string | null
  /** @deprecated Mantido apenas para mensagens antigas; a API devolve null. */
  mediaUrl: string | null
  mediaFileName?: string | null
  latitude: number | null
  longitude: number | null
  locationLabel: string | null
  /** ISO de criação. */
  createdAt: string
  read: boolean
  isOwn: boolean | null
  /** true enquanto a mensagem aguarda resposta da API (optimista). */
  pending?: boolean
  /** true quando o envio falhou e a mensagem pode ser reenviada. */
  failed?: boolean
}

export interface ChatConversationsResult {
  conversations: ChatConversation[]
  /** Total de mensagens não lidas em todas as conversas. */
  unreadTotal: number
}

export interface ChatMessagesResult {
  /** Mensagens ordenadas da mais antiga para a mais recente. */
  messages: ChatMessage[]
  hasMore: boolean
}

export interface ChatSendMessageInput {
  conversationId: string
  type: "text" | "image" | "location"
  /** Texto da mensagem; nas imagens funciona como legenda. */
  content?: string
  /** ID opaco devolvido por `uploadChatMedia`. */
  mediaId?: string
  latitude?: number
  longitude?: number
  locationLabel?: string
}
