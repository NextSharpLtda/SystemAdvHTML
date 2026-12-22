# Pendências para a migração ao Blazor

> **Situação:** aberto em 22/12/2026. Pontos que ficam para decidir **durante a migração** para o Blazor/.NET.
> Tudo o que está nos outros arquivos de `regras-de-negocio/` já está decidido; aqui ficam só as escolhas em aberto e as adaptações conhecidas.

## 1. Decisões em aberto

### MIG-01 — Caso × contrato de honorários (`LegalServiceContract`)
- **Protótipo:** a conversão do lead cria um **Caso** (CRM-09). O Caso é o centro do atendimento: processos (PRO-01), financeiro por origem (FIN-01, CON-29),
  prestação de contas (CON-47), contrato assinado ou aceite (CON-33).
- **Blazor hoje:** a conversão cria um **contrato de honorários** (`LegalServiceContract`), com conclusão própria (`legal_service_contract_completion_documents`).
- **Decidir:**
  1. o Caso **substitui** o `LegalServiceContract` (migrar dados e rotas para o modelo do Caso); ou
  2. as duas entidades **convivem** (o contrato de honorários vira o "contrato" dentro do Caso, ligado por `casoId`); ou
  3. o `LegalServiceContract` é **renomeado/estendido** para virar o Caso.
- **Impacto:** tabelas, rotas `/api/casos` × rotas atuais, origem das contas no financeiro (`origem { tipo: 'Caso', id }`), arquivos da conclusão, telas de Casos e Processos.

### MIG-02 — Permissões por função
- Combinado deixar as permissões finas para depois (CRM-13, ACE-04). **Criar desde já** a tabela de perfis/funções (mesmo vazia), para não mudar o banco depois.
- Decidir na migração: lista de funções, quais ações cada uma libera e como o `TenantPageBase` repassa isso aos diálogos.

### MIG-03 — Notificações
- Ficam para o módulo de **Agenda e Tarefas**. A base de eventos (GER-09: versão por entidade, outbox no PostgreSQL, SignalR depois) já está decidida.

## 2. Adaptações conhecidas no CRM do Blazor
O CRM do Blazor (`Features/Crm`, `LeadService`) já existe e precisa mudar para ficar igual ao protótipo (detalhes em `crm.md`):

| Regra decidida | Como está no Blazor hoje |
|---|---|
| Novo lead com um campo só, "Cliente ou novo cliente", + Tipo de pessoa para nome novo (CRM-03) | Campos separados de nome, tipo e CPF/CNPJ |
| Cliente novo criado na conversão só com nome e tipo de pessoa (CRM-09) | Conversão exige CEP, logradouro, número, bairro, cidade e UF |
| Contrato assinado opcional; sem ele o caso nasce "Aguardando contrato" (CRM-07, CRM-09) | `ConvertAsync` exige pelo menos um `SignedContract` |
| Parcelas recalculadas sozinhas; cada parcela exige valor e vencimento; soma diferente só avisa (CRM-08) | Nenhum campo do fechamento é obrigatório |
| Arrastar o cartão muda a etapa, salvo se faltar algo obrigatório (CRM-02) | Não descrito |
| Arrastar para a lixeira abre "Perdido ou Descarte"; as duas ações também no menu ⋮ (CRM-10) | Lixeira sem distinguir perdido e descartado |
| Follow-up vira "Limite atingido" na 3ª tentativa sem resposta (CRM-05) | Estado existe, regra não descrita |
| Êxito do fechamento → card laranja, só informativo, no Financeiro do caso (CRM-09) | Não existe |
| Documentos vão para uma pasta nova do cliente, como se fosse criada à mão (CRM-09) | Copia como `ClientDocument` com categoria "Processo/Contrato: …" |

## 3. Fora do protótipo (fazer direto no Blazor)
- Card "Resultados do CRM" no Dashboard (permissão `overview.dashboard.view_crm_results`).
- Envio real de arquivos ao S3 e prévia pelo endpoint.
- Módulos ainda não prototipados: Painel, Agenda, Tarefas, Modelos, Configurações.
