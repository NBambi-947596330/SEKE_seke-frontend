import type { PostDetail } from "@/types/post"

export type VideoFeedEntry = {
  /** `${postId}::${url}` */
  key: string
  postId: string
  url: string
  shareTitle: string
  authorName: string
}

export function videoFeedEntryKey(postId: string, url: string): string {
  return `${postId}::${url}`
}

/** Um slide por vídeo; um post com vários vídeos dá vários slides. */
export function postsToVideoFeedEntries(posts: PostDetail[]): VideoFeedEntry[] {
  return posts
    .filter((post) => post.media_type === "video")
    .flatMap((post) =>
      post.media_urls.map((url) => ({
        key: videoFeedEntryKey(post.id, url),
        postId: post.id,
        url,
        shareTitle: post.content.trim().slice(0, 120) || "Publicação SEKE",
        authorName: post.user.name,
      }))
    )
}

/** Junta entradas novas no fim, sem repetir. */
export function mergeVideoFeedEntries(
  existing: VideoFeedEntry[],
  incoming: VideoFeedEntry[]
): VideoFeedEntry[] {
  const merged = new Map(existing.map((entry) => [entry.key, entry]))
  for (const entry of incoming) {
    if (!merged.has(entry.key)) merged.set(entry.key, entry)
  }
  return [...merged.values()]
}
