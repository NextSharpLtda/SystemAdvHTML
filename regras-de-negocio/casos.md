# CON — Casos e Processos (antes "Contratos")

> **Situação:** RASCUNHO. Criado em 03/12/2026 como "Contratos"; **renomeado para "Casos e Processos" em 03/12/2026**
> (telas `paginas/contratos.html` = lista de casos e `paginas/contrato.html` = página do caso).
> Os códigos **CON-xx foram mantidos** para não perder o histórico. Nas regras antigas abaixo, onde está escrito
> "contrato" no sentido de **atendimento**, leia **"caso"**; onde fala do **documento/acordo**, continua "contrato".
> Itens marcados com **[validar]** foram decididos durante o protótipo e precisam de confirmação.

---

## Nomenclatura (03/12/2026)

### CON-32 — Caso, contrato, processo e tarefa
| Termo | O que é | Exemplo |
|---|---|---|
| **Caso** | **Todo atendimento** do escritório para um cliente, do pedido simples ao litígio. **Sempre existe** e pode ser aberto **sem contrato**. Tem responsável, área, honorários, evoluções, arquivos (e, em breve, processos e tarefas). | "Aposentadoria especial do José", "Assessoria mensal da Carioca", "Notificação ao ex-fornecedor" |
| **Contrato** | O **acordo com o cliente dentro do caso**: documento assinado **ou** aceite confirmado sem documento (CON-33). É o que **libera a cobrança** no financeiro. Um contrato por caso. | "Contrato assinado em 30/11", "Aceite por WhatsApp em 02/12" |
| **Processo** | A **tramitação oficial** dentro de um caso: **judicial** (nº CNJ, vara) ou **extrajudicial/administrativa** (INSS, cartório, protocolo). **1 caso → vários processos; 1 processo → 1 caso.** Cadastrar processo **não exige contrato**: o sistema só avisa. | "Requerimento no INSS", "Ação na Justiça Federal nº ..." |
| **Tarefa** *(em breve)* | Algo a fazer, com responsável e data; sempre de um caso (e, se for o caso, de um processo dele). Prazo processual = tarefa com data fatal. | "Pedir o PPP à empresa", "Réplica até 20/03" |

- Menu: um item **"Casos e Processos"**; dentro, o seletor **Casos | Processos**. Regras dos processos em `processos.md` (PRO-xx).
- Demanda pequena (notificação, parecer, dúvida do cliente) = **um caso com tarefas**, sem processo.
- Contrato mensalista (assessoria) = **um caso** com muitas tarefas, não um caso por pedido.

### Situações do caso (substitui os nomes da CON-14)
| Situação | Quando | Selo |
|---|---|---|
| **Aguardando contrato** | caso aberto, sem contrato ainda (antes "Aguardando assinatura") | atenção |
| **Contratado** | contrato assinado anexado **ou** aceite confirmado (antes "Aguardando início") | atenção |
| **Em andamento** | botão "Iniciar atendimento" | neutro |
| **Concluído** | botão "Concluir" (em breve) | neutro |
| **Não fechado** | o cliente não contratou (CON-34) | neutro |
| **Cancelado** | caso cancelado depois de aberto (CON-16) | perigo |

### CON-33 — Contrato sem documento assinado (aceite confirmado)
- Na aba **Contrato** (CON-39), seção **"Contrato (o acordo com o cliente)"**, um caso sem contrato mostra dois caminhos lado a lado:
  **"Anexar contrato assinado"** (CON-09) ou **"Confirmar sem documento"**.
- Confirmar sem documento pede **como o cliente aceitou** (Verbal — reunião ou telefone, WhatsApp, E-mail, Outro — obrigatório) e uma
  **observação opcional** (até 300 caracteres). Fica registrado quem confirmou e quando.
- Efeito: o caso passa de "Aguardando contrato" para **"Contratado"** e a cobrança **pode ser enviada ao financeiro**,
  igual ao documento assinado.
- O caso ganha o selo **"Sem documento assinado"** no topo; a lista mostra a coluna **Contrato** ("Contrato assinado",
  "Aceite por WhatsApp (sem documento)", "Sem contrato").
- Se o cliente assinar depois, **"Anexar o contrato assinado"** substitui o aceite; o aceite continua no histórico.
- **"Desfazer confirmação"** (motivo de pelo menos 5 caracteres) volta para "Aguardando contrato"; a cobrança já enviada não muda.
- Quem pode confirmar: Administrador e Advogado (Estagiário não acessa o módulo, ACE-04). **[validar]**

