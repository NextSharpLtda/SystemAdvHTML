# GER — Geral e interface

> **Situação:** RASCUNHO (02/12/2026). Regras da "casca" do sistema, válidas em todas as telas.

## GER-01 — Tema claro e escuro
O usuário alterna entre tema claro e escuro pelo botão no topo. A escolha fica salva no navegador.
Na primeira visita, segue o tema do sistema operacional.

## GER-02 — Menu lateral recolhível
Em telas com 1280 px ou mais, o menu lateral (260 px) pode ser recolhido para mostrar só os ícones.
O estado fica salvo no navegador. Com o menu recolhido, passar o mouse num ícone mostra o nome do item.

## GER-03 — Notificações
O sino no topo mostra o número de notificações não lidas e, ao clicar, a lista com data e hora.

## GER-04 — Responsividade
| Largura | Comportamento |
|---|---|
| ≥ 1280 px | Menu fixo de 260 px, recolhível (GER-02). A tabela vs. lista empilhada segue a largura da **janela**, não da aba |
| 960–1279 px | Menu vira gaveta sobre o conteúdo, aberta pelo botão ☰; tabelas viram lista empilhada |
| < 960 px | Barra superior fixa de 52 px com menu, logo só em texto e notificações |
| < 600 px | Modais em tela cheia |

## GER-05 — Rodapé do menu
O rodapé do menu mostra o usuário logado (iniciais, nome e cargo) e o crédito "NextSharp".

## GER-07 — Área de trabalho com abas
O sistema abre numa **área de trabalho**: menu lateral à esquerda e, na barra superior, as **abas abertas**, como num navegador.
- Clicar num item do menu leva à **lista** daquele módulo: vai para a aba da lista se ela já estiver aberta, ou abre uma aba nova
  ao lado da atual.
- **Várias abas para comparar (10/12/2026):** quando a aba do módulo já virou um registro (ex.: a lista de Casos e Processos foi
  usada para abrir o "Caso 0002"), clicar de novo no menu **não volta essa aba para a lista**: abre a lista numa aba nova. Escolhendo
  outro registro nela (ex.: "Caso 0001"), ficam as duas abas abertas, lado a lado. Vale para todos os módulos (Clientes, Casos e
  Processos, financeiro e os próximos).
- Cada aba **guarda a tela do jeito que estava**, inclusive o que foi digitado e ainda não salvo. Trocar de aba não perde nada.
- Dentro da aba, a navegação é como num navegador: abrir um cliente pela lista abre na mesma aba, e o título da aba acompanha
  ("Clientes" → "Mariana Duarte Lopes"). Links que abrem em outra janela (ex.: "Abrir cadastro" do aviso de duplicado),
  Ctrl + clique ou clique com o botão do meio abrem **uma aba nova**.
- **Bolinha âmbar** na aba = alterações não salvas.
- **Fechar aba:** "×" na aba, clique com o botão do meio ou tecla Delete na aba selecionada. Com alterações não salvas, pergunta
  antes ("Fechar sem salvar" / "Continuar editando").
- Setas ← → trocam de aba quando a barra de abas está selecionada.
- **Reordenar (08/12/2026):** clique e **arraste a aba** para a esquerda ou a direita; ela troca de lugar com as vizinhas ao passar
  do meio delas, como no navegador. Ao soltar, a aba arrastada fica selecionada e a nova ordem é gravada. Pelo teclado:
  **Ctrl + Shift + ← →** na aba selecionada. (Toque/celular: por enquanto não arrasta, para não atrapalhar a rolagem da barra.)
