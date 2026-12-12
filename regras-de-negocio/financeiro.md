# FIN — Financeiro (contas a receber, contas a pagar e recorrências)

> **Situação:** RASCUNHO — protótipo pronto. Criado em 03/12/2026 como "mini financeiro" dentro do caso;
> **em 07/12/2026 recebeu a migração completa do laboratório** `FinancialModule/NextJuri_Contas_a_Receber_Laboratorio.html`
> (regras, telas e modo de operar). O laboratório continua sendo a referência das decisões de produto; aqui elas estão no
> formato do NextJuri. O código do laboratório aparece entre parênteses em cada regra (ex.: `PEN-01`).
>
> **Arquivos:** `assets/js/financeiro-api.js` (regras e dados — porta única), `assets/js/financeiro-ui.js` (gavetas e diálogos
> reaproveitados pelo caso), `assets/js/financeiro-telas.js` (listas), `paginas/contas-receber.html`, `paginas/contas-pagar.html`,
> `paginas/recorrencias.html`. Visual: só `tokens.css` + `base.css` (seção FINANCEIRO); nada da folha de estilo do laboratório.

## Princípio
**Cada módulo é dono do que combinou; o financeiro é dono só do dinheiro.** Regras de receber, alterar, cancelar e estornar
ficam só no financeiro. O caso (e no futuro lead, mensalista e acordo) só chama a porta `financeiro-api.js`.

## Telas e modo de operar (FIN-35)
Menu lateral, grupo **Financeiro** (permissão `financeiro`, ACE-04 — Administrador e Advogado):

| Item | Página | Conteúdo |
|---|---|---|
| Contas a receber | `paginas/contas-receber.html` | Abas **Projeção** (tela inicial) · **Contas** · **Títulos** |
| Contas a pagar | `paginas/contas-pagar.html` | As mesmas abas, com credor no lugar de devedor (FIN-14) |
| Recorrências | `paginas/recorrencias.html` | Controle segmentado **A receber \| A pagar** (opção selecionada em laranja, para mostrar que a tela cuida dos dois tipos), lista de regras |

- Cada conta, título ou recorrência abre numa **gaveta à direita** (conta → títulos → recorrência de origem e de volta, com seta
  "Voltar"). Fecha no "×", no fundo escuro ou com Esc.
- Endereços diretos: `?aba=projecao|contas|titulos`, `?busca=texto`, `?conta=ID`, `?titulo=ID`, `?recorrencia=ID`.
- No caso, a aba **Honorários e financeiro → Contas no financeiro** usa a mesma gaveta e as mesmas ações; o botão
  **"Ver em Contas a receber"** abre a lista já filtrada pelo caso.

---

## Estrutura e cálculos

### FIN-12 — Conta, título e recebimento (DOM-01, DOM-02, DOM-05, PAR-01)
- Toda cobrança (ou obrigação, no a pagar) é uma **conta**, inclusive pagamento único. A conta agrupa 1 ou mais **títulos**.
- Parcelamento não é uma entidade própria: cada parcela é um título da mesma conta. Todo título pertence a **uma só** conta.
- **Recebimento** é registro próprio, ligado a um título. Um título aceita vários recebimentos e recebimentos parciais.
- Um lançamento enviado pelo caso vira **uma conta**; cada parcela, **um título** (o "lote" do caso é o id da conta).

### FIN-13 — Totais e situações calculados, nunca digitados (DOM-03, DOM-04, DOM-06)
- **Recebido** do título = soma dos recebimentos não estornados. **Saldo** = valor − recebido (0 se cancelado).
- **Total ativo** da conta = soma dos títulos **não cancelados** (quitados continuam no total). A conta não guarda "valor original".
- Situação do **título**: **Cancelado** → **Quitado** (saldo zero) → **Parcial** (já recebeu parte) → **Vencido** (vencimento antes de hoje,
  horário de Brasília) → **Aberto**.
- Situação da **conta**: **Cancelada** (todos os títulos cancelados) · **Quitada** · **Parcial** · **Vencida** · **Aberta**.
- Listas mostram sempre o **valor cheio** do título. Cor só para o que pede atenção: Vencido (vermelho), Parcial (âmbar), Quitado (verde).

