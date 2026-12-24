import { categoryName } from "@/lib/categories"
import { formatRelativeTimePt } from "@/lib/format-relative-time"
import { formatKz } from "@/lib/orders-client"
import type { Service } from "@/types/api"
import type { ProfissionalFeedRow, SolicitacaoFeedRow } from "@/types/home-feed"
import type { PostDetail } from "@/types/post"

export function formatFeedDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat("pt-PT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function deriveTitulo(content: string): string {
  const line = content.trim().split("\n")[0] || "Publicação"
  return line.length > 80 ? `${line.slice(0, 80)}…` : line
}

export function postToFeedRow(post: PostDetail): ProfissionalFeedRow {
  return {
    id: post.id,
    postId: post.id,
    nome: post.user.name,
    data: formatFeedDate(post.created_at),
    titulo: deriveTitulo(post.content),
    descricao: post.content,
    imagemPerfil: post.user.avatar,
    mediaType: post.media_type,
    mediaUrls: post.media_urls,
    authorUserId: post.user.id,
  }
}

export function serviceToFeedRow(service: Service): SolicitacaoFeedRow {
  return {
    id: service.id,
    nome: service.client?.full_name,
    avatar: service.client?.profile_photo_url,
    tempoSolicitacao: formatRelativeTimePt(service.created_at) || "recente",
    servico: service.title,
    categoria: categoryName(service.category),
    descricao: service.description,
    localizacao: service.location,
    orcamento: formatKz(service.budget),
    totalPropostas: service.proposals_count,
    status: service.status,
    clientId: service.client_id,
  }
}
