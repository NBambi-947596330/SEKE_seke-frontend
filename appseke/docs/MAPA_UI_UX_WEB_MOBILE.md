# SEKE — Mapa de UI/UX, Interação e Compatibilidade Web ↔ Mobile

**Versão:** 1.0 · 23 de dezembro de 2026  
**Base web:** `appseke`, ramo `feat/integracao-api-seke`, commit `87442bf`  
**Base de API:** `API-FRONTEND.md` + Edge Functions em produção (`iam-auth`, `iam-orders`, `storage`, `chat`, `iam-professional`, `posts`, `iam-feed`, etc.)  
**Snapshot mobile observado:** `STREAM-SERVICES/Seke/app` (leitura apenas; a app pode evoluir noutra sessão)

> **Como usar este documento**  
> Cada view tem um ID (`HOME-C`, `ORD-02`, `CHAT-02`, …). O objetivo não é copiar o layout desktop para o telemóvel: é garantir que **os mesmos fluxos, estados, ações, contratos e privacidade** são respeitados, com uma composição adaptada ao ecrã do telemóvel.  
> A fonte de verdade é o código web atual e a API publicada. Quando houver conflito com documentos antigos (ex.: `DOCUMENTACAO_FRONTEND.md`, `RELATORIO_SISTEMA.md` ou `DESIGN.md`), vale este mapa.

---

## 1. Resumo executivo

A Seke é uma plataforma angolana que junta **marketplace de serviços** e **feed social**. O web está agora dividido em três experiências claras:

| Perfil | Cor de identidade | Entrada principal | Ação principal |
|---|---|---|---|
| **Cliente** | Azul `#0064e0` | Início com “Pedir um serviço” | Publicar pedido, ver propostas, contratar profissional |
| **Profissional** | Azul-noite + dourado | Início com oportunidades e disponibilidade | Ver oportunidades, enviar proposta, acompanhar trabalho |
| **Visitante** | Azul (neutro) | Feed público / diretório de profissionais | Entrar, explorar profissionais e publicações |

Uma conta pode ter **os dois papéis**. O papel *em uso* decide o tema, a navegação e o início. A troca é feita no cabeçalho (`RoleSwitch`) ou em `Configurações → Preferências`.

### 1.1 Regras de UX que devem passar para o mobile

1. **Uma ação principal por ecrã.** O botão preenchido (primário) é a ação que interessa naquele momento; ações secundárias são outline/ghost ou texto.
2. **Menos cartões, mais foco.** O conteúdo vive numa coluna, dentro de uma lista ou de um cartão principal. Não usar grelhas de métricas como página principal.
3. **A cor diz o papel.** Azul = cliente; azul-noite/dourado = profissional. Não misturar azul de ação dentro de um ecrã profissional.
4. **Lista única com divisórias.** Pedidos, propostas e conversas usam contentores com `divide-y`, não uma grelha de cartões separados.
5. **Affordance visível.** Botões têm hover/active/focus; linhas clicáveis mudam de fundo; setas indicam navegação; estados desativados têm opacidade reduzida.
6. **Privacidade por defeito.** Fotos de pedidos e imagens do chat nunca usam URL público no ecrã. Usar `media_id` opaco, pedir bytes com sessão e mostrar por `blob:` / ficheiro temporário no visualizador interno.
7. **Cada ecrã tem 4 estados explícitos:** a carregar, com dados, vazio e erro (com tentar novamente).
8. **Telemóvel não é desktop encolhido.** Converter 3 colunas em 1, diálogos em sheet/stack, sidebar em menu de “Explorar” ou tab bar. Alvos táteis mínimos **44×44 pt**.
9. **Feedback consistente:** sucesso/erro por toast/snackbar; ações destrutivas com confirmação; botões ficam ocupados enquanto a API responde.
10. **Português de Angola**, `Kz` para valores, `+244` para telefone, datas relativas em pt-PT (“Agora”, “há 11 min”).
11. **Sem funcionalidades inventadas.** A API não tem likes, comentários, seguidores, notificações funcionais, pagamentos, avaliações nem edição de publicações.
12. **Mídia com fallback:** se a foto falhar, mostrar “Imagem indisponível” em vez de partir o layout.

---

## 2. Atores, papéis e sessão

### 2.1 Papéis

- `client` — pode criar pedidos, ver propostas recebidas, aceitar propostas, cancelar pedido aberto, concluir serviço em andamento, mensagear profissionais.
- `professional` — pode ver oportunidades abertas, enviar propostas, retirar propostas pendentes, mensagear clientes, concluir serviço em andamento, gerir perfil profissional/disponibilidade.
- `admin` / `superadmin` — administração; não é um fluxo de UI do utilizador comum.
- `roles[]` + `profile_type` (papel ativo) vêm de `iam-auth?action=me`.
- O registo cria sempre a conta como **cliente**. O ecrã `/auth/register/tipo-conta` adiciona o papel `professional` via `iam-roles?action=add` se o utilizador escolher profissional.
- Uma conta cliente que ativa o perfil profissional fica com `roles: ["client", "professional"]`; o `profile_type` ativo escolhe o que é mostrado.
- O tema web usa `html[data-account-role="professional"]` / `"client"` em conjunto com `.dark`. No mobile, o papel ativo deve alimentar o mesmo par de tokens.

### 2.2 Sessão e pedidos autenticados

- Em web a sessão fica em `sessionStorage` (`auth_token`, `refresh_token`, `user_data`).
- No mobile, guardar os tokens em armazenamento seguro (`SecureStore`/Keychain/Keystore); nunca em AsyncStorage simples nem em logs.
- Enviar `Authorization: Bearer <token>` em todas as chamadas autenticadas.
- Um `401 UNAUTHORIZED` renova a sessão uma vez com o refresh token e repete o pedido. Guardar pedidos de refresh concorrentes para não disparar vários.
- Resposta normal: `{ success: true, data: ... }`; erro: `{ success: false, error: { code, message, ... } }` (o cliente web usa `ApiError` com `status`, `code`, `message`).
- Em `401` definitivo ou logout: limpar tokens, utilizador e caches de mídia; voltar ao login/`/`.

---

## 3. Mapa de navegação

### 3.1 Web — navegação por perfil

| Item | Visitante | Cliente | Profissional |
|---|:---:|:---:|:---:|
| Início | `/` | `/` (ClientHome) | `/` (ProfessionalHome) |
| Encontrar profissionais | `/categoria-profissional` | `/categoria-profissional` | — |
| Oportunidades | — | — | `/oportunidades` |
| Pedidos | — | `/solicitacoes` | — |
| Propostas | — | — | `/propostas` |
| Chat / mensagens | — | `/chat` | `/profissional/mensagens` ou `/chat` |
| Explorar | — | sheet “Explore mais sobre a Seke” | sheet “Explore mais sobre a Seke” |
| Perfil | — | `/perfil` | `/perfil` |

- Desktop: navbar fixa no topo; logo à esquerda, pesquisa de hashtags, itens de navegação centrais, `RoleSwitch`, tema, chat e menu de utilizador à direita.
- `< 768px`: navbar reduzida; **bottom navigation fixa** com 5 itens (`Home`, perfil-dependente, chat, explorar e perfil), search field numa linha própria; respeitar `safe-area-inset-bottom`.
- O botão **Explorar** não é uma rota: abre um **sheet lateral** com atalhos “Gerir conta”, “Categorias”, “Configurações”.
- Widget flutuante de chat fica escondido em `/chat` e `/profissional/mensagens`.
- Páginas de chat ocupam `100dvh`; o scroll é interno (lista + thread), não há footer.
- `?filtro=profissionais` em `/` força o feed comunitário mesmo para utilizadores autenticados.

### 3.2 Mobile — mapa recomendado de tabs

O snapshot mobile já usa 5 tabs, alinhadas com o web:

| Tab mobile | Cliente | Profissional | Visitante |
|---|---|---|---|
| Início | Home cliente | Home profissional | Home pública + entrar |
| Explorar | Profissionais / pesquisa | Oportunidades | Profissionais |
| Pedidos | Pedidos (`/solicitacoes`) | Propostas (`/propostas`) | Entrar |
| Mensagens | Conversas | Conversas | Entrar |
| Perfil | Perfil / configurações | Perfil / perfil profissional | Entrar |

Rotas stack já existentes no snapshot: `entrar`, `novo-pedido`, `pedido/[id]`, `proposta/[id]`, `oportunidades`, `conversa/[id]`, `nova-conversa`, `perfil-profissional`, `profissional/[id]`, `editar-perfil`, `alterar-senha`, `recuperar-senha`, `redefinir-senha`. Não transformar “Explorar” numa sexta tab: usar o tab existente e alternar o conteúdo por papel.

