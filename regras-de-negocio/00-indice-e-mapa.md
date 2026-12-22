# NextJuri — Índice e mapa das regras de negócio

> **Situação:** regras em vigor em 12/12/2026, escritas a partir do protótipo navegável.
> Regras substituídas são **removidas** dos documentos (o histórico fica no Git).
> Toda regra tem um código (ex.: `ACE-02`). No protótipo, o elemento que cumpre a regra
> leva `data-regra="ACE-02"` e aparece destacado com o botão **Mostrar anotações**.

## Como ler um código

`PREFIXO-NN` — o prefixo diz o módulo; o número é sequencial dentro do módulo e **nunca é reaproveitado**
(se uma regra cair, o código some do documento e não volta a ser usado).

## Mapa de módulos

| Prefixo | Módulo | Grupo no menu | Página do protótipo | Arquivo de regras | Situação |
|---|---|---|---|---|---|
| GER | Geral e interface (casca, tema, menu) | — | todas | `GER-geral-e-interface.md` | Rascunho |
| ACE | Acesso e perfis | — | todas | `ACE-acesso-e-perfis.md` | Rascunho |
| PAI | Painel | Geral | `index.html` | — | Em construção |
| AGE | Agenda | Geral | `paginas/agenda.html` | — | Em construção |
| CRM | CRM / Leads | (sem grupo, por enquanto) | `paginas/crm-leads.html` (Pipeline, Follow-ups, Lixeira), `paginas/crm-resultados.html` | `crm.md` | Protótipo pronto (rascunho) |
| CLI | Clientes | (sem grupo, por enquanto) | `paginas/clientes.html`, `paginas/cliente.html` | `clientes.md` | Protótipo pronto |
| CON | Casos e Processos | (sem grupo, por enquanto) | `paginas/contratos.html` (lista de casos e de processos), `paginas/contrato.html` (caso), `paginas/prestacao-contas.html` | `casos.md` | Protótipo pronto |
| PRO | Processos (dentro de Casos e Processos) | (sem grupo, por enquanto) | `paginas/processo.html`, visão Processos de `paginas/contratos.html` | `processos.md` | Protótipo pronto |
| MOD | Modelos | Jurídico | `paginas/modelos.html` | — | Em construção |
| FIN | Financeiro (contas a receber, a pagar, recorrências e valores de clientes) | Financeiro | `paginas/contas-receber.html`, `paginas/contas-pagar.html`, `paginas/recorrencias.html`, `paginas/valores-clientes.html` | `financeiro.md` | Protótipo pronto |
| CFG | Configurações | Gestão | `paginas/configuracoes.html` | — | Em construção |

## Pendências para a migração

O que ainda vai ser decidido durante a migração ao Blazor (Caso × contrato de honorários, permissões, notificações) e as adaptações conhecidas do CRM estão em `pendencias-migracao.md` (MIG-xx).

## Ordem do menu

O menu tem **CRM**, **Clientes**, **Casos e Processos** e o grupo **Financeiro**: **Contas a receber**, **Contas a pagar**, **Recorrências** e
**Valores de clientes** (todos com a permissão `financeiro`). Os demais módulos entram no menu conforme forem definidos.

## Integrações entre módulos

- **Casos e Processos → Financeiro:** o caso e o processo não guardam dinheiro; lançam e consultam só pela porta
  `assets/js/financeiro-api.js` (CON-21, FIN-46). A aba Financeiro do caso e do processo e as telas do Financeiro usam os mesmos
  componentes (`financeiro-ui.js`): formulários, painéis, gaveta de detalhes e regras.
- **Clientes → Financeiro:** o devedor que é cliente acompanha o cadastro (FIN-44); inativar avisa pendências (CLI-07).
- **Mesmo registro em várias abas/usuários:** versão por registro, junção de alterações e módulo único de eventos (GER-09).
- **Arquivos:** componente comum `assets/js/arquivos.js`, usado por Clientes e Casos (CLI-20, CLI-23).
- **Envolvidos e etiquetas:** componente comum `assets/js/campos.js`, usado por Caso e Processo (CON-37, CON-38, PRO-05).
- **Processo → Caso:** o processo lê cliente e contrato do caso; não guarda cópia (PRO-03, PRO-04).

## Pendências para validar

- [ ] Grupos e ordem do menu quando os outros módulos voltarem.
- [ ] Permissões por função: definidas no fim, com os próximos módulos (ACE).
- [ ] Notificações: definidas com os módulos de Agenda e Tarefas.
