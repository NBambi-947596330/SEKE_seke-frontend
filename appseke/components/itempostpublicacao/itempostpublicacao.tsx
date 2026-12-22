"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { HomeFeedPostSkeleton } from "@/components/home/home-feed-skeleton"
import ItemPostProfissonal from "@/components/itempostprofissional/itempostprofissional"
import { Button } from "@/components/ui/button"
import { postToFeedRow } from "@/lib/feed-map"
import { fetchPostById } from "@/lib/posts-client"
import type { PostDetail } from "@/types/post"

/** Página de uma publicação. */
export function ItemPostPublicacao({ postId }: { postId: string }) {
  const router = useRouter()
  const [post, setPost] = useState<PostDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const result = await fetchPostById(postId)
    if (result.success) {
      setPost(result.data)
      setError(null)
    } else {
      setError(result.error)
    }
  }, [postId])

  useEffect(() => {
    // Carga inicial: o estado só muda depois da resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  if (post) {
    return (
      <ItemPostProfissonal
        {...postToFeedRow(post)}
        onPostDeleted={() => router.push("/")}
      />
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <p className="mb-3 text-sm text-destructive" role="alert">
          {error}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
          Tentar novamente
        </Button>
      </div>
    )
  }

  return <HomeFeedPostSkeleton />
}