### CON-34 — Cliente não fechou
- Em caso **sem contrato**: botão **"Cliente não fechou"** (e "⋮ > Marcar como não fechado"). **Motivo obrigatório**.
- O caso fica **"Não fechado"**, com tudo o que foi registrado (evoluções, arquivos); não pode ser editado nem cobrar.
- **"Reabrir caso"** volta para "Aguardando contrato" (fica no histórico).
- Diferente de **Cancelado**: "não fechado" = nunca virou cliente desse serviço; "cancelado" = caso aberto que foi encerrado.
  Isso separa nos relatórios "propostas perdidas" de "casos cancelados" e conversa com o futuro CRM.

### CON-35 — Processo sem contrato não bloqueia
Cadastrar um processo num caso sem contrato **é permitido** (ex.: liminar urgente antes da assinatura). O sistema mostra
um aviso no processo e no caso ("Caso sem contrato") até a contratação ser registrada. Detalhe em PRO-04.

## Cadastro curto e página do caso (03/12/2026, inspirado no Astrea)

### CON-36 — Cadastro curto do caso
- **Obrigatórios só três campos:** **Cliente**, **Título** (até 200 caracteres, ex.: "Aposentadoria especial") e **Responsáveis**
  (um ou mais; já vem com o usuário logado, se ele for advogado — CON-40).
- **Opcionais:** Área jurídica (CON-44), Prioridade (CON-41, padrão Normal), Descrição (até 4.000), Outros envolvidos (CON-37), Etiquetas (CON-38) e Observações (até 4.000).
- **Saíram do cadastro do caso:** "Tipo" (Judicial/Extrajudicial/Consultivo/Recorrente) — o tipo agora é de cada **processo** (PRO-08);
  e "Data do contrato" — a data é a do contrato registrado (assinatura ou aceite).
- "Serviço" passou a se chamar **Título**.
- Contrato, honorários e processos **não aparecem no cadastro novo**: vêm depois, cada um na sua aba.

### CON-37 — Outros envolvidos
- Lista de pessoas que **não são o cliente**: parte contrária, testemunha, cônjuge, perito...
- Cada linha tem **nome** e **qualificação** (lista fixa: Parte contrária, Autor, Réu, Requerente, Requerido, Reclamante, Reclamado,
  Advogado da parte contrária, Testemunha, Perito, Cônjuge, Herdeiro, Representante legal, Terceiro interessado, Outro).
- Linha começada precisa dos dois campos; linha totalmente vazia é descartada ao salvar. Até **20** envolvidos.
- O nome é **texto livre** por enquanto. **[validar]** No futuro, puxar de um cadastro de contatos/partes para não repetir.
- O mesmo componente serve o processo (PRO-05); os envolvidos do caso e os do processo são listas separadas.

### CON-38 — Etiquetas
- Palavras curtas para achar e agrupar casos (ex.: "urgente", "INSS", "Audiência jan/2027"). Digita e tecla **Enter** (ou vírgula).
- Até **10** por caso, **30** caracteres cada, sem repetir (maiúsculas/minúsculas não contam). A busca da lista também procura nas etiquetas.
- **[validar]** Cores por etiqueta e lista de etiquetas do escritório para escolher (hoje é texto livre).

### CON-40 — Vários responsáveis
- O caso tem **um ou mais responsáveis** (escolha múltipla, em chips). Pelo menos 1. Ex.: num escritório com 5 advogados, 2 ou 3 podem tocar o mesmo caso.
- Só entram **advogados da equipe** (no banco: usuários com perfil Administrador ou Advogado; estagiário não é responsável).
- Todos têm o mesmo peso: **não há "responsável principal"**. **[validar]** Se a agenda/notificações precisarem de um dono principal, o primeiro da lista vira o principal.
- O processo herda os responsáveis do caso ao ser criado e pode ter os seus (PRO-02).
- Filtro "Responsável" da lista: mostra os casos em que a pessoa é **um dos** responsáveis.
- No banco: tabela de ligação `caso_responsavel (casoId, usuarioId)`.

### CON-41 — Prioridade
- Escolha única (rádio): **Baixa · Normal · Alta · Urgente**. Padrão **Normal**.
- "Alta" (laranja) e "Urgente" (vermelho) aparecem como selo no topo do caso e na coluna Situação da lista; "Baixa" aparece em selo neutro; "Normal" não mostra selo.
- Diferença para **etiquetas** (CON-38): prioridade é **uma só, de uma lista fixa**, e serve para ordenar o que fazer primeiro;
  etiquetas são **livres e várias**, servem para achar e agrupar (ex.: "INSS", "Indicação do Sindicato", "Audiência jan/2027").
- **[validar]** Ordenar a lista por prioridade e se o processo também terá prioridade própria.