### FIN-14 — A receber e a pagar
Contas a pagar usam o mesmo modelo, as mesmas regras e as mesmas telas. Muda só o vocabulário: devedor → **credor**,
recebido → **pago**, recebimento → **pagamento**, "a receber" → "a pagar".

---

### FIN-43 — Valores de clientes (definida em 09/12/2026)
Tela **Financeiro › Valores de clientes**: um **calendário** só do dinheiro que é do cliente, para facilitar o repasse. Não é receita
do escritório e **não faz cálculo automático** (não divide honorários nem despesas): só mostra e registra o que aconteceu.
- **De onde vêm os valores:** das contas "Valor destinado ao cliente", lançadas pelo caso ou direto em Contas a receber (data prevista e
  valor de cada parcela). O cliente é obrigatório nesse tipo de lançamento.
- **Calendário do mês:** cada valor aparece no dia previsto, com cor pela situação; clicar no dia abre a **gaveta lateral** com os
  valores daquele dia e as ações (a lista do mês continua inteira). Navega por mês
  (‹ ›, "Mês atual"); o mês escolhido fica lembrado.
- **Como recebe** (vem do caso, "recebedor material"): **Pelo escritório** — o dinheiro cai na conta do escritório e depois é repassado;
  **Direto ao cliente** — só se registra que o cliente recebeu, não há repasse.
- **Situações:** **Previsto** (azul) → **A repassar** (âmbar: entrou no escritório e não foi todo repassado) → **Repassado** (verde).
  Direto ao cliente: Previsto → **Recebido pelo cliente**. Data prevista passada sem entrada: **Atrasado** (vermelho).
- **Ações (⋮ da linha):** **Registrar entrada** (data, valor e forma; pode ser parcial), **Registrar repasse ao cliente** (valor até o
  que está em caixa daquele valor, data, forma e observação; pode ser parcial), **Desfazer repasse** (com motivo), ver detalhes e
  histórico, abrir o caso.
- **Totais (somas simples do que foi registrado):** Em caixa a repassar (todos os meses), Previsto no mês, Entrou no mês, Repassado no mês.
  Abaixo da lista do mês, os valores **ainda a repassar de outros meses**.
- **Só visualização fora desta tela (09/12/2026):** em Contas a receber (listas, gaveta da conta e do título) e na aba do caso, o valor do
  cliente aparece **só para consulta** — sem registrar recebimento, editar, desconto, adicionar título, alterar modalidade, cancelar ou
  estornar. A gaveta mostra o aviso "Valor do cliente: só visualização" com o atalho **Abrir Valores de clientes** e lista os repasses.
  Entrada, repasse, desfazer repasse e **estornar entrada** ficam em Valores de clientes (⋮ da linha ou gaveta do dia). Lançado por
  engano: **Cancelar conta** no painel da conta, na aba Financeiro do caso (só enquanto não houver entrada registrada).
- **Travas para não desencontrar:** não dá para estornar a entrada nem cancelar o valor se já houver repasse registrado — desfaça o repasse antes.
- Tudo fica na auditoria do título ("Repasse ao cliente registrado/desfeito"). Futuro: conferir entradas e repasses pelo extrato
  bancário (Open Finance).

### FIN-42 — Despesas do caso no financeiro (definida em 08/12/2026, simplificada no mesmo dia)
- Despesa lançada no caso (CON-45) vira, na hora, uma **conta a pagar já paga**: um título com vencimento na data do gasto e o
  pagamento registrado nessa mesma data. Natureza "Despesa do caso", modalidade "Despesas de processo", credor "Despesa do caso",
  área jurídica do caso. Aparece em Contas a pagar com a coluna **Caso** (e o agrupamento por caso, FIN-40).
- A despesa existe **só aqui** (FIN-46); a aba Despesas do caso apenas consulta. Excluir no caso ou cancelar em Contas a pagar
  cancelam a conta e estornam o pagamento, com o motivo, e a despesa sai do total do caso.