```text
Visitante ──► Início público ──► Entrar / Registar
                  └────────────► Profissionais ──► Perfil público
Cliente ───► Início ──► Pedir um serviço ──► Pedidos ──► Propostas recebidas ──► Aceitar
              │                   └────────────► oportunidades? não (cliente não vê)
              ├────────────► Profissionais ──► Perfil público ──► Enviar mensagem / Publicar pedido
              ├────────────► Pedidos
              └────────────► Mensagens
Profissional ► Início ──► Oportunidades ──► Enviar proposta ──► Propostas
              │                   └────────────► Mensagens ──► Cliente
              ├────────────► Propostas ──► aceite ──► Mensagem / Concluir serviço
              └────────────► Perfil ──► Perfil profissional / disponibilidade
```

### 3.3 Redirects e rotas legadas

| Rota | Comportamento |
|---|---|
| `/configuracoes` | redireciona para `/configuracoes/preferencias` |
| `/agendamentos` | redireciona para `/solicitacoes` (não existe agenda real) |
| `/profissional` | redireciona para `/propostas` |
| `/profissional/agenda` | redireciona para `/propostas` |
| `/clientes/meus-pedidos`, `/meus-pedidos` | redirecionam para `/solicitacoes` |
| `/optionregister`, `/optionregister/continuamregister` | onboarding alternativo legado; não é a entrada principal |
| `POST /auth/logout` (UI `/auth/logout`) | limpa sessão e mostra “A terminar sessão…” |

No mobile, manter entradas equivalentes ou remover as legadas da navegação; não construir “Agenda” enquanto a API não suportar.

---

## 4. Sistema visual (tokens para paridade)

### 4.1 Cores

Fonte web: `app/globals.css` (variáveis CSS). O modo profissional é aplicado por `data-account-role="professional"` e coexiste com o tema claro/escuro do `next-themes`.

| Token | Cliente claro | Cliente escuro | Profissional claro | Profissional escuro |
|---|---|---|---|---|
| background | `#f3f4f6` | neutro escuro (~`oklch(0.145)` ≈ `#0a0a0a`) | `#f6f2e9` marfim | `#0b1220` azul-noite |
| foreground | `#0a1317` | quase branco | `#172034` | `#f5f1e8` |
| card | `#ffffff` | neutro (~`#171717`) | `#fffdf8` | `#111b2e` |
| primary | `#0064e0` | `#0064e0` | `#86621a` bronze | `#e1b866` champanhe |
| primary-foreground | `#ffffff` | `#ffffff` | `#fffdf7` | `#1b1406` |
| secondary | `#f1f4f7` | `~#262626` | `#ede5d5` | `#1a2941` |
| muted-foreground | `#5d6c7b` | cinza claro | `#685e4c` | `#a8b4c8` |
| border | `#ced0d4` | branco 10% | `#dacdb4` | `rgba(225,184,102,0.17)` |
| destructive | `#e41e3f` | `#f0284a` | `#b91c3c` | `#f14f6a` |
| ring | neutro | neutro | `#a57d2d` | `#e1b866` |

Regras:
- **Cliente:** azul `#0064e0` em botões/links/estado selecionado; superfícies neutras.
- **Profissional:** fundo azul-noite, cartão azul ligeiramente mais claro, texto marfim e **dourado como cor de ação**. No claro, marfim + bronze.
- Nunca usar `#0457cb`/`#2563EB` fixos como “active” no profissional: os botões usam `bg-primary`, `bg-primary/90`, `brightness-95`, `ring-primary`.
- Sucesso/positivo: verde (ex.: `emerald`/token positivo); aviso: âmbar; erro: destructive.
- `data-account-role` é limpo ao terminar sessão.

### 4.2 Tipografia

- Web atual: **Montserrat** para UI/títulos (`--font-optimistic`, pesos 300/400/500/700) e **Inter** como fonte auxiliar/mono. `DOCUMENTACAO_FRONTEND.md` dizia Poppins/Inter: está desatualizado.
- Escala web global: `h1` 36→48px, `h2` 30→36px, `h3` 24→30px; contudo as páginas de produto **sobrescrevem** para títulos de 24–30px (`text-2xl`/`sm:text-3xl`), secções 18px (`text-lg`), corpo 14–16px, metadados 12px, badges 11px.
- Peso: títulos `font-semibold`/`font-medium`; botões `font-bold` 14px; labels 14px medium; parágrafos 14–16px, `line-height 1.5`, `letter-spacing -0.16px`.
- Mobile: pode manter a fonte nativa do projeto (snapshot usa DM Sans). Para paridade visual, alinhar **escala e pesos** — título de ecrã 24–28, título de secção 18–20, corpo 15–16, caption 12–13. Não usar títulos gigantes do web dentro de cartões.

### 4.3 Forma, espaço e movimento

| Elemento | Web | Equivalente mobile |
|---|---|---|
| Raio base | `--radius: 1rem` (16px); cards `rounded-xl` 12px; painéis `rounded-2xl` 16px | cards 16; painéis 20–24; inputs 12–14; pills 999 |
| Botões | totalmente arredondados (`rounded-full`); alturas mín. 44/40/48px (`default/sm/lg`) | pill; altura visual 44–52; hit target ≥44×44 |
| Espaçamento | grelha 4px; gaps 8/12/16/24/32; padding de cartão 16–24 | 4/8/12/16/24/32; manter respiro generoso |
| Largura web | shell `max-w-[1600px]`; cliente `max-w-2xl`/`max-w-3xl`; listas `max-w-4xl` | ecrã completo com padding horizontal 16 |
| Molduras | borda 1px `border-border`; sombras subtis; divisórias internas | usar borda/superfície em vez de sombra pesada |
| Movimento | `transition-colors`/`transition-all` 150–200ms; hover/active; skeletons `animate-pulse` | manter press/hover discreto, evitar animação excessiva |

### 4.4 Botões e inputs

- **Primário:** fundo `primary`, texto `primary-foreground`, pill, sombra ligeira, hover `bg-primary/90`, active `brightness-95`; foco `ring-[3px] ring-ring/50`.
- **Outline:** borda 2px, fundo transparente, hover `bg-accent`; **Ghost:** borda 2px discreta, sem preenchimento; **Destructive:** fundo destructive ou texto destructive em ghost; **Link:** texto primary sublinhável.
- Tamanhos: `xs` 32px, `sm` 40px, `default` 44px, `lg` 48px, `icon` 40px. No mobile, aumentar área de toque de qualquer botão visualmente menor.
- Inputs/textarea/select: altura confortável, label acima, placeholder muted, foco ring, erro com mensagem em toast/helper. Nunca depender só de placeholder.

### 4.5 Badges de estado

| Serviço (`SERVICE_STATUS`) | Rótulo | Semântica |
|---|---|---|
| `open` | Aberto | aviso/âmbar |
| `in_progress` | Em andamento | primary/azul ou dourado do papel |
| `completed` | Concluído | positivo/verde |
| `cancelled` | Cancelado | neutro |
| `disputed` | Em disputa | negativo/vermelho |

| Proposta (`PROPOSAL_STATUS`) | Rótulo | Semântica |
|---|---|---|
| `pending` | Pendente | aviso |
| `accepted` | Aceite | positivo |
| `rejected` | Rejeitada | negativo |
| `withdrawn` | Retirada | neutro |

- Badge = pill com borda, fundo suave e texto 11–12px. Nunca usar só cor; incluir sempre o rótulo.

---

## 5. Biblioteca de padrões de view

### 5.1 Cabeçalho de página

- Pequeno `eyebrow` opcional em uppercase (`ÁREA PROFISSIONAL`, `ÁREA DO CLIENTE`).
- `h1` contido: 24–30px web / 24–28px mobile.
- Subtítulo em `text-muted-foreground` (14–16px).
- Ação principal à direita em desktop ou abaixo/alinhada à esquerda em mobile.
- Ex.: “Olá, Carlos” + “Encontre oportunidades, envie propostas e acompanhe o seu trabalho.”; botão “Novo pedido” / “Ver oportunidades”.

### 5.2 Lista única (padrão de pedidos e propostas)

- Contentor: `rounded-xl border bg-card`, com `divide-y`.
- Cada linha: título bom (16px medium/semibold) → metadados `categoria · preço · local` (12px muted) → descrição `line-clamp-2` (14px) → bloco de mídia (opcional) → rodapé `cliente/localização` + ação à direita.
- Badge de estado no topo direito.
- Em mobile, manter a mesma ordem; a ação principal desce para baixo ou alinha à direita no rodapé da linha. Não criar cartão individual com sombra para cada item.

### 5.3 Cartão de pedido com mídia (referência do profissional)

