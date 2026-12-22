# CRM / Leads — regras de negócio (CRM-xx)

> **Situação:** RASCUNHO, 17/12/2026. Escrito a partir de `crm-leads.md` e `analise-conversao-lead-documentos.md` (projeto Blazor)
> e do protótipo `paginas/crm-leads.html` + `paginas/crm-resultados.html` (lógica em `assets/js/crm.js`).
> Todos os pontos que estavam para validar foram decididos em 22/12/2026. As regras que diferem do CRM atual do Blazor estão no doc "Regras de negócio do CRM".
> No Blazor: `Features/Crm` — `Pages/Leads.razor`, `Components/LeadKanban.razor`, `Dialogs/LeadWorkflowDialog.razor`,
> `Dialogs/LeadConvertDialog.razor`, `Dialogs/LeadDocumentViewer.razor`. `Services/LeadsController.cs` é a única camada do front que conhece as rotas.

## Glossário
| Termo | O que é |
|---|---|
| **Lead** | Pessoa ou empresa que procurou o escritório e ainda não é cliente (ou um cliente que volta com um assunto novo). |
| **Funil / Pipeline** | Qualificação → Contato → Fechamento → Assinatura → convertido em cliente. |
| **Follow-up** | Pendência de contato criada quando o lead fica parado. Enquanto existe, o lead sai do Kanban. |
| **Conversão** | Ato manual que transforma o lead em cliente (novo ou já cadastrado), abre o caso e copia os documentos. |

### CRM-01 — Tela do CRM
- Menu **CRM** (permissão `crm`, ACE-04). Três visões: **Pipeline**, **Follow-ups** (com contador) e **Lixeira** (com contador).
- Botões no topo: **Resultados** (CRM-11) e **Novo lead** (CRM-03).

### CRM-02 — Pipeline (Kanban)
- **Quatro colunas ativas:** Qualificação, Contato, Fechamento e Assinatura. O cabeçalho de cada coluna mostra só o nome da etapa e a quantidade de leads.
- **Altura fixa (21/12/2026):** as quatro colunas têm a mesma altura, igual ao espaço que sobra na tela abaixo dos filtros (mínimo 320 px; recalcula ao redimensionar).
  Se os cartões passarem disso, a **rolagem é dentro da coluna**; a página não rola.
- **Cartão:** nome, serviço · área, etiqueta **"Cliente"** (CRM-04), valor (+ % de êxito), nº de documentos, situação do contrato
  (na Assinatura), horas até virar follow-up (CRM-05), tempo na etapa e iniciais do responsável.
- **Filtros:** pesquisa (nome, serviço, telefone, e-mail, documento), responsável, área.
- **"Mostrar perdidos e convertidos":** acrescenta duas colunas de histórico, só para consulta.
- **Mudar de etapa:** pelo diálogo do lead (Avançar / Voltar) ou **arrastando o cartão** entre colunas (22/12/2026). Toda mudança fica no histórico.
  - Arrastar muda a etapa, **a menos que falte algo obrigatório para passar**: avançar além do Fechamento exige valor e vencimento em todas as parcelas.
    Faltando, a mudança é recusada com a mensagem e o diálogo do lead abre para completar.
  - Soma das parcelas diferente do valor do contrato: pergunta ("Seguir assim mesmo" ou "Revisar parcelas"), sem bloquear (CRM-08).
- **Arrastar para a lixeira:** enquanto um cartão é arrastado, aparece a faixa **"Solte aqui para mandar para a lixeira"** (a aba Lixeira também aceita).
  Soltando, abre o modal **"Mandar para a lixeira"**, que pergunta se é **Perdido** (com motivo) ou **Descarte** (CRM-10).

### CRM-03 — Novo lead (21/12/2026)
- Um campo só para a pessoa: **"Cliente ou novo cliente"**, igual ao cliente do processo (PRO-07). Ao digitar, a lista mostra:
  - os clientes **ativos** que combinam com o nome (ou CPF/CNPJ), com o documento ao lado; escolher = novo atendimento desse cliente (CRM-04);
  - os **inativos** com o selo vermelho "Inativo" (não podem ser escolhidos: reativar em Clientes);
  - **"Novo cliente: 'Nome'"**, quando o nome não existe. Mesmo sem clicar, um nome com 3+ letras segue como novo.
