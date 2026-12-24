# Mapa da aplicação Seke: cliente e profissional

**Data:** 22 de dezembro de 2026
**Âmbito:** frontend `appseke`, lido do código atual (inclui alterações ainda sem commit)

## 1. Resumo

- Há **37 rotas**: 29 ecrãs ativos, 6 redirecionamentos e 2 páginas antigas sem ligações.
- Uma conta pode ser **cliente, profissional ou ambos**. O menu, o início e as permissões seguem o **papel em uso**, que se troca em Configurações → Preferências.
- O **cliente** publica pedidos, escolhe uma proposta e acompanha o serviço.
- O **profissional** publica conteúdo, responde a pedidos abertos e gere as suas propostas.
- Não existem pagamentos, avaliações escritas, agendamentos nem notificações.

Os fluxos foram testados com uma API simulada. Na API real só foram testadas leituras públicas.

## 2. Comparação rápida dos perfis

| Código | Função | Visitante | Cliente | Profissional |
|---|---|:---:|:---:|:---:|
| F01 | Ver publicações e pesquisar por hashtag | Sim | Sim | Sim |
| F02 | Procurar profissionais e ver perfil público | Sim | Sim | Sim |
| F03 | Partilhar publicação ou perfil | Sim | Sim | Sim |
| F04 | Criar pedido de serviço | Não | **Sim** | Não |
| F05 | Ver os próprios pedidos | Não | **Sim** | Não |
| F06 | Ver propostas recebidas e aceitar uma | Não | **Sim** | Não |
| F07 | Cancelar pedido aberto | Não | **Sim** | Não |
| F08 | Ver pedidos abertos de clientes | Não | Não | **Sim** |
| F09 | Enviar proposta | Não | Não | **Sim** |
| F10 | Retirar proposta pendente | Não | Não | **Sim** |
| F11 | Concluir serviço em andamento | Não | Sim | Sim |
| F12 | Abrir disputa em serviço em andamento | Não | Sim | Sim |
| F13 | Criar publicação com texto, imagens ou vídeos | Não | Não | **Sim** |
| F14 | Eliminar publicação própria | Não | Sim, se tiver | Sim |
| F15 | Trocar mensagens | Não | Sim | Sim |
| F16 | Editar dados pessoais, foto e posição GPS | Não | Sim | Sim |
| F17 | Editar perfil profissional e capa | Não | Não | **Sim** |
| F18 | Alterar disponibilidade | Não | Não | **Sim** |
| F19 | Ativar ou trocar de papel | Não | Sim | Sim |
| F20 | Alterar senha, desativar ou eliminar conta | Não | Sim | Sim |

## 3. Entrada na aplicação

```
Registo (/auth/register)
 └─ Tipo de conta (/auth/register/tipo-conta)
     ├─ Cliente ──────► Início
     └─ Profissional ─► Perfil em passos ─► Início
                        (biografia; tarifa e disponibilidade; atividade; local e resumo)
                        pode saltar

Login (/auth/login) ─► Início

Recuperar senha
 /auth/sendphone (e-mail) ─► /auth/sendotpcode (código) ─► /auth/forgotpassword (nova senha) ─► Login
 ou link do e-mail: /reset-password ─► Login
```

O registo e o login também aceitam Google. O registo com Google passa pela escolha do tipo de conta.

## 4. Mapa do cliente

### Menu

| Local | Entradas |
|---|---|
| Topo | Home, Encontrar profissionais, Solicitações, Explorar |
| Barra inferior (telemóvel) | As mesmas, mais Perfil |
| Explorar | Gerir conta, Categorias, Configurações |
| Menu do utilizador | Meu perfil, Configuração, Sair |
| Sempre visível | Pesquisa por hashtag, tema, mensagens e chat flutuante |

### Ecrãs

```
Início (/)
├─ Criar pedido: categoria, título, descrição, orçamento, localização
├─ Filtro: Todos | Os meus pedidos | Publicações
├─ Resumo: total, abertos, em andamento, concluídos
└─ Profissionais disponíveis ─► Perfil público

Encontrar profissionais (/categoria-profissional)
├─ Pesquisa por atividade
├─ Filtros: categoria, província, proximidade, preço, disponibilidade
└─ Perfil público (/categoria-profissional/[id])
    ├─ Enviar mensagem
    ├─ Publicar um pedido (visível para todos os profissionais)
    └─ Telefone, WhatsApp e e-mail, se o profissional os partilhar

Solicitações (/solicitacoes)
├─ Métricas e lista de pedidos
├─ Ver propostas ─► Aceitar | Ver perfil | Enviar mensagem
└─ Cancelar | Concluir | Abrir disputa, conforme o estado

Mensagens (/chat)
Perfil (/perfil): foto, dados pessoais, posição GPS, percentagem de preenchimento
Configurações (/configuracoes)
```

