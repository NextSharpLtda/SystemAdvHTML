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
  ainda não foram salvas…", com o botão **Recarregar e descartar as minhas**.
- **Trava ao salvar (versão):** cada registro tem um número de **versão**, que sobe a cada gravação. Salvar a partir de uma versão
  antiga é **bloqueado**: nada é gravado por cima, e o aviso "Este caso foi alterado em outra aba" oferece **Recarregar agora**.
- **Financeiro:** cada ação já confere os dados atuais na hora. Quando o financeiro muda em outra aba, as listas, a gaveta aberta e a
  aba Financeiro do caso se atualizam; um formulário aberto ganha o aviso "O financeiro mudou em outra aba".
- **No sistema real (várias pessoas):** o PUT envia a versão lida (If-Match ou campo `versao`); se a do banco for outra, a API
  responde **409 Conflict**. O aviso em tempo real vem do servidor (WebSocket/SignalR ou SSE), publicando
  `caso.atualizado { id, versao, por }` para quem está com o registro aberto. Com mais de um servidor da API, um Redis pub/sub
  (ou broker) distribui o evento entre eles. Não precisa de job periódico.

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
