import { ApiError, api, assertUuid, toOutcome, type Outcome } from "@/lib/seke-api"
import { uploadFile, validateUpload } from "@/lib/storage-client"
import type { FeedPost } from "@/types/api"
import type { PostDetail } from "@/types/post"

export const MAX_POST_LENGTH = 5000

/** Remove URLs vazias e repetidas mantendo a ordem. */
export function dedupeMediaUrls(urls: Iterable<string>): string[] {
  const seen = new Set<string>()
  for (const url of urls) {
    const trimmed = typeof url === "string" ? url.trim() : ""
    if (trimmed) seen.add(trimmed)
  }
  return [...seen]
}

/** Forma guardada na API: minúsculas, sem `#` e sem acentos. */
export function normalizeHashtagLabel(tag: string): string {
  return tag
    .trim()
    .replace(/^#/, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9_]/g, "")
}

export function formatHashtagForDisplay(tag: string): string {
  const body = tag.trim().replace(/^#/, "").toLowerCase()
  return body ? `#${body}` : ""
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[a-zA-Z0-9_\u00C0-\u024F]+/g) ?? []
  return [...new Set(matches.map(normalizeHashtagLabel).filter(Boolean))]
}

export function toPostDetail(post: FeedPost): PostDetail {
  const mediaUrls = dedupeMediaUrls(post.media_urls ?? [])
  const isVideo = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(mediaUrls[0] ?? "")
  return {
    id: post.id,
    content: post.content_text ?? "",
    hashtags: post.hashtags ?? [],
    media_type: mediaUrls.length === 0 ? null : isVideo ? "video" : "image",
    media_urls: mediaUrls,
    created_at: post.created_at,
    user: {
      id: post.author_id,
      name: post.author_name?.trim() || "Utilizador",
      avatar: post.author_avatar,
    },
  }
}

/**
 * Publica texto e/ou ficheiros. Os ficheiros são enviados primeiro, agrupados
 * por um UUID gerado aqui, porque o post só tem ID depois de criado.
 */
export async function createPost(
  content: string,
  files: File[] = []
): Promise<Outcome<PostDetail>> {
  // Validar tudo antes: a API não permite apagar ficheiros já enviados.
  for (const file of files) {
    const problem = validateUpload(file)
    if (problem) return { success: false, error: `${file.name}: ${problem}` }
  }

  const groupId = crypto.randomUUID()
  const mediaUrls: string[] = []
  for (const file of files) {
    const upload = await uploadFile("post", file, { postId: groupId })
    if (!upload.success) return upload
    mediaUrls.push(upload.data)
  }

  return toOutcome(async () => {
    const { post } = await api<{ post: FeedPost }>("posts", "create", {
      method: "POST",
      body: {
        content_text: content.trim(),
        media_urls: mediaUrls,
        hashtags: extractHashtags(content),
      },
    })
    return toPostDetail(post)
  })
}

export function deletePost(postId: string): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("posts", "delete", { method: "DELETE", body: { post_id: postId } })
    return null
  })
}

export function fetchPostById(postId: string): Promise<Outcome<PostDetail>> {
  return toOutcome(async () => {
    const { post } = await api<{ post: FeedPost }>("posts", "get", {
      auth: false,
      query: { post_id: assertUuid(postId, "Publicação") },
    })
    if (!post) throw new ApiError(404, "NOT_FOUND", "Publicação não encontrada.")
    return toPostDetail(post)
  })
}

export interface PostsPage {
  posts: PostDetail[]
  total: number
  hasMore: boolean
}

export function fetchPostsByUserId(
  userId: string,
  page: number,
  limit: number
): Promise<Outcome<PostsPage>> {
  return toOutcome(async () => {
    const { posts, pagination } = await api<{
      posts: FeedPost[]
      pagination: { total: number; totalPages: number }
    }>("posts", "user", {
      auth: false,
      query: { user_id: assertUuid(userId, "Utilizador"), page, limit },
    })
    return {
      posts: posts.map(toPostDetail),
      total: pagination.total,
      hasMore: page < pagination.totalPages,
    }
  })
}

export function searchPostsByHashtag(
  hashtag: string,
  page: number,
  limit: number
): Promise<Outcome<PostsPage>> {
  return toOutcome(async () => {
    const { posts, pagination } = await api<{
      posts: FeedPost[]
      pagination: { total: number; total_pages: number }
    }>("posts", "hashtag", {
      auth: false,
      query: { tag: normalizeHashtagLabel(hashtag), page, limit },
    })
    return {
      posts: posts.map(toPostDetail),
      total: pagination.total,
      hasMore: page < pagination.total_pages,
    }
  })
}
