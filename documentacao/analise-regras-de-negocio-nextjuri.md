# NextJuri — Análise do projeto e das regras de negócio

> **Data:** 09/12/2026 · **Base:** protótipo HTML (`NextJuri_HTML`), branch `financeiro-e-consulta-receita` (último push: `50a58e5`)
> e as regras escritas em `regras-de-negocio/` (GER, ACE, CLI, CON, PRO, FIN).
> **Objetivo:** conferir o que está definido, com exemplos, e listar o que falta discutir, melhorar, fechar e fazer.

---

## Sumário

1. [Visão geral do projeto](#1-visão-geral-do-projeto)
2. [Conceitos centrais](#2-conceitos-centrais)
3. [Regras por módulo, com exemplos](#3-regras-por-módulo-com-exemplos)
   - 3.1 Geral e interface (GER) · 3.2 Acesso e perfis (ACE) · 3.3 Clientes (CLI) · 3.4 Casos (CON) · 3.5 Processos (PRO) · 3.6 Financeiro (FIN)
4. [Um caso do começo ao fim (exemplo integrado)](#4-um-caso-do-começo-ao-fim-exemplo-integrado)
5. [Decisões tomadas em 08 e 09/12/2026](#5-decisões-tomadas-em-08-e-09122026)
6. [Pontos a discutir](#6-pontos-a-discutir)
7. [Pontos de melhoria](#7-pontos-de-melhoria)
8. [Pontos a fechar ou fazer](#8-pontos-a-fechar-ou-fazer)
9. [Próximos passos](#9-próximos-passos)
10. [Avaliação geral](#10-avaliação-geral)

---

## 1. Visão geral do projeto

**O que é:** protótipo navegável de um sistema de gestão para escritórios de advocacia (SaaS da NextSharp), feito em HTML, CSS e
JavaScript puros, com os dados guardados no navegador (`localStorage`). Serve para validar regras e telas antes do sistema real
(previsto em Blazor/.NET, com banco e API).

**Módulos prontos no protótipo:**

| Módulo | Telas | Situação |
|---|---|---|
| Clientes (CLI) | Lista, página do cliente (dados, documentos, arquivos, casos) | Pronto, validar detalhes |
| Casos e Processos (CON / PRO) | Lista de casos e de processos, página do caso, página do processo | Pronto, validar detalhes |
| Financeiro (FIN) | Contas a receber, Contas a pagar, Recorrências, Valores de clientes | Pronto, validar detalhes |
| Casca (GER / ACE) | Área de trabalho com abas, menu, tema, perfis, notificações | Pronto |

**Módulos que ainda não existem:** Painel, Agenda, Tarefas e prazos, CRM/Leads, Modelos de documentos, Configurações.

**Ferramentas do protótipo (não vão para o sistema real):**
- **Mostrar anotações:** etiquetas com o código da regra em cada parte da tela.
- **Painel "Dados para o banco"** (GER-06): mostra o JSON enviado e recebido em cada operação, com rotas sugeridas.
- **Menu do perfil:** troca de perfil, restaurar exemplos, zerar dados e os dois pacotes de exemplo ("só clientes" e "escritório em uso").

**Arquitetura de integração (importante para o sistema real):**
- O caso **nunca mexe direto no dinheiro**. Ele só chama a "porta" do financeiro (`financeiro-api.js`, no real `IFinanceiroService`).
- **Princípio:** *cada módulo é dono do que combinou; o financeiro é dono só do dinheiro.* Receber, alterar, cancelar e estornar são
  regras do financeiro, valendo igual na tela do financeiro e dentro do caso.

---

## 2. Conceitos centrais

| Termo | O que é | Exemplo |
|---|---|---|
| **Cliente** | Pessoa física ou jurídica atendida | Ana Paula Ribeiro Costa (PF) · Construtora Horizonte Ltda (PJ) |
| **Caso** | Todo atendimento do escritório para um cliente, do pedido simples ao litígio. Existe mesmo sem contrato | "Reclamação trabalhista: horas extras" |
| **Contrato** | O acordo com o cliente **dentro do caso**: documento assinado ou aceite confirmado sem documento. Um por caso. **Não é obrigatório** para cobrar | Contrato assinado em 05/06 · "Aceite por WhatsApp" |
| **Processo** | A tramitação oficial dentro de um caso, judicial (nº CNJ) ou extrajudicial (INSS, cartório). Um caso pode ter vários | Processo 1002345-12.2026.5.02.0045 |
| **Honorários** | Quatro lançamentos possíveis no caso: contratual, êxito, sucumbência e valor do cliente | Contratual R$ 6.000 em 6x; êxito 30% |
| **Conta / título** | No financeiro, cada lançamento é uma **conta**; cada parcela é um **título** | Conta "Honorário contratual · Caso 0001" com 6 títulos |
| **Valor do cliente** | Dinheiro que é do cliente e passa (ou não) pelo escritório; **não é receita** | Acordo de R$ 24.500 a repassar |
| **Tarefa** *(futuro)* | Algo a fazer com responsável e data, sempre de um caso | "Pedir o PPP à empresa" |

**Situações do caso:** Aguardando contrato → Contratado → Em andamento → Concluído; ou Não fechado / Cancelado.
**Situações do processo:** Ativo, Suspenso, Em recurso (os três "em andamento") e Arquivado.
**Situações do título:** Aberto, Vencido, Parcial, Quitado, Cancelado (sempre calculadas, nunca digitadas).

---

## 3. Regras por módulo, com exemplos

### 3.1 Geral e interface (GER)

| Regra | O que define | Exemplo |
|---|---|---|
| GER-01 | Tema claro/escuro, salvo no navegador | Primeira visita segue o tema do sistema operacional |
| GER-02 / 04 / 05 | Menu recolhível, responsividade, rodapé com usuário | Abaixo de 960 px as abas descem para uma linha própria |
| **GER-07** | **Área de trabalho com abas**, como num navegador | Abrir Clientes, um caso e Contas a receber = 3 abas; trocar de aba não perde o que foi digitado |
| GER-07 (08/12) | **Arrastar abas** para reordenar; Ctrl+Shift+← → pelo teclado | Arrastar "Contas a pagar" para a primeira posição |
| GER-07 (08/12) | **Abas lembradas**: ao voltar, as mesmas abas, na mesma ordem e na mesma tela | Sair com o Caso 0005 aberto em Despesas → ao voltar, ele abre em Despesas |
| GER-07 | Bolinha âmbar = alterações não salvas; fechar pergunta antes | — |
| GER-07 | Máximo de 12 abas | "Você já tem 12 abas abertas. Feche uma para abrir outra." |
| GER-08 | Zerar, restaurar e carregar pacotes de exemplo | "Carregar exemplo: escritório em uso" |

**Sistema real:** as abas devem ser guardadas **por usuário no servidor** (id, url, título, página, ordem, ativa), para voltarem até em outro computador.

### 3.2 Acesso e perfis (ACE)

| Regra | O que define |
|---|---|
| ACE-01 | Três perfis: Administrador, Advogado, Estagiário |
| ACE-02 / 03 | Menu mostra só o permitido; abrir pelo endereço mostra "Acesso restrito" |
| ACE-04 | Matriz por módulo: Estagiário não entra em Contratos/Casos nem no Financeiro; Configurações só Administrador |
| ACE-05 | Faixa "Perfil restrito" para quem não acessa tudo |

> **Decidido (08/12):** as permissões **por função** (quem lança despesa, quem estorna, quem cancela) serão definidas **no fim**, módulo a módulo.

### 3.3 Clientes (CLI)

**Lista**
- Pesquisa por nome, CPF/CNPJ, telefone ou e-mail; filtro **Situação** (Todos/Ativos/Inativos) e **Ordem** (A a Z / Z a A), lembrados ao voltar.
- Inativo aparece com selo **vermelho "Inativo"**; ações ⋮: ver, arquivos, editar, inativar/reativar.

**Cadastro**

| Regra | O que define | Exemplo |
|---|---|---|
| CLI-12 | PF ou PJ. Trocar o tipo **mantém o documento** digitado | Digitou CNPJ com PF marcado → troca para PJ e continua |
| CLI-13 | Obrigatório: nome (3+ letras). CPF/CNPJ com **dígito verificador errado só avisa** | "CPF inválido: os dígitos verificadores não conferem…" — salva assim mesmo |
| CLI-14 | Máscaras; grava só dígitos | `529.982.247-25` grava `52998224725` |
| CLI-15 | CEP preenche endereço | 01310-100 → Av. Paulista, Bela Vista, São Paulo/SP |
| **CLI-25** | **CNPJ consulta a Receita** em silêncio: BrasilAPI, se falhar ReceitaWS. Só preenche campos vazios | CNPJ completo → razão social, fantasia, Simples, endereço, e-mail, telefone |
| CLI-26 | Data de nascimento (PF), opcional | Útil para previdenciário e procuração |
| CLI-27 | **Consulta de CPF retirada** (08/12) | — |
| CLI-19 | Aviso de possível duplicado (nome, documento, telefone, e-mail), com dados parcialmente ocultos | `***.910.476-**` — só avisa |
| CLI-07 | Status em cores na página: **verde Ativo / vermelho Inativo** | — |

**Abas do cliente:** Dados gerais · Documentos de identificação (RG, CTPS, PIS, título, CNH, passaporte, reservista; só PF) ·
Arquivos (pastas, visualizar, renomear, mover, baixar, .zip) · Casos · Processos (ainda "em breve").

### 3.4 Casos (CON)

**Cadastro curto (CON-36):** obrigatórios só **Cliente, Título e Responsáveis**. Opcionais: área jurídica, prioridade, descrição,
outros envolvidos, etiquetas, observações.

| Regra | O que define | Exemplo |
|---|---|---|
| CON-30 | Cliente novo na hora, só com o nome. Seletor mostra **ativos para escolher e inativos com "Abrir cadastro"** | Digitar "Joana Silva" → "Cadastrar 'Joana Silva' como novo cliente" |
| CON-40 | Vários responsáveis; lista com **todos os usuários** e opção **"Todos"** | Marcar "Todos" seleciona os 6 usuários |
| CON-41 | Prioridade Baixa/Normal/Alta/Urgente | "Urgente" aparece em selo vermelho |
| CON-44 | Área jurídica com **"Cadastrar nova área…"**, lista única com o financeiro | Cadastrar "Ambiental" no caso → aparece na Nova conta |
| CON-09 / 33 | Contrato: anexar assinado (com **data real da assinatura, opcional**) ou confirmar sem documento (com data do aceite) | "Aceite por WhatsApp em 02/12" |
| CON-34 | Cliente não fechou (motivo obrigatório) | Separa "proposta perdida" de "caso cancelado" |
| CON-42 | Concluir sempre liberado; só avisa. **Recorrência continua ativa** | Concluir com mensalidade → "A cobrança recorrente continua ativa…" |
| CON-17 | Evoluções: até 4.000 caracteres, **não editáveis** | "Audiência de conciliação sem acordo." |

**Honorários e cobrança (etapas):**

| Etapa | O que é | Exemplo |
|---|---|---|
| 0 · Valor da ação *(opcional)* | Só o valor; base para êxito/sucumbência em % e para sugerir o valor do cliente | R$ 35.000 |
| 1 · Contratual | À vista, parcelado ou **recorrente** | R$ 6.000 em 6x |
| 2 · Êxito | % ou valor sobre a ação | 30% de 35.000 = R$ 10.500 |
| 3 · Sucumbência | Paga pela parte contrária | R$ 1.800 |
| 4 · Valor do cliente | Valor de terceiros; recebedor **escritório** ou **cliente** | R$ 24.500 pelo escritório |
| 5 · Resumo e envio | Envia de uma vez os prontos; mostra a **distribuição do valor da ação** | Valor da ação − êxito = valor do cliente calculado |

- **Parcelas (CON-28):** total ÷ quantidade, **sobra de centavos na primeira** (R$ 100 em 3 = 33,34 + 33,33 + 33,33). Parcela digitada à mão fica fixa (alfinete).
- **Recorrente (CON-08):** o caso **só envia os dados** (valor, periodicidade, dia, início, fim opcional); o **financeiro gera as cobranças**.
- **Envio (CON-23):** **não exige contrato** (08/12). Exige lançamento completo e caso não encerrado.
- **Depois do envio (CON-25/29):** "Contas no financeiro" dentro do caso, com as mesmas ações do financeiro.
- **Cancelar lançamento (CON-24):** tudo ou nada, só sem recebimento; volta a ser editável.

**Despesas do caso (CON-45):** "o que foi pago", valor e data do gasto → vai direto para **Contas a pagar já paga**.
Ex.: "Autenticação de procuração, R$ 150, 05/12". Excluir pede motivo e cancela a conta a pagar. Reembolso ao cliente é lançado à mão em Contas a receber.

### 3.5 Processos (PRO)

| Regra | O que define | Exemplo |
|---|---|---|
| PRO-01 / 11 | Sempre pertence a um caso; **não troca de caso depois de salvo** | — |
| PRO-02 | Obrigatórios: caso, título, responsáveis | — |
| PRO-03 / 04 | Cliente e contrato vêm do caso (sem cópia) | Sem contrato → selo "Caso sem contrato", não bloqueia |
| PRO-06 | Número CNJ de 20 dígitos (opcional); **número repetido só avisa** | "Este número já está em outro processo: … (caso 0005)" |
| PRO-07 | Criar o caso junto; **cliente novo cadastrado na hora** | Processo novo + cliente que não existe → cria cliente, caso e processo |
| PRO-08 | Judicial (vara, foro, instância, CNJ) ou extrajudicial (órgão, protocolo) | "INSS · Agência Campinas Centro" |
| **PRO-09** | Ativo, **Suspenso**, **Em recurso**, Arquivado, pelo botão **"Mudar situação"** | Em recurso → pergunta a instância (2º grau / Tribunais superiores) |
| PRO-10 | Lista com filtros (situação, responsável, tipo) | Busca pelo nº com ou sem máscara |

### 3.6 Financeiro (FIN)

**Estrutura (FIN-12 a 14):** conta → títulos → recebimentos. Totais e situações são calculados. A pagar usa o mesmo modelo, trocando o vocabulário (devedor → credor, recebido → pago).

**Telas:**

| Tela | Conteúdo |
|---|---|
| Contas a receber / a pagar | Abas **Projeção** · **Contas** · **Títulos**; gaveta de detalhes com auditoria |
| Recorrências | A receber \| A pagar; regras de cobrança repetida |
| **Valores de clientes** | Calendário do dinheiro do cliente: previsto, entrada, repasse |

**Principais regras:**

| Regra | O que define | Exemplo |
|---|---|---|
| FIN-15 | Nova conta com gerador de parcelas (1 a 120). **A pagar: descrição obrigatória (\*), credor opcional** | "Material de escritório", sem credor |
| FIN-16 | Modalidade por título, com cadastro de nova | Honorários, Aluguel, Despesas de processo |
| FIN-18 | Editar valor/vencimento e desconto, nunca abaixo do recebido | Título de 1.000 com 400 recebidos não baixa de 400 |
| FIN-19 | Recebimento parcial ou total, data até hoje, método opcional | 300 de 1.000 → Parcial |
| FIN-20 | Estorno integral, uma vez, com justificativa | Corrige lançamento; devolução é fora do sistema |
| FIN-21 | Cancelar título/conta estorna recebimentos no mesmo ato, com aceite | — |
| FIN-23 a 33 | Recorrências: periodicidades, retroativas, editar, alterar vencimento/periodicidade, encerrar, antecipar | Aluguel mensal dia 5 |
| FIN-39 | A ocorrência do mês corrente vira conta na hora | Hoje 07/12, vencimento 10/12 → já nasce a conta |
| **FIN-34** | Projeção: **Recebido líquido · A vencer · Vencidos**, cada card com **(i)** explicando a soma; linha **Em aberto = A vencer + Vencidos** | R$ 800 vencido aparece só em Vencidos |
| FIN-38 | Valor do cliente **não entra** na projeção de receita | — |
| FIN-40 | Contas agrupadas por caso, com separação visual do bloco | Caso 0001 · 5 contas |
| FIN-41 | Área jurídica nos lançamentos (lista única com o caso) | — |
| FIN-42 | Despesa do caso = conta a pagar já paga | — |
| **FIN-43** | **Valores de clientes**: entrada e repasse, sem cálculo automático | R$ 24.500 entrou, R$ 20.000 repassados → "A repassar R$ 4.500" |
| FIN-36 | Auditoria de toda ação (quem, quando, o quê) | — |

**Valores de clientes (FIN-43) — situações:**
Previsto (azul) → A repassar (âmbar) → Repassado (verde). Direto ao cliente: Previsto → Recebido pelo cliente.
Data passada sem entrada: Atrasado (vermelho). Não dá para estornar a entrada nem cancelar se já houver repasse.

---

## 4. Um caso do começo ao fim (exemplo integrado)

1. **Cliente:** Carla Souza Martins chega; o CPF é digitado (dígito confere) e o CEP preenche o endereço.
2. **Caso 0003** "Indenização por acidente de trânsito", área Cível, responsável Dr. Rafael. Contrato assinado anexado com data real.
3. **Honorários:** valor da ação R$ 35.000; contratual R$ 2.500 à vista; êxito 30% (R$ 10.500); valor do cliente R$ 24.500 **pelo escritório**.
4. **Envio:** no Resumo e envio, os lançamentos vão ao financeiro; a distribuição mostra 35.000 − 10.500 = 24.500.
5. **Processo:** ação de indenização, nº CNJ, 3ª Vara Cível. Despesas: custas R$ 380 e perícia R$ 900 → Contas a pagar já pagas.
6. **Acordo e alvará:** evolução "Alvará expedido". O financeiro registra a entrada do êxito (receita) e do valor do cliente.
7. **Repasse:** em Valores de clientes, repasse de R$ 20.000 por Pix; ficam **R$ 4.500 a repassar**, visíveis no calendário e no card "Em caixa".
8. **Conclusão:** o caso é concluído com resultado "Acordo"; o processo é arquivado junto. Se houvesse mensalidade, ela continuaria ativa.

> Esse fluxo está pronto no pacote **"Escritório em uso"** (Caso 0003).

---

## 5. Decisões tomadas em 08 e 09/12/2026

| Tema | Decisão |
|---|---|
| Contrato x envio | Enviar ao financeiro **não exige** contrato |
| Data da assinatura | Campo **opcional** com a data real (também para aceite) |
| Recorrência no caso | O caso **só envia os dados**; o financeiro gera |
| Centavos | Sobra **na primeira parcela**, em todo o sistema |
| Despesas do caso | Só "o que foi pago, valor e data" → Contas a pagar; reembolso manual |
| Credor | Opcional em contas a pagar; descrição obrigatória |
| CPF / CNPJ | Consulta de CPF retirada; CNPJ por BrasilAPI → ReceitaWS; dígito verificador só avisa |
| Clientes inativos | Aparecem nos seletores, sem poder escolher, com "Abrir cadastro" |
| Responsáveis | Todos os usuários + opção "Todos" |
| Processo | Suspenso e Em recurso; número repetido só avisa; não troca de caso; cliente novo na hora |
| Conclusão do caso | Recorrência continua ativa |
| Repasse | Calendário "Valores de clientes" com entrada e repasse, sem cálculo automático |
| Permissões | Definir no fim, por módulo e função |
| Litisconsórcio | Implementação futura |
| Abas | Arrastáveis e lembradas (no real, por usuário no servidor) |

---

## 6. Pontos a discutir

1. **Reembolso de despesas ao cliente.** Hoje a despesa vira conta a pagar e o reembolso é lançado à mão, sem ligação com o caso.
   Vale (a) um campo "Caso" opcional na conta a receber, ou (b) descontar as despesas do repasse do valor do cliente?
2. **Honorário de êxito descontado do alvará.** Quando o alvará cai inteiro na conta do escritório, o êxito e o valor do cliente
   entram juntos. Hoje cada um é registrado separado. Isso atende o dia a dia, ou o escritório quer registrar uma entrada só e dividir?
3. **Prestação de contas ao cliente.** Gerar um documento (recebido, honorários, despesas, repassado), que o Código de Ética da OAB exige.
4. **Alertas.** Repasse em atraso, parcela vencida, prazo de recurso — por notificação (sino) ou e-mail? Depende do módulo de Tarefas/Agenda.
5. **Multa e juros por atraso** nas parcelas de honorários: o sistema calcula, só informa ou ignora?
6. **Permissões finas** (a decidir no fim): advogado vê o financeiro inteiro ou só dos próprios casos? Estagiário acessa CRM? Existe perfil Secretária?
7. **Open Finance / extrato bancário:** qual agregador, custo, e se a conciliação é automática ou sugerida para confirmar.
8. **Tarefas e prazos:** como ligam a caso e processo, quem é notificado, prazo fatal.
9. **Escolhas de tela ainda marcadas como "[validar]":**
   - envolvidos em texto livre (no futuro, um cadastro de partes?);
   - etiquetas sem cor e sem lista pronta;
   - sem responsável principal no caso;
   - ordenar casos por prioridade;
   - campo de evolução some no caso cancelado;
   - foto do cliente salva só com "Salvar" na edição;
   - imagem dos documentos de identificação na própria aba ou em Arquivos;
   - "(opcional)" em todo campo opcional.

---

## 7. Pontos de melhoria

**Documentação (inconsistências encontradas nas regras):**
- **CON-14** e a tabela de situações ainda dizem "Concluir (em breve)"; foi substituído pela **CON-42**.
- **CON-40** ainda diz "só advogados entram como responsáveis"; agora são **todos os usuários**.
- **CON-21** cita a origem como tipo "Contrato"; o código usa **"Caso"**. Atualizar exemplos ("Contrato 0012 · Maria…").
- **CON-33** diz que confirmar o aceite "libera a cobrança"; hoje o envio não depende disso.
- **Vocabulário:** CON-13/15/16/19 ainda falam "contrato" onde é "caso" (ex.: "Cancelar contrato", "Novo contrato" na página do cliente).
- **Índice (`00-indice-e-mapa.md`):** incluir a tela **Valores de clientes** e os pacotes de exemplo; FIN-16 deve listar "Despesas de processo".
- **ACE-04:** a matriz lista módulos que ainda não existem e usa "Contratos" em vez de "Casos e Processos".
- **Painel "Dados para o banco":** revisar os exemplos de JSON depois das mudanças (despesas, repasses, situações do processo).

**Produto:**
- **Página do cliente:** a aba Processos ainda mostra "em breve"; já dá para listar os processos dos casos do cliente.
- **Relatórios:** receita por área jurídica e por responsável, inadimplência por cliente, despesas por caso.
- **Busca global** (cliente, caso, processo, número CNJ) no topo, já que o sistema trabalha com abas.
- **Valores de clientes:** filtro por cliente/caso e exportar o mês (PDF/planilha) para conferência com o extrato.
- **Recebimentos em lote** (do sistema antigo) e reclassificação de modalidade.
- **Acessibilidade:** revisar foco e leitura de tela nos componentes novos (calendário, arrastar abas, menus).

**Técnico (para o sistema real):**
- Unificar o gerador de parcelas (hoje há uma função no caso e outra no financeiro, já com a mesma convenção de centavos).
- Rotina do servidor para gerar as recorrências do mês (FIN-25) e efetivar encerramentos programados.
- Chamadas de CNPJ pelo servidor, com cache (a ReceitaWS limita poucas consultas por minuto).
- Isolamento por escritório (tenant) e auditoria no banco (FIN-36/37).

---

## 8. Pontos a fechar ou fazer

| # | Item | Tipo | Responsável sugerido |
|---|---|---|---|
| 1 | Responder os pontos 6.1 a 6.3 (reembolso, êxito no alvará, prestação de contas) | Decisão | Thiago + advogado |
| 2 | Corrigir as inconsistências de documentação da seção 7 | Documentação | Claude |
| 3 | Testar a consulta de CNPJ real no computador do escritório | Teste | Thiago |
| 4 | Sessão de validação com o advogado: 2 a 3 casos reais do começo ao fim | Validação | Thiago + advogado |
| 5 | Confirmar ou mudar os itens "[validar]" da seção 6.9 | Decisão | Thiago |
| 6 | Push das mudanças desde `50a58e5` (Valores de clientes e pacotes de exemplo) | Git | Claude |
| 7 | Merge do branch na `main` depois da validação | Git | Thiago aprova |
| 8 | Matriz de permissões por função (no fim, por módulo) | Decisão | Thiago |
| 9 | Aba Processos na página do cliente | Implementação | Claude |

---

## 9. Próximos passos

**Curto prazo (fechar Clientes, Casos e Financeiro):**
1. Push das mudanças pendentes e correção da documentação.
2. Sessão de validação com o advogado usando o pacote **"Escritório em uso"** e 2 a 3 casos reais.
3. Ajustes que saírem da validação, decisão sobre reembolso e prestação de contas, e merge na `main`.

**Médio prazo (próximos módulos do protótipo):**
4. **Tarefas e prazos**, ligados ao caso e ao processo (prazo fatal, responsável, alerta).
5. **Agenda** (audiências, reuniões, prazos) e **Painel** (o que vence hoje, repasses pendentes, vencidos).
6. **Modelos de documentos** (procuração, contrato de honorários, prestação de contas) puxando dados do cliente e do caso.
7. **CRM/Leads**, que conversa com "Cliente não fechou" (proposta perdida).
8. **Configurações** (escritório, usuários, perfis, modalidades, áreas) e a **matriz de permissões**.

**Sistema real:**
9. Modelo de dados e contratos de API a partir do painel "Dados para o banco" e das regras.
10. Backend com a porta do financeiro como serviço próprio, rotina mensal de recorrências, auditoria e multiescritório.
11. Integrações: CNPJ pelo servidor, Open Finance (extrato e saldo) e, depois, andamentos de tribunal pelo número do processo.

---

## 10. Avaliação geral

- **Pontos fortes:**
  - As regras estão escritas e numeradas, e cada tela mostra o código da regra.
  - A separação caso × financeiro (porta única) está bem resolvida e facilita o sistema real.
  - Tudo que mexe com dinheiro tem auditoria, travas e justificativa.
  - As decisões recentes simplificaram o uso: menos obrigatórios, avisos em vez de bloqueios, recorrência e repasse sem cálculo escondido.
- **Riscos:**
  - Alguns textos das regras ficaram para trás em relação às mudanças, e isso confunde quem for implementar.
  - O dinheiro do cliente ainda depende de registro manual, até ter o extrato.
  - As permissões finas ficaram para o fim e podem mudar telas.
  - Os módulos de Tarefas e Agenda, que dão o dia a dia do advogado, ainda não existem.
- **Maturidade:**
  - Clientes, Casos/Processos e Financeiro estão **prontos para validação com usuários reais**.
  - Depois dela e das decisões da seção 6, os três módulos podem ser considerados fechados para o MVP.