```text
┌─────────────────────────────────────────────────────────────┐
│      imagem de destaque (cover, escurecida com gradiente)   │
│  Título                              [Agora]     ╱ fotos ╲   │
│  Categoria · Orçamento · Local                   ╲       ╱  │
│  Descrição curta (2 linhas)                      placa branca│
│  Localização/Cliente                               categoria │
│                                    [ Enviar proposta → ]    │
└─────────────────────────────────────────────────────────────┘
```

- **Fundo:** primeira foto do pedido como cover, opacidade ~0,25–0,3, gradiente `from-card via-card/90 to-card/40` para manter contraste. Sem imagem: fundo neutro.
- **Mídias:** até 3 fotos sobrepostas/inclinadas (rotação ≈ ±5.5°, deslocação ≈ 26px) com moldura branca 3px e sombra; indicador `+N` se houver mais de 3. Todas as fotos abrem o visualizador no índice clicado.
- **Placa de categoria:** bloco branco com gradiente da esquerda para transparente, ícone da categoria (wrench para mecânico, droplets para canalizador, zap para eletricista, etc.) em `primary`. Sem fotos, mostrar apenas a placa.
- **Sem mídia:** a placa de categoria continua a decorar o cartão; nunca deixar buraco.
- **Ação:** “Enviar proposta” (primário) quando não há proposta; “Proposta enviada” (badge muted) quando já existe.
- **Mobile:** manter a composição em duas zonas (texto à esquerda, mídia/placa à direita) quando a largura permitir; abaixo de ~360px, empilhar mídia por baixo da descrição, mantendo a ação no rodapé.

### 5.4 Thumbnails de mídia em pedidos do cliente

- Linha de miniaturas quadradas 56px (`size-14`) com raio 8–10px; máximo 4 visíveis + `+N`.
- Clicar abre o **visualizador interno** no índice escolhido.
- Estado vazio: não renderizar nada (sem placeholder).
- Estado de erro por foto: ícone `ImageOff` / texto acessível.

### 5.5 Visualizador de mídia embutido

- Ecrã inteiro, fundo `black/95` com blur, `role="dialog"`, `aria-modal`.
- Cabeçalho: título do pedido + `1 de N`; botão fechar de 44px.
- Imagem: `object-contain`, máximo da área disponível; nunca abrir link externo nem `target="_blank"`.
- Se houver >1: setas esquerda/direita, indicadores clicáveis, teclado `←`/`→`/`Esc`; no mobile: swipe/gestos equivalentes.
- Não há botão de download nem partilha dentro do viewer (evita re-exposição de URL).
- Fallback: “Não foi possível carregar esta foto.”
- A mídia é pedida por `media_id` com header Authorization; o URL no DOM é `blob:` (web) ou ficheiro temporário privado (mobile).
- O mesmo viewer serve **fotos de pedidos** e **imagens do chat** (`mediaKind` separa o endpoint: `iam-orders/get-media` vs `chat/get-media`).

### 5.6 Diálogo/Sheet, confirmação e toast

- Criar pedido e enviar proposta: no web são diálogos com `<form>`; no mobile usar **bottom sheet/stack screen** com CTA fixo ao fundo e dismiss seguro.
- Ação destrutiva (cancelar pedido, retirar proposta, apagar mensagem/publicação, terminar sessão, apagar conta): diálogo de confirmação com título, consequência e botão destructive. Exemplo: “Aceitar proposta … As restantes propostas são rejeitadas e o pedido já não pode ser cancelado.”
- O botão de submissão fica desativado/loading (“A publicar…”, “A guardar…”, “A enviar…”). Erros vão para toast/snackbar e mantêm o formulário aberto.
- Fechar um diálogo a meio não deve perder os dados sem aviso (no mobile, confirmar se há campos preenchidos).

### 5.7 Estados vazios, carregamento e erro

- **Carregamento inicial:** skeleton (2–3 linhas) ou spinner central com texto; nunca ecrã em branco.
- **Erro:** bloco centrado com mensagem legível + botão outline “Tentar novamente”. Preservar dados já visíveis quando possível.
- **Vazio:** borda tracejada + ícone + frase curta + ação seguinte (ex.: “Pedir um serviço”, “Ver todas as propostas”).
- **Lista com mais páginas:** botão outline “Carregar mais…” (publicações, pedidos), não infinite scroll obrigatório.
- **Ação em sucesso:** toast + atualização otimista/recarregamento da lista; ex.: novo pedido aparece no topo de “Os meus pedidos”.

---

## 6. Catálogo detalhado de views (web → mobile)

> Legenda de papéis: **V** visitante · **C** cliente · **P** profissional · **C+P** qualquer conta autenticada.  
> “Estado mobile” refere-se ao snapshot observado; “P0/P1/P2” é prioridade sugerida.

### AUTH-01 · Entrar

- **Web:** `/auth/login` → `ItemLogin` · **Mobile:** `app/entrar.tsx`
- **Papel:** V · **Objetivo:** iniciar sessão por e-mail e senha ou Google.
- **Composição:** logótipo novo Seke + título curto; campo e-mail; campo senha com mostrar/ocultar; link “Esqueceu a senha?”; CTA primário “Entrar”; divisor; botão “Continuar com Google”; link “Criar conta”.
- **Interações:** validar campos; chamar `iam-auth?action=login`; em sucesso gravar tokens + utilizador, validar `me`, redirecionar para `/`; em erro mostrar mensagem do servidor em toast; botão em loading. Google usa `iam-auth?action=oauth-google` / callback.
- **Estados:** loading, credenciais inválidas, erro de rede.
- **Mobile:** manter; usar autofill/teclado adequado, mostrar/ocultar senha acessível, Google via navegador seguro e retorno ao app.

### AUTH-02 · Criar conta

- **Web:** `/auth/register` → `ItemRegister` · **Mobile:** fluxo de entrada/registo (validar ecrã)
- **Papel:** V · **Objetivo:** criar conta.
- **Campos:** nome completo (2–120), e-mail, telefone (+244, 9 dígitos começados por 9), senha (mín. 8, letras e números), confirmar senha; checkbox obrigatório de Termos de Uso + Política de Privacidade com links.
- **Interações:** validar; `iam-auth?action=register`; o registo devolve `null` sem token quando e-mail/telefone já existe (200 sem revelar existência) → mostrar diálogo informativo; em sucesso inicia sessão e redireciona para `/auth/register/tipo-conta`.
- **Estados:** formulário desativado enquanto submete; toast de validação; diálogo de e-mail existente.
- **Mobile:** dividir em passos se necessário, mas manter aceitação de termos explícita e acessível.

### AUTH-03 · Escolher tipo de conta

- **Web:** `/auth/register/tipo-conta` → `ItemChooseRole` · **Mobile:** onboarding após registo (validar)
- **Objetivo:** depois do registo, escolher **Cliente** ou **Profissional**.
- **Comportamento:** conta nasce cliente; “Cliente” conclui logo; “Profissional” chama `iam-roles?action=add` e pode abrir o formulário de perfil profissional (título, categoria, descrição, tarifa, disponibilidade) antes de concluir. Pode terminar mais tarde. Utilizador sem sessão é redirecionado para registo.
- **Sucesso:** toast (“Conta de cliente pronta…” / “Perfil profissional criado.”) e redirecionar para `/`.
- **Mobile:** apresentar cartões selecionáveis grandes com descrição, um CTA “Continuar”; não obrigar preenchimento completo se “completar mais tarde” existir no fluxo.

### AUTH-04 · Recuperar/redefinir senha e confirmar e-mail

- **Web:** `/auth/sendphone` (pedir código por **e-mail**; nome legado), `/auth/sendotpcode` (validar OTP), `/auth/forgotpassword` (definir nova senha), `/reset-password?token=…` (link de e-mail), `/confirm`.
- **Ações API:** `forgot-password`, `reset-password-otp`, `reset-password`, `verify-email`.
- **Mobile:** `recuperar-senha.tsx` e `redefinir-senha.tsx` já existem; alinhar mensagens e fluxo OTP. Nunca mostrar se o e-mail existe.
- **Estados:** link inválido/expirado, código inválido, senha fraca, sucesso → voltar ao login.

### AUTH-05 · Terminar sessão

- **Web:** `/auth/logout` ou menu de utilizador → `iam-auth?action=logout`; limpar tokens, `user_data`, cache de media (blob URLs revogadas); redirecionar para `/`.
- **Mobile:** botão “Terminar sessão” no Perfil; limpar SecureStore, cache de imagens e estado de navegação; voltar ao início/login.

---

### HOME-C · Início do cliente