- **Sem reembolso automático:** a cobrança ao cliente, quando houver, é uma conta a receber "Reembolso de despesas".

### FIN-41 — Área jurídica no lançamento (definida em 08/12/2026)
- **Nova conta** e **Nova recorrência**, a receber e a pagar, têm o campo **Área jurídica** (opcional), com as mesmas opções do caso:
  Previdenciário, Trabalhista, Cível, Família, Tributário, Empresarial, Consumidor, Criminal e Imobiliário.
- **"Cadastrar nova área…"** cria a área na hora (sem repetir, ignorando maiúsculas e acentos). A lista é **única no sistema**: a área nova
  passa a aparecer também no cadastro do caso.
- A conta gerada por recorrência herda a área da regra. Editar a área da regra vale para as próximas contas; as já geradas não mudam.
- Conta lançada pelo caso traz a área do caso. A área aparece no detalhe da conta e no resumo da recorrência.

### FIN-40 — Contas agrupadas por caso (definida em 08/12/2026)
- Na aba **Contas** de Contas a receber, as contas de um mesmo caso aparecem **numa linha só** quando o caso tem **2 ou mais contas**
  (ex.: contratual, êxito, sucumbência e valor do cliente). Caso com uma conta só e contas avulsas continuam como linha simples.
- A linha do caso mostra: link do caso, quantidade de contas e suas naturezas, devedor, soma de títulos, **total ativo, recebido e saldo
  somados** e a **situação que mais pede atenção** (Vencida > Parcial > Aberta > Quitada; Cancelada só se todas estiverem canceladas).
- Começa **fechada**; clicar na linha (ou no botão no fim dela) mostra/esconde as contas. Com pesquisa, os grupos que têm resultado
  abrem sozinhos. A paginação conta linhas da tela (10 por página), não contas.
- Opção **"Agrupar por caso"** (ligada por padrão e lembrada no navegador) volta para a lista simples.
- Só muda a apresentação: nada é gravado de forma diferente. Títulos e Projeção continuam em lista simples, com a coluna **Caso**.
- Coluna **Caso** antes de **Conta**; a descrição "Honorário contratual · Caso 0001" é dividida entre as duas.

## Contas, títulos e recebimentos

### FIN-15 — Nova conta com gerador de parcelas (PAR-02 a PAR-06, PEN-02, A05)
- Campos: **devedor/credor** (sugere os clientes ativos; dá para digitar outro pagador), **descrição**, **modalidade** (opcional).
- **A pagar (08/12/2026):** a **descrição** vem primeiro e é a única obrigatória (marcada com **\***); o **credor** fica à direita e
  é **opcional** (vazio aparece como "—" nas listas). Vale também para a nova recorrência a pagar. A receber continua exigindo o devedor.
- Gerador: **valor a parcelar**, **quantidade** (1 a 120) e **primeiro vencimento**. As parcelas são recalculadas na hora;
  os centavos que sobram vão **todos na primeira parcela** (R$ 100 em 3 = 33,34 + 33,33 + 33,33; R$ 100,01 em 3 = 33,35 + 33,33 + 33,33 — mesma convenção do caso, 08/12/2026); os vencimentos andam mês a mês
  mantendo o dia (31/01 → 28/02 → 31/03).
- Antes de salvar, cada parcela pode ter valor e vencimento ajustados; o **total da conta** acompanha.
- O total do gerador é só parâmetro: depois de salvar, o gerador some e cada título é administrado sozinho.
- Devedor escolhido da lista de clientes fica ligado ao cliente (`clienteId`).

### FIN-16 — Modalidade
- Fica em cada **título** (a conta guarda a modalidade padrão). Padrões a receber: Honorários, Honorários de êxito,
  Honorários de sucumbência, Assessoria mensal, Reembolso de despesas, Valor do cliente (repasse). A pagar: Aluguel, Custas, Software, Serviços.
- "Cadastrar nova modalidade…" cria na hora (sem repetir, ignorando maiúsculas).
- **Alterar modalidade** da conta: aplica a todos os títulos ativos (inclusive quitados), vira padrão para os próximos; cancelados ficam como estão.

