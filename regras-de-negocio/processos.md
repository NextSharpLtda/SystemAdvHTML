# PRO — Processos

> **Situação:** RASCUNHO. Criado em 03/12/2026 junto com o protótipo (`paginas/processo.html` e a visão **Processos** em
> `paginas/contratos.html`). Campos inspirados no cadastro de processo do Astrea, com menos obrigatórios.
> Itens marcados com **[validar]** foram decididos durante o protótipo e precisam de confirmação.
> Ver também `casos.md` (CON-32: o que é caso, contrato e processo).

---

### PRO-01 — O processo sempre pertence a um caso
- **1 caso → vários processos; 1 processo → 1 caso.** Ex.: o caso "Aposentadoria do José" tem a ação na Justiça Federal
  e, depois, o recurso ou o cumprimento de sentença.
- Só **caso aberto** recebe processo novo (não cancelado, concluído ou não fechado).
- Caminhos para cadastrar: **aba Processos do caso > "Adicionar processo"** (já vem ligado ao caso), **lista > Processos > "Novo processo"**
  (escolhe o caso), ou **⋮ de um caso na lista > "Adicionar processo"**.
- Trocar o caso de um processo já salvo: **não é permitido**, para não haver divergência entre caso e processo (confirmado em 09/12/2026).

### PRO-11 — Caso travado quando o processo nasce dentro do caso
- **"Adicionar processo"** dentro de um caso abre o cadastro com **esse caso já escolhido e travado** (cadeado, sem "Trocar").
- Para cadastrar em outro caso: abrir o processo **pelo caso certo** ou usar **Casos e Processos > Novo processo** (aí o caso é escolhido e pode ser trocado antes de salvar).
- Depois de salvo, o caso do processo não muda (PRO-01).

### PRO-02 — Obrigatórios
Só **Caso**, **Título** e **Responsáveis** (um ou mais — CON-40; padrão: os responsáveis do caso, dá para tirar ou incluir alguém só no processo). Todo o resto é opcional — o número, por exemplo,
só existe depois da distribuição.

### PRO-03 — O cliente vem do caso
- O processo **não tem campo de cliente**: mostra o cliente do caso.
- Campo opcional **"O cliente, neste processo, é"**: Autor, Réu, Requerente, Requerido, Reclamante, Reclamado, Exequente, Executado, Interessado.
- Mais de um cliente no mesmo processo (litisconsórcio): **fica para implementação futura** (decidido em 08/12/2026).

### PRO-04 — O contrato vem do caso (sem cópia)
- O processo **mostra o contrato do caso**: "Contrato assinado" com botão **Ver contrato** (abre o PDF), ou "Aceite por WhatsApp
  (sem documento)" com **Ver no caso**. É o mesmo contrato para todos os processos do caso: **não se anexa de novo**.
- Se o contrato for trocado no caso, todos os processos passam a mostrar o novo.
- Caso **sem contrato**: o processo **pode ser cadastrado normalmente** (CON-35). Aparece um aviso amarelo com o botão
  **"Registrar contrato no caso"**, o selo **"Caso sem contrato"** no topo do processo e na lista de processos.

### PRO-05 — Outros envolvidos e etiquetas
Iguais aos do caso (CON-37, CON-38), em listas próprias do processo. O cliente não entra aqui (vem do caso).

### PRO-06 — Número do processo
- Padrão CNJ, **20 dígitos**, mostrado como `0000000-00.0000.0.00.0000` (a máscara entra enquanto digita).
  Se preenchido, precisa ter os 20 dígitos. Gravado **só com dígitos**.
- **Número repetido (08/12/2026):** se o número CNJ já estiver em outro processo, aparece logo abaixo do campo um aviso âmbar com o(s) processo(s) e o caso/cliente de cada um. **Só avisa**: dá para salvar assim mesmo.

### PRO-07 — Criar o caso junto
- Em **"Novo processo"**, a lista de casos tem a opção **"Criar um caso novo junto com este processo"** — para quando o cliente
  chegou já com o processo.
- Pede só o **cliente**. O caso nasce com o **mesmo título e responsável** do processo, em "Aguardando contrato".
- No sistema real é **uma chamada só** (`POST /api/processos` com `novoCaso`), para não sobrar caso sem processo se der erro.
- **Cliente novo na hora (09/12/2026, igual ao caso — CON-30):** ao digitar, a lista mostra os clientes **ativos** para escolher, os
  **inativos** com o selo vermelho "Inativo" e "Abrir cadastro" (não podem ser escolhidos) e, se o nome não existir, **"Cadastrar
  'Nome' como novo cliente"**. Mesmo sem clicar, um nome digitado com 3+ letras vira cliente novo ao salvar. Ao salvar, o cliente é
  cadastrado só com o nome (CLI-13), o caso é aberto e o processo é cadastrado nele. Nome igual a um cliente ativo → usa esse cliente; igual a um
  inativo → pede para reativá-lo; nome parecido → pergunta antes de cadastrar, para não duplicar.

