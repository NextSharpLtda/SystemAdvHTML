# NextJuri — Índice e mapa das regras de negócio

> **Situação:** RASCUNHO. Criado em 02/12/2026 a partir do protótipo navegável.
> As regras vão sendo escritas e ajustadas conforme cada tela é desenhada e aprovada.
> Toda regra tem um código (ex.: `ACE-02`). No protótipo, o elemento que cumpre a regra
> leva `data-regra="ACE-02"` e aparece destacado com o botão **Mostrar anotações**.

## Como ler um código

`PREFIXO-NN` — o prefixo diz o módulo; o número é sequencial dentro do módulo e **nunca é reaproveitado**
(se uma regra cair, o código fica marcado como "revogada").

## Mapa de módulos

| Prefixo | Módulo | Grupo no menu | Página do protótipo | Arquivo de regras | Situação |
|---|---|---|---|---|---|
| GER | Geral e interface (casca, tema, menu) | — | todas | `GER-geral-e-interface.md` | Rascunho |
| ACE | Acesso e perfis | — | todas | `ACE-acesso-e-perfis.md` | Rascunho |
| PAI | Painel | Geral | `index.html` | — | Em construção |
| AGE | Agenda | Geral | `paginas/agenda.html` | — | Em construção |
| CRM | CRM / Leads | Relacionamento | `paginas/crm.html` | — | Em construção |
| CLI | Clientes | (sem grupo, por enquanto) | `paginas/clientes.html`, `paginas/cliente.html` | `clientes.md` | Rascunho — protótipo pronto |
| CON | Casos e Processos (antes "Contratos") | (sem grupo, por enquanto) | `paginas/contratos.html` (lista de casos e de processos), `paginas/contrato.html` (caso) | `casos.md` | Rascunho — protótipo pronto |
| PRO | Processos (dentro de Casos e Processos) | (sem grupo, por enquanto) | `paginas/processo.html`, visão Processos de `paginas/contratos.html` | `processos.md` | Rascunho — protótipo pronto |
| MOD | Modelos | Jurídico | `paginas/modelos.html` | — | Em construção |
| FIN | Financeiro (contas a receber, a pagar e recorrências) | Financeiro | `paginas/contas-receber.html`, `paginas/contas-pagar.html`, `paginas/recorrencias.html` | `financeiro.md` | Rascunho — protótipo pronto (migrado do laboratório em 07/12/2026) |
| CFG | Configurações | Gestão | `paginas/configuracoes.html` | — | Em construção |

## Ordem do menu

Desde 03/12/2026 o menu tem **Clientes** e **Casos e Processos**. Desde 07/12/2026, o grupo **Financeiro** tem **Contas a receber**,
**Contas a pagar** e **Recorrências** (os três usam a permissão `financeiro`). Os demais módulos voltam ao menu conforme forem definidos.
As páginas dos outros módulos foram removidas do protótipo.

## Integrações entre módulos

- **Casos → Financeiro:** só pela porta `assets/js/financeiro-api.js` (CON-21, FIN-01 e FIN-08 a FIN-10). Nenhum módulo mexe nos
  dados do financeiro (`nextjuri.financeiro`) diretamente. A aba do caso e as telas do Financeiro usam os mesmos componentes
  (`financeiro-ui.js`): gaveta de detalhes, diálogos e regras.
- **Arquivos:** componente comum `assets/js/arquivos.js`, usado por Clientes e Contratos (CLI-20, CLI-23).
- **Envolvidos e etiquetas:** componente comum `assets/js/campos.js`, usado por Caso e Processo (CON-37, CON-38, PRO-05).
- **Processo → Caso:** o processo lê cliente e contrato do caso; não guarda cópia (PRO-03, PRO-04).

## Pendências para validar

- [ ] Grupos e ordem do menu quando os outros módulos voltarem.
- [ ] Matriz de permissões por perfil (ver `ACE-acesso-e-perfis.md`, regra ACE-04).