- **Web:** `/` com `role=client` → `ClientHome` · **Mobile:** `(tabs)/index` no modo cliente
- **Objetivo:** publicar pedido ou consultar os seus pedidos rapidamente.
- **Estrutura (ordem):**
  1. Eyebrow “Área do cliente”; saudação “Olá, {primeiro nome}”; subtítulo “Descreva o que precisa. Receba propostas e escolha o profissional.”
  2. Cartão principal: “Precisa de um profissional?” + texto “Publique um pedido gratuito…” + CTA **Pedir um serviço** (abre ORD-02) + CTA outline **Encontrar profissionais** (`/categoria-profissional`).
  3. Secção “Os meus pedidos” com link “Ver todos” quando existe pelo menos um; lista dos últimos 5 pedidos (ou estado vazio/erro/loading).
  4. Cada pedido: título, meta categoria/preço/localização, miniaturas de fotos, badge de estado, contagem de propostas, data relativa, botão “Ver propostas” (ou “Ver pedido”).
  5. Modal `ItemPropostasGerir` para propostas recebidas.
- **API:** `iam-orders?action=my-services` (limit 5; `media` incluído), `iam-orders?action=list-proposals`/`get-service` ao abrir propostas.
- **Mobile:** tab Início; ação “Publicar pedido” já existe no snapshot; acrescentar bloco de fotos/miniaturas e o viewer. Manter lista curta e botão principal visível acima da dobra.

### HOME-P · Início do profissional

- **Web:** `/` com `role=professional` → `ProfessionalHome` · **Mobile:** `(tabs)/index` no modo profissional
- **Objetivo:** ver oportunidades e disponibilidade, aceder rapidamente às propostas e publicar trabalho.
- **Estrutura:**
  1. Eyebrow “Área profissional” (primary/dourado), “Olá, {primeiro nome}”, subtítulo “Encontre oportunidades, envie propostas e acompanhe o seu trabalho.”
  2. Grelha de 2 cartões em desktop: **Oportunidades** (contagem de pedidos abertos + CTA “Ver oportunidades” → `/oportunidades`) e **Disponibilidade** (switch “Disponível” / “Indisponível”, texto curto; atualiza perfil profissional). Em mobile: empilhar, mantendo primeiro Oportunidades.
  3. “As minhas propostas”: últimas 3 (título do pedido, cliente, preço, data, badge de estado); link “Ver todas” → `/propostas`; estado vazio orienta a ver oportunidades.
  4. “Partilhar trabalho”: composer de publicação (`ItemPostCriar`) + link “Ver publicações” → `/?filtro=profissionais`.
  5. Se não tiver papel cliente: cartão “Quer também ser cliente?” com ativação (`HomeBecomeClientCard`).
- **API:** `iam-orders?action=list-open&limit=1` para contagem; `iam-orders?action=my-proposals`; `iam-professional?action=me`/`update` para disponibilidade; `posts/create` para publicar.
- **Mobile:** manter a mesma hierarquia; tab Início; nos cartões de disponibilidade usar switch nativo com label/estado; não mostrar métricas extra.

### HOME-G · Feed comunitário e visitante

- **Web:** `/` sem sessão → `CommunityHome`; `/` com `?filtro=profissionais` → feed social para qualquer sessão.
- **Objetivo:** explorar publicações e discover profissionais.
- **Estrutura:** Hero editorial; filtros “Todos / Pedidos” (cliente) ou “Oportunidades” (profissional) / “Publicações”; lista de publicações + pedidos conforme papel e filtro; cards laterais no desktop (`HomeUserProfileCard`, `HomeFindProfessionalCard`, disponibilidade, métricas) e botão “Abrir resumo” em mobile; composer para cliente (pedido) ou profissional (publicação) quando autenticado.
- **Comportamento:** filtro atualiza query `?filtro=`; paginação “Carregar mais publicações/pedidos”; loading skeletons; erro com tentar novamente; visitante não vê botão de publicar/mensagem sem sessão.
- **Mobile:** o feed social não deve depender de URL; usar tab “Explorar”/atalhos por papel. Evitar sidebars; “resumo” pode ser snackbar/sheet.

### ORD-01 · Pedidos do cliente

- **Web:** `/solicitacoes` (também `/meus-pedidos`, `/clientes/meus-pedidos` redirecionam) → `ClientOrders` · **Mobile:** `(tabs)/pedidos` no modo cliente + `pedido/[id]`
- **Objetivo:** acompanhar pedidos e propostas recebidas.
- **Estrutura:** header “Os meus pedidos” + subtítulo + CTA **Novo pedido**; tabs em texto `Ativos (n) · Concluídos (n) · Todos (n)`; lista única; por pedido: título, meta, descrição 2 linhas, miniaturas, data, badge de estado, botão **Ver propostas (n)** e ações de ciclo de vida.
- **Filtros:** `Ativos` = todos exceto `completed` (inclui abertos, em andamento, cancelados, em disputa); `Concluídos` = `completed`; `Todos`.
- **Ações:** `Ver propostas` → sheet ORD-03; `Cancelar pedido` (ghost, só dono, estado `open`, com confirmação); `Concluir serviço` (estado `in_progress`, com confirmação); ver detalhes do serviço; `Novo pedido`.
- **API:** `iam-orders?action=my-services` (paginado; agregador `useMyOrders` percorre até 10 páginas de 100), `list-proposals`/`get-service`, `cancel-service`, `complete-service`.
- **Estados:** skeleton 2 linhas; erro “Tentar novamente”; vazios específicos por filtro com CTA; badge de contagem de propostas.
- **Mobile:** ecrã de pedidos existente; incorporar filtros, estado, botões de ação e mídia. Detalhe pode ser `pedido/[id]` (já existe) em vez do sheet web.

### ORD-02 · Criar pedido

- **Web:** `ItemSolicitacaoCriar` (diálogo em `/solicitacoes`, `/` ou perfil de profissional) · **Mobile:** `app/novo-pedido.tsx` (wizard existente)
- **Objetivo:** descrever um serviço e receber propostas.
- **Campos:** categoria (select; obrigatória), título (obrigatório), descrição (obrigatória, textarea), fotos opcional (até 6), orçamento em Kz opcional (≥0), localização/província opcional.
- **Fotos:** input file múltiplo `image/jpeg,image/png,image/webp`, pré-visualização imediata com botão remover; máximo 6; imagem original até 25MB; antes do upload: redimensionar para lado máximo 1600px, converter JPEG qualidade ~0.78 (remove EXIF/GPS); no web o `canvas` limpa os metadados; no mobile usar equivalente (`CameraCaptura`/serviço de imagens + `manipulator`/`expo-image-manipulator`).
- **Submit:** validar categoria/título/descrição; `create-service`; de seguida, por cada foto, `upload-service-media` com `serviceId` + ficheiro. Em sucesso: toast “Pedido publicado com sucesso.”, fechar, inserir no topo da lista. Se foto falhar depois do pedido criado: o pedido fica criado; mostrar aviso (“Pedido publicado, mas X fotos não foram enviadas”); permitir continuar.
- **API:** `iam-orders?action=create-service`; `storage?action=upload-service-media`; `iam-orders?action=my-services` trás `media`.
- **Mobile:** o wizard de 3 passos pode manter-se, mas o passo de detalhes deve incluir secção **Fotos (opcional)** com contador `n/6`, pré-visualização e texto de privacidade. Pedir permissão de galeria/câmara; preservar o texto preenchido se o utilizador voltar atrás.

### ORD-03 · Propostas recebidas (cliente)

- **Web:** sheet/`ItemPropostasGerir` aberto a partir do pedido · **Mobile:** secção em `pedido/[id]` (já existe)
- **Objetivo:** comparar propostas e escolher profissional.
- **Conteúdo por proposta:** avatar/nome do profissional (link para perfil público), preço formatado em Kz, prazo (`estimated_time`), mensagem, badge de estado (`Pendente` etc.), ações `Ver perfil` e `Enviar mensagem`.
- **Ações:** **Aceitar proposta** (se pedido `open` e proposta `pending`) → confirmação com aviso de que restantes propostas são rejeitadas e o pedido não poderá ser cancelado; `iam-orders?action=accept-proposal`; após sucesso toast “Proposta aceite. O serviço está em andamento.” e atualizar estado. Não existe botão de rejeitar proposta no web.
- **Estados:** loading, erro com retry, vazio “Sem propostas”.
- **Mobile:** manter confirmação antes de aceitar; mostrar dados do profissional e abrir chat em `conversa/[id]` ou nova conversa.

### OPP-01 · Oportunidades (profissional)

