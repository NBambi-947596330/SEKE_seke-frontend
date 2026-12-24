import { api, apiBlob, assertUuid, toOutcome, type Outcome } from "@/lib/seke-api"
import { getStoredUser } from "@/lib/session"
import type { MiniUser } from "@/types/api"
import type {
  ChatConversation,
  ChatConversationsResult,
  ChatMessage,
  ChatMessagesResult,
  ChatMessageType,
  ChatSendMessageInput,
} from "@/types/chat"

interface ApiConversation {
  id: string
  other_user: MiniUser | null
  last_message_at: string | null
  last_message_preview: string | null
  unread_count: number
  is_archived: boolean
  created_at: string
}

interface ApiMessage {
  id: string
  conversation_id: string
  sender_id: string
  message_type: ChatMessageType
  content: string | null
  media_url: string | null
  media_id?: string | null
  media_file_name: string | null
  latitude: number | null
  longitude: number | null
  location_label: string | null
  read_at: string | null
  created_at: string
}

function toMessage(message: ApiMessage): ChatMessage {
  const viewerId = getStoredUser()?.id
  return {
    id: message.id,
    conversationId: message.conversation_id,
    senderId: message.sender_id,
    type: message.message_type,
    content: message.content ?? "",
    mediaId: message.media_id ?? null,
    mediaUrl: null,
    mediaFileName: message.media_file_name,
    latitude: message.latitude,
    longitude: message.longitude,
    locationLabel: message.location_label,
    createdAt: message.created_at,
    // `is_read` não é atualizado pela API; `read_at` é.
    read: message.read_at !== null,
    isOwn: viewerId ? message.sender_id === viewerId : null,
  }
}

function getMessages(conversationId: string, limit: number, before?: string) {
  return api<{ messages: ApiMessage[]; has_more: boolean }>(
    "chat",
    "list-messages",
    { query: { conversation_id: conversationId, limit, before } }
  )
}

/** Não lidas por conversa, válidas enquanto não chegar outra mensagem. */
const unreadCache = new Map<string, { at: string | null; count: number }>()

/**
 * O `unread_count` da API aumenta mas nunca volta a zero, por isso só serve
 * para saber onde procurar: a contagem real vem das mensagens sem `read_at`.
 */
async function countUnread(conversation: ApiConversation): Promise<number> {
  if (!conversation.unread_count || conversation.is_archived) return 0

  const cached = unreadCache.get(conversation.id)
  if (cached && cached.at === conversation.last_message_at) return cached.count

  try {
    const viewerId = getStoredUser()?.id
    const { messages } = await getMessages(conversation.id, 50)
    const count = messages.filter(
      (message) => message.read_at === null && message.sender_id !== viewerId
    ).length
    unreadCache.set(conversation.id, { at: conversation.last_message_at, count })
    return count
  } catch {
    return 0
  }
}

export function listConversations(
  options: { includeArchived?: boolean; limit?: number } = {}
): Promise<Outcome<ChatConversationsResult>> {
  return toOutcome(async () => {
    const data = await api<{ conversations: ApiConversation[] }>(
      "chat",
      "list-conversations",
      {
        query: {
          include_archived: options.includeArchived ? true : undefined,
          limit: options.limit ?? 50,
        },
      }
    )
    const conversations = await Promise.all(
      data.conversations.map(
        async (item): Promise<ChatConversation> => ({
          id: item.id,
          participantId: item.other_user?.id ?? null,
          participantName: item.other_user?.full_name?.trim() || "Utilizador",
          participantAvatar: item.other_user?.profile_photo_url ?? null,
          lastMessage: item.last_message_preview ?? "",
          lastMessageAt: item.last_message_at ?? item.created_at,
          unreadCount: await countUnread(item),
          archived: item.is_archived,
          contextTitle: null,
        })
      )
    )
    return {
      conversations,
      unreadTotal: conversations.reduce((sum, item) => sum + item.unreadCount, 0),
    }
  })
}

