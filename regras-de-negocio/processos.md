# PRO — Processos

> **Situação:** RASCUNHO. Criado em 03/12/2026 junto com o protótipo (`paginas/processo.html` e a visão **Processos** em
> `paginas/contratos.html`). Campos inspirados no cadastro de processo do Astrea, com menos obrigatórios.
> Itens marcados com **[validar]** foram decididos durante o protótipo e precisam de confirmação.
> Ver também `casos.md` (CON-32: o que é caso, contrato e processo).

---

### PRO-01 — O processo sempre pertence a um caso
- **1 caso → vários processos; 1 processo → 1 caso.** Ex.: o caso "Aposentadoria do José" tem o pedido no INSS e, se negar,
  a ação na Justiça Federal.
- Só **caso aberto** recebe processo novo (não cancelado, concluído ou não fechado).
- Caminhos para cadastrar: **aba Processos do caso > "Adicionar processo"** (já vem ligado ao caso), **lista > Processos > "Novo processo"**
  (escolhe o caso), ou **⋮ de um caso na lista > "Adicionar processo"**.
- Trocar o caso de um processo já salvo: **não** pelo protótipo. **[validar]**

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
- Mais de um cliente no mesmo processo (litisconsórcio): **não coberto** ainda. **[validar]**

### PRO-04 — O contrato vem do caso (sem cópia)
- O processo **mostra o contrato do caso**: "Contrato assinado" com botão **Ver contrato** (abre o PDF), ou "Aceite por WhatsApp
  (sem documento)" com **Ver no caso**. É o mesmo contrato para todos os processos do caso: **não se anexa de novo**.
- Se o contrato for trocado no caso, todos os processos passam a mostrar o novo.
- Caso **sem contrato**: o processo **pode ser cadastrado normalmente** (CON-35). Aparece um aviso amarelo com o botão
  **"Registrar contrato no caso"**, o selo **"Caso sem contrato"** no topo do processo e na lista de processos.

### PRO-05 — Outros envolvidos e etiquetas
Iguais aos do caso (CON-37, CON-38), em listas próprias do processo. O cliente não entra aqui (vem do caso).

### PRO-06 — Número do processo
- **Judicial:** padrão CNJ, **20 dígitos**, mostrado como `0000000-00.0000.0.00.0000` (a máscara entra enquanto digita).
  Se preenchido, precisa ter os 20 dígitos. Gravado **só com dígitos**.
- **Extrajudicial:** "Nº do protocolo", texto livre (até 60).
- Número repetido em outro processo: **não verificado** ainda. **[validar]** (sugestão: avisar, sem bloquear).

### PRO-07 — Criar o caso junto
- Em **"Novo processo"**, a lista de casos tem a opção **"Criar um caso novo junto com este processo"** — para quando o cliente
  chegou já com o processo.
- Pede só o **cliente** (ativo). O caso nasce com o **mesmo título e responsável** do processo, em "Aguardando contrato".
- No sistema real é **uma chamada só** (`POST /api/processos` com `novoCaso`), para não sobrar caso sem processo se der erro.
- Cliente que ainda não existe: cadastrar antes em Clientes (aqui não cria cliente na hora, diferente do caso — CON-30). **[validar]**

### PRO-08 — Tipo: judicial ou extrajudicial
| Campo | Judicial | Extrajudicial |
|---|---|---|
| Ação / Procedimento | "Ação" (ex.: Procedimento comum) | "Procedimento" (ex.: Requerimento administrativo) |
| Data | Distribuído em | Protocolado em |
| Instância | 1º grau, 2º grau, Tribunais superiores | — |
| Número | CNJ (PRO-06) | Nº do protocolo |
| Juízo | Nº, Vara, Foro | — |
| Órgão ou local | — | ex.: INSS · Agência Campinas Centro; 2º Tabelionato de Notas |
| Link no tribunal | sim | — |
| Valor da causa | sim | sim |
| Valor da condenação | sim | — |
Ao trocar o tipo, os campos que não se aplicam **vão vazios** ao salvar.

### PRO-09 — Situação: Ativo ou Arquivado
- Todo processo nasce **Ativo**. **"⋮ > Arquivar processo"** (motivo opcional) — sai dos ativos e não pode ser editado; nada é apagado.
- **"Reativar processo"** volta para Ativo. As duas ações ficam no histórico do processo e no do caso.
- **[validar]** Outras situações (Suspenso, Em recurso, Encerrado com êxito/sem êxito) e se arquivar todos os processos deve sugerir concluir o caso.

### PRO-10 — Lista de processos
- Em **Casos e Processos > Processos**: Processo (título, tipo, ação), Número/Órgão, Cliente/Caso, Situação (+ "Caso sem contrato").
- Filtros: pesquisa, Situação, Responsável, **Tipo**. A pesquisa olha título, ação, órgão, vara, foro, cliente, etiquetas, nº do caso
  e o **número do processo com ou sem máscara** (a partir de 4 dígitos).
- Mais recentes primeiro; 10 por página. Cada visão (Casos / Processos) guarda os próprios filtros.

## Fora do protótipo, por enquanto
- Andamentos/publicações do tribunal (consulta automática pelo número). **[validar]**
- Arquivos próprios do processo (hoje ficam nos arquivos do caso).
- Tarefas e prazos (módulo Tarefas, ligado ao caso e, opcionalmente, ao processo).
