# CLI — Clientes

> **Situação:** RASCUNHO, criado em 03/12/2026 a partir do protótipo (telas `paginas/clientes.html` e `paginas/cliente.html`).
> Baseado no sistema antigo (SystemAdv) e no pedido de 03/12/2026. Itens marcados com **[validar]** foram decididos
> durante o protótipo e precisam de confirmação.

---

## Lista de clientes

### CLI-01 — Resumo no cabeçalho
Abaixo do título "Clientes" aparece o resumo do **total cadastrado**, sem levar em conta os filtros:
"15 cliente(s) · 13 ativo(s) · 2 inativo(s)".

### CLI-02 — Pesquisa
- Um único campo pesquisa por **nome** (ou nome fantasia), **CPF/CNPJ**, **telefone/celular** ou **e-mail**.
- Filtra **enquanto digita**, sem botão de pesquisar.
- Ignora maiúsculas/minúsculas e acentos ("rosangela" acha "Rosângela").
- Ignora a máscara: buscar `38291047669`, `382.910` ou `(11) 9 8745` acha o cliente com esses dígitos.
  A comparação por dígitos só acontece quando o texto digitado tem só números e sinais de máscara (pelo menos 3 dígitos).
- O botão "×" dentro do campo apaga a pesquisa.

### CLI-03 — Filtro de situação e "Limpar"
- Seletor "Situação": **Todos** (padrão), **Ativos** ou **Inativos**.
- O botão de texto "Limpar" só aparece quando há pesquisa ou situação escolhida, e volta tudo ao padrão.
- A pesquisa, a situação e a página ficam lembradas ao voltar da página do cliente. **[validar]**

### CLI-04 — Nome exibido como foi digitado
- O nome aparece **exatamente como foi digitado**, em todas as telas (lista, ficha, avisos e seletores).
  A tela não muda maiúsculas nem minúsculas: "Empresa QA Dois Ltda" continua com "QA", e "na" continua minúsculo.
- O valor gravado também é o digitado; só os espaços das pontas são removidos.
- Decidido em 15/12/2026, no lugar da exibição em "Título Próprio", que estragava siglas e preposições.

### CLI-05 — Cliente inativo na lista
- Ativo: nome em peso médio.
- Inativo: nome em cinza com o selo neutro "Inativo" ao lado.
- A lista mistura ativos e inativos, ordenada pelo nome. Filtros: **Situação** (Todos / Ativos / Inativos) e **Ordem** (Nome A a Z / Z a A), lembrados ao voltar (08/12/2026).

### CLI-06 — Colunas Documento e Contato
- **Documento:** CPF `000.000.000-00` ou CNPJ `00.000.000/0000-00`; se vazio, "Não informado" em cinza.
- **Contato:** celular (ou, se não houver, o telefone) com máscara e, embaixo, o e-mail em cinza menor.
  Sem telefone e sem e-mail: "Não informado".

### CLI-07 — Ações da linha
- Menu "⋮" com: **Ver detalhes**, **Ver arquivos** (abre a página na aba Arquivos), **Editar** (abre a página já em edição)
  e **Inativar** (se ativo) ou **Reativar** (se inativo).
- Inativar e Reativar pedem confirmação. Inativar explica que o cadastro e os arquivos continuam guardados.
- **Inativar com pendências (11/12/2026):** se o cliente tiver **casos em andamento** ou **parcelas em aberto**, a confirmação muda
  para "Este cliente ainda tem pendências", lista os casos (números) e as parcelas (quantidade e valor) e explica que inativar
  **não encerra os casos nem cancela as cobranças**. Botões: "Voltar" e "Inativar mesmo assim". Vale pelo menu "⋮" e pelo campo
  Status da edição.
- **Renomear o cliente (11/12/2026, FIN-44):** o novo nome aparece também no financeiro, como devedor e na descrição da origem.
- **Cliente não é excluído**, só inativado. O status também pode ser trocado no campo "Status" da edição.
- Clicar em qualquer parte da linha (fora do "⋮") abre a página do cliente.

