import type { Metadata } from "next"
import { ItemPostPublicacao } from "@/components/itempostpublicacao/itempostpublicacao"
import { PostDetailShell } from "@/components/post/post-detail-shell"
import { fetchPublicPost, isPublicImageUrl } from "@/lib/public-api"

type PageProps = {
  params: Promise<{ id: string }>
}

function excerpt(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const post = await fetchPublicPost(id)
  const path = `/posts/${encodeURIComponent(id)}`
  if (!post) {
    return {
      title: "Publicação não encontrada",
      alternates: { canonical: path },
      openGraph: { url: path, title: "Publicação não encontrada | Seke" },
      twitter: { title: "Publicação não encontrada | Seke" },
      robots: { index: false, follow: false },
    }
  }

  const content = post.content_text?.trim() ?? ""
  const author = post.author_name?.trim() || "Utilizador da Seke"
  const title = excerpt(content, 60) || `Publicação de ${author}`
  const description = excerpt(content, 160) || `Publicação de ${author} na Seke.`
  const firstMedia = post.media_urls?.find(isPublicImageUrl)
  const isVideo = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(firstMedia ?? "")
  const image =
    firstMedia && !isVideo
      ? firstMedia
      : `/og/publicacao/${encodeURIComponent(post.id)}`

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      locale: "pt_AO",
      url: path,
      siteName: "Seke",
      title: `${title} | Seke`,
      description,
      publishedTime: post.created_at,
      authors: [author],
      images: [{ url: image, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Seke`,
      description,
      images: [{ url: image, alt: title }],
    },
  }
}

export default async function PostPage({ params }: PageProps) {
  const { id } = await params

  return (
    <PostDetailShell>
      <ItemPostPublicacao key={id} postId={id} />
    </PostDetailShell>
  )
}