### FIN-17 — Adicionar título
Valor e vencimento. Não é possível em conta cancelada. Herda a modalidade da conta. Pelo caso e pelo processo, é o "Adicionar parcela" do painel da conta (CON-29).

### FIN-18 — Editar título e aplicar desconto (PEN-01, A01)
- Qualquer título **não cancelado**, **inclusive quitado**, pode ter valor e vencimento alterados.
- O valor deve ser positivo e **pelo menos igual ao já recebido**. Para baixar mais, estorne antes:
  "O valor deve ser igual ou superior ao total recebido (R$ X). Estorne recebimentos antes de reduzir abaixo desse total."
- Se, depois da edição, sobrar saldo num título que estava quitado, ele volta para Parcial/Aberto/Vencido sozinho.
- **Desconto**: valor positivo, subtraído do título, com as mesmas travas. Auditoria registra antes, depois e o desconto.

### FIN-19 — Registrar recebimento (DOM-05, PEN-08)
- Valor (> 0 e **até o saldo**), **data efetiva** (até hoje) e **método** (opcional): Pix, Transferência bancária, Boleto,
  Cartão de crédito, Cartão de débito, Dinheiro, Cheque, Depósito judicial / alvará.
- Valor menor que o saldo = recebimento parcial. Não há crédito/sobra nem compensação entre títulos no MVP.
- O "recebido no período" conta pela **data efetiva**, não pelo vencimento.

### FIN-20 — Estorno integral (INT-05)
- Cada recebimento pode ser estornado **uma única vez**, por inteiro, com **justificativa obrigatória**. Data do estorno = hoje.
- O recebimento continua na lista, riscado, com o selo **Estornado** e os dados do estorno. O saldo é recalculado na hora.
- É correção de lançamento no NextJuri, **não** devolução de dinheiro (devolução é feita fora do sistema).

### FIN-21 — Cancelar título ou conta (A02, PEN-06)
- Justificativa obrigatória. Os recebimentos vigentes dos títulos cancelados são **estornados no mesmo ato**.
- **Aceite explícito** ("Estou ciente…"): sempre no cancelamento da conta; no do título, quando houver recebimento a estornar.
- Cancelar o **último título ativo** cancela a conta (evento próprio "Conta cancelada").
- Títulos cancelados saem do total ativo e ficam no histórico; contas de recorrência mantêm o vínculo.
- Se os dados mudarem enquanto a confirmação está aberta (outra aba), o cancelamento é recusado e reaberto com os valores novos.

### FIN-22 — Renegociação no MVP (PEN-07, A08)
Feita com os fluxos existentes (editar, descontar, cancelar e adicionar títulos), todos auditados. Fluxo próprio de renegociação,
créditos, sobras e devoluções ficam para depois do MVP.

---

## Recorrências

### FIN-23 — Recorrência é uma regra independente (REC-01, REC-02, REC-05, INT-01, VIG-07)
- Define quando criar contas novas; cada ocorrência vira uma **conta comum** com 1 título.
- A data-base é o **primeiro vencimento** (não precisa de data de início de prestação).
- Cada ocorrência tem **identidade estável** (`REC-ID#N`), mesmo que o vencimento do título seja editado depois.
- Contas já geradas (inclusive antecipadas) **não são reescritas** por mudanças na regra; correções são título a título.

### FIN-24 — Periodicidades e calendário (REC-08 a REC-10)
Semanal (7 dias corridos), quinzenal (15 dias corridos), mensal, bimestral, trimestral, semestral e anual. Nas mensais,
o dia original é mantido; se o mês não tem o dia (31 em fevereiro), usa o último dia **sem deslocar** os meses seguintes.

### FIN-25 — Geração automática e reconciliação (REC-03, REC-04, INT-03) — *só no sistema real*
No dia 1 de cada mês, o servidor gera as ocorrências que vencem naquele mês (inclusive várias semanais), sem duplicar, com
unicidade persistida e recuperação de falhas. No protótipo, essa rotina é simulada (FIN-39); os meses seguintes aparecem
na Projeção como "Previsto" e podem ser antecipados.

