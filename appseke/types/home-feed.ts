import type { SolicitacaoClienteProps } from "@/components/itempostclients/itempostclient"
import type { ItemPostProfissonalProps } from "@/components/itempostprofissional/itempostprofissional"

/** Pedido de um cliente, pronto para o cartão do feed. */
export type SolicitacaoFeedRow = SolicitacaoClienteProps & {
  id: string
  clientId: string
}

/** Publicação, pronta para o cartão do feed. */
export type ProfissionalFeedRow = ItemPostProfissonalProps & { id: string }

export type FeedItem =
  | { tipo: "solicitacao"; id: string; data: SolicitacaoFeedRow }
  | { tipo: "profissional"; id: string; data: ProfissionalFeedRow }
