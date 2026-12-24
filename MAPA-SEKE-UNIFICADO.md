# Seke: mapa unificado do site e da app móvel

**Data:** 22 de dezembro de 2026
**Fontes:** `MAPA-APP-CLIENTE-PROFISSIONAL.md` (site), `MAPA-APP-SEKE.md` (app móvel, commit `a1331d4`) e `API-FRONTEND.md` (servidor)

Os dois mapas descrevem **produtos diferentes ligados ao mesmo servidor**: o site (Next.js, `appseke`) e a app móvel (Expo). Por isso combinam-se bem: o que um já resolveu serve de modelo ao outro.

| Símbolo | Significado |
|---|---|
| ✅ | Feito e ligado ao servidor |
| ⚠️ | Feito, mas incompleto ou com defeito |
| — | Não tem |

✅ significa programado. O site foi testado com uma API simulada; a app móvel só foi analisada por leitura do código.

## 1. Conclusão

- **O site é a referência de funções.** Usa 54 das 65 rotas do servidor; a app usa 27.
- **A app é a referência de simplicidade.** Tem cinco abas claras, troca de modo no topo e um pedido em 3 passos com rascunho.
- **A app não serve ainda o profissional.** O registo cria sempre um cliente e não há onde ativar o outro papel.
- **A recuperação de senha falha nos dois**, porque o servidor não está a entregar e-mails.

## 2. O que manter

O núcleo comum, igual nos dois produtos.

| Função | Site | App | Modelo a seguir |
|---|:---:|:---:|---|
| Registo, depois tipo de conta | ✅ | ⚠️ | Site |
| Conta com os dois papéis | ✅ | ⚠️ | Site para ativar, app para trocar |
| Publicar pedido | ✅ | ✅ | App (3 passos, rascunho, GPS) |
| Lista dos meus pedidos | ✅ | ✅ | App (filtros Ativos e Concluídos) |
| Comparar e aceitar propostas | ✅ | ✅ | Iguais |
| Cancelar pedido aberto | ✅ | — | Site |
| Procurar profissionais e ver perfil | ✅ | — | Site |
| Perfil profissional e disponibilidade | ✅ | — | Site |
| Pedidos abertos para o profissional | ⚠️ | ⚠️ | Juntar: filtro por categoria da app, esconder os próprios pedidos como no site |
| Enviar proposta | ✅ | ⚠️ | Site (esconde o botão depois de enviar) |
| Retirar proposta | ✅ | — | Site |
| Concluir serviço | ✅ | ⚠️ | Site (só aparece a quem foi aceite) |
| Abrir disputa | ✅ | — | Site, com a reserva da secção 5 |
| Mensagens: texto e localização | ✅ | ✅ | Iguais |
| Mensagens: enviar imagem | ✅ | ⚠️ | Site (envia o ficheiro) |
| Não lidas e sinal de lida | ✅ | ⚠️ | Site (conta por `read_at`) |
| Foto de perfil | ✅ | — | Site |
| Editar dados pessoais | ✅ | ⚠️ | Site (inclui biografia e município) |
| Percentagem do perfil | ✅ | ⚠️ | Site (diz o que falta) |
| Alterar senha | ✅ | ⚠️ | Site (avisa dos 12 caracteres) |
| Desativar ou eliminar conta | ✅ | — | Site |
| Entrar com Google | ⚠️ | — | Site, depois de testado com uma conta real |

## 3. O que combinar

### Da app para o site

| Ideia | Porque vale a pena |
|---|---|
| Pedido em 3 passos com rascunho guardado | Menos desistências; o site perde tudo se a janela fechar |
| Local do pedido por GPS | O site só pede a província |
| Troca Cliente / Profissional no cabeçalho | No site está escondida nas Configurações |
| Categorias no início, como atalho para publicar | Leva o cliente direto à ação principal |
| Filtro por categoria nos pedidos abertos | O site mostra todos misturados |
| Filtros Ativos e Concluídos nas listas | O site mostra tudo junto |
| Página própria para cada pedido | O site só tem cartões, sem ligação para um pedido específico |
| Mensagens como aba principal no telemóvel | No site é só um ícone |

### Do site para a app