### FIN-39 — Ocorrências do mês corrente viram conta na hora (definida em 07/12/2026)
> Completa o REC-03/REC-04 do laboratório, que não dizia o que fazer com uma recorrência cadastrada **depois** do dia 1.
- Ao **salvar uma recorrência nova**, as ocorrências do **mês corrente** com vencimento **de hoje em diante** (dentro da vigência)
  viram conta na hora, como se a recorrência já existisse no dia 1. Ex.: hoje 07/12, primeiro vencimento 10/12 → a conta de 10/12
  já nasce, aparece em Títulos e pode receber/pagar. A de 10/01 só nasce no dia 1º de janeiro.
- O formulário avisa antes de salvar: "A ocorrência de 10/12 é deste mês e será gerada como conta ao salvar."
- A mesma regra vale sempre (rotina do dia 1 + reconciliação): toda ocorrência do início da geração automática (dia do cadastro)
  até o **fim do mês corrente** que ainda não virou conta é gerada, com a origem **"Geração automática"** e usuário **"Sistema"** na
  auditoria. No protótipo, isso roda ao abrir as telas (uma vez por dia) e a cada gravação no financeiro.
- **Não gera:** ocorrências antes do cadastro que não foram escolhidas como retroativas (RET-03); ocorrência que já virou conta,
  inclusive antecipada ou **cancelada** (a cancelada continua sendo a conta daquela ocorrência); meses futuros (REC-06).
- Na Projeção, a ocorrência do mês deixa de ser "Previsto" e passa a contar como título, sem dupla contagem.
- Recorrências já cadastradas antes desta regra recebem a conta do mês corrente na próxima abertura das telas.

### FIN-26 — Estados e vigência (VIG-01, VIG-02, VIG-04)
Só **Ativa** ou **Encerrada** (sem pausa). Vigência indeterminada ou com **término**. "Fim programado" é um selo da recorrência
ativa, não um terceiro estado. Fim natural (término) e encerramento manual ficam separados.

### FIN-27 — Cadastro e início retroativo (RET-01 a RET-05)
- Campos: devedor/credor, descrição, valor padrão, primeiro vencimento, periodicidade (padrão Mensal), término (opcional),
  modalidade (opcional), próxima revisão (opcional).
- Se o primeiro vencimento for **anterior a hoje**, aparece a tabela **Ocorrências retroativas** (até ontem, dentro da vigência):
  nenhuma vem marcada; ações em lote "Todas", "Selecionadas (já pagas)", "Aplicar dia" (no mês de cada vencimento, último dia
  em meses curtos) e "Aplicar método". Para as pagas, informa a **data real** e o método.
- A recorrência guarda dois marcos: o **primeiro vencimento** (data-base) e o **início da geração automática** (= dia do cadastro).
  Ocorrências antigas não marcadas **não voltam** como pendência nem na projeção.

### FIN-28 — Editar a regra (VIG-05, VIG-06)
- **Devedor/credor e primeiro vencimento não mudam.** Descrição, valor padrão, término, modalidade e próxima revisão podem mudar.
- Vale só para as ocorrências ainda não geradas; os termos anteriores ficam guardados para a projeção histórica.
- A **modalidade** nova também é aplicada às contas já geradas pela recorrência.
- O término não pode ficar antes de um encerramento programado (ajuste ou cancele o agendamento antes).
- Encurtar o término **não cancela** contas já geradas: aparece aviso com atalho para revisar cada uma.

### FIN-29 — Alterar vencimento (VIG-06)
Escolhe o **novo dia** (1 a 31). A mudança começa na próxima ocorrência prevista; prévia em tabela (vencimento anterior,
novo calendário e efeito). Ocorrências já geradas são **preservadas** pela competência mensal ou pela posição no calendário, sem duplicar.

### FIN-30 — Alterar periodicidade (VIG-06)
Dentro de "Editar regra", botão **Alterar** ao lado da periodicidade. Pede o **primeiro vencimento da nova programação**
(a partir de hoje e do primeiro vencimento original, até o término). Prévia das 3 primeiras datas e das cobranças já geradas
na mesma competência. A periodicidade original fica guardada.