### CLI-08 — Paginação
10 clientes por página, com "Mostrando 1–10 de 15 cliente(s)" e botões de primeira, anterior, próxima e última página.
Mudar a pesquisa ou a situação volta para a página 1.

### CLI-09 — Estados vazios
- Pesquisa sem resultado: ícone de lupa riscada e "Nenhum cliente encontrado para essa busca", com "Limpar filtros".
- Escritório sem nenhum cliente: ícone de pessoa com lupa, convite e botão "Cadastrar primeiro cliente"
  (no protótipo, veja com `clientes.html?vazio=1`).

---

## Página do cliente

### CLI-10 — Página própria, leitura e edição
- O cliente abre numa **página própria** (não em modal), sempre em **modo leitura**, com "Voltar para clientes" e "Editar".
- Em edição, os botões passam a ser "Cancelar" e "Salvar".
- **Cancelar** com alterações pede confirmação ("Descartar alterações?"). Sem alterações, só volta à leitura.
- Sair da página (fechar, recarregar) com alterações não salvas mostra o aviso do navegador.
- Ao salvar: "Salvando..." no botão, mensagem "Alterações salvas." e volta à leitura.
- Se houver erro, a página continua em edição, os campos com problema ficam em vermelho com a mensagem
  e aparece "Corrija os campos destacados antes de salvar.".

### CLI-11 — Foto
- Foto redonda; sem foto, ícone de pessoa (PF) ou de prédio (PJ).
- Câmera: abre o seletor de arquivo. Aceita **JPG ou PNG de até 5 MB**. Mensagens: "A foto deve ser JPG ou PNG." e
  "A foto deve ter no máximo 5 MB.".
- Lixeira ("Remover foto"): pede confirmação.
- **Clicar na foto abre a foto em tamanho maior**, numa janela com o nome do cliente; fecha no "×", com Esc ou clicando fora.
  Sem foto, o ícone de pessoa/empresa não abre nada.
- A foto é guardada com no máximo 800 px no lado maior (no sistema real, o arquivo original fica guardado no servidor).
- Em modo leitura, a troca/remoção da foto é salva na hora. Em edição, vale junto com o "Salvar". **[validar]**

### CLI-12 — Tipo de pessoa
- **Pessoa Física:** "Nome completo" e "CPF".
- **Pessoa Jurídica:** "Razão social", "CNPJ", "Nome fantasia" e "Optante pelo Simples Nacional".
- Trocar o tipo **mantém o documento digitado** (só muda o rótulo e a máscara do campo; se a quantidade de dígitos não servir, a validação avisa ao salvar). Ao voltar para PF, limpa nome fantasia e Simples (08/12/2026).

### CLI-13 — Campos obrigatórios e validações
> **Só o nome é obrigatório (decisão final de 09/12/2026):** para cadastrar ou editar um cliente basta o **nome** (ou razão
> social). O **CPF/CNPJ é opcional**; se for preenchido, precisa ter 11 (CPF) ou 14 (CNPJ) dígitos. O cadastro rápido no caso
> (CON-30) e no processo (PRO-07) cria o cliente só com o nome.
>
> **Dígitos verificadores (08/12/2026):** com o CPF (11) ou CNPJ (14) completo, o sistema confere os dois últimos dígitos. Se não
> conferirem, aparece em âmbar logo abaixo do campo: "CPF inválido: os dígitos verificadores não conferem. Confira os números (o
> cadastro pode ser salvo assim mesmo)." **Não bloqueia**: ao salvar, só mostra um lembrete. Números com todos os dígitos iguais
> (111.111.111-11) também contam como inválidos.
>
> **Status em cores (08/12/2026):** na página do cliente, o status aparece como selo **verde "Ativo"** ou **vermelho "Inativo"**
> (no topo e no campo Status); na lista e nos avisos de duplicado, o selo "Inativo" também fica vermelho.