### CON-42 — Concluir o caso (sempre liberado)
- Botão **"Concluir caso"** no topo, em **qualquer situação aberta**: Aguardando contrato, Contratado ou Em andamento.
  Não exige contrato, nem processo encerrado, nem financeiro quitado — cada escritório trabalha de um jeito.
- Na confirmação, opcionais: **Como terminou?** (Êxito, Êxito parcial, Acordo, Sem êxito, Serviço entregue, Cliente desistiu, Outro)
  e uma **observação** (até 500).
- O sistema só **avisa**, sem bloquear: caso sem contrato; parcelas em aberto no financeiro (continuam lá para cobrar, **não** são canceladas);
  honorários configurados e não enviados (não serão enviados).
- **Cobrança recorrente (08/12/2026):** o contrato recorrente **continua ativo** depois da conclusão — nada é encerrado
  automaticamente e a recorrência segue gerando as parcelas. A confirmação só avisa: "A cobrança recorrente deste caso continua
  ativa… Para parar, encerre-a em Recorrências." O **término** da recorrência continua **opcional** (sem término = por prazo indeterminado).
- Se houver **processos ativos**, vem marcada a opção "Arquivar também os processos ativos" (pode desmarcar).
- Concluído fica **só para consulta** (CON-13), com uma faixa verde: data, quem concluiu, resultado e observação.
- **"Reabrir caso"** volta para a situação de antes da conclusão. Processos arquivados junto continuam arquivados (reativar um a um, PRO-09).
- Substitui o "Concluir — em breve" da CON-14.

### CON-43 — Contrato assinado aberto na aba Contrato
- Com o contrato assinado anexado, a aba **Contrato** já mostra o documento aberto logo abaixo dos dados (PDF dentro da página, ou a imagem).
- Barra em cima com o nome do arquivo, **Abrir em tela cheia** e **Baixar**. Word não abre na página: aparece o aviso para baixar.
- **Só no protótipo:** os contratos dos dados de exemplo não têm arquivo de verdade; a prévia mostra um PDF fictício gerado na hora,
  marcado "documento de exemplo". Ao anexar um PDF real, aparece o real.

### CON-39 — Abas da página do caso
**Resumo · Contrato · Processos · Evoluções · Arquivos · Honorários e financeiro · Histórico** (ordem desde 04/12/2026)
- **Resumo:** dois atalhos (Contrato: situação do contrato; Processos: quantos e quais) e os dados do caso. É aqui que se edita.
- **Contrato:** só o acordo com o cliente — anexar o assinado, confirmar sem documento, cliente não fechou (CON-09, CON-33, CON-34).
- **Processos:** lista os processos do caso e o botão **"Adicionar processo"** (já ligado ao caso). Mostra o número de processos na aba.
- **Honorários e financeiro** (penúltima): a configuração da cobrança (CON-22 a CON-28) e, **depois do primeiro envio**, um seletor
  **Honorários e cobrança | Contas no financeiro** (o que antes era a aba Financeiro, CON-29). A quantidade de parcelas vencidas aparece na aba.
  Sem contrato registrado dá para configurar, mas não enviar: um aviso leva à aba Contrato.
- **Histórico:** o que antes ficava no fim da aba Dados (CON-15). Inclui "Processo adicionado / arquivado".
- No caso novo, só a aba Resumo fica disponível; as outras liberam ao salvar.

### O que mudou nas regras antigas
- **CON-09:** anexar o assinado continua; o arquivo agora se chama "Contrato assinado - caso 0012.pdf".
- **CON-10/CON-23:** ~~onde se exigia "contrato assinado" para enviar ao financeiro, vale contrato registrado~~ — **desde 08/12/2026 o envio não exige contrato**.
- **CON-13:** "encerrado" inclui **Não fechado**.
- **CON-21:** a origem no financeiro passa a ser tipo **"Caso"** ("Caso 0012 · Maria da Silva · Êxito"). Contas antigas com
  tipo "Contrato" são convertidas ao carregar.
- **Recorrente (CON-08):** o caso manda **só a recorrência** ao financeiro; previsão e lançamento das mensalidades são regra do
  Financeiro (combinado em 03/12/2026). **Ajuste no protótipo ainda pendente.**

## Arquitetura

### CON-21 — Porta única do financeiro
- O contrato **não cria nem altera contas no financeiro diretamente**. Ele só usa a porta `financeiro-api.js`
  (no sistema real, a interface `IFinanceiroService`), com 3 funções:
  - `gerarContasReceber({ origem:{tipo, id, descricao}, clienteId, modalidadeSugerida, parcelas:[{numero, valor, vencimento}] })`
  - `consultarPorOrigem(origem)` → contas com situação, valor recebido e saldo
  - `cancelarAbertasDaOrigem(origem, motivo)` → cancela **só contas em aberto e sem nenhuma baixa** (usada ao cancelar o contrato)
  - `cancelarLancamento`, `adicionarParcela` e as ações por conta (`registrarBaixa`, `estornarBaixa`, `editarConta`,
    `cancelarConta`, `historico`) — ver `financeiro.md`