- **Web:** `/oportunidades` → `OpportunitiesPage` · **Mobile:** `(tabs)/explorar` no modo profissional + rota `oportunidades`
- **Objetivo:** encontrar pedidos abertos e enviar propostas.
- **Acesso:** não autenticado → CTA “Entrar” (callback `/oportunidades`); cliente → mensagem “Esta área é para profissionais” com link para configurações; profissional → lista.
- **Estrutura:** header “Oportunidades” + subtítulo; lista única de pedidos abertos com cartão rico (5.3): fundo com foto de destaque, 3 fotos inclinadas + placa da categoria, título, meta, descrição, tempo relativo, cliente, ação **Enviar proposta** ou “Proposta enviada”.
- **Interações:** clicar numa foto abre o visualizador interno; “Enviar proposta” abre OPP-02 e, em sucesso, marca o pedido como proposto; o contador de propostas enviadas é local.
- **API:** `iam-orders?action=list-open&page=1&limit=20` (profissional/admin; inclui `media`), `submit-proposal`.
- **Estados:** skeleton 3 blocos altos; erro + retry; vazio “Não há pedidos abertos neste momento.”; limite de 20 carregado (se necessário paginação).
- **Mobile:** ecrã `oportunidades`/tab Oportunidades; adaptar cartão com cover e stack; ver mídia sem URL; botão fixo/consistente em cada linha. Não mostrar filtros/menus desnecessários.

### OPP-02 · Enviar proposta

- **Web:** diálogo `ItemPropostaEnviar` · **Mobile:** `app/proposta/[id].tsx` (ecrã existente)
- **Campos:** preço (Kz, obrigatório, >0), prazo estimado (texto/prazo), mensagem (obrigatória). Título do pedido no topo.
- **Submissão:** `iam-orders?action=submit-proposal` com `service_id`, `price`, `estimated_time`, `message`; erro do servidor mostrado; sucesso toast + adicionar ID aos propostos; não permitir segunda proposta (mesmo depois de retirada).
- **Estados:** validar no cliente antes de enviar; botão loading; manter diálogo aberto em erro.
- **Mobile:** ecrã/stack; validar teclado numérico, valores; mostrar resumo do pedido e link para voltar.

### PRO-01 · As minhas propostas (profissional)

- **Web:** `/propostas` → `ProfessionalProposals` · **Mobile:** `(tabs)/pedidos` no modo profissional + `proposta/[id]`
- **Estrutura:** header + CTA “Ver oportunidades” → `/oportunidades`; tabs em texto `Ativas · Concluídas · Recusadas · Todas` com contagem:
  - **Ativas:** `(pending && serviço open)` ou `(accepted && serviço in_progress)`;
  - **Concluídas:** `accepted && serviço completed`;
  - **Recusadas:** `rejected`;
  - **Todas:** todas (inclui withdrawn).
- **Linha:** título, cliente, badge de estado, preço/tempo, mensagem com `line-clamp-2`, data; ações contextuais:
  - `pending` + pedido `open`: **Retirar proposta** (ghost destructive, confirmação, `withdraw-proposal`);
  - `accepted` + cliente: **Mensagem ao cliente** (link interno de chat);
  - `accepted`: `ServiceActions` inline (concluir serviço se `in_progress`).
- **API:** `iam-orders?action=my-proposals` (paginado), `withdraw-proposal`, `complete-service`.
- **Estados:** loading/erro/vazio por filtro com link para “Ver todas as propostas” ou “Encontrar oportunidades”.
- **Mobile:** ecrã existente; garantir filtros e ações; abrir chat via `conversa/[id]` / `nova-conversa`; não mostrar mensagem se não houver proposta aceite.

### PERFIL-01 · O meu perfil

- **Web:** `/perfil` (exige sessão; sem sessão redireciona para login) · **Mobile:** `(tabs)/perfil`, `editar-perfil`, `perfil-profissional`, `alterar-senha`
- **Cliente (desktop):** `max-w-2xl`; header “O meu perfil” + subtítulo; cartão com avatar (upload), nome, e-mail, localização, barra de conclusão do perfil; cartão “Informações pessoais” com formulário.
- **Profissional:** `max-w-3xl`; eyebrow “Perfil profissional”, “O meu perfil”, subtítulo; botões “Ver perfil público” e “Publicações”; cartão de perfil com capa compacta (imagem/placeholder de gradiente), avatar, nome, selo verificado se aplicável, e-mail, localização, “Desde {mês}”, barra de conclusão; **Informações pessoais**; **Perfil profissional** (título, categoria, tarifa horária, descrição dos serviços, competências, switch disponível, guardar). Painel de publicações abre em vista própria com voltar.
- **Formulário pessoal:** nome, telefone (placeholder 9 dígitos), biografia, província, município, botão “Atualizar posição GPS” (opcional para distância), botão Guardar.
- **Ações API:** `iam-auth:update-profile`, `update-avatar`, `update-location`, `profile-stats`; `iam-professional:me`, `update`, `create`; `iam-auth:change-password` em segurança.
- **Estados:** skeleton, erro, perfil sem profissional (CTA ativar), progresso de conclusão com campos em falta.
- **Mobile:** manter uma coluna; evitar métricas no perfil; usar ecrãs existentes de edição; mostrar a barra de conclusão e um CTA claro; disponibilidade no perfil profissional em switch nativo.

### PERFIL-02 · Perfil público do profissional

- **Web:** `/categoria-profissional/[id]` (SSR com metadata/OG) ou `/detalhesuser?userId=…` → `ProfessionalProfile`
- **Conteúdo:** voltar à lista, avatar, nome, selo verificado, título/categoria, localização, descrição (“Sobre”), competências, contactos (telefone/WhatsApp/e-mail quando disponíveis), disponibilidade/avaliação se devolvidas, botões **Enviar mensagem** (chat), **Publicar um pedido** (cliente), partilhar; se for o próprio, “Editar perfil”.
- **Estados:** loading skeleton; erro “Perfil indisponível” + retry; 404 para perfil não profissional → mensagem/“Enviar mensagem” ou “Ver o meu perfil”.
- **Mobile:** `profissional/[id].tsx` (já existe); adicionar/garantir os mesmos CTAs e contactos; abrir composer de pedido com contexto profissional (categoria pré-selecionada).

### PROF-01 · Diretório de profissionais

- **Web:** `/categoria-profissional` → `ProfessionalList`
- **Estrutura:** header; campo “Pesquisar por atividade, ex.: eletricista”; chips de categoria (selecionar/limpar); select de província; checkbox “Apenas disponíveis”; botão “Limpar filtros”; lista paginada de profissionais; “Carregar mais”.
- **Estados:** loading (skeleton), erro retry, vazios com “Limpar pesquisa e filtros”.
- **API:** `iam-professional:list-professionals`, `search`, `get-public-profile`.
- **Mobile:** tab Explorar no modo cliente/visitante; filtros podem abrir sheet; manter categorias e disponibilidade.

### USER-01 · Detalhes de utilizador

- **Web:** `/detalhesuser?userId=…&name=…` · **Mobile:** perfil público `profissional/[id]` quando aplicável
- **Comportamento:** se o utilizador tem perfil profissional público → PERFIL-02; se não → cartão com nome, mensagem “Este utilizador não tem um perfil público.” e CTA “Enviar mensagem” (autenticado), “Ver o meu perfil” (próprio) ou nada (visitante); se erro, retry.
- **Nota:** a API não expõe perfil público de clientes; não tentar abrir dados privados.

### FEED-01 · Feed / publicações

- **Web:** componente `CommunityHome` em `/` (visitante) ou `/?filtro=profissionais`; `/pesquisa` para hashtags · **Mobile:** explorar/feed definido no tab (validar entrada)
- **Estrutura de post:** avatar, nome do autor (link detalhes), data; texto expansível; galeria de imagens ou vídeos; rodapé com partilhar e, se não for próprio, **Contactar**; se próprio, menu “...” com apagar.
- **Interações:** ver perfil do autor, partilhar, contactar (chat), apagar publicação própria com confirmação; atualizar lista localmente após criar/apagar. Não existem likes/comentários/seguidores/notificações.
- **Criação:** `ItemPostCriar`: texto e/ou media; até limites validados; hashtags; botão “Publicar”; toast + prepend do post.
- **Detalhe:** `/posts/[id]` renderiza `PostDetailShell` + `ItemPostPublicacao`; metadata SSR/OG; em desktop com sidebars se autenticado; erro/retry.
- **Pesquisa:** `/pesquisa?hashtag=…` ou `?q=…`; título “Publicação com #tag”; contagem; paginação; vazio orienta escrever hashtag.
- **Mobile:** expor “Publicações” como filtro no Explorar/perfil (não criar tab extra); manter contacto/partilha/apagar próprios; media do feed continua pública (posts) — não confundir com mídia privada de pedidos/chat.

### CHAT-01 · Mensagens — lista de conversas

