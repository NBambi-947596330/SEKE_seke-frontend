import { api, apiBlob, assertUuid, toOutcome, type Outcome } from "@/lib/seke-api"
import type { AccountRole } from "@/lib/account-role"
import type {
  PagePagination,
  Proposal,
  ProposalStatus,
  Service,
  ServiceMedia,
  ServiceStatus,
} from "@/types/api"

/** Pedidos (`services`) e propostas da Edge Function `iam-orders`. */

const POSITIVE = "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
const WARNING = "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400"
const NEUTRAL = "border-border bg-muted text-muted-foreground"
const NEGATIVE = "border-destructive/25 bg-destructive/10 text-destructive"

export const SERVICE_STATUS: Record<
  ServiceStatus,
  { label: string; className: string }
> = {
  open: { label: "Aberto", className: WARNING },
  in_progress: {
    label: "Em andamento",
    className: "border-primary/25 bg-primary/10 text-primary",
  },
  completed: { label: "Concluído", className: POSITIVE },
  cancelled: { label: "Cancelado", className: NEUTRAL },
  disputed: { label: "Em disputa", className: NEGATIVE },
}

export const PROPOSAL_STATUS: Record<
  ProposalStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pendente", className: WARNING },
  accepted: { label: "Aceite", className: POSITIVE },
  rejected: { label: "Rejeitada", className: NEGATIVE },
  withdrawn: { label: "Retirada", className: NEUTRAL },
}