- Origem de um contrato: tipo **"Contrato"**, id do contrato, **grupo** (contratual, exito, sucumbencia, cliente) e descrição **"Contrato 0012 · Maria da Silva · Êxito"**.
- Modalidade sugerida = **área jurídica** do contrato. *(07/12/2026: no financeiro, a modalidade do título passa a vir da **natureza**
  — Honorários, Honorários de êxito, Honorários de sucumbência, Valor do cliente (repasse); a área fica guardada na conta. Ver FIN-01.)*
- *(07/12/2026)* Cada lançamento enviado vira **uma conta** no financeiro e cada parcela, **um título** dela (FIN-12). O "lote" do caso é o id da conta.
- Situação de cada parcela (calculada pelo financeiro, FIN-13): **Aberto**, **Vencido**, **Parcial**, **Quitado**, **Cancelado**.
- Contas já recebidas por inteiro não aparecem como "não canceladas": elas não estavam em aberto.

---

## Lista de contratos

### CON-01 — Resumo
"8 contrato(s) · 1 aguardando assinatura · 2 aguardando início · 3 em andamento · 1 concluído(s) · 1 cancelado(s)",
sempre do total, mostrando só as situações que têm contrato.

### CON-02 — Pesquisa e filtros
- Pesquisa por **cliente**, **serviço** (ou área) ou **nº** ("12" acha o contrato 0012). Sem acento, enquanto digita.
- Filtros: **Situação**, **Responsável** e **Tipo**. "Limpar" só aparece com filtro ativo. Filtros lembrados ao voltar.
- Ordem: do contrato mais novo para o mais antigo (pelo nº). **[validar]**
- 10 por página.

### CON-18 — Colunas e selos
- Nº | Cliente | Serviço / Área | Responsável | Valor | Situação | Ações (⋮: Ver detalhes, Editar).
- **Valor:** valor fixo; no recorrente sem valor fixo, a mensalidade ("R$ 2.500,00/mês"); embaixo, "+ 30% de êxito" quando houver.
- **Selo de situação:** Aguardando assinatura e Aguardando início (atenção), Em andamento e Concluído (neutro), Cancelado (perigo).
- Contrato com cobrança ainda não lançada ganha também o selo "Aguardando lançamento" (a dica diz o que falta).
- "Editar" não aparece para contrato concluído ou cancelado.

---

## Página do contrato

### CON-03 — Página própria
- Leitura por padrão; "Editar" → "Cancelar"/"Salvar", com confirmação para descartar alterações.
- Topo: "Voltar para contratos", **nº do contrato**, **cliente (link para a página do cliente)**, selo de situação, tipo.
- Abas: **Dados | Honorários e cobrança | Evoluções | Processos ("Em breve") | Arquivos**.
- Contrato novo: Evoluções e Arquivos ficam bloqueadas até salvar.

### CON-04 — Dados do contrato
| Campo | Regra |
|---|---|
| Cliente | obrigatório; seletor com busca (nome, CPF/CNPJ, telefone); **lista ativos e inativos; o inativo aparece com o selo "Inativo", não pode ser escolhido e tem "Abrir cadastro" para reativá-lo** (08/12/2026); abre preenchido quando vem da página do cliente; **não pode ser trocado depois que a cobrança foi lançada** |
| Responsável | obrigatório; **todos os usuários do escritório** (qualquer perfil), com a opção **"Todos"** no topo da lista, que marca/desmarca todos de uma vez (08/12/2026; vale também no processo) |
| Serviço | obrigatório, até 200 caracteres |
| Área jurídica | obrigatória: Previdenciário, Trabalhista, Cível, Família, Tributário, Empresarial, Consumidor, Criminal, Imobiliário |
| Tipo | obrigatório: Judicial, Extrajudicial, Consultivo, Recorrente/mensalista |
| Data do contrato | obrigatória; padrão: hoje |

Mensagens: "Escolha o cliente.", "Escolha o responsável.", "Descreva o serviço contratado.", "Escolha a área jurídica.",
"Escolha o tipo de contrato.", "Informe a data do contrato.".

### CON-30 — Cliente novo na hora
- No campo Cliente, a busca filtra os clientes ativos enquanto digita. Se o nome não estiver na lista, aparece a opção
  **"Cadastrar "Nome" como novo cliente"** (só com o nome — o único campo obrigatório do cliente, CLI).
