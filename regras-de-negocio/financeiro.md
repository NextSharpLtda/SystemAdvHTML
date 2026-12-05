# FIN — Financeiro (contas a receber)

> **Situação:** RASCUNHO, criado em 03/12/2026. A tela Contas a receber ainda não existe; estas regras já valem
> dentro do contrato ("mini financeiro"), pelos arquivos `assets/js/financeiro-api.js` (regras) e
> `assets/js/financeiro-ui.js` (telas reaproveitáveis).

## Princípio
**Cada módulo é dono do que combinou; o financeiro é dono só do dinheiro.** Regras de receber, alterar, cancelar e estornar
ficam só no financeiro. O contrato (e no futuro lead, mensalista e acordo) só chama a porta.

### FIN-01 — Origem
Toda conta guarda a origem (tipo, id, grupo, descrição), a natureza, o recebedor material (Escritório ou Cliente) e o
tipo de valor (**receita** ou **valor de terceiros**).

### FIN-02 — Situação (calculada, nunca gravada)
Aberta · Vencida (aberta com vencimento antes de hoje, horário de Brasília) · Parcialmente recebida · Recebida · Cancelada.

### FIN-03 — Receber
Data do recebimento (não pode ser futura), valor (> 0 e até o saldo) e forma de pagamento (obrigatória); observação opcional.
Valor menor que o saldo = recebimento parcial: a conta continua aberta com recebido e saldo.
O "recebido do período" conta pela **data do recebimento**, não pelo vencimento.

### FIN-04 — Estornar
Anula um recebimento, com motivo obrigatório. É **correção de lançamento errado**, não devolução de dinheiro.
O recebimento continua no histórico (riscado) e a conta volta a ficar em aberto.

### FIN-05 — Trava (regra única)
Conta **cancelada** ou **com recebimento ativo** não pode ser alterada nem cancelada:
"Já tem recebimento. Para alterar ou cancelar, estorne o recebimento antes."

### FIN-06 — Alterar
Valor e/ou vencimento, só sem trava, com motivo obrigatório; histórico guarda antes → depois.

### FIN-07 — Cancelar parcela
Só sem trava; motivo de 5 a 500 caracteres. A conta fica "Cancelada" e continua no histórico.

### FIN-08 — Cancelar lançamento (tudo ou nada)
Cancela todas as contas vivas de uma origem de uma vez, com motivo — **só se nenhuma tiver recebimento ativo**.
Se alguma tiver, recusa e diz quais.

### FIN-09 — Adicionar parcela
Entra no último lote da origem, com o próximo número (e o "de N" das demais é atualizado). Motivo obrigatório.

### FIN-10 — Cancelar pela origem (cancelamento do contrato)
Cancela só as contas abertas e sem recebimento; as que têm recebimento parcial continuam, com o saldo.

### FIN-11 — Histórico
Toda conta tem histórico: criação, recebimentos, estornos, alterações e cancelamentos — quem, quando e motivo.

## Pendências
- [ ] Valor de terceiros (parte do cliente): como fica o repasse ao cliente?
- [ ] Recebimentos em lote e reclassificação de modalidade (sistema antigo) entram na tela Contas a receber.
