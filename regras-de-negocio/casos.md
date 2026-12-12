# CON — Casos e Processos

> **Situação:** regras em vigor em 12/12/2026. Telas: `paginas/contratos.html` (lista de casos e de processos) e
> `paginas/contrato.html` (página do caso). Os códigos CON-xx foram mantidos desde o nome antigo do módulo ("Contratos").
> Regras antigas substituídas foram **removidas** deste documento (o histórico fica no Git).
> Itens marcados com **[validar]** foram decididos durante o protótipo e ainda podem mudar.

---

## Conceitos

### CON-32 — Caso, contrato, processo e tarefa
| Termo | O que é | Exemplo |
|---|---|---|
| **Caso** | **Todo atendimento** do escritório para um cliente, do pedido simples ao litígio. **Sempre existe** e pode ser aberto **sem contrato**. Tem responsáveis, área, evoluções, arquivos, processos e o financeiro dele. | "Aposentadoria especial do José", "Assessoria mensal da Carioca", "Notificação ao ex-fornecedor" |
| **Contrato** | O **acordo com o cliente dentro do caso**: documento assinado **ou** aceite confirmado sem documento (CON-33). Um contrato por caso. Não é exigido para lançar no financeiro. | "Contrato assinado em 30/11", "Aceite por WhatsApp em 02/12" |
| **Processo** | A **tramitação oficial** dentro de um caso: **judicial** (nº CNJ, vara) ou **extrajudicial/administrativa** (INSS, cartório, protocolo). **1 caso → vários processos; 1 processo → 1 caso.** Regras em `processos.md` (PRO-xx). | "Requerimento no INSS", "Ação na Justiça Federal nº ..." |
| **Tarefa** *(módulo futuro)* | Algo a fazer, com responsável e data; sempre de um caso (e, se for o caso, de um processo dele). Prazo processual = tarefa com data fatal. | "Pedir o PPP à empresa", "Réplica até 20/03" |

- Menu: um item **"Casos e Processos"**; dentro, o seletor **Casos | Processos**.
- Demanda pequena (notificação, parecer, dúvida do cliente) = **um caso** sem processo.
- Cliente mensalista (assessoria) = **um caso** com a recorrência no financeiro (CON-08), não um caso por pedido.

### CON-14 — Situações do caso
| Situação | Quando | Selo |
|---|---|---|
| **Aguardando contrato** | caso aberto, sem contrato registrado | atenção |
| **Contratado** | contrato assinado anexado **ou** aceite confirmado (CON-09, CON-33) | atenção |
| **Em andamento** | botão "Iniciar atendimento" (com confirmação) | neutro |
| **Concluído** | botão "Concluir caso" (CON-42) | neutro |
| **Não fechado** | o cliente não contratou (CON-34) | neutro |
| **Cancelado** | caso encerrado depois de aberto (CON-16) | perigo |

Fluxo normal: Aguardando contrato → Contratado → Em andamento → Concluído. Concluir é possível em qualquer situação aberta.

### CON-13 — Caso encerrado
"Encerrado" = **Concluído, Cancelado ou Não fechado**. Caso encerrado fica **só para consulta**: não pode ser editado, não lança no
financeiro pelo caso e não recebe evoluções. As contas que ele já tem continuam no financeiro.

---

## Cadastro e página do caso

### CON-36 — Cadastro do caso
- **Obrigatórios:** **Cliente**, **Título** (até 200 caracteres, ex.: "Aposentadoria especial") e **Responsáveis** (um ou mais, CON-40).
- **Opcionais:** Área jurídica (CON-44), Prioridade (CON-41, padrão Normal), Descrição (até 4.000), Outros envolvidos (CON-37),
  Etiquetas (CON-38) e Observações (até 4.000).
- O **tipo** (judicial/extrajudicial) é de cada **processo** (PRO-08). A data do contrato é a do contrato registrado.
- Contrato, financeiro e processos vêm depois, cada um na sua aba.
- Mensagens: "Escolha o cliente.", "Dê um título ao caso. Ex.: Aposentadoria especial.", "O título pode ter até 200 caracteres.", "Escolha pelo menos um responsável.".