- **Web:** `/chat` ou `/profissional/mensagens` → `ItemChatPage`; AppShell em altura total · **Mobile:** `(tabs)/mensagens`, `nova-conversa`
- **Estrutura:** painel esquerdo com título (“Mensagens” / “Propostas e Mensagens”), subtítulo, pesquisa de conversas, tabs “Ativas (n) / Arquivadas (n)”, lista com avatar, nome, pré-visualização, hora, badge de não lidas.
- **Interações:** selecionar conversa; pesquisar; arquivar/restaurar (confirmação); abrir nova conversa; sem sessão → CTA “Iniciar sessão”.
- **Mobile:** lista em ecrã completo; ao selecionar abrir `conversa/[id]`; botão voltar; manter pesquisa/filtros; não mostrar widget flutuante dentro do chat.
- **Dados:** `chat:list-conversations`, `list-messages` para contar não lidas; polling a cada 5s apenas com ecrã/tab visível; não há WebSocket.

### CHAT-02 · Conversa

- **Web:** painel direito de `ItemChatPage`; `?conversation=<id>` seleciona; `?userId=<id>` (e opcionalmente `name`) abre novo contacto.
- **Cabeçalho:** avatar/nome, contexto/estado, arquivar/restaurar, link para perfil/telefone; botão voltar em mobile.
- **Thread:** mensagens agrupadas por dia/remetente; bolhas próprias à direita (primary), recebidas à esquerda (secondary); avatar/hora/estado; texto; imagens (blob + viewer interno); localização (abre mapa externo); documentos/outros legados sem URL público.
- **Composer:** campo texto (enter envia / shift+enter nova linha), botão attach de imagem (até 10MB; JPEG/PNG/WebP/GIF), botão de localização (pedir permissão; envia latitude/longitude/cidade), botão enviar. Imagem usa o texto digitado como legenda.
- **Ações:** enviar mensagem de texto (`send-message`), upload de imagem (`upload-chat-media` → `media_id`) e `send-message` com `media_id`; marcar como lida (`mark-read`); arquivar; apagar mensagem (soft delete); retry de mensagem falhada; paginação de mensagens antigas (`before`).
- **Privacidade:** a resposta de `send-message`/`list-messages` traz `media_id` e `media_url: null`; imagem usa `chat/get-media`. O upload `storage?action=upload-chat-media` valida participante, conversa não arquivada, formato e tamanho; o antigo `upload-chat` é legado e não deve ser usado em código novo.
- **Estados:** loading; erro com retry; conversa vazia (“Selecione uma conversa”); arquivada desabilita composer; erro de envio mantém mensagem com opção retry; sem sessão → card de login.
- **Mobile:** `conversa/[id]`; usar visualizador interno `VisualizadorImagem` com ficheiro temporário autenticado; não exibir URL do Storage; respeitar teclado e safe area.

### SET-01 · Configurações

- **Web:** `/configuracoes` → `/configuracoes/preferencias`; layout com `SettingsShell` (navegação lateral; no mobile dropdown/lista).
- **Itens e estado real:**

| Rota | Ecrã | Funcional |
|---|---|---|
| `/configuracoes/preferencias` | Preferências: **Perfil em uso** (alternar cliente/profissional/ativar outro), tema claro/escuro/sistema; idioma PT; sync contactos/pagamentos “Em breve” | Parcial |
| `/configuracoes/acesso-seguranca` | Informações da conta; alterar palavra-passe (`change-password`); segurança adicional “Em breve” | Parcial |
| `/configuracoes/visibilidade` | Itens de visibilidade “Em breve” | Só leitura |
| `/configuracoes/privacidade` | Dados pessoais/marketing/parceiros “Em breve” + zona de perigo (desativar/eliminar conta) | Parcial |
| `/configuracoes/ajuda` | FAQ/reportar/suporte “Em breve” + links Termos/Política | Só leitura |
| `/configuracoes/notificacoes` | Preferências de notificações “Em breve” | Só leitura |

- **Mobile:** ecrã “Configurações” acessível pelo Perfil (tab Perfil). Não criar toggles que não tenham endpoint; mostrar “Em breve” esbatido. Manter troca de papel, tema, segurança e zona de perigo equivalentes.
- **Zona de perigo:** ações destrutivas com confirmação; delete é irreversível; API `deactivate-account` / `delete-account`.

### Rotas estáticas/legais

- `/termos-de-uso`, `/politica-de-privacidade`: conteúdo legal em cartões; versões mobile podem abrir WebView ou ecrã nativo com o mesmo texto.
- `/auth/google/callback`: processa OAuth e redireciona; não é uma view de produto.
- `/confirm`: confirmação de e-mail via token; mostrar sucesso/erro e CTA para início/login.

---

## 7. Matriz de paridade Web ↔ Mobile

| Área web | Rota web | Snapshot mobile | Estado / ação |
|---|---|---|---|
| Início por papel | `/` | `(tabs)/index` | Existe; alinhar copy, CTA e mídia |
| Oportunidades | `/oportunidades` | `(tabs)/explorar` (profissional), `oportunidades` | Existe; aplicar cartão rico + viewer |
| Pedidos cliente | `/solicitacoes` | `(tabs)/pedidos` (cliente), `pedido/[id]` | Existe; alinhar filtros/ações/mídia |
| Propostas profissionais | `/propostas` | `(tabs)/pedidos` (profissional), `proposta/[id]` | Existe; alinhar filtros/ações |
| Perfil próprio | `/perfil` | `(tabs)/perfil`, `editar-perfil`, `perfil-profissional` | Existe; alinhar secções e completude |
| Perfil público | `/categoria-profissional/[id]` | `profissional/[id]` | Existe; alinhar CTAs e contactos |
| Diretório | `/categoria-profissional` | `(tabs)/explorar` (cliente/visitante) | Existe; alinhar filtros |
| Chat | `/chat`, `/profissional/mensagens` | `(tabs)/mensagens`, `conversa/[id]`, `nova-conversa` | Existe; **concluir mídia privada + viewer** |
| Pesquisa/hashtags | `/pesquisa` | não observado como ecrã próprio | Validar/implementar se o produto quiser paridade do feed social |
| Detalhe de publicação | `/posts/[id]` | não observado | Validar; no feed pode ser inline |
| Detalhes de utilizador | `/detalhesuser` | parcial (`profissional/[id]`) | Validar fallback para utilizadores sem perfil profissional |
| Login/entrar | `/auth/login` | `entrar` | Existe |
| Recuperar/redefinir | `/auth/sendphone`, `/reset-password`, `/auth/forgotpassword` | `recuperar-senha`, `redefinir-senha` | Existe |
| Registo/tipo de conta | `/auth/register`, `/auth/register/tipo-conta` | validar fluxo em `entrar`/onboarding | Garantir escolha de papel pós-registo |
| Configurações | `/configuracoes/*` | só dados pessoais/senha | **Lacuna**: criar Centro de Conta com Preferências, Segurança, Privacidade, Visibilidade, Notificações, Ajuda |
| Termos/Privacidade | `/termos-de-uso`, `/politica-de-privacidade` | não observado | Adicionar links/WebView |
| Legados | `/agendamentos`, `/profissional/agenda` | não aplicável | Não portar agenda enquanto não existir API |

**Prioridade sugerida:** P0 contrato + privacidade de mídia; P1 cartões de oportunidades/visualizador/upload de fotos; P1 chat; P2 perfis/diretório; P2 configurações; P3 feed social completo (likes não existem).

---

## 8. Contratos de dados e API

### 8.1 Convenções

- Todas as chamadas ao domínio são para `https://<project>.supabase.co/functions/v1/<função>?action=<ação>`.
- Corpo JSON usa `snake_case`; respostas encapsulam em `data`.
- Listas usam `page`, `limit` e devolvem `pagination` (pode variar entre `total`, `has_more`). O web limita a `limit=100` e percorre páginas (máx. 10) para agregações de pedidos/propostas.
- Não mostrar mensagens de erro técnicas; mostrar a `message` amigável devolvida ou a mensagem de rede padrão.
- Autenticação: `Authorization: Bearer <token>`; endpoints públicos (`login`, `register`, `forgot-password`, `reset-password*`, `verify-email`, `oauth-google`) usam `auth:false` no cliente web.
- Renovação: single-flight de refresh; se falhar, terminar sessão.

### 8.2 Ações usadas pelo web

| Função | Ações |
|---|---|
| `iam-auth` | `login`, `register`, `me`, `logout`, `oauth-google`, `forgot-password`, `reset-password-otp`, `reset-password`, `verify-email`, `change-password`, `deactivate-account`, `delete-account`, `profile-stats`, `update-profile`, `update-avatar`, `update-location` |
| `iam-roles` | `add` (`{ role: "professional" }`) |
| `iam-professional` | `me`, `create`, `update`, `get-public-profile`, `list-professionals`, `search` |
| `iam-orders` | `list-open`, `my-services`, `get-service`, `create-service`, `submit-proposal`, `my-proposals`, `list-proposals`, `accept-proposal`, `withdraw-proposal`, `cancel-service`, `complete-service`, `get-media` |
| `posts` | `create`, `delete`, `get`, `hashtag`, `user` |
| `iam-feed` | `latest` (visitante), `my-feed` (autenticado) |
| `chat` | `list-conversations`, `create-conversation`, `list-messages`, `send-message`, `mark-read`, `archive-conversation`, `delete-message`, `get-media` |
| `storage` | `upload-avatar`, `upload-cover`, `upload-post`, `upload-service-media`, `upload-chat-media` (novo), `upload-chat` (legado, não usar em código novo) |