- **Tipo de pessoa (obrigatório, só para nome novo):** ao confirmar um nome novo (Enter, clique em "Novo cliente" ou saindo do campo), aparece o campo
  **Tipo de pessoa** com **Pessoa física (CPF)** já marcado; pode trocar para **Pessoa jurídica (CNPJ)**. Com cliente escolhido, o tipo vem do cadastro e o campo não aparece.
- **Enter** no campo: nome igual a um cliente ativo → escolhe esse cliente; senão → segue como novo lead.
- Não há campo de CPF/CNPJ. O lead novo guarda **o nome e o tipo de pessoa**; o cliente é cadastrado **na conversão** só com esses dois dados (CRM-09).
- Nome igual ao de um cliente ativo → o lead é ligado a esse cliente (aviso na tela). Igual ao de um inativo → recusado, com o pedido de reativar o cadastro.
- Obrigatórios: **nome** (3+ letras ou cliente escolhido), **tipo de pessoa** (quando é nome novo) e **área jurídica**. Opcionais: celular, telefone, e-mail, serviço, origem, responsável, resumo.
- Origens: Indicação, Instagram, Google, Site, WhatsApp, Cliente antigo, Outro.
- Entra sempre em **Qualificação** e abre o diálogo do lead em seguida.

### CRM-04 — Cliente já cadastrado (novo atendimento)
- Escolhido na lista do campo "Cliente ou novo cliente" (CRM-03), ou em "É este cliente" das sugestões (CRM-12).
- Um cliente pode passar pelo funil quantas vezes precisar, **com vários leads ao mesmo tempo** (sem bloqueio por CPF/CNPJ).
- O nome vem do cadastro e fica **travado**; o CPF/CNPJ aparece ao lado do nome, só para conferência.
- Celular, telefone e e-mail vêm preenchidos e podem ser alterados **só no lead** (o cadastro não muda). Origem sugerida: "Cliente antigo". O cartão do Kanban mostra a etiqueta "Cliente".
- API: `clientId` opcional em `POST/PUT /api/tenants/{tenantId}/leads`; cliente de outro escritório é recusado.

### CRM-05 — Follow-ups automáticos
- **Só Qualificação e Contato** geram follow-up, depois de **24 h sem andamento** (salvar, anexar ou mudar de etapa conta como andamento).
  Fechamento e Assinatura **não** criam nem reativam pendências.
- Situações: **Pendente** (`Active`), **Agendado** (`Scheduled`) e **Limite atingido** (`LimitReached`).
- Ações na fila: **Sem resposta** (conta uma tentativa; na **3ª** vira "Limite atingido"), **Reagendar** (data e hora; ao chegar a hora volta a Pendente)
  e **Devolver ao Kanban** (encerra a pendência e preserva etapa, observações e histórico).
- **Registros antigos** de Fechamento/Assinatura continuam na fila até serem devolvidos: reagendar fica indisponível; devolver funciona.
- No sistema real, quem cria as pendências é o ciclo automático (`LeadLifecycleWorker`, a cada hora).

### CRM-06 — Fila, contador e exclusividade
- Contador da aba Follow-ups = **leads distintos** com pendência Pendente, Agendado ou Limite atingido, no escritório e no escopo **Meus / Todos** (`own/all`). Sem pendências, fica oculto.
- O resumo agregado dá a contagem inicial; carregar a fila sincroniza o contador depois de criar ou agir.
- **Exclusividade:** lead com pendência **não aparece no Kanban** ao mesmo tempo (o diálogo do lead avisa e oferece "Devolver ao Kanban").