### CON-04 — Campo Cliente
- Seletor com busca por nome, CPF/CNPJ ou telefone. Cada opção mostra o **CPF/CNPJ e o telefone** embaixo do nome (CLI-28);
  depois de escolhido, o CPF/CNPJ aparece numa etiqueta **dentro do campo**, só para visualização.
- Lista ativos e inativos; o inativo aparece com o selo vermelho "Inativo", **não pode ser escolhido** e tem "Abrir cadastro".
- Abre preenchido quando vem da página do cliente.
- **Não pode ser trocado** depois que o caso tiver lançamento no financeiro.

### CON-30 — Cliente novo na hora
- Se o nome não estiver na lista, aparece **"Cadastrar "Nome" como novo cliente"** (só com o nome, o único obrigatório do cliente, CLI-13).
- Se a pessoa salvar com um nome digitado (3 letras ou mais) sem escolher, o cliente é **cadastrado automaticamente só com o nome**.
- Proteções contra duplicidade:
  - mesmo nome de um cliente **ativo** → usa o existente;
  - mesmo nome de um cliente **inativo** → bloqueia: "Reative-o na tela de clientes";
  - **nome parecido** (2 palavras em comum) → pergunta "Cadastrar mesmo assim?" ou "Voltar e escolher".
- O cliente só é criado depois que os outros campos estão válidos; fica no histórico do caso ("Cliente "X" cadastrado na hora,
  só com o nome.") e um aviso lembra de completar o cadastro.

### CON-37 — Outros envolvidos
- Pessoas que **não são o cliente**: parte contrária, testemunha, cônjuge, perito...
- Cada linha tem **nome** e **qualificação** (Parte contrária, Autor, Réu, Requerente, Requerido, Reclamante, Reclamado,
  Advogado da parte contrária, Testemunha, Perito, Cônjuge, Herdeiro, Representante legal, Terceiro interessado, Outro).
- Linha começada precisa dos dois campos; linha vazia é descartada ao salvar. Até **20** envolvidos.
- Nome em **texto livre**. **[validar]** No futuro, puxar de um cadastro de partes.
- O mesmo componente serve o processo (PRO-05); as listas do caso e do processo são separadas.

### CON-38 — Etiquetas
- Palavras curtas para achar e agrupar casos (ex.: "urgente", "INSS"). Digita e tecla **Enter** (ou vírgula).
- Até **10** por caso, **30** caracteres cada, sem repetir (maiúsculas/minúsculas não contam). A busca da lista procura nelas.
- **[validar]** Cores e lista de etiquetas do escritório.

### CON-40 — Responsáveis
- **Um ou mais** responsáveis (chips). Pelo menos 1.
- Podem ser **todos os usuários do escritório**, de qualquer perfil. No topo da lista, a opção **"Todos"** marca ou desmarca todos.
- Todos têm o mesmo peso: não há "responsável principal". **[validar]** Se a agenda precisar de um dono, o primeiro da lista será ele.
- O processo herda os responsáveis do caso ao ser criado e pode ter os seus (PRO-02).
- Filtro "Responsável" da lista: casos em que a pessoa é **um dos** responsáveis.
- No banco: tabela de ligação `caso_responsavel (casoId, usuarioId)`.

### CON-41 — Prioridade
- Escolha única: **Baixa · Normal · Alta · Urgente**. Padrão **Normal**.
- "Alta" (laranja) e "Urgente" (vermelho) aparecem como selo no topo do caso e na coluna Situação da lista; "Baixa" em selo neutro;
  "Normal" não mostra selo.
- **[validar]** Ordenar a lista por prioridade.

### CON-05 — Número
Número sequencial de 4 dígitos (0001, 0002...), dado ao salvar o caso novo. Nunca muda.

### CON-03 — Página do caso
- Leitura por padrão; **Editar** → **Cancelar**/**Salvar**, com confirmação para descartar alterações.
- Topo: trilha "Casos e Processos > Caso 0012", título do caso, **cliente** (link para a página do cliente), selos de situação,
  prioridade, área e "Sem documento assinado" quando for o caso.
- Ações do topo conforme a situação: Iniciar atendimento, Concluir caso, Cliente não fechou, Reabrir caso, e "⋮ > Cancelar caso".

### CON-39 — Abas da página do caso
**Resumo · Contrato · Processos · Evoluções · Arquivos · Financeiro · Histórico**
- **Resumo:** atalhos (situação do contrato; processos) e os dados do caso. É aqui que se edita.
- **Contrato:** o acordo com o cliente: anexar o assinado, confirmar sem documento, cliente não fechou (CON-09, CON-33, CON-34).
- **Processos:** processos do caso e **"Adicionar processo"** (já ligado ao caso). Mostra a quantidade na aba.
- **Evoluções:** CON-17. **Arquivos:** CON-20.
- **Financeiro:** seletor **Contas no financeiro | Despesas do caso** (CON-29, CON-45). Selo vermelho com as parcelas vencidas.
- **Histórico:** CON-15.
- No caso novo, só a aba Resumo fica disponível; as outras liberam ao salvar.

---

## Contrato

### CON-09 — Contrato assinado
- **"Anexar contrato assinado"** (PDF, JPG ou PNG, até 10 MB), em modo leitura, depois de salvar o caso.
- Ao anexar:
  - o arquivo vai para a aba Arquivos como "Contrato assinado - caso 0012.pdf", com o selo "Contrato assinado", e é protegido
    (só sai pela CON-31);
  - pergunta a **data da assinatura** (opcional), que pode ser informada ou alterada depois ("informar"/"alterar");
  - fica registrado quem anexou e quando;
  - a situação passa de "Aguardando contrato" para **"Contratado"**.

### CON-43 — Contrato assinado aberto na aba Contrato
- Com o contrato anexado, a aba **Contrato** mostra o documento aberto (PDF na página ou a imagem), com **Abrir em tela cheia** e
  **Baixar**. Word não abre na página: aparece o aviso para baixar.
- **Só no protótipo:** os contratos de exemplo não têm arquivo real; a prévia mostra um PDF fictício marcado "documento de exemplo".

### CON-33 — Contrato sem documento assinado (aceite confirmado)
- Na aba **Contrato**, um caso sem contrato mostra dois caminhos: **"Anexar contrato assinado"** (CON-09) ou **"Confirmar sem documento"**.
- Confirmar sem documento pede **como o cliente aceitou** (Verbal, WhatsApp, E-mail, Outro: obrigatório), a **data do aceite**
  (opcional) e uma **observação** (até 300 caracteres). Fica registrado quem confirmou e quando.
- Efeito: o caso passa para **"Contratado"** e ganha o selo **"Sem documento assinado"**. A lista mostra a coluna Contrato
  ("Contrato assinado", "Aceite por WhatsApp (sem documento)", "Sem contrato").
- Se o cliente assinar depois, **"Anexar o contrato assinado"** substitui o aceite; o aceite fica no histórico.
- **"Desfazer confirmação"** (motivo de pelo menos 5 caracteres) volta para "Aguardando contrato". O que já foi lançado no
  financeiro não muda.

### CON-31 — Excluir o contrato assinado
- Com o contrato anexado, aparece **"Excluir contrato assinado"** (em leitura; não em caso encerrado).
- Pede **motivo** (5 a 500 caracteres). Ao confirmar:
  - o arquivo é apagado e o caso deixa de constar como contratado;
  - **Contratado → Aguardando contrato**; em andamento continua em andamento;
  - o que já foi lançado no financeiro não muda;
  - fica no histórico e na lista **"Contratos assinados excluídos"**: arquivo, quem anexou e quando, quem excluiu, quando e o motivo.
- Depois é possível anexar o arquivo correto (CON-09).

### CON-34 — Cliente não fechou
- Em caso **sem contrato**: botão **"Cliente não fechou"**, com **motivo obrigatório**.
- O caso fica **"Não fechado"**, com tudo o que foi registrado; não pode ser editado nem lançar no financeiro.
- **"Reabrir caso"** volta para "Aguardando contrato" (fica no histórico).
- Diferente de **Cancelado**: "não fechado" = nunca virou cliente desse serviço (proposta perdida, conversa com o futuro CRM);
  "cancelado" = caso aberto que foi encerrado.

### CON-35 — Processo sem contrato não bloqueia
Cadastrar um processo num caso sem contrato **é permitido** (ex.: liminar urgente). O sistema avisa no processo e no caso
("Caso sem contrato") até a contratação ser registrada. Detalhe em PRO-04.

---

## Financeiro do caso

> O caso é um **facilitador** do financeiro: não guarda plano de cobrança nem valores. Tudo que é dinheiro é lançado, gravado e
> regido pelo **módulo financeiro** (FIN-46), com as mesmas regras de Contas a receber e Contas a pagar. O caso abre os formulários
> já preenchidos com ele e mostra o que é dele, filtrado. Lançar **não exige contrato**.

### CON-21 — Porta única do financeiro
- O caso **não grava nada de dinheiro**. Ele só usa a porta do financeiro (`financeiro-api.js`; no sistema real, `IFinanceiroService`):
  - **lançar:** `criarConta`, `criarRecorrencia` e `lancarDespesaDoCaso`, com a origem do caso;
  - **consultar:** `consultarCobrancasPorOrigem`, `consultarPorOrigem`, `despesasDaOrigem` e `valoresClientes`;
  - **agir:** receber, estornar, adicionar parcela e cancelar, as mesmas ações das telas do financeiro;
  - **encerrar:** `preverEncerramentoPorOrigem` e `encerrarPorOrigem`, ao cancelar o caso.
- **Origem:** `{ tipo: "Caso", id, descricao: "Caso 0012 · Maria da Silva", grupo, processoId? }`. O grupo vem do tipo de lançamento
  (contratual, exito, sucumbencia, cliente, reembolso, despesas, outros).
- A área jurídica vem do caso e fica gravada na conta (FIN-41, FIN-45).
- Cada lançamento é **uma conta**, e cada parcela, **um título** (FIN-12). Situação da parcela (FIN-13): **Aberto**, **Vencido**,
  **Parcial**, **Quitado** ou **Cancelado**.

### CON-29 — Aba Financeiro do caso
- Seletor **Contas no financeiro | Despesas do caso** (CON-45). Contas no financeiro aparece só para perfis com acesso ao
  financeiro (ACE); Despesas do caso fica sempre disponível.
- **Cards:** Recebido, Em aberto, Vencido (só dinheiro do escritório) e, à parte, **Valor do cliente** (recebido de total).
- Um **painel expansível** por conta ou recorrência. O cabeçalho mostra:
  - tipo de lançamento, descrição, código e total;
  - Recebido, Em aberto e Vencido;
  - etiqueta do processo, quando a conta for ligada a um (PRO-13);
  - devedor, quando não for o próprio cliente.
  Aberto, mostra Detalhes, Adicionar parcela, Cancelar conta e a tabela de parcelas com as ações do financeiro. O painel continua
  aberto depois de registrar algo.
- Botões **Ver em Contas a receber**, **Prestação de contas** (CON-47), **Nova recorrência** e **Nova conta a receber**.

### CON-22 — Nova conta a receber pelo caso
- Abre o **mesmo formulário** de Contas a receber (FIN-15), com:
  - **Cliente** fixo (nome e CPF/CNPJ só para ver) e **Devedor**, que vem com o cliente e pode ser trocado (parte contrária,
    seguradora, outro pagador);
  - **Processo**, opcional, só os processos deste caso;
  - **Tipo de lançamento**: Honorário contratual, Honorário de êxito, Honorário sucumbencial, Valor destinado ao cliente,
    Reembolso de despesas, Outros, os tipos cadastrados pelo escritório e "Cadastrar novo tipo…";
  - **Área jurídica** (vem a do caso), **Descrição** e as **parcelas** (os centavos que sobram vão na primeira).
- **Valor destinado ao cliente** pede o **Recebedor material**: pelo escritório (depois repassa) ou direto ao cliente. Não é
  receita do escritório; entrada e repasse são registrados em Financeiro › Valores de clientes (FIN-43).
- A conta aparece no caso, no processo (se ligada a um) e em Contas a receber, sem duplicar. O histórico do caso registra o lançamento.

### CON-08 — Nova recorrência pelo caso (mensalista)
- Mesmo formulário de Recorrências, com cliente fixo, Devedor e tipo de lançamento.
- A recorrência é **do caso**, **não de um processo**. Contas avulsas podem ser ligadas a um processo.
- Uso típico: abrir o caso, anexar o contrato e cadastrar a mensalidade. O término é opcional (sem término = por prazo
  indeterminado). Previsão e geração das mensalidades são regras do financeiro.

### CON-45 — Despesas do caso
- Gastos que o escritório paga durante o caso: custas, cópias, cartório, deslocamento.
- **Adicionar despesa** pede: **o que foi pago**, **valor** e **data do gasto** (até hoje).
- A despesa existe **só no financeiro**, como conta a pagar já paga, com origem no caso (FIN-42, FIN-46). A aba é uma consulta:
  data, o que foi pago, quem lançou e quando (da auditoria da conta) e valor, com o total. Cards: total do caso e total do mês.
- **Excluir** (com motivo) cancela a conta a pagar e estorna o pagamento; cancelar a conta em Contas a pagar tem o mesmo efeito.
  Nos dois casos a despesa sai da lista e do total e aparece em **"Excluídas ou canceladas"**, com data, quem e o motivo.
- Toda despesa é paga pelo escritório (não há opção "paga com dinheiro do cliente"). Para cobrar de volta, o escritório lança
  uma conta a receber "Reembolso de despesas".
- Caso encerrado ou em edição: só consulta.

### CON-46 — Área jurídica alterada com financeiro lançado
- Ao salvar o caso com **outra área**, se houver **contas em aberto** ou **recorrências ativas**, o sistema pergunta "Atualizar
  a área também no financeiro?", dizendo quantas são.
- **Atualizar no financeiro:** vale para as contas com parcela em aberto e as recorrências ativas; fica na auditoria de cada conta e
  no histórico do caso. **Manter como está:** o financeiro não muda.
- Contas **quitadas ou canceladas** nunca mudam (FIN-45).

### CON-47 — Prestação de contas
- Botão **Prestação de contas** na aba Financeiro. Abre numa aba própria um extrato para **imprimir ou salvar em PDF**.
- **Cabeçalho:** caso, título, cliente com CPF/CNPJ, área, responsáveis, processos, data de emissão e quem emite.
- **Resumo:** recebido pelo escritório em nome do cliente, repassado, saldo a repassar e despesas pagas pelo escritório.
- **1. Valores recebidos em seu nome:** cada valor destinado ao cliente, com data prevista, entradas, repasses, situação, quem pagou
  (quando não foi o cliente) e o que foi pago direto ao cliente.
- **2. Honorários do escritório:** cada conta de honorários com valor, pago e em aberto, e o processo quando houver.
- **3. Despesas do caso:** data, descrição e valor.
- Rodapé: aviso de que os valores do cliente não são receita do escritório e linhas de assinatura do advogado e de ciência do cliente.
- Só lê o financeiro: nada é calculado ou descontado automaticamente.

### O que não existe (decidido em 11/12/2026)
- **Desconto de honorários do alvará:** êxito e valor do cliente são lançados separados; Valores de clientes é só o controle de
  "entrou / repassado / ainda não caiu" (FIN-43).
- **Reembolso automático de despesas** e **custas pagas com dinheiro do cliente**: ver CON-45.

---

## Encerramento, evoluções e histórico

### CON-42 — Concluir o caso
- Botão **"Concluir caso"** em **qualquer situação aberta**. Não exige contrato, processo encerrado nem financeiro quitado.
- Na confirmação, opcionais: **Como terminou?** (Êxito, Êxito parcial, Acordo, Sem êxito, Serviço entregue, Cliente desistiu,
  Outro) e uma **observação** (até 500).
- O sistema só **avisa**, nunca bloqueia: caso sem contrato; parcelas em aberto no financeiro (continuam lá para cobrar);
  recorrência ativa (continua gerando as parcelas; para parar, encerre-a em Recorrências). A pendência financeira é acompanhada
  pelo financeiro.
- Se houver **processos ativos**, vem marcada a opção "Arquivar também os processos ativos" (pode desmarcar).
- Concluído fica só para consulta (CON-13), com faixa verde: data, quem concluiu, resultado e observação.
- **"Reabrir caso"** volta para a situação de antes. Processos arquivados junto continuam arquivados (reativar um a um, PRO-09).

### CON-16 — Cancelar caso
- "⋮ > Cancelar caso" em qualquer situação aberta. **Motivo obrigatório.**
- Antes de confirmar, mostra o que acontece no financeiro (prévia): recorrências do caso param de gerar; títulos quitados,
  parciais e cancelados ficam como estão; os **títulos futuros em aberto** podem ser **preservados** ou **cancelados** (a pessoa escolhe).
- O caso cancelado mostra a faixa "Caso cancelado" com data, autor e motivo; o histórico registra o que foi feito no financeiro.

### CON-17 — Evoluções
- Texto livre de **até 4.000 caracteres** (contador), com autor e data/hora, em linha do tempo (mais recente primeiro).
- Gravada na hora, sem "Editar". **Não pode ser editada nem apagada depois.**
- O campo some quando o caso é encerrado; a linha do tempo continua visível.

### CON-15 — Histórico do caso
Aba **Histórico**, do mais recente para o mais antigo (quem, quando, o quê): criação, campos alterados ("Dados alterados:
Responsáveis, Título."), contrato anexado/excluído, aceite, mudanças de situação, processos adicionados/arquivados, lançamentos
e ações no financeiro, despesas, área aplicada no financeiro e cancelamento.

---

## Lista de casos

### CON-01 — Resumo
"22 caso(s) · 3 aguardando contrato · 4 contratado(s) · 9 em andamento · ...", sempre do total, só com as situações que têm casos.

### CON-02 — Pesquisa e filtros
- Pesquisa por **cliente**, **título**, **área**, **etiqueta** ou **nº** ("12" acha o caso 0012). Sem acento, enquanto digita.
- Filtros: **Situação** e **Responsável** (na lista de processos, também **Tipo**). "Limpar" só aparece com filtro ativo.
  Filtros lembrados ao voltar.
- Ordem: do caso mais novo para o mais antigo (pelo nº). 10 por página.

### CON-18 — Colunas e selos
- Nº | Cliente | Título / Área | Situação | Ações (⋮: Ver detalhes, Editar).
- Situação mostra o selo da situação e, quando houver, o da prioridade (CON-41).
- "Editar" não aparece para caso encerrado.

---

## Arquivos e integração

### CON-20 — Arquivos do caso
Mesmo componente da aba Arquivos do cliente (pastas, envio, visualizar, renomear, mover, baixar, excluir — CLI-20 e CLI-23).
O arquivo do contrato assinado é protegido (sai só pela CON-31).

### CON-19 — Aba Casos na página do cliente
- Lista os casos do cliente (nº, título/área, responsáveis, valor lido do financeiro, contrato, situação); clicar abre o caso.
- **Valor:** mensalidade ativa ("R$ 450,00/mês") ou soma das contas do escritório do caso (sem valor do cliente).
- Botão **"Novo caso"** abre o caso novo **já com o cliente preenchido**. Cliente inativo: botão desabilitado com a dica
  "Reative o cliente para abrir um caso.".
- Perfil sem acesso a Casos e Processos: "Seu perfil não tem acesso a casos e processos.".
- A aba Processos da página do cliente está em CLI-29.

### CON-44 — Nova área jurídica no caso
O campo Área jurídica traz, no fim da lista, **Cadastrar nova área…**. Ao salvar:
- nome vazio → "Informe o nome da nova área jurídica.";
- nome igual a uma área existente (ignorando maiúsculas e acentos) → usa a existente;
- nome novo → entra na **lista compartilhada** de áreas (a mesma do financeiro, FIN-41) e aparece em casos e lançamentos.

---

## Pendências para validar
- [ ] Os itens marcados com **[validar]** acima.
- [ ] Permissões por função (quem estorna, cancela, muda área): definidas no fim, junto com os próximos módulos.
- [ ] Notificações do caso (parcela vencida, repasse parado): definidas com os módulos de Agenda e Tarefas.