### FIN-31 — Encerrar (VIG-03, PEN-05, A07, INT-02)
- **Imediato (hoje)**, sem campo de data, ou **programado** (data futura, até o término). Enquanto ativa, o programado pode ser cancelado.
- A data final é inclusiva. O agendamento não cancela títulos antecipadamente; sua efetivação ocorre a partir do início do dia seguinte, no horário de Brasília. No protótipo, a efetivação é simulada na próxima leitura ou gravação do financeiro; no sistema real, exige rotina de servidor.
- Ao encerrar, contas **em aberto** com vencimento depois da data são **canceladas**; quitadas e parciais **permanecem**,
  com aviso e atalho para revisar uma a uma. Nada já pago é apagado.

### FIN-32 — Antecipar uma ocorrência (ANT-01 a ANT-07)
- Na aba **Próximas ocorrências**, botão **Antecipar** (ou **Registrar recebimento**, se vence hoje).
- Exige recorrência ativa e ocorrência ainda não gerada, de hoje em diante. Valor até o valor padrão (integral ou parcial),
  data efetiva até hoje, método opcional.
- Cria a conta e registra o recebimento **no mesmo ato**. Cada antecipação cobre **uma** ocorrência (sem dividir pagamento,
  sem crédito genérico). Conciliação bancária fica fora do escopo.

### FIN-33 — Detalhe da recorrência (PEN-03, A03)
Gaveta com selo de situação (e "Fim programado"), métricas (valor padrão, periodicidade, geradas), ações **Editar regra**,
**Alterar vencimento** e **Encerrar**, e quatro abas: **Resumo** (data-base, término, próxima ocorrência, modalidade, revisão,
início da última reprogramação e "Informações adicionais"), **Contas geradas**, **Próximas ocorrências** (até 6) e **Auditoria**.

---

## Projeção

### FIN-34 — Projeção (PEN-04, A04, REC-06, REC-07)
- É a aba inicial de Contas a receber / a pagar. Abre no **mês atual**; períodos: mês, semana, ano ou **personalizado** (de/até).
- Três indicadores, cada um com detalhamento clicável (abre a gaveta do título ou da recorrência):
  - **Recebido líquido** (Pago líquido): recebimentos pela data efetiva, menos estornos na data do estorno;
  - **A vencer** (nos dois fluxos; antes "A receber"/"A pagar"): saldo dos títulos com vencimento no período **de hoje em diante**
    + ocorrências previstas de recorrências ativas ainda não geradas (selo "Previsto"), a partir do início da geração automática,
    **sem dupla contagem**. **Não inclui os vencidos** — o mesmo título nunca aparece nos dois cards;
  - **Vencidos**: saldo em aberto já vencido (vencimento antes de hoje), até o fim do período, inclusive atrasados de meses anteriores.
- **(08/12/2026)** Cada card tem um ícone **(i)** que explica, ao passar o mouse ou focar, como a soma é feita. Abaixo dos cards,
  a linha **"Em aberto no período" = A vencer + Vencidos** (também com o (i), mostrando as duas parcelas da soma): tudo o que ainda
  falta receber (pagar) até o fim do período.
- Contas futuras **não são criadas** só para a previsão. Filtros por cliente e modalidade ficam para um relatório próprio.

### FIN-38 — Valor de terceiros fora da projeção
Contas de **valor destinado ao cliente** (repasse) ficam no financeiro para controle, com o selo "valor de terceiros", mas **não
entram na projeção**: não são receita do escritório.

---

## Auditoria e segurança

### FIN-36 — Auditoria (A06, INT-04, PEN-06)
- Toda ação grava **ação, data/hora (Brasília), usuário e detalhe**, ligada à conta, ao título e/ou à recorrência.
- Cada gaveta tem a aba **Auditoria**, do mais novo para o mais antigo. A conta reúne os eventos dos seus títulos
  (indicando "Título T-…") e tem o marco "Conta cancelada". A recorrência mostra criação, edições campo a campo, mudanças
  de calendário, ocorrências geradas e encerramentos.
- O usuário é o logado (no protótipo, o do seletor de perfil).