### CRM-07 — Documentos do lead
| Tipo técnico | Rótulo | Etapa que anexa | Quantidade |
|---|---|---|---|
| `IdentityDocument` | RG | Contato | 1 (substitui) |
| `AddressProof` | Comprovante de endereço | Contato | 1 (substitui) |
| `Other` | Outros documentos | Contato | vários |
| `SignedContract` | Contrato assinado | Assinatura (rota própria `/signed-contract`) | 1 (substitui) — **opcional** |
- **Todos os documentos são opcionais**, inclusive o contrato assinado (21/12/2026). Limite de **10 MB** por arquivo.
- Arquivo vai em base64 **só no transporte**; a API grava os metadados e o conteúdo no `ITenantFileStore`/S3. O front nunca grava bytes no banco.
- Prévia: o front chama o endpoint de preview e mostra o que a API devolver (`LeadDocumentViewer`).
- Depois de convertido, o lead **não aceita** novos arquivos; os que já tem continuam visíveis no lead (aba Documentos e aba Conversão).

### CRM-08 — Fechamento (sem campos obrigatórios)
- Campos: valor do contrato, % de êxito, quantidade de parcelas e 1º vencimento. **Sem botão de gerar (21/12/2026):** ao mudar a quantidade, o 1º vencimento ou o valor,
  as parcelas são recalculadas na hora (mensais; a 1ª absorve os centavos). Depois dá para ajustar o valor e o vencimento de cada uma, tirar ou adicionar parcelas.
- Valor do contrato e êxito são opcionais. Recusado: valor negativo e êxito fora de 0–100.
- **Cada parcela lançada precisa de valor (maior que zero) e de vencimento (21/12/2026):** sem isso, a parcela fica em vermelho com a mensagem e
  **não salva nem avança**. Vencimentos fora de sequência também são recusados.
- **Soma das parcelas diferente do valor do contrato:** ao Salvar, Avançar ou Converter aparece o aviso "Parcelas diferentes do valor do contrato"
  com a diferença; **não bloqueia** ("Confirmar assim mesmo" ou "Revisar parcelas"). Confirmando, o fechamento fica incompleto e a conversão não gera contas a receber.
- **Completo** = valor > 0, parcelas somando o total e todas com vencimento. A tela mostra "Completo" ou o que falta.

### CRM-09 — Conversão em cliente
- **Manual:** o botão **"Converter Lead em Cliente"** aparece na etapa **Assinatura**. O **contrato assinado é opcional** (21/12/2026); enviar o contrato não converte sozinho.
- **Cliente** (nesta ordem):
  1. lead já ligado a um cliente (CRM-04) → vincula, **sem alterar o cadastro**;
  2. clientes parecidos (CRM-12) → **escolha obrigatória**: vincular a um deles ou **"É outra pessoa: criar novo cliente"**; a escolha vai para o histórico;
  3. nenhum → novo cliente, só com o nome e o tipo de pessoa.
- **Novo cliente é cadastrado só com o nome e o tipo de pessoa (21/12/2026)** escolhidos no lead. Endereço, CPF/CNPJ e contatos podem ser completados depois em Clientes.
- **Caso:** abre um **caso** para o cliente. Com contrato assinado → situação **"Contratado"**, com o contrato registrado. Sem contrato → **"Aguardando contrato"**, e o contrato é registrado depois no caso (CON-33). **Êxito (22/12/2026):** se o fechamento tem % de êxito, o caso guarda esse percentual e o **Financeiro do caso mostra um card laranja** "Êxito combinado no fechamento · 30%". É **só informativo**: não gera conta nem entra em totais; a conta de êxito é lançada quando houver resultado.
- **Contas a receber:** só com **fechamento completo** (CRM-08). Incompleto → caso criado **sem contas**, o histórico do lead registra e o escritório lança no Financeiro.
- **Documentos (22/12/2026):** é **o mesmo que entrar no cliente, criar uma pasta nova em Arquivos, dar nome a ela e enviar os arquivos para dentro** — só que feito
  pela conversão, com os arquivos vindos do lead. A pasta se chama **"Lead · Serviço · dd-mm-aaaa"** e fica na raiz dos Arquivos do cliente (data do fechamento ou,
  sem fechamento, da conversão; horário de Brasília; nome repetido ganha número). Os arquivos são arquivos comuns do cliente, sem campo especial de origem.
  O lead convertido continua mostrando, na aba Conversão, para qual pasta foi cada documento.