export function listMessages(
  conversationId: string,
  options: { before?: string | null; limit?: number } = {}
): Promise<Outcome<ChatMessagesResult>> {
  return toOutcome(async () => {
    const data = await getMessages(
      conversationId,
      options.limit ?? 50,
      options.before ?? undefined
    )
    return { messages: data.messages.map(toMessage), hasMore: data.has_more }
  })
}

export function sendMessage(
  input: ChatSendMessageInput
): Promise<Outcome<ChatMessage>> {
  return toOutcome(async () => {
    const { message } = await api<{ message: ApiMessage }>("chat", "send-message", {
      method: "POST",
      body: {
        conversation_id: input.conversationId,
        message_type: input.type,
        content: input.content?.trim() || undefined,
        media_id: input.mediaId,
        latitude: input.latitude,
        longitude: input.longitude,
        location_label: input.locationLabel,
      },
    })
    return toMessage(message)
  })
}

/**
 * Abre a conversa com um utilizador e devolve o seu ID, criando-a se preciso.
 *
 * A API só encontra conversas em que quem chama é o cliente; procurar primeiro
 * na lista evita que um profissional crie uma segunda. E quando a conversa já
 * existe, `initial_message` é ignorada, por isso é enviada à parte.
 */
export function openConversation(
  userId: string,
  initialMessage?: string
): Promise<Outcome<string>> {
  return toOutcome(async () => {
    const target = assertUuid(userId, "Utilizador")
    const { conversations } = await api<{ conversations: ApiConversation[] }>(
      "chat",
      "list-conversations",
      { query: { include_archived: true, limit: 100 } }
    )
    let id = conversations.find((item) => item.other_user?.id === target)?.id
    let delivered = false

    if (!id) {
      const created = await api<{
        action: "created" | "already_exists"
        conversation: { id: string }
      }>("chat", "create-conversation", {
        method: "POST",
        body: { professional_id: target, initial_message: initialMessage },
      })
      id = created.conversation.id
      delivered = created.action === "created"
    }

    if (initialMessage && !delivered) {
      await api("chat", "send-message", {
        method: "POST",
        body: { conversation_id: id, message_type: "text", content: initialMessage },
      })
    }
    return id
  })
}

export function markConversationRead(
  conversationId: string
): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("chat", "mark-read", {
      method: "PATCH",
      body: { conversation_id: conversationId },
    })
    unreadCache.delete(conversationId)
    return null
  })
}

/** Afeta os dois participantes e impede novas mensagens. */
export function archiveConversation(
  conversationId: string,
  archive: boolean
): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("chat", "archive-conversation", {
      method: "PATCH",
      body: { conversation_id: conversationId, archive },
    })
    return null
  })
}

export function deleteMessage(messageId: string): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("chat", "delete-message", {
      method: "DELETE",
      body: { message_id: messageId },
    })
    return null
  })
}

export function uploadChatMedia(
  file: File,
  conversationId: string
): Promise<Outcome<string>> {
  return toOutcome(async () => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      throw new Error("Use imagens em JPEG, PNG, WebP ou GIF.")
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("Cada imagem deve ter no máximo 10 MB.")
    }
    const form = new FormData()
    form.append("file", file, file.name || "imagem")
    form.append("conversationId", assertUuid(conversationId, "Conversa"))
    const { media } = await api<{ media: { id: string } }>(
      "storage",
      "upload-chat-media",
      { method: "POST", form }
    )
    if (!media?.id) throw new Error("Resposta inválida do servidor.")
    return media.id
  })
}

/** Bytes da imagem do chat, autenticados. Nunca é devolvido um URL do Storage. */
export function fetchChatMedia(mediaId: string): Promise<Outcome<Blob>> {
  return toOutcome(() =>
    apiBlob("chat", "get-media", {
      query: { media_id: assertUuid(mediaId, "Imagem") },
    })
  )
}