| Campo | Regra | Mensagem |
|---|---|---|
| Nome completo / Razão social | obrigatório, mínimo 3 letras | "Informe o nome completo." / "Informe a razão social." / "O nome deve ter pelo menos 3 letras." |
| CPF (opcional) | se preenchido, 11 dígitos | "O CPF deve conter exatamente 11 dígitos." |
| CNPJ (opcional) | se preenchido, 14 dígitos | "O CNPJ deve conter exatamente 14 dígitos." |
| Celular / WhatsApp | se preenchido, 11 dígitos | "O celular deve ter 11 dígitos, com DDD." |
| Telefone | se preenchido, 10 dígitos | "O telefone deve ter 10 dígitos, com DDD." |
| E-mail | se preenchido, formato válido | "Informe um e-mail válido, como nome@dominio.com.br." |
| CEP | se preenchido, 8 dígitos | "O CEP deve conter 8 dígitos." |

Tipo de pessoa e Status sempre têm valor (padrão: Pessoa Física, Ativo). Os demais campos são opcionais.
Espaços no início e no fim são removidos ao salvar.

### CLI-14 — Máscaras
Máscara aplicada **enquanto digita** e gravação **só dos dígitos**:
CPF `000.000.000-00`, CNPJ `00.000.000/0000-00`, celular `(00) 0 0000-0000`, telefone `(00) 0000-0000`, CEP `00000-000`.
O campo não aceita mais dígitos do que a máscara comporta.

### CLI-15 — Consulta de CEP
- Ao completar os 8 dígitos (ou clicar na lupa do campo), mostra "Consultando CEP..." e preenche
  **logradouro, bairro, cidade e UF**. Depois leva o cursor para "Número".
- Os campos preenchidos continuam editáveis.
- CEP não encontrado: "CEP não encontrado. Preencha o endereço manualmente." (não bloqueia).
- No protótipo, os CEPs reconhecidos são fictícios: `01310-100`, `80020-310` e `30130-010`.

### CLI-25 — Consulta do CNPJ na Receita
> Criada em 07/12/2026. **Fontes (08/12/2026):** consulta real e gratuita, primeiro na **BrasilAPI**; se ela falhar, demorar ou não
> achar, tenta na **ReceitaWS** — as duas são independentes, basta uma responder. Os CNPJs fictícios de exemplo (abaixo) respondem
> direto, sem internet. Se nenhuma responder, nada acontece (consulta silenciosa) e o cadastro segue manual.
>
> **Ajuste de 07/12/2026 (vale para CLI-25): a consulta é SILENCIOSA.** Achando ou não, a tela não mostra mensagem,
> selo, aviso nem botão de lupa no campo: se achar, só preenche os campos vazios; se não achar (ou não conferir), nada acontece.
> Dados já digitados nunca são trocados. Os textos de mensagem descritos abaixo ficam guardados (desligados) caso o produto
> queira voltar a exibi-los (`MOSTRAR_MENSAGENS` em `paginas/cliente.html`). A situação na Receita continua gravada no cliente
> (`receita`), para uso futuro em relatórios ou alertas.
- Ordem do cadastro pensada para a consulta: **Tipo → CNPJ → Status**, e só depois razão social, fantasia, Simples, contato e endereço.
- Ao completar os 14 dígitos (ou clicar na lupa do campo), mostra "Consultando na Receita..." e preenche **razão social, nome
  fantasia, Simples Nacional, CEP, logradouro, número, complemento, bairro, cidade, UF, e-mail e telefone**.
- **Só preenche campos vazios.** O que já estava digitado e é diferente aparece num aviso "Diferente da Receita", com o valor
  de cada lado e o botão **"Usar os dados da Receita"**. Se o CNPJ for trocado, o que veio da consulta anterior (e não foi mexido)
  é substituído pelos dados da empresa nova.
- Abaixo do campo aparece o selo da situação: **"Ativa na Receita"** (verde). **Suspensa, Inapta, Baixada ou Nula**: selo
  vermelho e aviso para conferir antes de procuração, contrato e cobrança. **Não bloqueia** o cadastro.
