"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DeletePostConfirmDialog } from "@/components/delete-post-confirm-dialog/delete-post-confirm-dialog"
import { PostExpandableContent } from "@/components/post-expandable-content/post-expandable-content"
import { PostMeatballMenu } from "@/components/post-meatball-menu/post-meatball-menu"
import { PostMediaGallery } from "@/components/post-media-gallery/post-media-gallery"
import { PostShareMenu } from "@/components/post-share-menu/post-share-menu"
import { PostVideoGallery } from "@/components/post-video-gallery/post-video-gallery"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toaster"
import { buildMessagesHref } from "@/lib/chat-href"
import { buildDetalhesUserHref } from "@/lib/detalhes-user-href"
import { deletePost } from "@/lib/posts-client"
import { useAuth } from "@/lib/use-auth"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { sameUserId } from "@/lib/viewer-user-id"

export interface ItemPostProfissonalProps {
  postId: string
  /** ID de utilizador do autor. */
  authorUserId: string
  nome: string
  /** Data já formatada. */
  data: string
  titulo: string
  descricao: string
  imagemPerfil: string | null
  mediaType: "image" | "video" | null
  mediaUrls: string[]
  onPostDeleted?: (postId: string) => void
}

/** Cartão de uma publicação no feed. */
export default function ItemPostProfissonal({
  postId,
  authorUserId,
  nome,
  data,
  titulo,
  descricao,
  imagemPerfil,
  mediaType,
  mediaUrls,
  onPostDeleted,
}: ItemPostProfissonalProps) {
  const router = useRouter()
  const toast = useToast()
  const { user } = useAuth()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const isOwnPost = sameUserId(user?.id, authorUserId)
  const avatarSrc = resolveUserAvatarUrl(imagemPerfil)

  const handleContact = () => {
    if (!user) {
      toast.error("Inicie sessão para enviar mensagens.")
      router.push("/auth/login")
      return
    }
    router.push(buildMessagesHref({ id: authorUserId, name: nome }))
  }

  const executeDelete = async () => {
    setDeleting(true)
    const result = await deletePost(postId)
    setDeleting(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    setDeleteDialogOpen(false)
    onPostDeleted?.(postId)
    toast.success("Publicação eliminada.")
  }

  return (
    <div className="overflow-hidden rounded-md border border-border bg-card text-card-foreground">
      <div className="flex items-center justify-between gap-2 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Image
            src={avatarSrc}
            alt=""
            width={40}
            height={40}
            className="size-10 shrink-0 rounded-full bg-muted object-cover"
            unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
          />
          <div className="min-w-0 space-y-0.5">
            <Link
              href={buildDetalhesUserHref({ id: authorUserId, name: nome })}
              className="block truncate text-xs font-semibold hover:underline"
            >
              {nome}
            </Link>
            <p className="text-xs text-muted-foreground">{data}</p>
          </div>
        </div>
        {isOwnPost ? (
          <PostMeatballMenu onDelete={() => setDeleteDialogOpen(true)} />
        ) : null}
      </div>

      {descricao.trim() ? (
        <div className="px-4 pt-1 pb-3">
          <PostExpandableContent text={descricao} />
        </div>
      ) : null}

      {mediaType === "video" ? (
        <PostVideoGallery
          urls={mediaUrls}
          postId={postId}
          authorName={nome}
          shareTitle={titulo}
        />
      ) : mediaUrls.length > 0 ? (
        <PostMediaGallery urls={mediaUrls} alt={titulo} />
      ) : null}

      <div className="flex items-center justify-between border-t border-border/60 bg-background/60 px-4 py-3">
        <PostShareMenu postId={postId} title={titulo} />
        {!isOwnPost ? (
          <Button type="button" size="sm" className="text-xs" onClick={handleContact}>
            Contactar
          </Button>
        ) : null}
      </div>

      {isOwnPost ? (
        <DeletePostConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={executeDelete}
          loading={deleting}
        />
      ) : null}
    </div>
  )
}