### PRO-08 — Só processos judiciais (14/12/2026)
- O sistema cadastra **apenas processos judiciais**. Não existe processo extrajudicial/administrativo (INSS, cartório, Procon...)
  nem os campos "Órgão ou local" e "Nº do protocolo". Também não há campo **Tipo** nem filtro por tipo.
- Campos do processo: Ação, Distribuído em, Instância (1º grau, 2º grau, Tribunais superiores), Número CNJ (PRO-06),
  Juízo (nº, Vara, Foro), Link no tribunal, Objeto, Valor da causa e Valor da condenação.
- Trabalho extrajudicial (notificação, requerimento no INSS, escritura em cartório) é acompanhado **no próprio caso**
  (evoluções, arquivos e financeiro), sem cadastrar processo.
- **Só no protótipo:** dados antigos salvos no navegador com processo extrajudicial viram judicial sem número; o órgão e o protocolo
  vão para as **observações** do processo ("Órgão: … · Protocolo: …"), para não perder a informação.

### PRO-09 — Situação: Ativo, Suspenso, Em recurso ou Arquivado
- Todo processo nasce **Ativo**. **"Mudar situação > Arquivar processo"** (motivo opcional) — sai dos ativos e não pode ser editado; nada é apagado.
- Arquivado: o botão vira **"Reativar processo"**, que volta para Ativo. As duas ações ficam no histórico do processo e no do caso.
- **(09/12/2026) Suspenso** (selo âmbar): processo parado por um tempo (ordem do juiz, acordo em negociação, espera de outro processo).
  **Em recurso** (selo azul): houve decisão e uma das partes recorreu; o processo está no tribunal. No judicial, pergunta a
  **instância do recurso** (2º grau ou Tribunais superiores) e atualiza o campo Instância.
- Pelo botão **"Mudar situação"** no topo do processo (ao lado de Editar; antes ficava escondido no "⋮"): de Ativo → Suspender / Marcar como em recurso / Arquivar; de Suspenso → **Retomar andamento**; de Em recurso →
  **Recurso julgado: voltar a Ativo**. Todas pedem motivo opcional e ficam no histórico do processo e do caso.
- Suspenso e Em recurso continuam **em andamento**: podem ser editados, contam como "em andamento" na lista e são arquivados junto
  quando o caso é concluído (CON-42). O resultado final (êxito, acordo...) continua sendo registrado na **conclusão do caso**.

### PRO-10 — Lista de processos
- Em **Casos e Processos > Processos**: Processo (título, ação), Número/Juízo, Cliente/Caso, Situação (+ "Caso sem contrato").
- Filtros: pesquisa, Situação, Responsável. A pesquisa olha título, ação, vara, foro, cliente, etiquetas, nº do caso
  e o **número do processo com ou sem máscara** (a partir de 4 dígitos).
- Mais recentes primeiro; 10 por página. Cada visão (Casos / Processos) guarda os próprios filtros.

## Fora do protótipo, por enquanto
- Andamentos/publicações do tribunal (consulta automática pelo número). **[validar]**
- Arquivos próprios do processo (hoje ficam nos arquivos do caso).
- Tarefas e prazos (módulo Tarefas, ligado ao caso e, opcionalmente, ao processo).

### PRO-13 — Financeiro do processo (11/12/2026)
- Aba **Financeiro** na página do processo (para quem tem acesso ao financeiro). Um caso pode ter **vários processos**, e cada conta
  pertence **no máximo a um** processo.
- Mostra só as contas **ligadas a este processo**, no mesmo painel do caso: cards (Recebido, Em aberto, Vencido, Valor do
  cliente) e um painel expansível por conta, com Detalhes, Adicionar parcela e Cancelar conta.
- **Nova conta a receber:** abre o mesmo formulário do caso, com o **caso e o processo fixos**. Ex.: êxito ou sucumbência daquele
  processo.
- No **caso**, cada conta ligada a um processo mostra a etiqueta do processo. Na gaveta da conta, a origem mostra
  "Processo 0001234-55.2026...".
- As contas continuam sendo do caso: aparecem no caso, no processo e em Contas a receber, sem duplicar.