- No máximo **12 abas** abertas ("Você já tem 12 abas abertas. Feche uma para abrir outra.").
- **Abas lembradas (08/12/2026):** ao sair do sistema, fechar o navegador ou recarregar, na próxima entrada **as mesmas abas voltam
  abertas, na mesma ordem, com a mesma aba ativa** e cada uma na tela em que estava (ex.: o caso 0005 na aba Despesas).
  O que foi digitado e não salvo se perde, como num navegador. Só a aba ativa carrega na hora; as outras carregam ao clicar.
  - Cada aba guardada tem: `id` (identificador da aba), `url` (tela e parâmetros), `titulo`, `pagina` (módulo do menu) e
    `ordem` (posição na barra); o conjunto guarda `ativa` = id da aba selecionada.
  - Protótipo: guardado neste navegador (`nextjuri.abas`). **Sistema real:** guardar **por usuário** no servidor
    (tabela de abas do usuário: id, usuarioId, url, titulo, pagina, ordem, ativa, atualizadaEm), atualizado a cada abrir/fechar/
    trocar/reordenar, para que as abas voltem também em outro computador.
  - Ao voltar, aba de tela que o perfil não pode mais acessar ou de registro que não existe mais abre com o aviso da própria tela
    (acesso restrito / não encontrado), e pode ser fechada normalmente.
- Sem nenhuma aba: mensagem com atalhos para os módulos que o perfil pode usar (e o aviso de perfil restrito, ACE-05).
- O menu lateral destaca o módulo da aba ativa e pode ser recolhido (GER-02) para sobrar mais espaço.
- **< 960 px:** as abas descem para uma linha própria, logo abaixo da barra superior.
- No Blazor: `MainLayout` com `MudTabs` de abas fecháveis, guardando o estado de cada tela (KeepPanelsAlive) em vez de trocar de página.

## GER-09 — O mesmo registro em mais de uma aba (10/12/2026)
Evita que uma alteração apague outra sem ninguém perceber (ex.: contrato anexado no Caso 0001 em duas abas, a segunda
substituindo a primeira). Vale para **casos** (contrato, evoluções, arquivos, situação, histórico), **processos** e **clientes**.
- **Não abre duplicado:** ao abrir um caso, processo ou cliente que já está aberto em outra aba, o sistema vai para essa aba
  ("Esse registro já estava aberto: fomos para a aba dele."). A aba de onde se clicou volta para a lista.
- **Atualização automática:** se o registro for salvo em outra aba e esta tela **não tiver edição em andamento**, ela recarrega
  sozinha e avisa "Atualizado: este caso foi alterado em outra aba.".
- **Com edição em andamento:** aparece no topo a faixa "Este caso foi alterado em outra aba (data e hora). Suas alterações aqui
  ainda não foram salvas. Ao salvar, o sistema junta as duas…", com o botão **Recarregar e descartar as minhas** para quem prefere
  começar de novo.
- **Ao salvar, junta as alterações (11/12/2026):** cada registro tem um número de **versão**. Se ele foi salvo em outro lugar
  depois que esta tela foi aberta, o sistema **junta** as duas alterações: campo que só esta tela mudou entra; campo que só a outra
  mudou fica; evoluções, arquivos e histórico são juntados item a item (incluir nunca conflita).
- **Mesmo campo alterado nos dois lugares:** nada é gravado e abre a revisão **"Este caso foi alterado em outra aba"**, com cada
  campo em conflito mostrando **Manter o meu** e **Manter o atual**. "Salvar com estas escolhas" só fica disponível depois de escolher
  todos; "Voltar e continuar editando" fecha sem perder nada do que foi digitado. Depois de salvar, a tela recarrega e avisa
  "Salvo, juntando as suas alterações com as da outra aba.".
- **Financeiro:** cada ação já confere os dados atuais na hora. Quando o financeiro muda em outra aba, as listas, a gaveta aberta e a
  aba Financeiro do caso se atualizam; um formulário aberto ganha o aviso "O financeiro mudou em outra aba".
- **No protótipo:** o caso guarda dentro dele as evoluções, os arquivos e o histórico, mas a gravação os trata como entidades
  separadas (junta item a item), como fará o sistema real com tabelas próprias. Anexar um arquivo numa janela e adicionar uma
  evolução em outra não gera conflito.