### Percurso principal

1. Publica um pedido.
2. Recebe propostas e compara preço, tempo e mensagem.
3. Aceita uma. As outras são rejeitadas e o pedido passa a "Em andamento".
4. Combina os detalhes por mensagem.
5. Conclui o serviço ou abre uma disputa.

## 5. Mapa do profissional

### Menu

| Local | Entradas |
|---|---|
| Topo | Home, Pedidos ativos, Propostas, Explorar |
| Barra inferior (telemóvel) | As mesmas, mais Perfil |
| Explorar | Gerir conta, Categorias, Configurações |
| Menu do utilizador | Meu perfil, Configuração, Sair |
| Sempre visível | Pesquisa por hashtag, tema, mensagens e chat flutuante |

### Ecrãs

```
Início (/)
├─ Criar publicação: texto, até 10 imagens ou 10 vídeos
├─ Filtro: Todos | Pedidos | Publicações
├─ Disponibilidade (ligar e desligar)
├─ Resumo: enviadas, pendentes, aceites, em andamento
└─ Ativar perfil de cliente, se ainda não o tiver

Pedidos ativos (/?filtro=solicitacoes)
└─ Enviar proposta: preço, tempo estimado, mensagem

Propostas (/propostas)
├─ Métricas e lista de propostas
├─ Pendente: Retirar proposta
└─ Aceite: Enviar mensagem ao cliente | Concluir serviço | Abrir disputa

Mensagens (/profissional/mensagens)

Perfil (/perfil)
├─ Foto, capa, dados pessoais, posição GPS
├─ Título, categoria, tarifa, descrição, competências, disponibilidade
├─ Ver publicações próprias
└─ Ver perfil público

Configurações (/configuracoes)
```

### Percurso principal

1. Completa o perfil e fica disponível.
2. Consulta os pedidos abertos.
3. Envia uma proposta. Só é permitida uma por pedido, sem edição.
4. Se for aceite, fala com o cliente e realiza o serviço.
5. Conclui o serviço ou abre uma disputa.

## 6. Estados

**Pedido**

```
Aberto ── aceitar proposta ──► Em andamento ── concluir ──► Concluído
  └── cancelar ──► Cancelado        └── disputa ──► Em disputa (sem saída na aplicação)
```

Qualquer das partes conclui o serviço sozinha, sem confirmação da outra.

**Proposta:** Pendente → Aceite, Rejeitada ou Retirada. Depois de retirada, não pode enviar outra para o mesmo pedido.

## 7. Áreas comuns

| Código | Área | O que faz |
|---|---|---|
| C01 | Mensagens | Texto, imagem e localização; apagar mensagem; arquivar conversa para as duas pessoas. Atualiza a cada 5 segundos |
| C02 | Preferências | Trocar ou ativar papel, modo escuro |
| C03 | Acesso e segurança | Alterar senha, o que termina todas as sessões |
| C04 | Privacidade | Desativar conta (só um administrador reativa) ou eliminar (irreversível) |
| C05 | Ajuda | Termos e política; o suporte está "Em breve" |
| C06 | Visibilidade e notificações | Só textos "Em breve", sem funções |

## 8. Lista de rotas

| Rota | Quem | Função |
|---|---|---|
| `/` | Todos | Início |
| `/pesquisa` | Todos | Pesquisa por hashtag |
| `/posts/[id]` | Todos | Publicação |
| `/categoria-profissional` | Todos | Lista de profissionais |
| `/categoria-profissional/[id]` | Todos | Perfil público |
| `/detalhesuser` | Todos | Autor de uma publicação |
| `/termos-de-uso`, `/politica-de-privacidade` | Todos | Informação legal |
| `/auth/login`, `/auth/register` | Visitante | Entrada e registo |
| `/auth/sendphone`, `/auth/sendotpcode`, `/auth/forgotpassword` | Visitante | Recuperação por código |
| `/reset-password`, `/confirm` | Todos | Links recebidos por e-mail |
| `/auth/google/callback` | Todos | Regresso do Google |
| `/auth/register/tipo-conta` | Com sessão | Tipo de conta |
| `/auth/logout` | Com sessão | Sair |
| `/solicitacoes` | Cliente | Pedidos próprios |
| `/propostas` | Profissional | Propostas próprias |
| `/chat` | Com sessão | Mensagens |
| `/profissional/mensagens` | Com sessão | Mensagens, versão do profissional |
| `/perfil` | Com sessão | Perfil próprio |
| `/configuracoes/preferencias` | Com sessão | Preferências |
| `/configuracoes/acesso-seguranca` | Com sessão | Senha |
| `/configuracoes/privacidade` | Com sessão | Dados e conta |
| `/configuracoes/visibilidade` | Com sessão | Em breve |
| `/configuracoes/ajuda` | Com sessão | Ajuda |
| `/configuracoes/notificacoes` | Com sessão | Em breve |

