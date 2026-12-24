import { toPostDetail } from "@/lib/posts-client"
import { api, toOutcome, type Outcome } from "@/lib/seke-api"
import { getToken } from "@/lib/session"
import type { FeedPost } from "@/types/api"
import type { PostDetail } from "@/types/post"

export interface FeedPage {
  posts: PostDetail[]
  hasMore: boolean
}

/**
 * Feed do início. As respostas ficam 60 s em cache no servidor: depois de
 * publicar, inserir o post no estado local em vez de recarregar.
 */
export function fetchHomeFeed(
  page: number,
  limit: number
): Promise<Outcome<FeedPage>> {
  return toOutcome(async () => {
    const action = getToken() ? "my-feed" : "latest"
    const { posts, pagination } = await api<{
      posts: FeedPost[]
      pagination: { has_more: boolean }
    }>("iam-feed", action, { query: { page, limit } })
    return {
      posts: posts.map(toPostDetail),
      hasMore: pagination?.has_more === true,
    }
  })
}
