"use client"

import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Search } from "lucide-react"
import { HomeFeedPostSkeleton } from "@/components/home/home-feed-skeleton"
import ItemPostProfissonal from "@/components/itempostprofissional/itempostprofissional"
import { Button } from "@/components/ui/button"
import { postToFeedRow } from "@/lib/feed-map"
import {
  formatHashtagForDisplay,
  normalizeHashtagLabel,
  searchPostsByHashtag,
} from "@/lib/posts-client"
import type { PostDetail } from "@/types/post"

const PAGE_LIMIT = 20

export default function PesquisaPage() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="text-2xl font-semibold text-foreground">Pesquisa</h1>
      <Suspense fallback={<HomeFeedPostSkeleton />}>
        <PesquisaByUrl />
      </Suspense>
    </div>
  )
}

function PesquisaByUrl() {
  const searchParams = useSearchParams()
  const hashtag = normalizeHashtagLabel(
    searchParams.get("hashtag") ?? searchParams.get("q") ?? ""
  )

  if (!hashtag) {
    return (
      <div className="mt-6 rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <Search className="mx-auto mb-3 size-8 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">
          Escreva uma hashtag na barra de pesquisa, por exemplo design ou #luanda.
        </p>
      </div>
    )
  }
  // `key` recomeça a lista a cada nova hashtag.
  return <PesquisaResults key={hashtag} hashtag={hashtag} />
}

function PesquisaResults({ hashtag }: { hashtag: string }) {
  const displayTag = formatHashtagForDisplay(hashtag)
  const [posts, setPosts] = useState<PostDetail[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(true)

  const loadPage = useCallback(
    async (nextPage: number) => {
      const result = await searchPostsByHashtag(hashtag, nextPage, PAGE_LIMIT)
      if (!mountedRef.current) return
      if (result.success) {
        const { posts: items, total: count, hasMore: more } = result.data
        setPosts((prev) => (nextPage === 1 ? items : [...prev, ...items]))
        setTotal(count)
        setPage(nextPage)
        setHasMore(more)
        setError(null)
      } else {
        setError(result.error)
      }
      setLoading(false)
    },
    [hashtag]
  )

  useEffect(() => {
    mountedRef.current = true
    // Carga inicial: o estado só muda depois da resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPage(1)
    return () => {
      mountedRef.current = false
    }
  }, [loadPage])

  const requestPage = (nextPage: number) => {
    setLoading(true)
    void loadPage(nextPage)
  }

  return (
    <>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Publicações com {displayTag}
        {page > 0 ? ` · ${total}` : ""}
      </p>

      {error ? (
        <div className="mb-4 rounded-xl border border-border bg-card px-6 py-8 text-center">
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            disabled={loading}
            onClick={() => requestPage(page + 1)}
          >
            Tentar novamente
          </Button>
        </div>
      ) : null}

      <div className="space-y-4">
        {posts.map((post) => (
          <ItemPostProfissonal
            key={post.id}
            {...postToFeedRow(post)}
            onPostDeleted={(postId) => {
              setPosts((prev) => prev.filter((item) => item.id !== postId))
              setTotal((prev) => Math.max(0, prev - 1))
            }}
          />
        ))}
        {loading ? <HomeFeedPostSkeleton /> : null}
      </div>

      {!loading && !error && posts.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          Não encontrámos publicações com {displayTag}.
        </p>
      ) : null}

      {!loading && !error && hasMore ? (
        <div className="flex justify-center py-6">
          <Button type="button" variant="outline" onClick={() => requestPage(page + 1)}>
            Carregar mais publicações
          </Button>
        </div>
      ) : null}
    </>
  )
}