> **Não existem na API atual:** gostos/likes, comentários, seguir/deixar de seguir, notificações funcionais, agendamentos pagamentos, avaliações, rejeitar proposta ou editar publicação. Não desenhar botões para isso.

### 8.3 Entidades principais

```ts
Service {
  id, client_id, client?: { id, full_name, profile_photo_url },
  category, title, description, budget: number | null, location: string | null,
  status: "open" | "in_progress" | "completed" | "cancelled" | "disputed",
  accepted_proposal_id: string | null, created_at, updated_at,
  proposals_count?: number,
  media?: ServiceMedia[]        // list-open, my-services, get-service
}
ServiceMedia { id, mime_type, size_bytes, position?, created_at? }

Proposal {
  id, service_id, professional_id, price, estimated_time, message,
  status: "pending" | "accepted" | "rejected" | "withdrawn",
  created_at, updated_at, professional?, service?
}

User { id, full_name, email, phone?, roles: ("client"|"professional"|"admin"|"superadmin")[],
       profile_type, profile_photo_url?, email_verified, province?, municipality?, bio? }

ProfessionalProfile { id, user_id, title, description, category, skills[],
                       hourly_rate, is_available, is_verified, cover_photo_url }

ChatMessage { id, conversation_id, sender_id, message_type, content,
              media_id: string | null, media_mime_type?, media_size_bytes?,
              media_file_name?, latitude?, longitude?, location_label?,
              read_at, created_at, is_deleted? }

PostDetail / FeedPost { id, content_text, media_urls[], hashtags[],
                        created_at, author_id, author_name, author_avatar?, ... }
```

- Preço: `formatKz(null)` → “A combinar”; `formatKz(15000)` → “15 000 Kz” (pt-PT).
- `media_id` é opaco; **nunca** usar o URL do bucket privado, `storage_path`, `media_url` ou `media_thumbnail_url` para renderizar mídia do chat.
- Em `Service`, a presença de `media` pode ser `[]`; nunca assumir que existe foto.
- Para propostas, o objeto `service` pode ser parcial; não assumir `media` nem todos os campos.

### 8.4 Payloads de escrita importantes

| Ação | Corpo |
|---|---|
| `iam-auth/login` | `{ email, password }` → `{ user, token, refreshToken }` |
| `iam-auth/register` | `{ full_name, email, phone?, password }` (sempre cliente) |
| `iam-orders/create-service` | `{ title, category, description, budget?, location? }` → `{ service }` |
| `storage/upload-service-media` | `multipart/form-data`: `serviceId`, `file` (imagem) → `{ media: { id, service_id, mime_type, size_bytes, position, created_at } }` |
| `iam-orders/submit-proposal` | `{ service_id, price, estimated_time?, message }` |
| `chat/send-message` | `{ conversation_id, message_type, content?, media_id?, latitude?, longitude?, location_label? }` |
| `storage/upload-chat-media` | `multipart/form-data`: `conversationId`, `file` → `{ media: { id, ... } }` |
| `iam-professional/update` | `{ title?, description?, category?, skills?, hourly_rate?, cover_photo_url?, is_available? }` |
| `iam-auth/update-profile` | `{ full_name, phone?, bio?, province?, municipality?, ... }` |
| `iam-auth/update-avatar` | `{ photo_url }` (upload avatar antes) |
| `iam-auth/update-location` | `{ latitude, longitude }` (PATCH) |

### 8.5 Máquina de estados

```text
Serviço:    open ──aceitar proposta──► in_progress ──concluir──► completed
              │                           │
              └─cancelar (dono)──► cancelled
              └─disputa (API)─────► disputed

Proposta:   pending ──aceitar (cliente)──► accepted
              ├─outra proposta aceite──► rejected
              ├─retirar (profissional, se serviço open)──► withdrawn
              └─(não há ação de rejeitar no web)
```

- Ao aceitar, o pedido passa a `in_progress`; as restantes propostas ficam rejeitadas e o pedido não pode ser cancelado (copy do diálogo web).
- `completed` é estado final no web; `service-actions` só oferece concluir em `in_progress`.
- `pending`/`accepted` são os únicos estados com ações de chat; `withdrawn` aparece apenas em “Todas”.

---

## 9. Privacidade e fluxo de mídia privada

### 9.1 Fluxo das fotos de pedidos

```text
Criar pedido
  cliente → iam-orders/create-service → { service }
  cliente → storage/upload-service-media { serviceId, file }
          → { media: {id, mime_type, size_bytes, position, created_at} }
  pedido.media[] atualizado na lista local (ou refetch my-services)

Ver foto
  card/viewer → fetch( iam-orders?action=get-media&media_id=<id>,
                       Authorization: Bearer … )
              → Blob (image/*) → URL.createObjectURL(blob) → <img>/viewer
  no telemóvel: download autenticado para ficheiro temporário + visualizador
```

- Bucket privado `Seke_private`; tabela `orders.service_media`.
- Upload: somente dono do pedido, pedido `open`, máximo 6 fotos, JPEG/PNG/WebP até 6MB por foto (o cliente já comprime para JPEG ≤1600px).
- Os metadados de resposta são só `{ id, mime_type, size_bytes, position, created_at }`; não conter `storage_path` nem `client_id`.
- A API anexa `media` em `list-open`, `my-services` e `get-service`.
- `get-media` verifica: dono, admin, ou profissional (pedido `open` ou profissional com proposta). Sem sessão → 401; sem permissão → 403; pedido cancelado e profissional sem proposta → 403.
- O URL nunca deve aparecer em `href`, `target="_blank"`, clipboard, partilha, analytics ou logs.

### 9.2 Fluxo das imagens do chat

```text
Composer → storage/upload-chat-media { conversationId, file }
         → { media: { id, mime_type, size_bytes, original_name, created_at } }
         → chat/send-message { conversation_id, message_type: "image", media_id, content? }
         → mensagem com media_id e media_url: null

Render → fetch( chat?action=get-media&media_id=<id>, Authorization )
       → Blob → blob: local → botão → MediaGallery (chat)
```

- Bucket privado; tabela `chat.message_media`; `message_id` liga a mensagem.
- Só os dois participantes da conversa podem ver; conversa arquivada não recebe upload; mensagem apagada devolve 404.
- `list-messages` e `send-message` devolvem `media_url: null`, `media_thumbnail_url: null` e `media_id`. URLs públicas antigas deixam de ser servidas; legacy aparece como “Imagem indisponível”.
- Composer web aceita imagens até 10MB (JPEG/PNG/WebP/GIF). O bucket privado permite esses 4 tipos e 10MB.

### 9.3 Requisitos para a implementação mobile

- Não colocar `media_id` em `<Image source={{ uri: `${api}/chat?action=get-media&...`}}>` sem header; isso falharia na autenticação e exporia o endpoint. Preferir `fetch`/download com header Authorization para ficheiro temporário (ex.: `expo-file-system`), mostrar pelo visualizador interno.
- Limpar imagens temporárias e revogar object URLs no logout; não guardar ficheiros na galeria pública.
- A `<Image>` do feed social pode usar `media_urls` público (posts), mas **não** confundir com mídia privada de pedidos/chat.
- Limpar cache de mídia quando muda de conta/papel ou termina sessão.
- Tratar `401`, `403`, `404` e offline com fallback visual, sem mostrar caminho/URL.

---

## 10. Regras de interação, validação e feedback

### 10.1 Fluxos principais e efeito imediato

| Ação | Pré-condição | Chamada | Feedback / atualização |
|---|---|---|---|
| Criar pedido | cliente | `create-service` + uploads | toast, inserir no topo, fechar; se upload falhar, manter pedido e avisar |
| Enviar proposta | profissional, pedido open | `submit-proposal` | toast, marcar como “Proposta enviada”, atualizar lista de propostas |
| Aceitar proposta | cliente, pedido open, proposta pending | `accept-proposal` | confirmar; toast; pedido passa a em andamento; restantes rejeitadas |
| Retirar proposta | profissional, pending + open | `withdraw-proposal` | confirmar; toast; atualizar lista |
| Cancelar pedido | cliente dono, open | `cancel-service` | confirmar; toast; estado cancelado |
| Concluir serviço | qualquer parte, in_progress | `complete-service` | confirmar; toast; estado concluído |
| Actualizar disponibilidade | profissional | `iam-professional/update` | switch com loading; manter estado em erro |
| Enviar imagem | participante, conversa ativa | upload + send-message | bolha otimista; retry se falhar |
| Publicar post | autenticado | upload de media + `posts/create` | prepend local; feed em cache 60s (não recarregar logo) |
| Apagar post | autor | `posts/delete` | confirmação; remover localmente |
| Logout | sessão | `iam-auth/logout` | limpar estado local mesmo se API falhar |