### GER-09 · Arquitetura no sistema real (decidida em 10/12/2026)
Prioridades, nesta ordem: **integridade dos dados**, **segurança**, **escalabilidade** e **infraestrutura simples**.
Fica fora por enquanto: polling periódico, Redis e serviços externos (Azure SignalR, Ably, Pusher etc.).

**1. Versão por entidade, não por tela**
- Cada tabela que pode ser editada por mais de uma pessoa tem a coluna `versao integer not null default 1`, além de
  `atualizado_em` e `atualizado_por`.
- Caso, processo, cliente, evolução, arquivo, conta, título e recorrência são **entidades separadas**, cada uma com a sua versão.
  A versão do caso cobre só os campos do caso (título, área, responsáveis, situação etc.).
- **Operações independentes não conflitam entre si:**
  - **incluir** uma evolução, anexar um arquivo, registrar histórico ou um recebimento é um INSERT novo e não confere
    nem altera a versão do caso;
  - **editar ou excluir** uma evolução ou um arquivo confere só a versão daquela evolução ou daquele arquivo;
  - mudar a **situação** do caso (concluir, cancelar, reativar) é edição do caso e confere a versão dele.
- Gravação com conferência atômica, sem bloqueio de linha:
  `UPDATE casos SET ..., versao = versao + 1, atualizado_em = now(), atualizado_por = $usuario WHERE id = $id AND escritorio_id = $esc AND versao = $versaoLida`.
  Nenhuma linha afetada significa conflito (ou registro inexistente ou de outro escritório: nesse caso a resposta é 404).
- O front envia a versão lida (cabeçalho `If-Match` com ETag `"v7"` ou campo `versao` no corpo). Sem versão, a API recusa
  a edição com 428 Precondition Required, para nenhuma tela gravar "às cegas".
- O histórico do caso (CON) e a auditoria do financeiro (FIN-36) registram quem mudou o quê, com a versão antes e depois.

**2. Conflito (HTTP 409) sem perder o que o usuário digitou**
- Resposta 409 com corpo padronizado:
  `{ erro: "conflito_versao", entidade: "caso", id: 1, versaoAtual: 8, alteradoPor: "Ivo Neto", alteradoEm: "...", atual: { ...campos atuais... } }`.
- O front **não descarta o rascunho**. Ele continua na tela e fica guardado no navegador (sessionStorage, por entidade e id)
  até ser salvo ou descartado de propósito, então sobrevive a um recarregamento.
- Tela de revisão "Este caso foi alterado por Ivo Neto às 21:41". Para cada campo que mudou dos dois lados, mostra
  **o meu valor** ao lado do **valor atual** e permite escolher qual fica. Campos que só um dos dois mudou entram sem perguntar.
- Ao confirmar, o front reenvia com a **versão nova (8)**. Se outra pessoa salvar no meio, o ciclo se repete, e nada é
  sobrescrito em silêncio.
- **Não existe "sobrescrever mesmo assim"** sem passar pela revisão (decisão de 10/12/2026).
- Faixa durante a edição (quando a fase 2 avisar antes de salvar): "Este caso foi alterado por Ivo Neto. Revise antes de
  salvar." O botão **Revisar diferenças** substitui o atual "Recarregar e descartar as minhas".

**3. Notificações persistidas no PostgreSQL**
- Tabela `notificacoes`: `id, escritorio_id, usuario_id, tipo, prioridade, entidade, entidade_id, titulo, mensagem, criada_em,
  lida_em, criada_por`. Fica indexada por `(usuario_id, lida_em)` para o contador do sino.
- A notificação é gravada **na mesma transação** da alteração que a gerou (ex.: prazo alterado e notificação ao responsável).
  Se a alteração falhar, a notificação não existe; se der certo, ela existe mesmo que o destinatário esteja desconectado.
- O sino lê do banco por REST (`GET /notificacoes?nao_lidas=1`) ao entrar no sistema e ao reconectar. O tempo real só
  **antecipa** a entrega; nunca é o único caminho.