- CNPJ não encontrado: "CNPJ não encontrado na Receita. Preencha os dados manualmente."
- Fontes: BrasilAPI → ReceitaWS (dados públicos, gratuitas; a ReceitaWS limita poucas consultas por minuto). No sistema real a
  chamada passa pelo servidor do NextJuri, que guarda em cache o resultado. CNPJs fictícios de exemplo: `45.123.987/0001-70` (ativa), `12.456.789/0001-79` (ativa) e `18.900.345/0001-67` (baixada).

### CLI-26 — Data de nascimento (Pessoa Física)
> Criada em 07/12/2026.
- Campo opcional logo **ao lado do CPF** (Tipo → CPF → Data de nascimento → Nome completo → Status). Serve para procurações e
  prazos de aposentadoria.
- Validação: data real, a partir de 01/01/1900 e não futura ("A data de nascimento não pode ser futura.").
- Só Pessoa Física: trocar para Pessoa Jurídica apaga o campo.

### CLI-16 — País
O campo País vem preenchido com "Brasil" e pode ser alterado.

### CLI-17 — Modo leitura
Rótulo pequeno em cinza e o valor embaixo, sem caixas de campo. Campo vazio aparece como "—".
O e-mail vira link para enviar mensagem. Em leitura aparece também "Cadastrado em" (data e hora).

---

## Novo cliente

### CLI-18 — Cadastro novo
- "Novo cliente" abre a **mesma página**, vazia e já em edição, com o título "Novo cliente".
- Cancelar volta para a lista (com confirmação, se algo foi digitado).
- Ao salvar: mensagem "**Cliente cadastrado com sucesso.**" e a página passa para leitura do cliente criado.

### CLI-19 — Aviso de possível cliente já cadastrado
- Enquanto digita nome, documento, celular, telefone ou e-mail, aparece a faixa de atenção
  "**Possível cliente já cadastrado**" com até 3 parecidos.
- Considera parecido: **2 ou mais palavras do nome em comum** (ignorando partículas e siglas), **mesmo CPF/CNPJ**,
  **mesmo celular/telefone** ou **mesmo e-mail**. Mostra o motivo.
- Os dados dos parecidos aparecem **parcialmente ocultos**: `***.910.476-**`, `(11) * ****-2310`, `m***@email.com.br`.
- O link "Abrir cadastro" abre o cliente parecido em outra aba, sem perder o que foi digitado.
- **Só avisa, nunca bloqueia** o cadastro.
- Inclui clientes inativos (com o selo "Inativo"). **[validar]**

---

## Abas

### CLI-21 — Abas da página
Dados gerais | Documentos de identificação | Arquivos | Contratos | Processos.
- **Contratos:** lista dos contratos do cliente e botão "Novo contrato" (ver CON-19 em `contratos.md`).
- **Processos:** "Em breve: os processos deste cliente aparecerão aqui.".
- Em cliente **ainda não salvo**, Arquivos, Contratos e Processos ficam cinza (Documentos de identificação pode ser preenchida antes de salvar), com a dica
  "Salve o cadastro do cliente para usar esta aba.".
- A aba aberta fica no endereço da página (`?aba=arquivos`).

### CLI-22 — Documentos de identificação
- Aba própria com 7 campos, todos **opcionais**: RG, CTPS, PIS, Título de eleitor, CNH, Passaporte e Certificado de reservista.
- Faz parte do cadastro: é editada com o mesmo "Editar / Cancelar / Salvar" dos Dados gerais e pode ser preenchida
  já no cadastro novo.
- **Só para Pessoa Física.** Em Pessoa Jurídica a aba fica cinza com a dica
  "Documentos de identificação existem só para Pessoa Física."; trocar o cliente para PJ limpa esses campos. **[validar]**
- Formatos e validações (se preenchidos): **[validar]**

