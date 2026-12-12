# ACE — Acesso e perfis

> **Situação:** em vigor em 12/12/2026. As permissões por função ficam para o fim, com os próximos módulos.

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
| Casos e Processos | ✔ | ✔ | — |
| Modelos | ✔ | ✔ | ✔ |
| Financeiro (contas a receber e a pagar, recorrências, valores de clientes) | ✔ | ✔ | — |
| Configurações | ✔ | — | — |

Esta matriz define só **quem entra em cada módulo**. Painel, Agenda, CRM, Modelos e Configurações ainda não existem no protótipo.
Na página do caso, a aba Financeiro (contas) aparece só para quem tem o Financeiro; Despesas do caso aparece para quem tem Casos.
O que cada perfil pode fazer dentro do módulo (ex.: Estagiário só consulta) será definido no fim (ver Pendências).

## ACE-05 — Aviso de perfil restrito
Quem não tem acesso a todos os módulos vê no Painel a faixa de atenção:
"**PERFIL RESTRITO** — Utilize o menu lateral para acessar somente as áreas disponibilizadas para o seu perfil de acesso."

## Pendências para validar
- **Permissões por função — definir no fim, módulo a módulo** (decidido em 08/12 e reafirmado em 12/12/2026). Funções a cobrir:
  lançar/excluir despesa do caso (CON-45), cadastrar área jurídica (FIN-41/CON-44), registrar recebimento/pagamento, cancelar e
  estornar, recorrências, mudar área no financeiro (CON-46), inativar cliente com pendências (CLI-07), concluir/reabrir caso.
  Até lá vale a ACE-04 (financeiro inteiro para quem tem o módulo Financeiro).
- [ ] Advogado acessa o Financeiro inteiro ou só o dos próprios casos?
- [ ] Estagiário acessa CRM / Leads?
- [ ] Existe algum perfil além destes três (ex.: Secretária/Recepção)?