| Peça | O que resolve na app |
|---|---|
| Passo "Tipo de conta" e ativação de papel | Registo de profissional (P1) |
| Formulário do perfil profissional | P2 e P3 |
| Lista, filtros e perfil público | C3 e C4 |
| Lista das 15 categorias (`lib/categories.ts`) | C5 e o erro `electricista` |
| Estados do servidor (`lib/orders-client.ts`) | Falta de `disputed` e `withdrawn` |
| Abertura de conversa e contagem de não lidas (`lib/chat-client.ts`) | P11, C17, M7 e M8 |
| Mensagens de erro em português (`lib/seke-api.ts`) | O "429" e "Resposta da API incompatível" |
| Regras de senha e telefone (`lib/validation.ts`) | V9 e erros só detetados no envio |

A lógica pode ser copiada quase sem alterações. Os ecrãs têm de ser refeitos, porque a app usa React Native.

## 4. O que descartar

| O quê | Onde | Motivo |
|---|---|---|
| Páginas `/optionregister` | Site | Restos de um registo antigo, sem ligações |
| "4.9/5", "1.2mil+" e "avaliações reais" | Site | Números inventados no código |
| Promessa de agendamentos | Site | A função não existe |
| Ligações vazias do rodapé | Site | Não levam a lado nenhum |
| Páginas Visibilidade e Notificações, e linhas "Em breve" | Site | Ocupam espaço sem fazer nada |
| Linha "Reactivar plano" | Site | Não há planos |
| Iniciar conversa colando o código (UUID) | App | Ninguém sabe o código de outra pessoa |
| Enviar imagem colando um endereço | App | Substituir pelo envio de ficheiro |
| Botão da capa com "em breve" | App | Ligar ao servidor ou retirar |
| "Avaliação não informada" | App | O servidor não envia avaliações |
| Estados que o servidor não usa, incluindo "Aceite" | App | Confundem o acompanhamento |
| Aviso de que o cancelamento não tem rota | App | Já tem |
| Sino que abre as Mensagens | App | Parece notificações, que não existem |

Nada disto foi apagado do código: é a lista do que recomendo retirar.

## 5. Decisões que são tuas

| Tema | Situação | Recomendação |
|---|---|---|
| Publicações (feed) | Só no site, sem gostos nem comentários | Manter no site e não levar já para a app |
| Disputa | Pode abrir-se, mas ninguém a consegue resolver | Só anunciar depois de existir resolução no servidor |
| Contacto antes da proposta aceite | O profissional só tem atalho depois da aceitação | Manter assim, para evitar mensagens não pedidas |
| Conclusão do serviço | Uma parte conclui sozinha | Pedir confirmação das duas, quando o servidor permitir |

## 6. O que falta no servidor

Nenhum dos dois produtos consegue resolver isto sozinho.

| Prioridade | Falta | Efeito |
|---|---|---|
| **Urgente** | Chave SendGrid válida | Sem recuperação de senha nem confirmação de e-mail |
| Alta | Notificações | Ninguém sabe que recebeu uma proposta sem abrir a aplicação |
| Alta | Avaliações | O cliente escolhe só pelo preço e pela mensagem |
| Média | Resolver disputas | O serviço fica bloqueado para sempre |
| Média | Bloquear ou denunciar utilizadores | Segurança nas mensagens |
| Média | Editar pedido e juntar fotos | Pedidos incompletos |
| Decisão | Pagamentos | Define o modelo de negócio |
| Baixa | Contador de não lidas que volte a zero | Já contornado no site |

## 7. Menu comum proposto

O mesmo nome para a mesma coisa nos dois produtos.

| Posição | Cliente | Profissional |
|---|---|---|
| 1 | Início | Início |
| 2 | Profissionais | Oportunidades |
| 3 | Pedidos | Propostas |
| 4 | Mensagens | Mensagens |
| 5 | Perfil | Perfil |

- "Pedidos" substitui "Solicitações"; "Oportunidades" substitui "Pedidos ativos".
- A troca Cliente / Profissional fica no cabeçalho. "Prestador" passa a "Profissional".
- Configurações passa para dentro do Perfil.

## 8. Ordem de trabalho

1. **Servidor:** chave SendGrid.
2. **App:** alinhar categorias e estados. Uma proposta retirada ou uma disputa feita no site pode impedir a lista da app de abrir.
3. **App:** tipo de conta, perfil profissional e botão de conversa.
4. **Site:** retirar os números inventados e as páginas vazias.
5. **Site e app:** menu e nomes comuns, troca de papel no cabeçalho.
6. **Site:** pedido em 3 passos com rascunho, filtros nos pedidos e propostas.
7. **App:** procurar profissionais, cancelar pedido, retirar proposta, foto e imagens no chat.
8. **Servidor:** notificações e avaliações.