### FIN-37 — Isolamento e permissão (SEG-01)
No sistema real, contas e registros respeitam o escritório (tenant) e as permissões; esconder o menu não basta (ACE-04).

---

## Porta do caso (`financeiro-api.js`)

### FIN-01 — Origem
Conta lançada pelo caso ou pelo processo guarda a **origem** (`tipo: "Caso"`, id, grupo, descrição e, se houver, `processoId`), a
**natureza** (tipo de lançamento), o **recebedor** de cada título (Escritório ou Cliente) e o **tipo de valor** (receita, despesa ou
terceiros, FIN-46). A modalidade do título vem da natureza; a área jurídica do caso fica guardada na conta.

### FIN-10 — Encerrar pela origem (cancelamento do caso)
Ao cancelar o caso, o financeiro mostra antes uma **prévia**: as recorrências do caso param de gerar; títulos quitados, parciais e
cancelados ficam como estão; os **títulos futuros em aberto** são **preservados** ou **cancelados**, conforme a escolha. A operação usa
chave de idempotência e confere que a prévia não mudou antes de aplicar.

### Funções
| Para | Funções |
|---|---|
| Caso e processo | `criarConta`, `criarRecorrencia`, `lancarDespesaDoCaso`, `consultarCobrancasPorOrigem`, `consultarPorOrigem`, `consulta.despesasDaOrigem`, `consulta.abertasDaOrigem`, `alterarAreaPorOrigem`, `preverEncerramentoPorOrigem`, `encerrarPorOrigem` |
| Telas | `criarConta`, `adicionarTitulo`, `alterarModalidadeConta`, `editarTitulo`, `aplicarDesconto`, `registrarRecebimento`, `estornarRecebimento`, `cancelar`, `criarRecorrencia`, `editarRecorrencia`, `reprogramarVencimento`, `alterarPeriodicidade`, `encerrarRecorrencia`, `cancelarEncerramentoProgramado`, `anteciparOcorrencia`, `registrarRepasse`, `desfazerRepasse` |
| Leitura | `FinanceiroAPI.consulta.*` (projeção, prévias, situações, auditoria, valores de clientes) — nunca altera dados |

Dados em `localStorage` → `nextjuri.financeiro` (contas, títulos, recebimentos, recorrências, eventos).

---

## Correspondência com o laboratório
| Laboratório | NextJuri |
|---|---|
| DOM-01, DOM-02, DOM-05, PAR-01 | FIN-12 |
| DOM-03, DOM-04, DOM-06 | FIN-13 |
| PAR-02 a PAR-06, PEN-02, A05 | FIN-15 |
| PEN-01, A01 | FIN-18 |
| PEN-08 | FIN-19 |
| INT-05 | FIN-20 |
| A02, PEN-06 | FIN-21 (e FIN-36) |
| PEN-07, A08 | FIN-22 |
| REC-01, REC-02, REC-05, INT-01, VIG-07 | FIN-23 |
| REC-08, REC-09, REC-10 | FIN-24 |
| REC-03, REC-04, INT-03 | FIN-25, FIN-39 |
| VIG-01, VIG-02, VIG-04 | FIN-26 |
| RET-01 a RET-05 | FIN-27 |
| VIG-05, VIG-06 | FIN-28, FIN-29, FIN-30 |
| VIG-03, PEN-05, A07, INT-02 | FIN-31 |
| ANT-01 a ANT-07 | FIN-32 |
| PEN-03, A03 | FIN-33 |
| PEN-04, A04, REC-06, REC-07 | FIN-34 |
| NAV-01 a NAV-03 | FIN-35 |
| A06, INT-04 | FIN-36 |
| SEG-01 | FIN-37 |

**O que ficou só no laboratório (ferramenta de planejamento, não é tela do sistema):** catálogo editável de regras, pauta de
decisões, fluxos funcionais, "Salvar HTML atualizado", exportar/importar JSON e "Carregar dataset". No NextJuri, o papel deles é
feito por este arquivo, pelas etiquetas **Mostrar anotações** (`regras.js`), pelo painel **Dados para o banco** (GER-06) e por
**Perfil → Restaurar dados de exemplo / Zerar todos os dados** (GER-08), que agora incluem os exemplos do laboratório.