- Marcar como lida: `PATCH /notificacoes/{id}` (só o próprio usuário). Antes de apagar, existe uma política de retenção
  (ex.: lidas há mais de 12 meses), a definir.
- O texto não leva dado sensível além do necessário ("Novo prazo no Caso 0003"); o conteúdo é aberto dentro do sistema, com a
  permissão do usuário.

**4. Eventos centralizados, prontos para o SignalR**
- **Contrato único de evento:**
  `{ tipo: "caso.atualizado", escritorioId, entidade: "caso", id: 1, versao: 8, por: "Ivo Neto", em: "...", casoId: 1 }`.
  Tipos previstos: `caso.atualizado`, `processo.atualizado`, `cliente.atualizado`, `evolucao.criada`, `arquivo.criado`,
  `financeiro.alterado`, `notificacao.criada`.
  O evento **nunca carrega dados do registro**, só a identificação e a versão. Quem recebe busca o restante pela API, com a
  própria permissão.
- **Backend:** toda gravação passa por um único ponto, `IPublicadorDeEventos`. Ele grava o evento numa tabela de saída
  (`eventos_saida`, padrão *transactional outbox*) **na mesma transação** da alteração. Isso garante que nenhum evento se refere
  a uma gravação que não aconteceu, e nenhuma gravação fica sem evento.
- **Entrega:**
  - na **fase 1**, um serviço em segundo plano **dentro do próprio processo da API** (`BackgroundService`, sem servidor nem
    serviço extra) só marca os eventos como processados;
  - na **fase 2**, o mesmo serviço entrega pelo **SignalR**, também dentro da API.
  Nenhum código de tela ou de regra de negócio muda entre as fases.
  A entrega é **pelo menos uma vez**: o mesmo evento pode chegar repetido, então o front ignora eventos com versão menor ou igual
  à que já tem na tela.
- **Frontend:** um único módulo de eventos (`eventos.on("caso.atualizado", ...)`) que as telas usam.
  - **Hoje** a fonte é o evento `storage` do navegador (entre abas).
  - **Na fase 2** passa a ser a conexão SignalR.
  As telas não sabem de onde o evento vem.
- **Segurança no SignalR:**
  - conexão autenticada com o mesmo token da API;
  - grupos por escritório (`esc:{id}`) e por registro aberto (`caso:{id}`);
  - entrar num grupo de registro passa pela mesma checagem de permissão da API (ACE);
  - um escritório nunca recebe evento de outro.
- **Escala sem Redis:** com uma instância da API, o hub em memória basta. Se for preciso mais de uma instância, a primeira opção
  é usar o **próprio PostgreSQL** (`LISTEN/NOTIFY` sobre a tabela de saída) para distribuir os eventos entre elas, antes de
  considerar Redis ou um serviço gerenciado.
- **Sem polling periódico.** Ao reconectar ou ao voltar para a aba, a tela faz **uma** conferência de versão (`HEAD` com
  `If-None-Match`, resposta 304 quando nada mudou) e recarrega as notificações não lidas. É uma requisição única por evento
  do usuário, não um temporizador.

**5. Fases**
| Fase | Entrega | Infraestrutura |
|---|---|---|
| **1 — MVP** | Versão por entidade e 409 com revisão do rascunho. Notificações no PostgreSQL lidas por REST. Tabela de saída de eventos gravada na transação. Módulo único de eventos no front. Conferência de versão ao reconectar ou voltar para a aba. | API + PostgreSQL |
| **2 — Tempo real** | Hub SignalR na própria API: sino em tempo real e avisos de alteração nos registros abertos, a partir da tabela de saída. | API + PostgreSQL (mesmo servidor) |
| **3 — Sob demanda** | Presença ("Ivo está editando este caso"). Várias instâncias da API com `LISTEN/NOTIFY`. Só então avaliar Redis ou um serviço gerenciado. | Conforme o volume |