- Se a pessoa não escolher nada e salvar com um nome digitado (3 letras ou mais), o cliente é **cadastrado automaticamente
  só com o nome** e o contrato fica ligado a ele. Aviso embaixo do campo antes de salvar.
- Proteções contra duplicidade:
  - mesmo nome de um cliente **ativo** → usa o existente (não cria outro);
  - mesmo nome de um cliente **inativo** → bloqueia: "Reative-o na tela de clientes para criar o contrato.";
  - **nome parecido** (2 palavras em comum, CLI) → pergunta "Cadastrar mesmo assim?" ou "Voltar e escolher".
- O cliente só é criado depois que os outros campos do contrato estão válidos. Fica no histórico do contrato
  ("Cliente "X" cadastrado na hora, só com o nome.") e um aviso lembra de completar o cadastro.

### CON-05 — Número
Número sequencial de 4 dígitos (0001, 0002...), dado ao salvar o contrato novo. Nunca muda.

### CON-09 — Contrato assinado
- Botão "Anexar contrato assinado" (PDF, JPG ou PNG, até 10 MB), disponível em modo leitura depois de salvar o contrato.
- Pede confirmação e explica o efeito. Ao anexar:
  - o arquivo vai para a aba Arquivos como "Contrato 0012 assinado.pdf", com o selo "Contrato assinado", e **não pode ser excluído**;
  - pergunta a **data em que foi assinado (opcional)**; fica registrado quem anexou e quando, e a data real pode ser informada ou alterada depois ("informar"/"alterar" ao lado de "Data da assinatura"; no aceite sem documento, "Data do aceite") (08/12/2026);
  - a situação passa de "Aguardando assinatura" para "Aguardando início";
  - se o plano estiver completo, a cobrança é lançada na hora (CON-10).

### CON-31 — Excluir o contrato assinado
- Com o contrato assinado anexado, aparece **"Excluir contrato assinado"** (em leitura; não em contrato concluído ou cancelado).
- Pede **motivo** (5 a 500 caracteres) e explica o efeito. Ao confirmar:
  - o arquivo é apagado (sai da aba Arquivos) e o contrato deixa de constar como assinado;
  - **Aguardando início → Aguardando assinatura**; em andamento continua em andamento;
  - a cobrança já enviada ao financeiro não muda;
  - fica no histórico do contrato e na lista **"Contratos assinados excluídos"**: arquivo, quando e por quem foi anexado,
    quem excluiu, quando e o motivo.
- Depois é possível anexar o arquivo correto normalmente (CON-09).
- Substitui, para o arquivo do contrato assinado, a regra de "não pode ser excluído" da CON-20 (lá ele continua protegido;
  a exclusão é só por este botão).

---

## Honorários e cobrança

> Revisado em 03/12/2026: a cobrança passou a ter **4 lançamentos**, envio **manual** e as parcelas enviadas usam as
> **ações do financeiro** dentro do contrato ("mini financeiro"). Substitui o lançamento automático e a renegociação.

### CON-22 — Quatro lançamentos
A aba mostra à esquerda o **Resumo das etapas** e, à direita, o lançamento escolhido (mesmo formato do calendário
financeiro da conclusão do sistema antigo):

| # | Lançamento | Natureza (selo) | Recebedor padrão | Vai ao financeiro como |
|---|---|---|---|---|
| 1 | Honorário contratual | Honorário contratual | Escritório | receita |
| 2 | Honorário contratual de êxito | Honorário contratual de êxito | Escritório | receita |
| 3 | Honorário sucumbencial | Honorário sucumbencial | Escritório | receita |
| 4 | Valor destinado ao cliente | Valor destinado ao cliente | Cliente | **valor de terceiros** (CON-26) |

- Cada lançamento: **Sim / Não se aplica / A definir** (o contratual não tem "A definir").
- Situação no resumo: **pendente** (âmbar), **configurado** (verde claro), **enviado ao financeiro** (verde, com ✓), **não se aplica** (cinza).
- Padrões ao abrir um contrato: contratual = Sim; êxito = Sim se o contrato tem %; sucumbência e valor do cliente = A definir no tipo Judicial, senão Não se aplica (confirmado em 09/12/2026).
- Rodapé do resumo: **Honorários do escritório** = contratual + êxito + sucumbência (sem o valor do cliente e sem mensalidades).

### CON-27 — Valor total da ação
- **Etapa 0, opcional** (mudou em 08/12/2026; antes era um card em destaque no topo do resumo): **Valor total da ação** (condenação,
  acordo ou proveito econômico), para caso judicial ou extrajudicial. Aparece na lista de etapas com contorno tracejado e "opcional"
  até ser informado. Caso só com honorário contratual pode pular (botão "Pular e ir para o Contratual").