| Campo | Formato | Mensagem |
|---|---|---|
| RG | texto livre (número e órgão emissor variam por estado) | — |
| CTPS | texto livre (número e série) | — |
| PIS | `000.00000.00-0`, 11 dígitos, grava só os dígitos | "O PIS deve conter exatamente 11 dígitos." |
| Título de eleitor | `0000 0000 0000`, 12 dígitos, grava só os dígitos | "O título de eleitor deve conter exatamente 12 dígitos." |
| CNH | 11 dígitos | "A CNH deve conter exatamente 11 dígitos." |
| Passaporte | 2 letras e 6 números, em maiúsculas (ex.: FX123456) | "O passaporte deve ter 2 letras e 6 números, como FX123456." |
| Certificado de reservista | texto livre | — |

- Se houver erro num desses campos ao salvar, a página abre direto nesta aba, com o campo destacado.
- Em leitura, sem nenhum documento preenchido, aparece "Nenhum documento de identificação informado.".

### CLI-23 — Visualizar arquivo
- **Clicar num arquivo** (ou "⋮ > Visualizar") abre o arquivo numa janela, como a foto ampliada:
  nome, tamanho, data/hora de envio e quem enviou no topo, botão **Baixar** e "×" para fechar
  (fecha também com Esc ou clicando fora). No celular a janela ocupa a tela inteira.
- **Imagens (JPG, PNG):** aparecem inteiras, ajustadas à janela.
- **PDF:** aparece no leitor de PDF do navegador, dentro da janela (dá para rolar as páginas).
- **Word, Excel e PowerPoint:** não têm pré-visualização; a janela explica e oferece "Baixar arquivo". **[validar]**
- "Baixar" salva o arquivo no computador com o nome que ele tem no sistema.
- No protótipo, só arquivos enviados por você têm conteúdo (ficam guardados no navegador). Os arquivos de exemplo
  mostram o aviso "arquivo de exemplo do protótipo, sem conteúdo real".


### CLI-24 — Baixar todos os arquivos (.zip)
- Na aba **Arquivos** (do cliente e do caso), botão **"Baixar tudo (.zip)"** ao lado de "Nova pasta". Só aparece se houver pelo menos um arquivo.
- Baixa **todos** os arquivos da aba num único .zip, **mantendo as pastas** (inclusive as vazias), não importa em que pasta você esteja.
- Nome do .zip: "Caso 0005 - arquivos.zip" ou "Nome do Cliente - arquivos.zip".
- Enquanto monta, o botão mostra "Preparando..." e fica desativado.
- **Só no protótipo:** arquivos dos dados de exemplo não têm conteúdo. Os PDFs de exemplo entram como um PDF fictício; os outros ficam de fora e são listados num "LEIA-ME".
- No sistema real o servidor monta o .zip: `GET /api/casos/{id}/arquivos/zip` e `GET /api/clientes/{id}/arquivos/zip`.

### CLI-28 — CPF/CNPJ junto do nome nos seletores de cliente (09/12/2026)
- **Padrão daqui para frente:** todo campo que escolhe um cliente mostra o **nome junto com o CPF (PF) ou CNPJ (PJ)**, para
  diferenciar pessoas com o mesmo nome. Formato: "Maria da Silva · CPF 529.982.247-25" (sem documento: "CPF não informado").
- Onde já vale:
  - **Caso** (campo Cliente): cada opção mostra o CPF/CNPJ e o telefone; inativos também mostram o documento. Depois de
    escolhido, o CPF/CNPJ aparece numa etiqueta dentro do campo.
  - **Processo** (escolher caso e "criar caso junto"): a lista de casos e o caso escolhido mostram o CPF/CNPJ do cliente; a lista
    de clientes do caso junto segue o mesmo padrão do caso.
  - **Financeiro** (Devedor/Credor em Nova conta e Nova recorrência): usa o **mesmo seletor do caso** (lista própria do sistema,
    não a sugestão nativa do navegador): nome em cima, CPF/CNPJ e telefone embaixo, e no fim "Usar "texto" como devedor" para
    quem não é cliente (parte contrária, fornecedor). Ao salvar, a conta é ligada ao cliente escolhido e o devedor fica gravado
    só com o nome. Se a pessoa digitar só um nome que
    pertence a **mais de um cliente ativo**, o sistema pede: "Há 2 clientes com o nome "X". Escolha na lista pelo CPF/CNPJ."
  - **Conta e recorrência criadas dentro do caso:** o campo fixo Cliente mostra o nome e o CPF/CNPJ.