**Redirecionamentos:** `/agendamentos`, `/meus-pedidos` e `/clientes/meus-pedidos` vão para `/solicitacoes`; `/profissional` e `/profissional/agenda` vão para `/propostas`; `/configuracoes` vai para `/configuracoes/preferencias`.

**Sem ligações:** `/optionregister` e `/optionregister/continuamregister`, restos de um registo antigo. Podem ser apagadas.

## 9. O que não existe

| Código | Função | Situação |
|---|---|---|
| N01 | Pagamentos | A API responde "não implementado" |
| N02 | Avaliar um serviço | A API responde "não implementado" |
| N03 | Agendamentos | Sem rota na API |
| N04 | Serviços com preço próprio | Sem rota na API |
| N05 | Notificações | Sem rota na API |
| N06 | Gostos, comentários e seguir | Sem rota na API |
| N07 | Editar publicação | Sem rota na API |
| N08 | Editar ou rejeitar proposta | Sem rota na API. As restantes são rejeitadas ao aceitar uma |
| N09 | Resolver uma disputa | A API só permite abri-la |
| N10 | Pedir verificação da conta | Sem rota na API |
| N11 | Painel de administração | Não existe neste frontend |

## 10. Pontos a corrigir encontrados no mapeamento

| Código | Problema | Efeito |
|---|---|---|
| P01 | O ícone de mensagens e o chat flutuante abrem sempre `/chat` | O profissional vê os textos destinados ao cliente |
| P02 | O login ignora a página de origem (`callbackUrl`) | Depois de entrar, volta sempre ao início |
| P03 | O pedido aberto não tem botão de mensagem | O profissional só tem atalho para falar com o cliente depois da proposta aceite |
| P04 | O mesmo conceito chama-se "Solicitações", "Pedidos" e "Pedidos ativos" | Confunde quem usa |
| P05 | O painel do registo e do login anuncia agendamentos, avaliações reais, "4.9/5" e "1.2mil+" | Promete funções que não existem e mostra números fixos no código, sem dados reais |
| P06 | O rodapé tem quatro ligações vazias: Publicidade, Escolhas para anúncios, Cookies e Mais | Não levam a lado nenhum |
| P07 | O cabeçalho mostra a palavra "Logo" | Falta a marca |

## 11. Folha de comparação

Preencha a coluna "Outro relatório" com Sim, Não ou Diferente.

| Código | Tema | Nesta aplicação | Outro relatório | Notas |
|---|---|---|---|---|
| R01 | Tipo de conta | Escolhido depois do registo | | |
| R02 | Uma conta com dois papéis | Sim, com troca nas preferências | | |
| R03 | Visitante vê pedidos | Não | | |
| R04 | Cliente publica no feed | Não | | |
| R05 | Profissional cria pedidos | Só depois de mudar para cliente | | |
| R06 | Pedido dirigido a um profissional | Não, é visível para todos | | |
| R07 | Propostas por pedido e profissional | Uma, sem edição | | |
| R08 | Rejeitar proposta | Não, só ao aceitar outra | | |
| R09 | Quem conclui o serviço | Qualquer das partes | | |
| R10 | Disputa | Abre, mas não se resolve na aplicação | | |
| R11 | Agendamentos | Não | | |
| R12 | Pagamentos | Não | | |
| R13 | Avaliações | Não | | |
| R14 | Notificações | Não, só não lidas e som no chat | | |
| R15 | Gostos, comentários e seguir | Não | | |
| R16 | Chat | Texto, imagem e localização | | |
| R17 | Contactos do profissional | Só os que ele partilhar | | |
| R18 | Verificação de profissional | Só mostra o selo | | |
| R19 | Eliminar conta | Sim | | |
| R20 | Administração | Não | | |