- O lead fica **Convertido** (`converted_at`), com cliente, caso e nº de contas geradas, e **nunca vai para a lixeira**.

### CRM-10 — Perdido, descartado e lixeira
- **Marcar como perdido:** motivo obrigatório (Achou o valor alto, Fechou com outro escritório, Desistiu da ação, Sem retorno do lead, Não tem o direito, Outro) + observação.
- **Descartar:** para duplicado, teste ou contato sem relação com o escritório (motivo opcional).
- **Como mandar para a lixeira (22/12/2026):** arrastando o cartão para a faixa da lixeira (ou para a aba Lixeira) → modal **"Mandar para a lixeira"** com a escolha
  **Perdido** ou **Descarte**; ou pelo menu **⋮** do diálogo do lead, com as opções "Marcar como perdido" e "Descartar".
- Perdidos e descartados ficam **40 dias na lixeira** (a partir do descarte/perda) e podem ser **restaurados** (voltam à mesma etapa, com tudo).
- Depois de 40 dias, o ciclo automático exclui de vez: lead, histórico, follow-ups, fechamento e parcelas, e os arquivos não vinculados a outro lugar.
- A lixeira mostra a data de exclusão de cada lead e destaca os que faltam 7 dias ou menos.

### CRM-11 — Resultados do CRM
- No Dashboard, card **"Resultados do CRM"** só com a permissão `overview.dashboard.view_crm_results`; **Ver detalhes** abre `/dashboard/crm-results`.
- Filtros: **competência**, **usuário** e **etapa**. Indicadores: novos leads, convertidos, taxa de conversão (convertidos ÷ (convertidos + perdidos)), valor fechado,
  follow-ups pendentes, funil por etapa, origem dos novos leads, por usuário e motivos de perda.
- Todos os cálculos vêm do **DTO agregado da API** — sem mocks nem agregação no navegador (no protótipo são calculados a partir dos exemplos).

### CRM-12 — Possíveis clientes já cadastrados (evitar duplicidade)
- Critérios: mesmo CPF/CNPJ, mesmo celular/telefone (só dígitos), mesmo e-mail ou **nome parecido** (ignora acentos, maiúsculas e "de/da/do/dos/das/e";
  exige o 1º nome igual + outra palavra, **ou** todas as palavras do nome mais curto no mais longo; só o 1º nome não basta). Até **5** sugestões, das mais fortes para as mais fracas.
- **Novo lead:** além da lista do próprio campo (nomes que contêm o texto digitado), aparece "Encontramos possíveis clientes já cadastrados" para os parecidos por
  nome, telefone ou e-mail que não estão na lista; **"É este cliente"** transforma em atendimento desse cliente; **"Nenhum destes"** esconde.
- **Privacidade:** dados das sugestões mascarados (`***.456.***-01`, `(11) ****-7777`, `th***@dominio.com`).
- API: `GET /api/tenants/{tenantId}/leads/client-matches?name=&document=&phone=&email=`; a prévia da conversão traz `possibleMatches`; `existingClientId` vincula.
- Fora do escopo: juntar clientes que já estão duplicados.

### CRM-13 — Permissões
- As permissões vêm do `TenantPageBase` e vão aos diálogos por etapa: a tela **esconde ou desabilita** a ação, mas quem decide é o **backend**.
- No protótipo, o menu usa a permissão `crm` (ACE-04). Permissões finas por ação ficam para a fase de permissões por função.

## Fora do protótipo, por enquanto
- Card "Resultados do CRM" no Dashboard (o Dashboard ainda não existe no protótipo; a página de resultados abre pelo botão do CRM).
- Envio real de arquivos ao S3 e prévia real pelo endpoint.
- Permissões finas por etapa (CRM-13).
- **Caso × contrato de honorários:** no Blazor a conversão cria um `LegalServiceContract`; aqui cria um Caso. Fica para decidir na migração (MIG-01, `pendencias-migracao.md`).