- **CPF/CNPJ só para visualização:** depois de escolher o cliente, o documento aparece numa etiqueta **dentro do campo**, à
  direita, e não faz parte do texto: apagar mexe só no nome. Ao digitar no campo, o cliente deixa de estar escolhido e a etiqueta
  some (vale no caso e no financeiro).
- **Padrão visual único:** todo seletor de cliente/pessoa segue o modelo do campo Cliente do caso (ícone de busca, lista com
  nome e linha de apoio, setas/Enter/Esc). Não usar a lista nativa do navegador (datalist).
- O aviso de "possível cliente já cadastrado" (CLI) continua mostrando o documento **parcialmente oculto**, como antes.

### CLI-20 — Arquivos do cliente
- Pastas e arquivos do cliente, com a trilha de pastas ("Arquivos › Pessoais › Comprovantes"). Clicar numa pasta entra nela.
- Pastas primeiro, depois arquivos, cada grupo em ordem alfabética.
- Cada pasta mostra quantos itens tem; cada arquivo mostra tamanho, data de envio e quem enviou.
- Botões **Nova pasta** e **Enviar arquivos** (abre o seletor de arquivos do computador). Ao lado, um ícone de informação
  mostra, ao passar o mouse ou tocar, os formatos aceitos: "PDF, Word, Excel, PowerPoint, JPG ou PNG · até 10 MB".
  Arquivos fora disso são recusados com aviso. (A área tracejada de "arrastar e soltar" foi retirada em 03/12/2026.)
- Arquivo com nome repetido na mesma pasta recebe um número: "RG frente (2).png".
- Menu "⋮" de cada item: **Visualizar** (só arquivos, ver CLI-23), **Renomear**, **Mover**, **Baixar** (só arquivos) e **Excluir**.
  - Renomear: nome obrigatório, sem os caracteres `\ / : * ? " < > |`, sem repetir nome na mesma pasta;
    a extensão do arquivo é mantida.
  - Mover: escolhe a pasta de destino; uma pasta não pode ir para dentro dela mesma.
  - Excluir pede confirmação: "O arquivo será apagado definitivamente. O registro da exclusão fica no histórico."
    Excluir pasta apaga também o que está dentro e informa quantos itens são.
- Arquivos são salvos na hora, independentemente do modo leitura/edição dos dados gerais.

---

## Pendências para validar
- [x] CPF/CNPJ conferem os **dígitos verificadores**, só avisando (08/12/2026, CLI-13).
- [ ] O guia visual pede "(opcional)" em todo campo opcional. Hoje só CPF/CNPJ e Nome fantasia têm a marcação
      (como no pedido). Marcar também contato e endereço?
- [ ] Ordem das abas: o antigo tinha Processos antes de Contratos; o pedido de 03/12 tem Contratos antes. Mantive o pedido.
- [ ] Documentos de identificação devem aceitar também a imagem do documento (frente/verso), ou isso fica na aba Arquivos?
- [ ] Quem pode inativar/reativar e excluir arquivos (todos os perfis ou só Administrador/Advogado)?
- [ ] Os itens marcados com **[validar]** acima.

### CLI-29 — Aba Processos na página do cliente (11/12/2026)
- Lista **todos os processos dos casos do cliente**: número (ou "Sem número"), título com vara e foro, caso (link), tipo e situação.
- Ordem: os em andamento primeiro (Ativo, Suspenso, Em recurso), depois os arquivados; dentro de cada grupo, do mais novo
  ao mais antigo. Clicar na linha abre o processo; clicar no caso abre o caso.
- Processo é cadastrado sempre dentro de um caso (PRO); por isso a aba não tem botão "Novo processo".
- Perfil sem acesso a Casos e Processos vê o aviso de acesso restrito.

