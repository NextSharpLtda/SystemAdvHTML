# ACE — Acesso e perfis

> **Situação:** RASCUNHO (02/12/2026). Proposta feita durante o protótipo da casca; validar.

## ACE-01 — Perfis de acesso
Todo usuário tem exatamente um perfil: **Administrador**, **Advogado** ou **Estagiário**.

## ACE-02 — Menu conforme o perfil
O menu lateral mostra **somente** os módulos que o perfil pode acessar (regra ACE-04).
Itens sem permissão **não aparecem** (não ficam só desabilitados).
Se todos os itens de um grupo estiverem ocultos, o rótulo do grupo também some.

## ACE-03 — Proteção da tela, não só do menu
Esconder o item do menu não basta. Se o usuário abrir pelo endereço uma tela que seu perfil não acessa,
o sistema mostra **"Acesso restrito"** no lugar do conteúdo, com um botão para voltar ao Painel.
Na implementação real, a API também recusa os dados (o protótipo só simula a parte visual).

## ACE-04 — Matriz de permissões por módulo

| Módulo | Administrador | Advogado | Estagiário |
|---|:---:|:---:|:---:|
| Painel | ✔ | ✔ | ✔ |
| Agenda | ✔ | ✔ | ✔ |
| CRM / Leads | ✔ | ✔ | ✔ |
| Clientes | ✔ | ✔ | ✔ |
| Contratos | ✔ | ✔ | — |
| Processos | ✔ | ✔ | ✔ |
| Modelos | ✔ | ✔ | ✔ |
| Financeiro | ✔ | ✔ | — |
| Configurações | ✔ | — | — |

Esta matriz define só **quem entra em cada módulo**. O que cada perfil pode fazer dentro do módulo
(ex.: Estagiário só consulta, não exclui) será definido nas regras de cada módulo.

## ACE-05 — Aviso de perfil restrito
Quem não tem acesso a todos os módulos vê no Painel a faixa de atenção:
"**PERFIL RESTRITO** — Utilize o menu lateral para acessar somente as áreas disponibilizadas para o seu perfil de acesso."

## Pendências para validar
- [ ] Advogado acessa o Financeiro inteiro ou só o dos próprios contratos?
- [ ] Estagiário acessa CRM / Leads?
- [ ] Existe algum perfil além destes três (ex.: Secretária/Recepção)?