export function formatKz(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value.toLocaleString("pt-PT")} Kz`
    : "A combinar"
}

interface ServicesPage {
  services: Service[]
  pagination: PagePagination
}

interface ProposalsPage {
  proposals: Proposal[]
  pagination: PagePagination
}

const MAX_LIMIT = 100
/** Travão de segurança para as métricas calculadas no cliente. */
const MAX_PAGES = 10

function getMyServices(page: number, limit: number) {
  return api<ServicesPage>("iam-orders", "my-services", { query: { page, limit } })
}

function getMyProposals(page: number, limit: number) {
  return api<ProposalsPage>("iam-orders", "my-proposals", { query: { page, limit } })
}

async function collect<T>(
  load: (page: number) => Promise<{ items: T[]; total: number }>
): Promise<T[]> {
  const all: T[] = []
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { items, total } = await load(page)
    all.push(...items)
    if (items.length === 0 || all.length >= total) break
  }
  return all
}

/** Todos os pedidos do cliente, em qualquer estado. */
export function fetchMyServices(): Promise<Outcome<Service[]>> {
  return toOutcome(() =>
    collect(async (page) => {
      const data = await getMyServices(page, MAX_LIMIT)
      return { items: data.services, total: data.pagination.total }
    })
  )
}

/** Todas as propostas enviadas pelo profissional. */
export function fetchMyProposals(): Promise<Outcome<Proposal[]>> {
  return toOutcome(() =>
    collect(async (page) => {
      const data = await getMyProposals(page, MAX_LIMIT)
      return { items: data.proposals, total: data.pagination.total }
    })
  )
}

export interface HomeServicesPage {
  services: Service[]
  /** Pedidos a que o profissional já respondeu. */
  proposedServiceIds: string[]
  total: number
  hasMore: boolean
}

/**
 * Pedidos a mostrar no início: os abertos para profissionais, os próprios para
 * clientes. Não há listagem pública, por isso visitantes não têm pedidos.
 */
export function fetchHomeServices(options: {
  role: AccountRole
  viewerId: string | null
  page: number
  limit: number
}): Promise<Outcome<HomeServicesPage>> {
  const { role, viewerId, page, limit } = options
  return toOutcome(async () => {
    if (role === "client") {
      const { services, pagination } = await getMyServices(page, limit)
      return {
        services,
        proposedServiceIds: [],
        total: pagination.total,
        hasMore: page * limit < pagination.total,
      }
    }

    const [open, mine] = await Promise.all([
      api<ServicesPage>("iam-orders", "list-open", { query: { page, limit } }),
      page === 1 ? getMyProposals(1, MAX_LIMIT) : null,
    ])
    // A lista inclui os pedidos do próprio, se também for cliente.
    const services = open.services.filter((item) => item.client_id !== viewerId)
    return {
      services,
      proposedServiceIds: mine?.proposals.map((item) => item.service_id) ?? [],
      total: open.pagination.total - (open.services.length - services.length),
      hasMore: page * limit < open.pagination.total,
    }
  })
}

export interface CreateServiceInput {
  title: string
  /** `id` de `CATEGORIES`: a API não valida. */
  category: string
  description: string
  budget?: number | null
  location?: string
}

export function createService(input: CreateServiceInput): Promise<Outcome<Service>> {
  return toOutcome(async () => {
    const { service } = await api<{ service: Service }>(
      "iam-orders",
      "create-service",
      { method: "POST", body: input }
    )
    return service
  })
}

/** Envia uma foto já preparada (JPEG sem metadados) para o bucket privado do pedido. */
export function uploadServicePhoto(
  serviceId: string,
  file: File
): Promise<Outcome<ServiceMedia>> {
  return toOutcome(async () => {
    const form = new FormData()
    form.append("serviceId", assertUuid(serviceId, "Pedido"))
    form.append("file", file, file.name || "foto.jpg")
    const { media } = await api<{ media: ServiceMedia }>(
      "storage",
      "upload-service-media",
      { method: "POST", form }
    )
    if (!media?.id) throw new Error("Resposta inválida do servidor.")
    return media
  })
}

/** Bytes da foto, autenticados. O browser nunca recebe o endereço do ficheiro. */
export function fetchServiceMedia(mediaId: string): Promise<Outcome<Blob>> {
  return toOutcome(() =>
    apiBlob("iam-orders", "get-media", {
      query: { media_id: assertUuid(mediaId, "Foto") },
    })
  )
}

export function fetchService(
  serviceId: string
): Promise<Outcome<{ service: Service; my_proposal: Proposal | null }>> {
  return toOutcome(() =>
    api("iam-orders", "get-service", {
      query: { service_id: assertUuid(serviceId, "Pedido") },
    })
  )
}

function serviceAction(
  action: string,
  serviceId: string
): Promise<Outcome<Service>> {
  return toOutcome(async () => {
    const { service } = await api<{ service: Service }>("iam-orders", action, {
      method: "POST",
      body: { service_id: assertUuid(serviceId, "Pedido") },
    })
    return service
  })
}

/** Só enquanto o pedido está aberto. */
export const cancelService = (serviceId: string) =>
  serviceAction("cancel-service", serviceId)

/** Qualquer das partes conclui sozinha. */
export const completeService = (serviceId: string) =>
  serviceAction("complete-service", serviceId)

/** Propostas de um pedido do próprio cliente, por preço crescente. */
export function fetchProposals(serviceId: string): Promise<Outcome<Proposal[]>> {
  return toOutcome(async () => {
    const { proposals } = await api<{ proposals: Proposal[] }>(
      "iam-orders",
      "list-proposals",
      { query: { service_id: assertUuid(serviceId, "Pedido") } }
    )
    return proposals
  })
}

/** Só é permitida uma proposta por pedido, mesmo depois de a retirar. */
export function submitProposal(input: {
  service_id: string
  price: number
  message: string
  estimated_time?: string
}): Promise<Outcome<Proposal>> {
  return toOutcome(async () => {
    const { proposal } = await api<{ proposal: Proposal }>(
      "iam-orders",
      "submit-proposal",
      { method: "POST", body: input }
    )
    return proposal
  })
}

/** Passa o pedido a "em andamento" e rejeita as restantes propostas. */
export function acceptProposal(proposalId: string): Promise<Outcome<Service>> {
  return toOutcome(async () => {
    const { service } = await api<{ service: Service }>(
      "iam-orders",
      "accept-proposal",
      { method: "POST", body: { proposal_id: proposalId } }
    )
    return service
  })
}

export function withdrawProposal(proposalId: string): Promise<Outcome<Proposal>> {
  return toOutcome(async () => {
    const { proposal } = await api<{ proposal: Proposal }>(
      "iam-orders",
      "withdraw-proposal",
      { method: "POST", body: { proposal_id: proposalId } }
    )
    return proposal
  })
}
