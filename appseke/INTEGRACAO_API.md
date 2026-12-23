# Integração com a API

Para o mapa completo de UI/UX, interações, views e paridade web–mobile, ver
[`docs/MAPA_UI_UX_WEB_MOBILE.md`](docs/MAPA_UI_UX_WEB_MOBILE.md).

O frontend chama diretamente as Supabase Edge Functions descritas em
`API-FRONTEND.md` (repositório da API). Já não há rotas BFF em `app/api`, nem
chamadas à API antiga do Render, nem NextAuth.

## Configuração

| Variável | Obrigatória | Valor |
|---|---|---|
| `NEXT_PUBLIC_URL_API_AUTH` | Não | URL base das funções. Por omissão, a de produção. |
| `NEXT_PUBLIC_SITE_URL` | Não | Domínio público usado no Google, sitemap e pré-visualização de links. Por omissão `https://seke-seke.com`. |

## Módulos

| Ficheiro | Função da API |
|---|---|
| `lib/seke-api.ts` | Cliente único: token, renovação partilhada, formatos de erro, mensagens em português |
| `lib/session.ts` | Sessão em `sessionStorage` |
| `lib/auth-client.ts` | `iam-auth`, `iam-roles/add` |
| `lib/google-auth-client.ts` | `iam-auth/oauth-google` |
| `lib/profile-client.ts` | `iam-auth` (perfil, avatar, localização, estatísticas) |
| `lib/professional-client.ts` | `iam-professional` (perfil do próprio) |
| `lib/professionals-client.ts` | `iam-professional` (listagem, pesquisa, perfil público) |
| `lib/orders-client.ts` | `iam-orders` (pedidos e propostas) |
| `lib/posts-client.ts`, `lib/feed-client.ts` | `posts`, `iam-feed` |
| `lib/chat-client.ts` | `chat` |
| `lib/storage-client.ts` | `storage` |

Os clientes devolvem `{ success: true, data }` ou
`{ success: false, error, code, statusCode }`. Novas chamadas devem usar
`api()` de `lib/seke-api.ts`.

## Removido por não existir na API

Gostos, comentários, seguir, notificações, editar publicações, agendamentos,
serviços com preço próprio, avaliações, editar ou rejeitar propostas e pedido
de verificação. `/agendamentos` e `/profissional/agenda` redirecionam para
pedidos e propostas.

## Comportamentos a conhecer

- O registo cria sempre um cliente. O tipo de conta escolhe-se a seguir, já com
  sessão, em `/auth/register/tipo-conta`, que adiciona o papel profissional.
- `unread_count` do chat nunca volta a zero: as não lidas contam-se por `read_at`.
- O chat não tem tempo real: sonda a cada 5 s, só com o separador visível.
- O feed fica 60 s em cache no servidor.
- Só é permitida uma proposta por pedido, mesmo depois de retirada.
- Fotos de pedidos: upload por `storage?action=upload-service-media` e leitura
  autenticada por `iam-orders?action=get-media`. O browser recebe os bytes e usa
  um `blob:` local; nunca recebe nem mostra o caminho no bucket privado.
- Imagens do chat: `storage?action=upload-chat-media` devolve `media.id`; a
  mensagem usa `media_id` e é lida por `chat?action=get-media`. `media_url`
  já não é devolvido nem usado pelo site.