**No protótipo (11/12/2026), alinhado a esta arquitetura:**
- [x] Versão separada por item: evoluções, arquivos e histórico são juntados item a item; só campos do próprio caso conflitam.
- [x] Conflito com revisão "meu valor × valor atual", sem perder o que foi digitado (o rascunho continua na tela).
- [x] Módulo único de eventos (`NJ.eventos.on('caso.atualizado' | 'processo.atualizado' | 'cliente.atualizado' |
  'financeiro.alterado' | 'tela.voltou')`). Hoje a fonte são as outras abas; na fase 2, a conexão SignalR.
- Simplificação do protótipo: o rascunho fica na tela, sem cópia no sessionStorage; um recarregamento manual durante o conflito
  ainda o perde. No sistema real, guardar também no navegador, como descrito no item 2.

## GER-06 — Painel "Dados para o banco" (só do protótipo)
Botão fixo no canto inferior direito (ícone `{ }`), em todas as telas. Abre uma gaveta à direita com:
- **Registro ao vivo:** cada operação feita nas telas (criar/editar cliente, foto, arquivos, contrato, assinatura,
  envio ao financeiro, cancelamento...) aparece com o método e a rota sugeridos, o **JSON enviado** e o **JSON recebido**.
  As chamadas à porta do financeiro aparecem como "Financeiro: ..." (são internas do servidor).
- **Clientes, Contratos, Arquivos e Financeiro:** campos, tipos, obrigatórios, o que o servidor gera, o que não entra
  e exemplos de envio, resposta e erro de cada operação.
- **Convenções:** datas, dinheiro, só dígitos, null para vazio, erros 400/409.

O painel não altera nenhuma tela: só observa os salvamentos. Ele **não vai para o sistema real**. As rotas são sugestões;
os campos e as regras são o que vale. Fica guardado o registro das últimas 80 operações neste navegador.

### GER-08 — Zerar ou restaurar os dados do protótipo
> **Padrão zerado (09/12/2026):** na primeira abertura o protótipo começa **sem dados** (como um escritório novo). Os exemplos entram
> só pelo menu do perfil: "Restaurar dados de exemplo" (os exemplos embutidos) ou "Carregar exemplo: só clientes / escritório em uso".
> Usuários de exemplo: **João Marchioro** (Administrador, sócio), **Ivo Neto** (Advogado) e **Carlos Eduardo** (Estagiário).
> **Pacotes de dados de exemplo (09/12/2026):** no mesmo menu, **"Carregar exemplo: só clientes"** (18 clientes, sem casos nem
> financeiro) e **"Carregar exemplo: escritório em uso"** (os mesmos clientes com 14 casos em várias situações, 10 processos, honorários
> enviados e recebidos, mensalistas, despesas, contas e recorrências do escritório e valores de clientes com entrada e repasse).
> Substituem tudo o que está cadastrado (pede confirmação). Os pacotes ficam em `dados-exemplo/so-clientes.json` e
> `dados-exemplo/escritorio-em-uso.json` (mesmas chaves do armazenamento: clientes, contratos, processos, financeiro...) e embutidos em
> `assets/js/dados-exemplo.js` para funcionar sem servidor. Foram gerados usando as próprias funções do sistema; CPFs e CNPJs são
> fictícios, mas com dígitos verificadores válidos.
No menu do **perfil** (canto superior direito) há duas opções, só do protótipo:
- **Restaurar dados de exemplo:** volta os dados fictícios (clientes, casos, processos, contas) e a numeração dos exemplos.
- **Zerar todos os dados:** deixa o sistema **vazio**, como um escritório novo — apaga clientes, casos, processos, contas do
  financeiro, arquivos enviados, o registro do painel de dados e as abas abertas. A numeração dos casos recomeça do **0001**.
  Pede confirmação e não dá para desfazer (só restaurando os exemplos).
- Nos dois casos, **tema, menu recolhido e perfil** continuam como estão. Tudo vale só para o navegador em uso.
- No sistema real não existe esse botão: zerar dados de um escritório é operação de suporte, fora da tela.