- É a base do **êxito** e da **sucumbência em %**: digitar o **%** calcula o valor (30% de R$ 10.000,00 = R$ 3.000,00) e digitar o
  **valor** calcula o % (R$ 3.000,00 de R$ 10.000,00 = 30%).
- **Valor do cliente sugerido = valor da ação − êxito** (botão "Usar este valor"; se o usuário digitar outro valor, a sugestão deixa de ser aplicada sozinha).
- Ao salvar um novo valor da ação, recalcula êxito, sucumbência em % e valor do cliente **que ainda não foram enviados**;
  os enviados não mudam (aviso antes de salvar). Fica no histórico do contrato.
- **A Etapa 0 tem só o campo do valor e o Salvar** (08/12/2026): como é a primeira coisa preenchida, ainda não há êxito nem valor
  do cliente para conferir. A **distribuição** (valor da ação, (−) êxito, (=) valor do cliente calculado, valor do cliente lançado e
  a conferência "Êxito + valor do cliente = valor total da ação") aparece no **Resumo e envio**, abaixo da tabela de lançamentos,
  quando o valor da ação foi informado. O bloco "Fora do valor da ação" saiu (o Resumo já lista contratual e sucumbência).
- A conferência é **só acompanhamento, nunca erro** (08/12/2026): fechou → verde; falta distribuir → texto neutro ("Ainda há R$ X do
  valor da ação sem destino" ou "Distribua o valor nas etapas Êxito e Valor do cliente, se houver"); passou do valor → âmbar.
  Nunca em vermelho e não impede salvar nem enviar.

### CON-06 — Valores
- **Contratual:** valor fixo (ou mensalidade, no recorrente).
- **Êxito:** percentual (0 a 100%) e valor do êxito, um calculando o outro sobre o valor total da ação (CON-27).
- **Sucumbência:** tipo Percentual (sobre o valor total da ação, % ↔ valor) ou Valor fixo.
- **Valor do cliente:** valor (sugerido pela CON-27).
- Todos: **Quem paga** (Cliente, Parte contrária, Outro) e **Forma de pagamento** (opcional: Pix, Boleto, Transferência,
  Depósito judicial / alvará, Dinheiro, Cartão).

### CON-07 — À vista ou parcelado
- **À vista:** 1 parcela no vencimento informado. **Parcelado:** 1 a 60 parcelas, a partir do 1º vencimento, no mesmo dia dos meses seguintes.
- Tabela: Natureza | Parcela | Vencimento | Valor | Recebedor material — vencimento, valor e recebedor editáveis por parcela.
- A **primeira** parcela automática absorve os centavos que sobram (08/12/2026; mesma convenção do financeiro). A soma tem de conferir com o total: "Todos os lançamentos estão conferindo" ou
  "Diferença de R$ X faltando/sobrando".
- Mudar total, quantidade ou 1º vencimento gera a tabela de novo.

### CON-28 — Parcelas fixas e automáticas
- Ao gerar, todas as parcelas são **automáticas** (total ÷ quantidade; a **primeira** absorve os centavos — R$ 100 em 3 = 33,34 + 33,33 + 33,33).
- Digitar o valor de uma parcela a torna **fixa** (alfinete): ela não é mais reajustada sozinha.
- As parcelas automáticas se reajustam na hora para fechar o total: total − soma das fixas, dividido entre elas.
  Ex.: R$ 3.000,00 em 3x → digito R$ 500,00 na 1ª → 2ª e 3ª ficam R$ 1.250,00 cada.
- Se todas ficarem fixas e não fecharem, mostra a diferença e pede ajuste manual. Clicar no alfinete devolve a parcela ao automático.
- Mudar o total, a quantidade ou o 1º vencimento mantém o valor das parcelas fixas e redistribui o resto.

### CON-08 — Recorrente (mensalista)
Só no lançamento contratual: valor, periodicidade, dia (1 a 31), início e fim (opcional — sem fim = prazo indeterminado).
**(08/12/2026) O caso não calcula nem mostra parcelas da recorrência.** Ele só envia os **dados** (valor, periodicidade, dia, início,
fim) e o **Financeiro decide e gera as cobranças** pelas regras dele (FIN-26 a FIN-39, inclusive a do mês corrente na hora, FIN-39).
Se o período informado não tiver vencimento, o próprio Financeiro recusa o envio com a mensagem dele. Depois do envio, as
cobranças aparecem em "Contas no financeiro". (Substitui a "prévia de 12 cobranças / envia 12 por vez".)

### CON-23 — Enviar para o financeiro (só na etapa "Resumo e envio")
- Nas etapas de cada lançamento só existe **"Salvar"** (não envia nada), para evitar envio por clique errado.
- O envio fica na **5ª etapa, "Resumo e envio"**: tabela com os 4 lançamentos (valor, parcelas, situação e o que falta),
  caixa de seleção nos que estão **prontos** (já vêm marcados), total a enviar e o botão **"Enviar para o financeiro"**.
- Exige: lançamento completo e salvo e caso não concluído/cancelado. **Não exige contrato** registrado (08/12/2026): anexar o contrato ou confirmar a contratação é opcional.
  Alterações não salvas de uma etapa não entram (aviso na tela).
- Confirmação com a prévia das parcelas de cada lançamento e o aviso de que, depois de enviado, os valores ficam travados.
- Origem no financeiro: contrato + lançamento ("Contrato 0013 · Marcos Vinícius Teixeira · Êxito"). Fica no histórico do contrato.

### CON-10 — Selo "Aguardando lançamento"
Aparece (topo e lista) quando há lançamento **configurado e não enviado**, ou quando o contratual está incompleto.
(Desde 08/12/2026 a falta de contrato não aparece aqui: o envio não depende dele.)

### CON-29 — Aba "Financeiro" do contrato
- Aparece na barra de abas (depois de "Honorários e cobrança") **só depois do primeiro envio** ao financeiro e
  **só para perfis com acesso ao Financeiro** (ACE). Some de novo se todos os lançamentos forem cancelados.
- Selo vermelho na aba com o nº de parcelas de honorários vencidas.
- Topo: Honorários recebidos, em aberto e vencidos (só receita do escritório) e, à parte, o Valor do cliente (recebido de total).
- Filtro: Todos / Contratual / Êxito / Sucumbência / Valor do cliente (só os enviados).
- Um bloco por lançamento enviado: natureza, enviado em/por, combinado × no financeiro (selo "Ajustado no financeiro"),
  resumo recebido/aberto/vencido, tabela de parcelas com as ações (CON-25), "Cancelar lançamento" (CON-24),
  "Adicionar parcela" e os lançamentos cancelados anteriormente.
- Na aba Honorários e cobrança, o lançamento enviado aparece só como resumo travado, com o botão "Abrir na aba Financeiro".

### CON-11 / CON-25 — Parcelas enviadas = mini financeiro
- Ficam na aba **Financeiro** (CON-29), com a tabela vinda do financeiro (parcela, vencimento, valor, recebido, saldo, recebedor, situação).
- Cada parcela tem o menu ⋮ do financeiro (o mesmo componente da tela Contas a receber — `financeiro-ui.js`):
  **Registrar recebimento**, **Editar valor ou vencimento**, **Aplicar desconto**, **Detalhes, recebimentos e auditoria** (com **Estornar**)
  e **Cancelar título**. Clicar na linha abre a gaveta de detalhes da parcela.
  As regras são as do financeiro (FIN-18 a FIN-21 em `financeiro.md`); o contrato não tem regra de dinheiro própria.
  *(07/12/2026: com a migração do laboratório, parcela com recebimento pode ser editada (sem ficar abaixo do recebido) e cancelada
  (estornando no mesmo ato, com aceite). A antiga trava FIN-05 foi revogada.)*
- O botão **"Ver em Contas a receber"** abre a tela do financeiro já filtrada pelo caso.
- Toda ação numa parcela entra também no histórico do contrato ("Financeiro · Recebimento de R$ 500,00 na parcela 1/4...").
- **Adicionar parcela:** valor, vencimento, recebedor e motivo; entra no mesmo lançamento.

### CON-24 — Cancelar lançamento (tudo ou nada)
- Cancela **todas** as parcelas do lançamento de uma vez, com motivo, e o lançamento volta a ser **editável com os mesmos valores**.
- Só se **nenhuma parcela tiver recebimento**. Se tiver: "Não é possível cancelar o lançamento: a parcela 1/4 já tem
  recebimento. Estorne no financeiro antes, se foi lançado por engano."
- As parcelas canceladas continuam no financeiro e aparecem em "Lançamentos cancelados anteriormente".

### CON-26 — Valor destinado ao cliente
Vai ao financeiro marcado como **valor de terceiros**: serve para controlar recebimento e repasse, **não entra como
receita do escritório**. **[validar: no sistema antigo esse valor não ia ao financeiro]**

### CON-12 — (substituída)
A renegociação foi substituída por CON-24 (cancelar e enviar de novo) e pelas ações por parcela (CON-25).

---

## Situações, evoluções e histórico

### CON-14 — Fluxo de situações
**Aguardando assinatura** → (anexou o assinado) **Aguardando início** → (botão "Iniciar atendimento", com confirmação)
**Em andamento** → **Concluído** (o botão "Concluir" fica desabilitado com a dica "Em breve").

### CON-16 — Cancelar contrato
- "⋮ > Cancelar contrato" em qualquer situação, menos concluído ou cancelado.
- **Motivo obrigatório.** Explica o que acontece no financeiro antes de confirmar.
- Cancela as contas abertas e sem recebimento pela porta do financeiro; as que têm recebimento continuam lá.
- O contrato cancelado mostra a faixa "Contrato cancelado" com data, autor e motivo.

### CON-13 — Contrato encerrado
Contrato **concluído ou cancelado** não pode ser editado, não lança cobrança e não recebe novas evoluções.

### CON-17 — Evoluções
- Texto livre de **até 4.000 caracteres** (contador "0 / 4.000"), com autor e data/hora, em linha do tempo (mais recente primeiro).
- Gravada na hora, sem precisar de "Editar". **Não pode ser editada nem apagada depois** (confirmado em 08/12/2026).
- O campo para registrar **some quando o contrato é concluído** (e também quando é cancelado **[validar]**); a linha do tempo continua visível.

### CON-15 — Histórico do contrato
Tudo fica registrado no fim da aba Dados (quem, quando, o que mudou), do mais recente para o mais antigo:
criação, campos alterados ("Dados alterados: Responsável, Serviço."), anexo do assinado, lançamentos no financeiro,
início do atendimento, renegociação (com o que foi e o que não foi cancelado) e cancelamento.

---

## Arquivos e integração

### CON-20 — Arquivos do contrato
Mesmo componente da aba Arquivos do cliente (pastas, envio, visualizar, renomear, mover, baixar, excluir — CLI-20 e CLI-23).
O arquivo do contrato assinado não pode ser excluído (nem a pasta que o contém).

### CON-19 — Aba Contratos na página do cliente
- Lista os contratos do cliente (nº, serviço/área, responsável, valor, situação); clicar abre o contrato.
- Botão "Novo contrato" abre o contrato novo **já com o cliente preenchido**; Cancelar volta para o cliente.
- Cliente inativo: botão desabilitado com a dica "Reative o cliente para criar um contrato.".
- Perfil sem acesso a Contratos (Estagiário, ACE-04): "Seu perfil não tem acesso aos contratos.".

---

## Pendências para validar
- [ ] O resumo do pedido citava só 3 situações; mostrei todas as que têm contrato.
- [x] Data da assinatura: campo opcional com a data real (08/12/2026).
- [x] Recorrente: o caso só manda os dados e o Financeiro gera as cobranças (CON-08, 08/12/2026).
- [x] Envio ao financeiro **não** exige contrato (08/12/2026).
- [x] Valor do cliente vai ao financeiro como valor de terceiros e é acompanhado em Financeiro › Valores de clientes (FIN-43, 09/12/2026).
- [ ] Os itens marcados com **[validar]** acima.

### CON-44 — Cadastro de nova área jurídica no caso
*(08/12/2026)* O campo Área jurídica do caso traz, no fim da lista, a opção **Cadastrar nova área…**. Ao escolhê-la aparece um
campo de texto para o nome da área. Ao salvar o caso:
- nome vazio → erro no campo: "Informe o nome da nova área jurídica.";
- nome igual a uma área que já existe (ignorando maiúsculas e acentos) → usa a área existente, sem duplicar;
- nome novo → entra na **lista compartilhada de áreas jurídicas** (a mesma do financeiro, FIN-41) e passa a aparecer
  em todos os casos e nos lançamentos de contas a receber, contas a pagar e recorrências. O caminho inverso também vale:
  área cadastrada no financeiro aparece no caso.

### CON-45 — Despesas do caso
*(08/12/2026, simplificada no mesmo dia)* Em **Honorários e financeiro**, o seletor tem **Despesas do caso** (sempre disponível, mesmo
antes de lançar honorários). Serve para os gastos que o escritório paga durante o caso — custas, cópias, cartório, deslocamento.
- **Adicionar despesa** pede só: **o que foi pago**, **valor** e **data do gasto** (até hoje).
- Toda despesa é considerada **paga pelo escritório** e entra na hora em **Contas a pagar** como paga (FIN-42).
- A lista mostra data, o que foi pago, quem lançou e valor, com o total. Cards: total de despesas do caso e total do mês.
- **Excluir** pede motivo, cancela a conta a pagar (estornando o pagamento) e fica no histórico do caso.
- **Reembolso:** não há regra automática. Quando for cobrar do cliente, o escritório lança direto em Contas a receber.
  *(Pode voltar no futuro: somar as despesas e gerar a cobrança.)*
- Caso encerrado ou em edição: só consulta.