## Pendências
- [x] Repasse ao cliente: calendário de Valores de clientes com entrada e repasse (FIN-43, 09/12/2026).
- [x] Caso mensalista (CON-08): a recorrência é cadastrada pelo caso, direto no financeiro (11/12/2026).
- [ ] Recebimentos em lote e reclassificação de modalidade (sistema antigo).
- [ ] Relatório por cliente e modalidade (saiu da projeção — PEN-04).
- [ ] Rotina do servidor de geração mensal e reconciliação (FIN-25) e contratos técnicos (banco, API, worker).

### FIN-44 — Devedor que é cliente acompanha o cadastro (11/12/2026)
- Cada conta e recorrência a receber guarda se o **devedor é um cliente cadastrado** (`pessoaClienteId`). Isso é diferente do
  **cliente do caso** (`clienteId`): a seguradora pode pagar pelo cliente, por exemplo.
- Quando o cadastro do cliente é **renomeado**, o devedor dessas contas e a descrição da origem ("Caso 0001 · Nome do cliente")
  passam a mostrar o **nome atual**, nas listas, na busca e na gaveta. O nome antigo fica na **auditoria da conta**
  ("Devedor atualizado: "Ana Paula Ribeiro Costa" → "Ana Paula Ribeiro Costa Silva"").
- Devedor que **não é cliente** (texto livre) não muda.
- Contas antigas: na primeira leitura, o sistema marca como "devedor é o cliente" as contas em que o devedor tem o mesmo nome do
  cliente do caso.
- **Sistema real:** o devedor-cliente é uma chave estrangeira; o nome é lido do cadastro (não precisa copiar).

### FIN-45 — Área jurídica das contas acompanha o caso só no que está em aberto (11/12/2026)
- A área de cada conta é gravada no lançamento. Se a área do caso mudar, o caso pergunta (CON-46) e, se a pessoa aceitar,
  o financeiro aplica a nova área **só às contas com parcela em aberto e às recorrências ativas** daquele caso.
- Contas quitadas e canceladas mantêm a área original, para relatórios do passado não mudarem.
- Cada alteração fica na auditoria da conta ou da recorrência.

### FIN-46 — Modelo de dados: uma tabela financeira só (decidido em 11/12/2026)
- Todo lançamento com dinheiro fica no **módulo financeiro**, numa **mesma estrutura de tabelas** (contas, títulos, recebimentos),
  seja do **escritório** (honorários, sucumbência, despesas, contas do escritório) ou do **cliente** (valor destinado ao cliente,
  alvará, acordo). Não há tabela separada para o dinheiro do cliente.
- O que diferencia é a coluna **`tipo_valor`**: `receita` (do escritório), `despesa` (gasto do escritório) ou `terceiros` (dinheiro
  do cliente que passa pelo escritório). Campos que só um tipo usa entram como **colunas opcionais** na mesma tabela
  (ex.: `recebedor`, repasses).
- **Despesas do caso** também são só registros do financeiro, ligados ao caso por `caso_id` (e `processo_id` opcional). O caso
  apenas consulta. (Feito no protótipo em 11/12/2026: as despesas antigas guardadas no caso são migradas sozinhas.)
- **Cuidados para a tabela única não misturar os dinheiros:**
  - relatórios e indicadores do escritório (faturamento, receita por área, inadimplência) **excluem `terceiros` por padrão**;
    no banco, usar consultas prontas (views) como `financeiro_escritorio` e `valores_clientes`, em vez de repetir o filtro em
    cada tela;
  - regras de integridade no banco: `terceiros` exige `cliente_id` e `recebedor`; `despesa` é sempre fluxo a pagar;
  - o saldo do cliente em poder do escritório (entradas − repasses) é calculado por consulta, por cliente e por caso.
- **Futuro:** integrações (Open Finance, extrato bancário, outra API) ganham **tabelas próprias** só para os dados que trazem
  (ex.: linhas do extrato) e se **ligam** aos lançamentos desta tabela pela conciliação. O núcleo continua sendo esta tabela.