### 10.2 Mensagens e feedback

- Toasts: sucesso curto (“Pedido publicado com sucesso.”, “Proposta aceite. O serviço está em andamento.”, “Publicação eliminada.”); erro com a mensagem da API; não bloqueiam.
- Loading: spinner no botão + texto (“A publicar…”, “A guardar…”, “A carregar…”); quando a lista já tem conteúdo, só atualizar/append.
- Validações no cliente antes da API: campos obrigatórios, e-mail/telefone, senha (8+, letras/números), preço >0, máximo de fotos.
- Erro de rede: mensagem padronizada “Não foi possível contactar o servidor. Verifique a ligação à internet.” com retry.
- Confirmações destrutivas: sempre com título, consequência e ação explícita; não usar apenas “Ok”.

### 10.3 Acessibilidade e toque

- Papéis semânticos (botão, tab, dialog), `aria-label` em botões com ícone, `aria-pressed` nos filtros, `aria-selected` nos tabs, `aria-current="page"` na navegação.
- Foco visível (ring 3px) e navegação por teclado no web; no mobile usar `accessibilityRole`, `accessibilityLabel`, `accessibilityState`.
- Contraste: dourado sobre branco só em texto/ícone grande; badges não depender só da cor.
- Alvos táteis ≥44×44 pt; espaçamento entre ações; evitar gestos como única forma de ação (dar botão voltar/fechar).
- Anúncios de leitura de ecrã para loading/erro/vazio e atualizações de estado.
- `prefers-reduced-motion` no web/mobile: não obrigar animações.

---

## 11. Checklist de implementação mobile (ordem sugerida)

### P0 — Contrato e segurança

- [ ] Adicionar `media?: ServiceMedia[]` ao tipo de `Pedido`.
- [ ] Adicionar `mediaId: string | null` e `mediaMimeType?`/`mediaFileName?` à mensagem de chat; remover dependência de `mediaUrl` para imagens.
- [ ] `sendMessage` de imagem envia `media_id` (não `media_url`).
- [ ] `uploadChatMedia` usa `storage?action=upload-chat-media` e devolve `media.id` (não URL).
- [ ] Upload de fotos de pedido: `storage?action=upload-service-media` com `serviceId` e ficheiro comprimido.
- [ ] Leitura de mídia por `iam-orders?action=get-media` / `chat?action=get-media` com Authorization, a partir de ficheiro temporário.
- [ ] Limpar ficheiros/cache no logout; nunca mostrar caminho do Storage.

### P1 — Experiência principal

- [ ] `PedidoCard`: fundo com primeira foto, 3 fotos inclinadas, placa de categoria, contador `+N`, ação “Enviar proposta”/“Proposta enviada”.
- [ ] Reutilizar `VisualizadorImagem` para fotos de pedidos e imagens do chat; gesto/swipe + setas + contador + fechar.
- [ ] `novo-pedido`: passo de fotos com até 6, pré-visualização, remover, comprimir sem EXIF, texto de privacidade.
- [ ] `pedido/[id]`: thumbnails de fotos, estado do pedido, propostas, ações de cancelar/concluir e chat.
- [ ] Chat: lista, thread, composer, arquivar, apagar, marcar lida, retry, polling 5s visível, mídia privada.

### P2 — Paridade de conta e descoberta

- [ ] Tema cliente azul `#0064e0`; profissional navy + dourado (`#0b1220`, `#e1b866`); light/dark.
- [ ] Início cliente/profissional: mesmas prioridades e CTAs; remover ruído/métricas.
- [ ] Perfil: barra de conclusão, dados pessoais, perfil profissional, disponibilidade, publicações, ver perfil público.
- [ ] Diretório: pesquisa, categorias, província, “Apenas disponíveis”, paginação.
- [ ] Público profissional: Sobre, competências, contactos, Enviar mensagem / Publicar pedido.
- [ ] Definições: Preferências, Acesso e Segurança, Privacidade, Visibilidade, Notificações, Ajuda; placeholders “Em breve” esbatidos.

### P3 — Social e legado

- [ ] Feed de publicações com imagens/vídeos, partilha, contactar, eliminar próprio.
- [ ] Pesquisa por hashtag e detalhe de publicação (se o produto quiser paridade).
- [ ] Não implementar likes/comentários/seguidores/notificações enquanto não existir API.
- [ ] Remover/redirecionar rotas de agenda legadas.

### QA / aceitação

- [ ] Sem sessão: início/oportunidades/perfil/chat mostram CTA de login ou estado vazio correto.
- [ ] Cliente vê só “Encontrar profissionais / Pedidos”; profissional vê “Oportunidades / Propostas”.
- [ ] Após registo, escolher profissional adiciona o papel e volta ao início; troca de papel muda tema e navegação.
- [ ] Foto do pedido: existe no card, abre viewer, falha graciosamente, não há URL no `href`/logs.
- [ ] Chat: imagem aparece no thread, clique abre viewer, conversa de terceiro não recebe mídia.
- [ ] Todos os ecrãs: loading, vazio, erro, retry e safe area.
- [ ] Teste em ecrã pequeno (360px), padrão (390–430px), tablet.

---

## 12. Divergências observadas no snapshot mobile

O snapshot local da app móvel (pode ter evoluído noutra sessão) usa tokens e componentes próprios que devem ser reconciliados com o web:

| Tema | Web atual | Mobile observado | Recomendação |
|---|---|---|---|
| Cor cliente | `#0064e0` | `colors.primary #2563EB` | Atualizar token de identidade azul |
| Cor profissional | navy `#0b1220` + gold `#e1b866`, bronze `#86621a` no claro | `useAccent` usa navy `#0F172A` + gold `#FBBF24` | Adotar paleta completa e tema claro/escuro |
| Fonte | Montserrat + Inter | DM Sans | Manter DM Sans se já aprovado; alinhar escala/pesos |
| Cards | `rounded-xl` 12, painéis 16 | raios 8/12/20/32 | Aproximar cartões a 16; pills |
| Foto de pedido | `media` privado | preciso validar no código atual | Implementar P0/P1 acima |
| Feed social | `/` e `?filtro=profissionais`, `/pesquisa`, `/posts/[id]` | tabs não parecem ter feed completo | Decidir entrada no Explorar/Perfil; não criar tab extra |

**Não copiar do web:** navbar de 3 colunas sticky, hover-only interactions, URLs de query como estado de UI, `sessionStorage`, `next/image`, metadata/OG, footer, botões de “Explorar” em sheet. Traduzir para navegação nativa e estados locais.

---

## 13. Ficheiros de referência (código web)

- Rotas: `app/**/page.tsx`, `app/**/layout.tsx`
- Shell/roles: `app/layout.tsx`, `components/layout/app-shell.tsx`, `components/itemnavbar/*`, `lib/use-account-role.ts`, `lib/account-role.ts`
- Tema/tokens: `app/globals.css`, `components/layout/theme-toggle.tsx`, `components/Providers/role-theme-sync.tsx`
- Pedidos/propostas: `components/orders/*`, `components/home/client-home.tsx`, `components/home/professional-home.tsx`, `components/itempropostasgerir/*`, `components/itempropostaenviar/*`, `components/itemsolicitacaocriar/*`
- Mídia: `components/orders/service-media.tsx`, `lib/service-photos.ts`, `lib/service-media-cache.ts`, `lib/orders-client.ts`, `lib/chat-client.ts`
- Perfil/descoberta: `app/perfil/page.tsx`, `components/profile/*`, `components/itemcardprofissionallistcategoria/*`
- Feed/social: `app/page.tsx`, `components/itempostprofissional/*`, `components/itempostcriar/*`, `app/pesquisa/page.tsx`, `app/posts/[id]/page.tsx`
- Chat: `components/itemChatPage/*`, `lib/chat-client.ts`, `components/itemChatWidget/*`
- Configurações: `components/settings/*`, `app/configuracoes/**/page.tsx`
- API: `INTEGRACAO_API.md`, `API-FRONTEND.md` (repo da API), `lib/*-client.ts`, `types/api.ts`, `types/chat.ts`

> **Nota de manutenção:** este documento acompanha a implementação web de 23/12/2026. Alterações de rotas, estados ou contrato de mídia devem ser refletidas aqui e na app móvel.
