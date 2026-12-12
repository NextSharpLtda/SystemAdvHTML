/* =========================================================================
   NextJuri — PORTA E NÚCLEO DO FINANCEIRO (contas a receber e a pagar)
   Regras: regras-de-negocio/financeiro.md (FIN-xx). Migrado em 07/12/2026 do
   laboratório "NextJuri_Contas_a_Receber_Laboratorio.html" (FinancialModule):
   as regras e os cálculos são os de lá; os nomes seguem o NextJuri.

   Nenhum outro arquivo mexe nos dados do financeiro: telas e módulos só chamam
   estas funções. No Blazor isto vira a interface IFinanceiroService.

   MODELO (localStorage "nextjuri.financeiro")
     conta        { id CT-, fluxo 'receber'|'pagar', descricao, pessoa, clienteId, criadaEm, origemCadastro,
                    recorrenciaId, ocorrenciaChave, ocorrenciaVencimento, vencimentoManual, modalidadePadrao,
                    origem {tipo,id,grupo,descricao} (vínculo com caso), natureza, tipoValor 'receita'|'terceiros', area }
     titulo       { id T-, contaId, numero, valor, vencimento, modalidade, recebedor, cancelado, cancelamento {data,motivo,em,por} }
     recebimento  { id PG-, tituloId, valor, data, forma, em, por, estorno {id EST-, valor, data, motivo, em, por} }
     recorrencia  { id REC-, fluxo, pessoa, clienteId, descricao, valor, primeiroVencimento, inicioAutomatico,
                    periodicidade, periodicidadeOriginal, terminoVigencia, modalidade, proximaRevisao,
                    encerradaEm, motivoEncerramento, encerramentoProgramado, criadaEm, calendarios[], termosAnteriores[] }
     evento       { id EV-, em, acao, detalhe, por, contaId, tituloId, recorrenciaId }   (auditoria)
   Tudo o que é total, saldo e situação é CALCULADO, nunca gravado (FIN-13).

   PORTA DO CASO (compatível com o que o contrato já chamava):
     gerarContasReceber, consultarPorOrigem, cancelarAbertasDaOrigem, cancelarLancamento, adicionarParcela,
     registrarBaixa, estornarBaixa, editarConta, cancelarConta, historico, obterConta
   AÇÕES DAS TELAS: criarConta, adicionarTitulo, alterarModalidadeConta, editarTitulo, aplicarDesconto,
     registrarRecebimento, estornarRecebimento, cancelar, criarRecorrencia, editarRecorrencia,
     reprogramarVencimento, alterarPeriodicidade, encerrarRecorrencia, cancelarEncerramentoProgramado, anteciparOcorrencia
   LEITURA (não altera nada): FinanceiroAPI.consulta.*
   Toda ação devolve { ok:true, ... } ou { ok:false, erro:'mensagem' }.
   ========================================================================= */
(function () {
  'use strict';

  var CHAVE = 'financeiro';
  var FORMAS = ['Pix', 'Transferência bancária', 'Boleto', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro', 'Cheque', 'Depósito judicial / alvará'];
  var PERIODICIDADES = ['Semanal', 'Quinzenal', 'Mensal', 'Bimestral', 'Trimestral', 'Semestral', 'Anual'];
  var PASSO = { Semanal: 7, Quinzenal: 15, Mensal: 1, Bimestral: 2, Trimestral: 3, Semestral: 6, Anual: 12 };
  var MODALIDADES_PADRAO = {
    receber: ['Honorários', 'Honorários de êxito', 'Honorários de sucumbência', 'Assessoria mensal', 'Reembolso de despesas', 'Valor do cliente (repasse)'],
    pagar: ['Aluguel', 'Custas', 'Software', 'Serviços', 'Despesas de processo']
  };
  /* PRÉVIA 09/12/2026: lançamento feito direto no caso — natureza → grupo da origem (cores, agrupamento e Valores de clientes) */
  var GRUPO_DA_NATUREZA = { 'Honorário contratual': 'contratual', 'Honorário de êxito': 'exito', 'Honorário sucumbencial': 'sucumbencia',
    'Valor destinado ao cliente': 'cliente', 'Reembolso de despesas': 'reembolso' };
  /* Natureza do lançamento do caso → modalidade do título */
  var MODALIDADE_DA_NATUREZA = {
    'Honorário contratual': 'Honorários', 'Honorário de êxito': 'Honorários de êxito', 'Honorário contratual de êxito': 'Honorários de êxito',
    'Honorário sucumbencial': 'Honorários de sucumbência', 'Valor destinado ao cliente': 'Valor do cliente (repasse)',
    'Reembolso de despesas': 'Reembolso de despesas'
  };
  /* Vocabulário de cada fluxo (a receber × a pagar) */
  var LEX = {
    receber: { modulo: 'Contas a receber', pessoa: 'Devedor', pessoaPede: 'Informe o devedor.', recebido: 'Recebido', saldo: 'A receber',
      recebimentos: 'Recebimentos', registrar: 'Registrar recebimento', valorRecebido: 'Valor recebido', dataRecebimento: 'Data efetiva do recebimento',
      titulos: 'Títulos a receber', tituloCab: 'Título a receber', palavra: 'Recebimento', estornar: 'Estornar recebimento', obrigacao: 'cobrança',
      notaContas: 'Cada conta representa uma cobrança, com um ou vários títulos vinculados.', notaTitulos: 'Obrigações individuais. O saldo resulta dos recebimentos registrados.',
      buscaConta: 'Conta, cliente ou descrição', buscaTitulo: 'Título, conta ou devedor', buscaRecorrencia: 'Recorrência, devedor ou descrição',
      projecao: 'O que entrou, o que ainda entra e o que já venceu.', notaRecebido: 'Líquido no período, pela data do recebimento.',
      plural: 'recebimentos', nenhumEstorno: 'Nenhum recebimento vigente será estornado.', regraLead: 'Defina os dados das cobranças recorrentes.' },
    pagar: { modulo: 'Contas a pagar', pessoa: 'Credor', pessoaPede: 'Informe o credor.', recebido: 'Pago', saldo: 'A pagar',
      recebimentos: 'Pagamentos', registrar: 'Registrar pagamento', valorRecebido: 'Valor pago', dataRecebimento: 'Data efetiva do pagamento',
      titulos: 'Títulos a pagar', tituloCab: 'Título a pagar', palavra: 'Pagamento', estornar: 'Estornar pagamento', obrigacao: 'obrigação',
      notaContas: 'Cada conta representa uma obrigação, com um ou vários títulos vinculados.', notaTitulos: 'Obrigações individuais. O saldo resulta dos pagamentos registrados.',
      buscaConta: 'Conta, fornecedor ou descrição', buscaTitulo: 'Título, conta ou credor', buscaRecorrencia: 'Recorrência, credor ou descrição',
      projecao: 'O que saiu, o que ainda sai e o que já venceu.', notaRecebido: 'Líquido no período, pela data do pagamento.',
      plural: 'pagamentos', nenhumEstorno: 'Nenhum pagamento vigente será estornado.', regraLead: 'Defina os dados das obrigações recorrentes.' }
  };
  function lex(fluxo) { return LEX[fluxo === 'pagar' ? 'pagar' : 'receber']; }

  /* ---------- Utilitários ---------- */
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function centavos(v) { return Math.round((Number(v) || 0) * 100); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function agoraISO() { return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19); }   /* horário de Brasília */
  function hoje() { return agoraISO().slice(0, 10); }
  function usuario() {
    if (window.NJArquivos) return NJArquivos.usuarioAtual();
    var us = (window.NJ_MOCK && NJ_MOCK.usuarios) || {}, p = window.NJ ? NJ.perfil : 'administrador';
    return us[p] ? us[p].nome : 'Usuário';
  }
  function uid(p) { return p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }
  function din(v) { return window.NJ ? NJ.fmt.dinheiro(v) : 'R$ ' + r2(v).toFixed(2); }
  function dt(v) { if (!v) return '—'; var p = String(v).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(v); }
  function lc(s) { return String(s || '').toLocaleLowerCase('pt-BR'); }
  function dataValida(v) {
    return /^\d{4}-\d{2}-\d{2}$/.test(v || '') && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
  }
  function valorValido(v) { var n = Number(v); return Number.isFinite(n) && n > 0 ? r2(n) : null; }
  function maior(lista) { return lista.filter(Boolean).sort().pop(); }
  function Falha(msg) { this.message = msg; }
  function exigir(teste, msg) { if (!teste) throw new Falha(msg); }
  /* Executa uma ação: erros de regra viram { ok:false, erro } */
  function acao(fn) {
    return function () {
      try { return fn.apply(null, arguments); }
      catch (e) { if (e instanceof Falha) return { ok: false, erro: e.message }; throw e; }
    };
  }

  /* ---------- Datas (âncora mensal sem deriva — FIN-24) ---------- */
  function primeiroDoMes(iso) { return iso.slice(0, 7) + '-01'; }
  function somarDias(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function somarMeses(iso, n) {
    var p = iso.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1 + n, 1, 12));
    var ano = d.getUTCFullYear(), mes = d.getUTCMonth() + 1, ultimo = new Date(Date.UTC(ano, mes, 0, 12)).getUTCDate();
    return ano + '-' + String(mes).padStart(2, '0') + '-' + String(Math.min(p[2], ultimo)).padStart(2, '0');
  }
  function diaNoMes(data, dia) {
    var mes = primeiroDoMes(data), ultimo = Number(somarDias(somarMeses(mes, 1), -1).slice(-2));
    return mes.slice(0, 8) + String(Math.min(dia, ultimo)).padStart(2, '0');
  }
  function limitesMes(iso) { var ini = primeiroDoMes(iso); return { de: ini, ate: somarDias(somarMeses(ini, 1), -1) }; }
  function limitesSemana(iso) {
    var dow = new Date(iso + 'T12:00:00Z').getUTCDay(), de = somarDias(iso, dow === 0 ? -6 : 1 - dow);
    return { de: de, ate: somarDias(de, 6) };
  }
  function limitesAno(iso) { return { de: iso.slice(0, 4) + '-01-01', ate: iso.slice(0, 4) + '-12-31' }; }

  /* =====================================================================
     ARMAZENAMENTO — leitura com cache; gravação sempre a partir do mais recente
     ===================================================================== */
  function vazio() { return { versao: 1, contas: [], titulos: [], recebimentos: [], recorrencias: [], eventos: [], modalidades: [] }; }
  function valido(s) { return s && s.versao === 1 && ['contas', 'titulos', 'recebimentos', 'recorrencias', 'eventos'].every(function (k) { return Array.isArray(s[k]); }); }
  var cache = { bruto: null, estado: null };
  function lerBruto() { try { return window.localStorage.getItem('nextjuri.' + CHAVE); } catch (e) { return null; } }
  function inicial() {
    /* Primeira abertura: converte as contas do formato antigo (uma "conta" por parcela) e junta os exemplos */
    var legado = NJ.store.get('contasReceber', null);
    var base = Array.isArray(legado) ? legado : ((window.NJ_MOCK && NJ_MOCK.contasReceber) || []);
    var s = migrarLegado(copia(base));
    if (!NJ.store.get('dadosZerados', false) && window.NJ_MOCK && typeof NJ_MOCK.financeiroExemplo === 'function') {
      var ex = NJ_MOCK.financeiroExemplo({ hoje: hoje(), somarMeses: somarMeses, somarDias: somarDias, diaNoMes: diaNoMes, primeiroDoMes: primeiroDoMes });
      ['contas', 'titulos', 'recebimentos', 'recorrencias', 'eventos'].forEach(function (k) { s[k] = s[k].concat(ex[k] || []); });
    }
    NJ.store.set(CHAVE, s);
    return s;
  }
  /* 09/12/2026: "Honorário contratual de êxito" passou a se chamar "Honorário de êxito" — renomeia o que já estava gravado */
  function renomearNaturezas(s) {
    var mudou = false, ANT = 'Honorário contratual de êxito', NOVO = 'Honorário de êxito';
    s.contas.forEach(function (c) {
      if (c.natureza === ANT) { c.natureza = NOVO; mudou = true; }
      if (c.descricao && c.descricao.indexOf(ANT) >= 0) { c.descricao = c.descricao.split(ANT).join(NOVO); mudou = true; }
    });
    return mudou;
  }
  /* Integração 11/12/2026 (FIN-44): o devedor que É cliente acompanha o cadastro do cliente.
     "pessoaClienteId" diz que o devedor é aquele cliente (pode ser outra pessoa: parte contrária, seguradora...).
     Renomeou o cliente → o devedor e a descrição da origem ("Caso 0001 · Nome") passam a mostrar o nome atual;
     o nome antigo fica na auditoria da conta. */
  function normNome(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function sincronizarNomes(s) {
    var mudou = false, cacheNomes = {};
    function nomeDe(id) { if (!(id in cacheNomes)) cacheNomes[id] = nomeCliente(id); return cacheNomes[id]; }
    function acertar(o, tipo) {
      if ((o.fluxo || 'receber') !== 'receber') return;
      if (!('pessoaClienteId' in o)) { o.pessoaClienteId = o.clienteId && normNome(o.pessoa) === normNome(nomeDe(o.clienteId)) ? o.clienteId : null; mudou = true; }
      var escopo = tipo === 'conta' ? { contaId: o.id } : { recorrenciaId: o.id };
      if (o.pessoaClienteId) {
        var n = nomeDe(o.pessoaClienteId);
        if (n && o.pessoa !== n) { evento(s, 'Devedor atualizado', '"' + o.pessoa + '" → "' + n + '" (o cadastro do cliente mudou)', escopo); o.pessoa = n; mudou = true; }
      }
      if (o.origem && o.origem.tipo === 'Caso' && o.clienteId && o.origem.descricao) {
        var partes = String(o.origem.descricao).split(' · '), nc = nomeDe(o.clienteId);
        if (partes.length >= 2 && nc && partes[1] !== nc) { partes[1] = nc; o.origem.descricao = partes.join(' · '); mudou = true; }
      }
    }
    s.contas.forEach(function (c) { acertar(c, 'conta'); });
    s.recorrencias.forEach(function (r) { acertar(r, 'recorrencia'); });
    return mudou;
  }
  function lerClientesBruto() { try { return window.localStorage.getItem('nextjuri.clientes'); } catch (e) { return null; } }
  var conciliadoEm = '';
  function ler() {
    var bruto = lerBruto(), cliBruto = lerClientesBruto();
    if (bruto !== null && bruto === cache.bruto && cliBruto === cache.cliBruto && cache.estado && conciliadoEm === hoje()) return cache.estado;
    var s = null; try { s = bruto ? JSON.parse(bruto) : null; } catch (e) { s = null; }
    if (!valido(s)) { s = inicial(); bruto = lerBruto(); }
    if (renomearNaturezas(s)) { NJ.store.set(CHAVE, s); bruto = lerBruto(); }
    if (sincronizarNomes(s)) { NJ.store.set(CHAVE, s); bruto = lerBruto(); }
    cache = { bruto: bruto, cliBruto: cliBruto, estado: s };
    /* FIN-39: uma vez por dia (por tela aberta), faz o papel da rotina do servidor e gera as ocorrências do mês corrente que faltam */
    if (conciliadoEm !== hoje()) {
      var c = JSON.parse(bruto);
      if (reconciliar(c)) gravar(c, true);
      conciliadoEm = hoje();
    }
    return cache.estado;
  }
  function paraAlterar() { ler(); return JSON.parse(cache.bruto || JSON.stringify(cache.estado)); }
  function gravar(s, jaConciliado) {
    if (!jaConciliado) reconciliar(s);                    /* toda gravação mantém o mês corrente gerado (FIN-39) */
    if (!NJ.store.set(CHAVE, s)) throw new Falha('Não foi possível gravar no navegador. Nenhuma alteração foi aplicada.');
    cache = { bruto: lerBruto(), estado: s };
    return true;
  }
  function evento(s, acaoTxt, detalhe, escopo, por) {
    var ev = { id: uid('EV'), em: agoraISO(), acao: acaoTxt, detalhe: detalhe || '', por: por || usuario() };
    Object.keys(escopo || {}).forEach(function (k) { if (escopo[k]) ev[k] = escopo[k]; });
    s.eventos.unshift(ev);
  }
  function escopoTitulo(t) { return { tituloId: t.id, contaId: t.contaId }; }

  /* ---------- Conversão das contas antigas (uma parcela por registro) ---------- */
  function migrarLegado(lista) {
    var s = vazio(), porLote = {};
    var formas = { 'Transferência': 'Transferência bancária', 'Não informada': '' };
    lista.forEach(function (c) {
      if (c.origem && c.origem.tipo === 'Contrato') { c.origem.tipo = 'Caso'; if (c.origem.descricao) c.origem.descricao = c.origem.descricao.replace(/^Contrato /, 'Caso '); }
      var grupo = c.grupo || (c.origem && c.origem.grupo) || 'contratual';
      var natureza = c.natureza || 'Honorário contratual';
      var lote = c.lote || ('L-' + c.id);
      var conta = porLote[lote];
      if (!conta) {
        var origem = c.origem ? copia(c.origem) : null; if (origem) origem.grupo = origem.grupo || grupo;
        conta = porLote[lote] = { id: String(lote), fluxo: 'receber',          /* o id da conta é o "lote" que o caso já guardou */
          descricao: natureza + (origem && origem.descricao ? ' · ' + origem.descricao.split(' · ')[0] : ''),
          pessoa: nomeCliente(c.clienteId) || (origem && origem.descricao ? origem.descricao.split(' · ')[1] || '' : ''), clienteId: c.clienteId || null, pessoaClienteId: c.clienteId || null,
          criadaEm: String(c.criadaEm || hoje()).slice(0, 10), origemCadastro: origem ? origem.tipo : 'Cadastro direto',
          recorrenciaId: null, ocorrenciaChave: null, modalidadePadrao: MODALIDADE_DA_NATUREZA[natureza] || 'Honorários',
          origem: origem, natureza: natureza, tipoValor: c.tipoValor || 'receita', area: c.modalidade || '' };
        s.contas.push(conta);
        s.eventos.push({ id: uid('EV'), em: c.criadaEm || agoraISO(), acao: 'Conta criada', detalhe: 'Lançada pelo ' + ((origem && origem.descricao) || 'caso') + '.', por: 'Sistema', contaId: conta.id });
      }
      var t = { id: 'T-' + String(c.id).replace(/[^A-Za-z0-9]/g, '').toUpperCase(), contaId: conta.id, numero: c.numero || 1, valor: r2(c.valor), vencimento: c.vencimento,
        modalidade: conta.modalidadePadrao, recebedor: c.recebedor || 'escritorio', cancelado: !!c.cancelada };
      if (c.cancelada) t.cancelamento = { data: String(c.canceladaEm || hoje()).slice(0, 10), motivo: c.motivoCancelamento || '', em: c.canceladaEm || agoraISO(), por: c.canceladaPor || 'Sistema' };
      s.titulos.push(t);
      s.eventos.push({ id: uid('EV'), em: c.criadaEm || agoraISO(), acao: 'Título criado', detalhe: din(t.valor) + ' · Vencimento ' + dt(t.vencimento), por: 'Sistema', contaId: conta.id, tituloId: t.id });
      (c.baixas || []).forEach(function (b, i) {
        var pg = { id: 'PG-' + String(b.id || (t.id + i)).replace(/[^A-Za-z0-9]/g, '').toUpperCase(), tituloId: t.id, valor: r2(b.valor), data: b.data,
          forma: formas[b.forma] !== undefined ? formas[b.forma] : (b.forma || ''), em: b.em || (b.data + 'T12:00:00'), por: b.por || 'Sistema' };
        if (b.estorno) pg.estorno = { id: uid('EST'), valor: pg.valor, data: String(b.estorno.em || hoje()).slice(0, 10), motivo: b.estorno.motivo || '', em: b.estorno.em, por: b.estorno.por };
        s.recebimentos.push(pg);
        s.eventos.push({ id: uid('EV'), em: pg.em, acao: 'Recebimento registrado', detalhe: pg.id + ' · ' + din(pg.valor) + ' · Data efetiva ' + dt(pg.data) + (pg.forma ? ' · ' + pg.forma : ''), por: pg.por, contaId: conta.id, tituloId: t.id });
        if (pg.estorno) s.eventos.push({ id: uid('EV'), em: pg.estorno.em || agoraISO(), acao: 'Recebimento estornado', detalhe: pg.estorno.id + ' · ' + din(pg.valor) + ' · ' + pg.estorno.motivo, por: pg.estorno.por || 'Sistema', contaId: conta.id, tituloId: t.id });
      });
      if (t.cancelado) s.eventos.push({ id: uid('EV'), em: t.cancelamento.em, acao: 'Título cancelado', detalhe: t.cancelamento.motivo, por: t.cancelamento.por, contaId: conta.id, tituloId: t.id });
    });
    s.eventos.sort(function (a, b) { return String(b.em).localeCompare(String(a.em)); });
    return s;
  }
  function nomeCliente(id) {
    if (id == null) return '';
    var lista = (window.NJClientes && NJClientes.carregar) ? NJClientes.carregar() : (NJ.store.get('clientes', null) || (window.NJ_MOCK && NJ_MOCK.clientes) || []);
    var c = lista.filter(function (x) { return String(x.id) === String(id); })[0];
    if (!c) return '';
    return window.NJClientes && NJClientes.nomeProprio ? NJClientes.nomeProprio(c.nome) : c.nome;
  }

  /* =====================================================================
     CÁLCULOS DERIVADOS (FIN-13) — recebem o estado "s"
     ===================================================================== */
  function achar(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function titulosDa(s, c) { return s.titulos.filter(function (t) { return t.contaId === c.id; }).sort(function (a, b) { return (a.numero || 0) - (b.numero || 0); }); }
  function recebimentosDo(s, t) { return s.recebimentos.filter(function (r) { return r.tituloId === t.id; }); }
  function recebido(s, t) { return r2(recebimentosDo(s, t).reduce(function (a, r) { return a + (r.estorno ? 0 : Number(r.valor)); }, 0)); }
  function saldo(s, t) { return t.cancelado ? 0 : r2(t.valor - recebido(s, t)); }
  function situacaoTitulo(s, t) {
    if (t.cancelado) return 'Cancelado';
    if (saldo(s, t) <= 0) return 'Quitado';
    if (recebido(s, t) > 0) return 'Parcial';
    return t.vencimento < hoje() ? 'Vencido' : 'Aberto';
  }
  function contaCancelada(s, c) { var ts = titulosDa(s, c); return ts.length > 0 && ts.every(function (t) { return t.cancelado; }); }
  function totalAtivo(s, c) { return r2(titulosDa(s, c).filter(function (t) { return !t.cancelado; }).reduce(function (a, t) { return a + Number(t.valor); }, 0)); }
  function recebidoConta(s, c) { return r2(titulosDa(s, c).reduce(function (a, t) { return a + recebido(s, t); }, 0)); }
  function saldoConta(s, c) { return r2(totalAtivo(s, c) - recebidoConta(s, c)); }
  function modalidadeConta(s, c) {
    if (c.modalidadePadrao != null) return c.modalidadePadrao;
    var ativos = titulosDa(s, c).filter(function (t) { return !t.cancelado; });
    return ativos.length ? (ativos[ativos.length - 1].modalidade || '') : '';
  }
  function situacaoConta(s, c) {
    var ts = titulosDa(s, c);
    if (ts.length && ts.every(function (t) { return t.cancelado; })) return 'Cancelada';
    var ativos = ts.filter(function (t) { return !t.cancelado; });
    if (ativos.length && ativos.every(function (t) { return saldo(s, t) <= 0; })) return 'Quitada';
    if (ativos.some(function (t) { return recebido(s, t) > 0; })) return 'Parcial';
    if (ativos.some(function (t) { return t.vencimento < hoje(); })) return 'Vencida';
    return 'Aberta';
  }
  function ultimoRecebimento(s, titulos) {
    var u = '';
    titulos.forEach(function (t) { recebimentosDo(s, t).forEach(function (r) { if (!r.estorno && r.data > u) u = r.data; }); });
    return u;
  }

  /* =====================================================================
     RECORRÊNCIAS — calendário (FIN-23 a FIN-33)
     ===================================================================== */
  function situacaoRecorrencia(r) {
    var h = hoje();
    if (r.encerradaEm && r.encerradaEm <= h) return 'Encerrada';
    if (r.terminoVigencia && r.terminoVigencia < h) return 'Encerrada';
    if (r.encerramentoProgramado && r.encerramentoProgramado < h) return 'Encerrada';
    return 'Ativa';
  }
  function termosEm(r, venc) { return (r.termosAnteriores || []).filter(function (x) { return venc < x.ate; })[0] || r; }
  function vencimentoDoCalendario(inicio, periodicidade, indice, dia) {
    var deslocamento = PASSO[periodicidade] * indice;
    if (periodicidade === 'Semanal' || periodicidade === 'Quinzenal') return somarDias(inicio, deslocamento);
    return dia ? diaNoMes(somarMeses(primeiroDoMes(inicio), deslocamento), dia) : somarMeses(inicio, deslocamento);
  }
  /* Ocorrências previstas entre "de" e "ate" (inclusive), com identidade estável (FIN-23) */
  function ocorrencias(r, de, ate) {
    var lista = [];
    var cals = [{ inicio: r.primeiroVencimento, periodicidade: r.periodicidadeOriginal || r.periodicidade, dia: r.diaVencimento || undefined, chave: '' }].concat(r.calendarios || []);
    var fim = [r.encerradaEm, r.encerramentoProgramado, ate, (r.termosAnteriores && r.termosAnteriores.length) ? '' : r.terminoVigencia].filter(Boolean).sort()[0];
    cals.forEach(function (cal, pos) {
      var seguinte = cals[pos + 1], proximo = seguinte ? (seguinte.corte || seguinte.inicio) : null;
      if (cal.inicio > fim || (proximo && cal.inicio >= proximo)) return;
      var passo = PASSO[cal.periodicidade], mensal = !(cal.periodicidade === 'Semanal' || cal.periodicidade === 'Quinzenal');
      var meses = (Number(de.slice(0, 4)) - Number(cal.inicio.slice(0, 4))) * 12 + Number(de.slice(5, 7)) - Number(cal.inicio.slice(5, 7));
      var dias = (Date.parse(de) - Date.parse(cal.inicio)) / 86400000;
      var primeiro = Math.max(0, Math.floor((mensal ? meses : dias) / passo) - 1);
      for (var n = primeiro; n < primeiro + 150000; n++) {
        var venc = vencimentoDoCalendario(cal.inicio, cal.periodicidade, n, cal.dia);
        if (venc > fim || (proximo && venc >= proximo)) break;
        var termino = termosEm(r, venc).terminoVigencia;
        if (venc >= de && (!termino || venc <= termino)) {
          var ordinal = n + (cal.deslocamento || 0), serie = cal.chave;
          lista.push({ n: n, venc: venc, chave: r.id + '#' + (serie ? serie + '-' : '') + ordinal, serie: serie, ordinal: ordinal,
            periodicidade: cal.periodicidade, reprogramada: !!cal.corte, cobertaPor: cal.cobertas ? cal.cobertas[ordinal] : undefined });
        }
      }
    });
    return lista;
  }
  function dataOcorrencia(c, r) {
    if (c.ocorrenciaVencimento) return c.ocorrenciaVencimento;
    var idx = c.ocorrenciaChave ? c.ocorrenciaChave.split('#')[1] : '';
    return idx && /^\d+$/.test(idx) ? vencimentoDoCalendario(r.primeiroVencimento, r.periodicidadeOriginal || r.periodicidade, Number(idx)) : '';
  }
  function contasDaRecorrencia(s, r) { return s.contas.filter(function (c) { return c.recorrenciaId === r.id; }); }
  /* A ocorrência já virou conta? (sem dupla contagem — FIN-34) */
  function ocorrenciaExistente(s, r, item) {
    var geradas = s.contas.filter(function (c) { return c.recorrenciaId === r.id && c.ocorrenciaChave; });
    var porChave = geradas.filter(function (c) { return c.ocorrenciaChave === item.chave || c.id === item.cobertaPor; })[0];
    if (porChave) return porChave;
    if (!item.reprogramada) return geradas.filter(function (c) { return dataOcorrencia(c, r) === item.venc; })[0] || null;
    if (item.periodicidade === 'Mensal') return geradas.filter(function (c) { return primeiroDoMes(dataOcorrencia(c, r) || '0000-00-00') === primeiroDoMes(item.venc); })[0] || null;
    return null;
  }
  /* FIN-39 — Geração do mês corrente (REC-03) e reconciliação (REC-04), como faria o servidor:
     toda ocorrência que vence do início da geração automática (dia do cadastro) até o fim do mês corrente, e que ainda
     não virou conta, vira conta agora. Não volta antes do cadastro (RET-03), não duplica (identidade estável) e não recria
     conta cancelada (a cancelada continua sendo a conta daquela ocorrência). Meses futuros seguem só como previsão. */
  function fimDoMes(iso) { return somarDias(somarMeses(primeiroDoMes(iso), 1), -1); }
  function aGerarNoMes(r, s) {
    var de = maior([r.inicioAutomatico || hoje(), r.primeiroVencimento]), ate = fimDoMes(hoje());
    if (!dataValida(de) || de > ate) return [];
    return ocorrencias(r, de, ate).filter(function (it) { return !s || !ocorrenciaExistente(s, r, it); });
  }
  function reconciliar(s) {
    var n = 0;
    (s.recorrencias || []).forEach(function (r) {
      if (r.encerramentoProgramado && r.encerramentoProgramado < hoje() && !r.encerramentoProcessadoEm) {
        var corte = r.encerramentoProgramado;
        var canceladas = cancelarTitulosAposEncerramento(s, r, corte, 'Sistema');
        r.encerramentoProcessadoEm = agoraISO();
        evento(s, 'Encerramento programado efetivado', 'Data final inclusiva · ' + dt(corte) + ' · ' + canceladas + ' título(s) cancelado(s)', { recorrenciaId: r.id }, 'Sistema');
        n++;
      }
      aGerarNoMes(r, s).forEach(function (it) { gerarContaRecorrente(s, r, it.venc, 'Geração automática', it, 'Sistema'); n++; });
    });
    return n;
  }
  function proximasOcorrencias(s, r) {
    if (situacaoRecorrencia(r) === 'Encerrada') return [];
    var ini = hoje(), ultimoCorte = (r.calendarios && r.calendarios.length) ? r.calendarios[r.calendarios.length - 1].inicio : ini;
    var geradas = s.contas.filter(function (c) { return c.recorrenciaId === r.id && c.ocorrenciaChave; }).length;
    var horizonte = somarMeses(maior([ini, r.primeiroVencimento, ultimoCorte]), 12 * (6 + geradas));
    return ocorrencias(r, ini, horizonte).filter(function (it) { return !ocorrenciaExistente(s, r, it); }).slice(0, 6);
  }
  function proximaDataPrevista(r) {
    var ini = maior([hoje(), r.primeiroVencimento, (r.calendarios && r.calendarios.length) ? r.calendarios[r.calendarios.length - 1].inicio : hoje()]);
    var o = ocorrencias(r, hoje(), somarMeses(ini, 12))[0];
    return o ? o.venc : '';
  }
  function retroativas(rascunho) {
    var f = rascunho || {};
    if (!dataValida(f.primeiroVencimento) || PERIODICIDADES.indexOf(f.periodicidade) < 0 || f.primeiroVencimento >= hoje()) return [];
    return ocorrencias({ id: 'rascunho', primeiroVencimento: f.primeiroVencimento, periodicidade: f.periodicidade, terminoVigencia: f.terminoVigencia || '' },
      f.primeiroVencimento, somarDias(hoje(), -1));
  }
  /* Contas geradas, não canceladas, com vencimento depois de "corte" (inclui antecipadas) */
  function contasFuturasApos(s, r, corte) {
    if (!dataValida(corte)) return [];
    return s.contas.filter(function (c) { return c.recorrenciaId === r.id && !contaCancelada(s, c) && (dataOcorrencia(c, r) || c.vencimentoManual || '') > corte; });
  }
  function avisoEncerramento(s, r, corte) {
    var depois = contasFuturasApos(s, r, corte);
    return { abertas: depois.filter(function (c) { return situacaoConta(s, c) === 'Aberta'; }), mantidas: depois.filter(function (c) { return situacaoConta(s, c) !== 'Aberta'; }) };
  }
  function cancelarTitulosAposEncerramento(s, r, corte, por) {
    var motivo = 'Título em aberto cancelado no encerramento da recorrência', quantidade = 0;
    contasDaRecorrencia(s, r).forEach(function (c) {
      var alterada = false;
      titulosDa(s, c).forEach(function (t) {
        if (t.cancelado || t.vencimento <= corte || recebido(s, t) > 0 || saldo(s, t) <= 0) return;
        t.cancelado = true;
        t.cancelamento = { data: hoje(), motivo: motivo, em: agoraISO(), por: por };
        evento(s, 'Título cancelado', motivo + ' · Data final ' + dt(corte), escopoTitulo(t), por);
        alterada = true; quantidade++;
      });
      if (alterada && contaCancelada(s, c)) evento(s, 'Conta cancelada', motivo, { contaId: c.id }, por);
    });
    return quantidade;
  }
  function entradaReprogramacao(s, r, diaTxt, termino) {
    var dia = Number(diaTxt);
    exigir(Number.isInteger(dia) && dia >= 1 && dia <= 31, 'Escolha o dia do novo vencimento.');
    var ref = hoje(), novo = diaNoMes(ref, dia);
    if (novo < ref) novo = diaNoMes(somarMeses(primeiroDoMes(ref), 1), dia);
    var mensal = r.periodicidade === 'Mensal', de = mensal ? primeiroDoMes(novo) : ref;
    var ultimo = (r.calendarios && r.calendarios.length) ? r.calendarios[r.calendarios.length - 1].inicio : de;
    var horizonte = somarMeses(maior([de, r.primeiroVencimento, ultimo]), 12);
    var ancora = ocorrencias(r, de, horizonte).filter(function (it) { return it.periodicidade === r.periodicidade; })[0];
    exigir(ancora, 'Não há ocorrência prevista para reprogramar na vigência atual.');
    var original = ancora.venc;
    if (mensal) novo = diaNoMes(original, dia);
    exigir(!termino || novo <= termino, 'O novo vencimento é posterior ao término da vigência.');
    exigir(!r.encerramentoProgramado || novo <= r.encerramentoProgramado, 'O novo vencimento é posterior ao encerramento programado.');
    var cobertas = {};
    var geradas = s.contas.filter(function (c) { return c.recorrenciaId === r.id && c.ocorrenciaChave; });
    var ultimaGerada = maior([original].concat(geradas.map(function (c) { return dataOcorrencia(c, r); })));
    ocorrencias(r, original, ultimaGerada).forEach(function (it) {
      if (it.serie !== ancora.serie) return;
      var c = ocorrenciaExistente(s, r, it);
      if (c && c.ocorrenciaChave !== it.chave) cobertas[it.ordinal] = c.id;
    });
    var anterior = (r.calendarios || []).filter(function (x) { return x.chave === ancora.serie && x.inicio <= original; }).pop();
    var semanal = ancora.periodicidade === 'Semanal' || ancora.periodicidade === 'Quinzenal';
    return { inicio: novo, corte: novo < original ? novo : original, vencimentoAnterior: original, periodicidade: ancora.periodicidade,
      chave: ancora.serie, deslocamento: ancora.ordinal, dia: semanal ? null : dia, cobertas: Object.assign({}, anterior && anterior.cobertas, cobertas) };
  }
  function calendarioAtualizado(r, entrada) {
    var corte = entrada.corte || entrada.inicio;
    return (r.calendarios || []).filter(function (x) { return (x.corte || x.inicio) < corte; }).concat([entrada]);
  }

  /* =====================================================================
     PROJEÇÃO (FIN-34)
     ===================================================================== */
  function projecao(s, op) {
    op = op || {};
    var fluxo = op.fluxo === 'pagar' ? 'pagar' : 'receber', de = op.de, ate = op.ate, h = hoje();
    var ok = dataValida(de) && dataValida(ate) && de <= ate;
    var realizado = [], aReceber = [], vencidos = [];
    if (!ok) return { valido: false, realizado: realizado, aReceber: aReceber, vencidos: vencidos };
    var dentro = function (d) { return dataValida(d) && d >= de && d <= ate; };
    var contas = {}; s.contas.forEach(function (c) { contas[c.id] = c; });
    var titulos = {}; s.titulos.forEach(function (t) { titulos[t.id] = t; });
    function entra(c) { return c && (c.fluxo || 'receber') === fluxo && c.tipoValor !== 'terceiros'; }   /* valor de terceiros não é receita (CON-26) */
    s.titulos.forEach(function (t) {
      var c = contas[t.contaId]; if (!entra(c) || t.cancelado) return;
      var sd = saldo(s, t); if (sd <= 0) return;
      var item = { id: t.id, tipo: 'titulo', data: t.vencimento, valor: sd, rotulo: c.descricao, pessoa: c.pessoa, modalidade: t.modalidade || '' };
      if (t.vencimento < h && t.vencimento <= ate) vencidos.push(item);
      else if (dentro(t.vencimento)) aReceber.push(item);
    });
    var palavra = lex(fluxo).palavra;
    s.recebimentos.forEach(function (pg) {
      var t = titulos[pg.tituloId], c = t && contas[t.contaId]; if (!entra(c)) return;
      if (dentro(pg.data)) realizado.push({ id: t.id, tipo: 'titulo', data: pg.data, valor: Number(pg.valor), rotulo: palavra + ' · ' + c.descricao, pessoa: c.pessoa, modalidade: t.modalidade || '' });
      if (pg.estorno && dentro(pg.estorno.data)) realizado.push({ id: t.id, tipo: 'titulo', data: pg.estorno.data, valor: -Number(pg.estorno.valor != null ? pg.estorno.valor : pg.valor), rotulo: 'Estorno · ' + c.descricao, pessoa: c.pessoa, modalidade: t.modalidade || '' });
    });
    s.recorrencias.forEach(function (r) {
      if (situacaoRecorrencia(r) === 'Encerrada' || (r.fluxo || 'receber') !== fluxo) return;
      var ini = maior([de, h, r.inicioAutomatico || h]); if (ini > ate) return;
      ocorrencias(r, ini, ate).forEach(function (it) {
        if (!dentro(it.venc) || it.venc < h || ocorrenciaExistente(s, r, it)) return;
        var termos = termosEm(r, it.venc);
        aReceber.push({ id: r.id, tipo: 'recorrencia', data: it.venc, valor: Number(termos.valor), rotulo: termos.descricao, pessoa: r.pessoa, modalidade: termos.modalidade || '', previsto: true });
      });
    });
    function total(l) { return l.reduce(function (a, x) { return a + centavos(x.valor); }, 0) / 100; }
    return { valido: true, de: de, ate: ate, realizado: realizado, aReceber: aReceber, vencidos: vencidos,
      totais: { realizado: total(realizado), aReceber: total(aReceber), vencidos: total(vencidos) } };
  }

  /* =====================================================================
     AUDITORIA (FIN-36)
     ===================================================================== */
  function auditoria(s, tipo, id) {
    var ids = {};
    if (tipo === 'conta') s.titulos.forEach(function (t) { if (t.contaId === id) ids[t.id] = true; });
    return s.eventos.filter(function (ev) {
      if (tipo === 'conta') return ev.contaId === id || !!ids[ev.tituloId];
      if (tipo === 'titulo') return ev.tituloId === id;
      return ev.recorrenciaId === id;
    }).sort(function (a, b) { return String(b.em).localeCompare(String(a.em)); });
  }

  /* =====================================================================
     AÇÕES — CONTAS, TÍTULOS E RECEBIMENTOS (FIN-15 a FIN-21)
     ===================================================================== */
  function modalidadeEscolhida(s, nome, fluxo) {
    nome = String(nome || '').trim();
    if (!nome) return '';
    var todas = MODALIDADES_PADRAO.receber.concat(MODALIDADES_PADRAO.pagar, s.modalidades || []);
    var igual = todas.filter(function (m) { return lc(m) === lc(nome); })[0];
    if (!igual) { (s.modalidades = s.modalidades || []).push(nome); return nome; }
    return igual;
  }
  function gerarParcelas(total, qtd, primeiro) {
    var c = Math.round(Number(total) * 100), n = Number(qtd);
    if (!dataValida(primeiro) || !Number.isSafeInteger(c) || !Number.isInteger(n) || n < 1 || n > 120 || c < n) return [];
    var base = Math.floor(c / n), resto = c - base * n, lista = [];
    for (var i = 0; i < n; i++) lista.push({ valor: (base + (i === 0 ? resto : 0)) / 100, vencimento: somarMeses(primeiro, i) });   /* sobra de centavos na 1ª parcela (08/12/2026) */
    return lista;
  }
  var criarConta = acao(function (d) {
    d = d || {};
    var fluxo = d.fluxo === 'pagar' ? 'pagar' : 'receber', L = lex(fluxo);
    var pessoa = String(d.pessoa || '').trim(), descricao = String(d.descricao || '').trim();
    exigir(descricao, 'Informe a descrição.');
    exigir(pessoa || fluxo === 'pagar', L.pessoaPede);                       /* a pagar: credor opcional (FIN-15, 08/12/2026) */
    var parcelas = (d.parcelas || []).map(function (p) { return { valor: valorValido(p.valor), vencimento: p.vencimento }; });
    exigir(parcelas.length >= 1 && parcelas.length <= 120, 'Confira o valor a parcelar, a quantidade e o primeiro vencimento.');
    exigir(parcelas.every(function (p) { return p.valor > 0 && dataValida(p.vencimento); }), 'Informe valor positivo e vencimento válido em cada parcela.');
    var s = paraAlterar();
    var natureza = String(d.natureza || '').trim();
    var modalidade = modalidadeEscolhida(s, d.modalidade, fluxo) || MODALIDADE_DA_NATUREZA[natureza] || '';
    var c = { id: uid('CT'), fluxo: fluxo, descricao: descricao, pessoa: pessoa, clienteId: d.clienteId || null, pessoaClienteId: fluxo === 'receber' ? d.pessoaClienteId || null : null, criadaEm: hoje(), area: String(d.area || '').trim(),
      origemCadastro: parcelas.length === 1 ? 'Cadastro direto' : 'Gerador de parcelas', recorrenciaId: null, ocorrenciaChave: null, modalidadePadrao: modalidade };
    if (natureza && fluxo === 'receber') {                     /* tipo de lançamento (no caso ou direto no financeiro, 09/12/2026) */
      c.natureza = natureza;
      c.tipoValor = natureza === 'Valor destinado ao cliente' ? 'terceiros' : 'receita';
    }
    if (d.origem) {                                             /* PRÉVIA: conta ligada a um caso (e, opcionalmente, a um processo dele) */
      var o = copia(d.origem); o.grupo = GRUPO_DA_NATUREZA[natureza] || 'outros';
      var rotuloCaso = String(o.descricao || ('Caso ' + o.id)).split(' · ')[0];
      c.origem = o; c.origemCadastro = 'Caso'; c.natureza = natureza || 'Outros';
      c.tipoValor = natureza === 'Valor destinado ao cliente' ? 'terceiros' : 'receita';
      if (c.descricao.indexOf(' · ' + rotuloCaso) < 0) c.descricao += ' · ' + rotuloCaso;
    }
    s.contas.push(c);
    var total = parcelas.reduce(function (a, p) { return a + centavos(p.valor); }, 0) / 100;
    evento(s, 'Conta criada', descricao + ' · ' + parcelas.length + ' título(s) · ' + din(total), { contaId: c.id });
    parcelas.forEach(function (p, i) {
      var t = { id: uid('T'), contaId: c.id, numero: i + 1, valor: p.valor, vencimento: p.vencimento, modalidade: modalidade, cancelado: false };
      if (c.tipoValor === 'terceiros') t.recebedor = d.recebedor === 'cliente' ? 'cliente' : 'escritorio';
      s.titulos.push(t);
      evento(s, 'Título criado', din(t.valor) + ' · Vencimento ' + dt(t.vencimento), escopoTitulo(t));
    });
    gravar(s);
    return { ok: true, conta: c };
  });
  var adicionarTitulo = acao(function (contaId, d, motivo) {
    d = d || {};
    var s = paraAlterar(), c = achar(s.contas, contaId);
    exigir(c && !contaCancelada(s, c), 'Contas canceladas não podem receber novos títulos.');
    var valor = valorValido(d.valor);
    exigir(valor > 0 && dataValida(d.vencimento), 'Preencha valor positivo e vencimento.');
    var ts = titulosDa(s, c), numero = ts.reduce(function (m, t) { return Math.max(m, t.numero || 0); }, 0) + 1;
    var t = { id: uid('T'), contaId: c.id, numero: numero, valor: valor, vencimento: d.vencimento, modalidade: modalidadeConta(s, c),
      recebedor: d.recebedor || (ts[0] && ts[0].recebedor) || undefined, cancelado: false };
    s.titulos.push(t);
    evento(s, 'Título adicionado', din(valor) + ' · Vencimento ' + dt(t.vencimento) + (motivo ? ' · Motivo: ' + motivo : ''), escopoTitulo(t));
    gravar(s);
    return { ok: true, titulo: t };
  });
  var alterarModalidadeConta = acao(function (contaId, nome) {
    var s = paraAlterar(), c = achar(s.contas, contaId);
    exigir(c && !contaCancelada(s, c), 'Contas canceladas não podem ter a modalidade alterada.');
    var antes = modalidadeConta(s, c), modalidade = modalidadeEscolhida(s, nome, c.fluxo);
    var ativos = titulosDa(s, c).filter(function (t) { return !t.cancelado; });
    ativos.forEach(function (t) { t.modalidade = modalidade; });
    c.modalidadePadrao = modalidade;
    evento(s, 'Modalidade da conta alterada', 'De ' + (antes || 'sem modalidade') + ' para ' + (modalidade || 'sem modalidade') + ' · ' + ativos.length + ' título(s) e próximos lançamentos', { contaId: c.id });
    gravar(s);
    return { ok: true, quantidade: ativos.length };
  });
  function alterarValorTitulo(tituloId, valor, venc, desconto) {
    var s = paraAlterar(), t = achar(s.titulos, tituloId);
    exigir(t && !t.cancelado, 'Títulos cancelados não podem ser editados.');
    var c = achar(s.contas, t.contaId), L = lex(c && c.fluxo);
    exigir(valor > 0 && dataValida(venc), desconto ? 'O valor do título após o desconto deve ser positivo.' : 'Informe valor positivo e vencimento.');
    var rec = recebido(s, t);
    exigir(valor >= rec, 'O valor deve ser igual ou superior ao total ' + L.recebido.toLowerCase() + ' (' + din(rec) + '). Estorne ' + L.plural + ' antes de reduzir abaixo desse total.');
    var antes = din(t.valor) + ' · ' + dt(t.vencimento);
    var mudou = centavos(valor) !== centavos(t.valor) || venc !== t.vencimento;
    exigir(mudou, 'Nada foi alterado.');
    t.valor = valor; t.vencimento = venc;
    var det = t.id + ' · De ' + antes + ' para ' + din(valor) + ' · ' + dt(venc);
    evento(s, desconto ? 'Desconto aplicado ao título' : 'Título editado', desconto ? det + ' · Desconto de ' + din(desconto) : det, escopoTitulo(t));
    gravar(s);
    return { ok: true, titulo: t, resumo: 'de ' + antes + ' para ' + din(valor) + ' · ' + dt(venc) };
  }
  var editarTitulo = acao(function (tituloId, d) { d = d || {}; return alterarValorTitulo(tituloId, valorValido(d.valor), d.vencimento, 0); });
  var aplicarDesconto = acao(function (tituloId, desconto) {
    var dsc = valorValido(desconto);
    exigir(dsc > 0, 'Informe um desconto positivo.');
    var t = achar(ler().titulos, tituloId);
    exigir(t && !t.cancelado, 'Títulos cancelados não podem ser editados.');
    return alterarValorTitulo(tituloId, (centavos(t.valor) - centavos(dsc)) / 100, t.vencimento, dsc);
  });
  function validarPagamento(L, data, forma) {
    exigir(dataValida(data) && data <= hoje(), 'Informe a ' + L.dataRecebimento.toLowerCase() + ' até hoje.');
    exigir(!forma || FORMAS.indexOf(forma) >= 0, 'Selecione um método de pagamento válido.');
  }
  function lancarRecebimento(s, t, valor, data, forma, L) {
    var pg = { id: uid('PG'), tituloId: t.id, valor: valor, data: data, forma: forma || '', em: agoraISO(), por: usuario() };
    s.recebimentos.push(pg);
    evento(s, L.palavra + ' registrado', pg.id + ' · ' + din(valor) + ' · Data efetiva ' + dt(data) + (forma ? ' · ' + forma : ''), escopoTitulo(t));
    return pg;
  }
  var registrarRecebimento = acao(function (tituloId, d) {
    d = d || {};
    var s = paraAlterar(), t = achar(s.titulos, tituloId);
    exigir(t && !t.cancelado, 'Títulos cancelados não podem receber pagamentos.');
    var c = achar(s.contas, t.contaId), L = lex(c && c.fluxo), valor = valorValido(d.valor);
    exigir(valor > 0, 'Informe um valor positivo.');
    validarPagamento(L, d.data, d.forma);
    var sd = saldo(s, t);
    exigir(centavos(valor) <= centavos(sd), 'O valor supera o saldo disponível do título (' + din(sd) + '). No MVP, o ' + L.palavra.toLowerCase() + ' é limitado ao saldo.');
    var pg = lancarRecebimento(s, t, valor, d.data, d.forma, L);
    gravar(s);
    return { ok: true, recebimento: pg, parcial: centavos(valor) < centavos(sd) };
  });
  var estornarRecebimento = acao(function (recebimentoId, motivo) {
    motivo = String(motivo || '').trim();
    var s = paraAlterar(), pg = achar(s.recebimentos, recebimentoId);
    var t = pg && achar(s.titulos, pg.tituloId), c = t && achar(s.contas, t.contaId), L = lex(c && c.fluxo);
    exigir(t && !t.cancelado, 'O ' + L.palavra.toLowerCase() + ' precisa estar vinculado a um título ativo.');
    exigir(!pg.estorno, 'Este ' + L.palavra.toLowerCase() + ' já foi estornado.');
    exigir(motivo, 'Informe a justificativa do estorno.');
    exigir(c.tipoValor !== 'terceiros' || centavos(recebido(s, t) - Number(pg.valor)) >= centavos(repassadoDo(t)),
      'Parte deste valor já foi repassada ao cliente. Desfaça o repasse antes de estornar a entrada.');   /* FIN-43 */
    pg.estorno = { id: uid('EST'), valor: Number(pg.valor), data: hoje(), motivo: motivo, em: agoraISO(), por: usuario() };
    evento(s, L.palavra + ' estornado', pg.estorno.id + ' · ' + L.palavra + ' ' + pg.id + ' · ' + din(pg.valor) + ' · ' + motivo, escopoTitulo(t));
    gravar(s);
    return { ok: true, recebimento: pg };
  });
  /* Cancelamento de título ou de conta, com estorno no mesmo ato (FIN-21) */
  function detalhesCancelamento(s, alvo) {
    var titulos = s.titulos.filter(function (t) { return alvo.tipo === 'conta' ? t.contaId === alvo.id : t.id === alvo.id; });
    var ativos = titulos.filter(function (t) { return !t.cancelado; });
    var recs = s.recebimentos.filter(function (r) { return !r.estorno && ativos.some(function (t) { return t.id === r.tituloId; }); });
    var foto = JSON.stringify([titulos.map(function (t) { return [t.id, t.valor, t.vencimento, situacaoTitulo(s, t), recebido(s, t)]; }), recs.map(function (r) { return [r.id, r.tituloId, r.valor]; })]);
    return { titulos: titulos, ativos: ativos, recebimentos: recs, foto: foto, recebidoTotal: r2(recs.reduce(function (a, r) { return a + Number(r.valor); }, 0)),
      exigeCiencia: alvo.tipo === 'conta' || recs.length > 0 };
  }
  var cancelar = acao(function (alvo, motivo, ciente, foto) {
    alvo = alvo || {}; motivo = String(motivo || '').trim();
    var s = paraAlterar(), d = detalhesCancelamento(s, alvo);
    if (foto && foto !== d.foto) return { ok: false, mudou: true, erro: 'Os dados mudaram enquanto a confirmação estava aberta. Confira os valores atualizados e confirme novamente.' };
    exigir(d.ativos.length, 'Todos os títulos selecionados já estão cancelados.');
    exigir(motivo, 'Informe a justificativa do cancelamento.');
    exigir(!d.ativos.some(function (x) { return repassadoDo(achar(s.titulos, x.id) || {}) > 0; }), 'Há repasse ao cliente registrado neste valor. Desfaça o repasse antes de cancelar.');   /* FIN-43 */
    exigir(!d.exigeCiencia || ciente, 'Marque a confirmação de ciência do cancelamento.');
    var data = hoje(), em = agoraISO(), por = usuario(), ids = {};
    d.ativos.forEach(function (t) { ids[t.id] = true; });
    d.recebimentos.forEach(function (pgOrig) {
      var pg = achar(s.recebimentos, pgOrig.id), t = achar(s.titulos, pg.tituloId), L = lex((achar(s.contas, t.contaId) || {}).fluxo);
      pg.estorno = { id: uid('EST'), valor: Number(pg.valor), data: data, motivo: motivo, em: em, por: por };
      evento(s, L.palavra + ' estornado', pg.id + ' · ' + din(pg.valor) + ' · ' + motivo, escopoTitulo(t));
    });
    d.ativos.forEach(function (tOrig) {
      var t = achar(s.titulos, tOrig.id);
      t.cancelado = true; t.cancelamento = { data: data, motivo: motivo, em: em, por: por };
      evento(s, 'Título cancelado', motivo, escopoTitulo(t));
    });
    var c = achar(s.contas, d.ativos[0].contaId), contaFoiCancelada = false;
    if (c && contaCancelada(s, c)) { evento(s, 'Conta cancelada', motivo, { contaId: c.id }); contaFoiCancelada = true; }
    gravar(s);
    return { ok: true, quantidade: d.ativos.length, estornado: d.recebidoTotal, contaCancelada: contaFoiCancelada };
  });

  /* =====================================================================
     AÇÕES — RECORRÊNCIAS
     ===================================================================== */
  function gerarContaRecorrente(s, r, venc, origemCadastro, item, por) {
    var termos = termosEm(r, venc);
    var c = { id: uid('CT'), fluxo: r.fluxo || 'receber', descricao: termos.descricao, pessoa: r.pessoa, clienteId: r.clienteId || null, pessoaClienteId: r.pessoaClienteId || null, criadaEm: hoje(),
      origemCadastro: origemCadastro, recorrenciaId: r.id, ocorrenciaChave: item ? item.chave : null };
    c.area = r.area || '';
    if (r.origem) {
      c.origem = copia(r.origem); c.natureza = r.natureza; c.tipoValor = 'receita';
      var rot = String(r.origem.descricao || '').split(' · ')[0];                    /* PRÉVIA: nome com o caso, como as demais contas do caso */
      if (rot && /^Caso /.test(rot) && c.descricao.indexOf(' · ' + rot) < 0) c.descricao += ' · ' + rot;
    }
    if (item) c.ocorrenciaVencimento = item.venc; else c.vencimentoManual = venc;
    var t = { id: uid('T'), contaId: c.id, numero: 1, valor: Number(termos.valor), vencimento: venc, modalidade: termos.modalidade || '', cancelado: false };
    s.contas.push(c); s.titulos.push(t);
    evento(s, 'Conta gerada por recorrência', origemCadastro, { contaId: c.id }, por);
    evento(s, 'Título criado', din(t.valor) + ' · Vencimento ' + dt(venc), escopoTitulo(t), por);
    evento(s, 'Ocorrência gerada', c.id + ' · ' + origemCadastro + ' · Vencimento ' + dt(venc), { recorrenciaId: r.id }, por);
    return { conta: c, titulo: t };
  }
  function validarRegra(d, atual) {
    var valor = valorValido(d.valor), descricao = String(d.descricao || '').trim();
    var periodicidade = atual ? atual.periodicidade : d.periodicidade;
    exigir(descricao && valor > 0 && PERIODICIDADES.indexOf(periodicidade) >= 0, 'Informe descrição, valor positivo e periodicidade.');
    var primeiro = atual ? atual.primeiroVencimento : d.primeiroVencimento;
    exigir(dataValida(primeiro), 'Informe o primeiro vencimento.');
    exigir(!d.terminoVigencia || (dataValida(d.terminoVigencia) && d.terminoVigencia >= primeiro), 'Término anterior ao primeiro vencimento ou inválido.');
    exigir(!atual || !d.terminoVigencia || !atual.encerramentoProgramado || d.terminoVigencia >= atual.encerramentoProgramado,
      'O término da vigência não pode ser anterior ao encerramento programado. Ajuste ou cancele o agendamento antes.');
    exigir(!d.proximaRevisao || dataValida(d.proximaRevisao), 'Informe uma data de revisão válida.');
    return { descricao: descricao, valor: valor, terminoVigencia: d.terminoVigencia || '', proximaRevisao: d.proximaRevisao || '' };
  }
  var criarRecorrencia = acao(function (d) {
    d = d || {};
    var fluxo = d.fluxo === 'pagar' ? 'pagar' : 'receber', L = lex(fluxo);
    var base = validarRegra(d, null), pessoa = String(d.pessoa || '').trim();
    exigir(pessoa || fluxo === 'pagar', L.pessoaPede);                       /* a pagar: credor opcional (08/12/2026) */
    var opcoes = retroativas(d), escolhidas = [];
    (d.retroativas || []).forEach(function (x) {
      var it = opcoes.filter(function (o) { return o.venc === x.venc; })[0];
      if (!it) return;
      if (x.pago) {
        exigir(dataValida(x.data) && x.data <= hoje(), 'Informe a ' + L.dataRecebimento.toLowerCase() + ' até hoje para a ocorrência de ' + dt(x.venc) + '.');
        exigir(!x.forma || FORMAS.indexOf(x.forma) >= 0, 'Selecione um método de pagamento válido.');
      }
      escolhidas.push({ item: it, pago: !!x.pago, data: x.data, forma: x.forma });
    });
    var s = paraAlterar();
    var r = { id: uid('REC'), fluxo: fluxo, pessoa: pessoa, clienteId: d.clienteId || null, pessoaClienteId: fluxo === 'receber' ? d.pessoaClienteId || null : null, primeiroVencimento: d.primeiroVencimento, inicioAutomatico: hoje(),
      periodicidade: d.periodicidade, encerradaEm: '', motivoEncerramento: '', encerramentoProgramado: '', criadaEm: hoje(),
      descricao: base.descricao, valor: base.valor, modalidade: modalidadeEscolhida(s, d.modalidade, fluxo), proximaRevisao: base.proximaRevisao, terminoVigencia: base.terminoVigencia,
      area: String(d.area || '').trim() };
    if (d.origem) { r.origem = copia(d.origem); r.origem.grupo = GRUPO_DA_NATUREZA[d.natureza] || (d.natureza ? 'outros' : 'contratual'); r.natureza = d.natureza || 'Honorário contratual'; }   /* PRÉVIA: recorrência do caso */
    s.recorrencias.push(r);
    evento(s, 'Recorrência criada', r.periodicidade + ' · ' + din(r.valor) + ' · Primeiro vencimento ' + dt(r.primeiroVencimento), { recorrenciaId: r.id });
    escolhidas.forEach(function (e) {
      var item = Object.assign({}, e.item, { chave: r.id + '#' + e.item.n });
      var g = gerarContaRecorrente(s, r, item.venc, 'Retroativo no cadastro', item);
      if (e.pago) lancarRecebimento(s, g.titulo, r.valor, e.data, e.forma, L);
    });
    gravar(s);
    var doMes = s.contas.filter(function (c) { return c.recorrenciaId === r.id && c.origemCadastro === 'Geração automática'; });
    return { ok: true, recorrencia: r, geradas: escolhidas.length, geradasNoMes: doMes.map(function (c) { return c.ocorrenciaVencimento; }) };
  });
  var editarRecorrencia = acao(function (id, d) {
    d = d || {};
    var s = paraAlterar(), r = achar(s.recorrencias, id);
    exigir(r, 'Recorrência indisponível.');
    var m = validarRegra(d, r);
    m.modalidade = modalidadeEscolhida(s, d.modalidade, r.fluxo);
    if (d.area !== undefined) m.area = String(d.area || '').trim();               /* vale para as próximas contas geradas */
    var antes = copia(r);
    if (m.descricao !== r.descricao || m.valor !== r.valor || m.modalidade !== (r.modalidade || '') || m.terminoVigencia !== (r.terminoVigencia || '')) {
      var termos = r.termosAnteriores = r.termosAnteriores || [];
      if (!termos.length || termos[termos.length - 1].ate < hoje()) {
        termos.push({ ate: hoje(), descricao: r.descricao, valor: r.valor, modalidade: r.modalidade || '', terminoVigencia: r.terminoVigencia || '' });
      }
    }
    Object.assign(r, m);
    var rotulos = { descricao: 'Descrição', valor: 'Valor padrão', modalidade: 'Modalidade', area: 'Área jurídica', proximaRevisao: 'Próxima revisão', terminoVigencia: 'Término da vigência' };
    var mudancas = Object.keys(rotulos).map(function (k) {
      var a = antes[k] == null ? '' : antes[k], b = r[k] == null ? '' : r[k];
      if (a === b) return null;
      var f = k === 'valor' ? din : (k === 'proximaRevisao' || k === 'terminoVigencia') ? dt : function (v) { return v || '—'; };
      return rotulos[k] + ' · ' + f(a) + ' → ' + f(b);
    }).filter(Boolean);
    if (!mudancas.length) return { ok: true, semMudanca: true, recorrencia: r };
    if ((antes.modalidade || '') !== (r.modalidade || '')) {
      var geradas = contasDaRecorrencia(s, r);
      geradas.forEach(function (c) { c.modalidadePadrao = r.modalidade || ''; titulosDa(s, c).forEach(function (t) { t.modalidade = r.modalidade || ''; }); });
      if (geradas.length) mudancas.push('Modalidade aplicada a ' + geradas.length + ' conta(s) já gerada(s)');
    }
    evento(s, 'Recorrência editada', mudancas.join(' | '), { recorrenciaId: r.id });
    gravar(s);
    return { ok: true, recorrencia: r };
  });
  var reprogramarVencimento = acao(function (id, dia) {
    var s = paraAlterar(), r = achar(s.recorrencias, id);
    exigir(r, 'Recorrência indisponível.');
    var entrada = entradaReprogramacao(s, r, dia, r.terminoVigencia || '');
    r.calendarios = calendarioAtualizado(r, entrada);
    evento(s, 'Recorrência editada', 'Novo calendário a partir de ' + dt(entrada.inicio) + ' (dia ' + dia + ')', { recorrenciaId: r.id });
    gravar(s);
    return { ok: true, inicio: entrada.inicio };
  });
  var alterarPeriodicidade = acao(function (id, periodicidade, inicio, terminoInformado) {
    var s = paraAlterar(), r = achar(s.recorrencias, id);
    exigir(r, 'Recorrência indisponível.');
    if (periodicidade === r.periodicidade) return { ok: true, semMudanca: true };
    exigir(PERIODICIDADES.indexOf(periodicidade) >= 0, 'Informe a periodicidade.');
    var termino = terminoInformado != null ? terminoInformado : (r.terminoVigencia || '');
    exigir(dataValida(inicio) && inicio >= hoje() && inicio >= r.primeiroVencimento, 'O novo calendário deve começar a partir de hoje e do primeiro vencimento original.');
    exigir(!termino || inicio <= termino, 'O novo calendário começa após o término da vigência.');
    var antes = r.periodicidade;
    if (!r.periodicidadeOriginal) r.periodicidadeOriginal = r.periodicidade;
    r.calendarios = calendarioAtualizado(r, { inicio: inicio, periodicidade: periodicidade, chave: uid('CAL') });
    r.periodicidade = periodicidade;
    evento(s, 'Recorrência editada', 'Periodicidade · ' + antes + ' → ' + periodicidade + ' | Novo calendário a partir de ' + dt(inicio), { recorrenciaId: r.id });
    gravar(s);
    return { ok: true };
  });
  var encerrarRecorrencia = acao(function (id, d) {
    d = d || {};
    var s = paraAlterar(), r = achar(s.recorrencias, id);
    exigir(r && situacaoRecorrencia(r) === 'Ativa', 'Esta recorrência já está encerrada.');
    var programado = d.tipo === 'programado';
    if (programado) {
      exigir(dataValida(d.data) && d.data > hoje(), 'Para agendar, informe uma data futura válida.');
      exigir(!r.terminoVigencia || d.data <= r.terminoVigencia, 'O encerramento programado não pode ser posterior ao término da vigência (' + dt(r.terminoVigencia) + ').');
      r.encerramentoProgramado = d.data; r.encerradaEm = ''; r.motivoEncerramento = '';
      r.encerramentoProcessadoEm = '';
    } else {
      r.encerradaEm = hoje(); r.motivoEncerramento = 'Manual'; r.encerramentoProgramado = '';
    }
    /* Contas em aberto com vencimento depois do encerramento são canceladas; quitadas e parciais ficam (FIN-31) */
    var canceladas = programado ? 0 : cancelarTitulosAposEncerramento(s, r, hoje(), usuario());
    evento(s, programado ? 'Encerramento programado' : 'Recorrência encerrada', 'Data de encerramento · ' + dt(r.encerramentoProgramado || r.encerradaEm) +
      (canceladas ? ' · ' + canceladas + ' conta(s) em aberto cancelada(s)' : ''), { recorrenciaId: r.id });
    gravar(s);
    return { ok: true, canceladas: canceladas };
  });
  var cancelarEncerramentoProgramado = acao(function (id) {
    var s = paraAlterar(), r = achar(s.recorrencias, id);
    exigir(r && situacaoRecorrencia(r) === 'Ativa' && r.encerramentoProgramado, 'Não há encerramento programado para cancelar.');
    var antes = r.encerramentoProgramado; r.encerramentoProgramado = '';
    evento(s, 'Encerramento programado cancelado', 'Agendamento anterior · ' + dt(antes), { recorrenciaId: r.id });
    gravar(s);
    return { ok: true };
  });
  var anteciparOcorrencia = acao(function (id, venc, d) {
    d = d || {};
    var s = paraAlterar(), r = achar(s.recorrencias, id), L = lex(r && r.fluxo);
    exigir(r && situacaoRecorrencia(r) === 'Ativa' && venc >= hoje(), 'Ocorrência indisponível.');
    var item = ocorrencias(r, venc, venc)[0];
    exigir(item && !ocorrenciaExistente(s, r, item), 'A ocorrência já foi gerada ou saiu da vigência. Consulte as contas geradas.');
    var valor = valorValido(d.valor);
    exigir(valor > 0 && valor <= r.valor, 'Informe um valor positivo até o valor da ocorrência (' + din(r.valor) + ').');
    validarPagamento(L, d.data, d.forma);
    var g = gerarContaRecorrente(s, r, venc, venc === hoje() ? L.palavra : 'Antecipação', item);
    lancarRecebimento(s, g.titulo, valor, d.data, d.forma, L);
    gravar(s);
    return { ok: true, conta: g.conta };
  });

  /* =====================================================================
     PORTA DO CASO (FIN-01, FIN-08, FIN-09, FIN-10) — formato que o contrato já usa
     Cada "lote" enviado pelo caso é UMA conta; cada parcela é um título dela.
     ===================================================================== */
  function mesmaOrigem(c, f) {
    var a = c.origem;
    if (!a || !f || a.tipo !== f.tipo || String(a.id) !== String(f.id)) return false;
    return !f.grupo || (a.grupo || 'contratual') === f.grupo;
  }
  /* 11/12/2026 (FIN-45): mudou a área jurídica do caso → o caso pergunta e o financeiro aplica só no que está EM ABERTO.
     Conta já quitada ou cancelada fica com a área de quando aconteceu (é histórico); recorrência ativa passa a gerar com a nova. */
  function abertasDaOrigem(s, o) {
    var contas = s.contas.filter(function (c) { return mesmaOrigem(c, { tipo: o.tipo, id: o.id }) && titulosDa(s, c).some(function (t) { return !t.cancelado && saldo(s, t) > 0; }); });
    var recs = s.recorrencias.filter(function (r) { return mesmaOrigem(r, { tipo: o.tipo, id: o.id }) && situacaoRecorrencia(r) === 'Ativa'; });
    return { contas: contas, recorrencias: recs };
  }
  var alterarAreaPorOrigem = acao(function (o, area, motivo) {
    exigir(o && o.tipo && o.id != null, 'Origem não informada.');
    var s = paraAlterar(), a = abertasDaOrigem(s, o), nova = String(area || '').trim();
    a.contas.forEach(function (c) { var velha = c.area || ''; if (velha === nova) return; c.area = nova; evento(s, 'Área jurídica alterada', '"' + (velha || 'Sem área') + '" → "' + (nova || 'Sem área') + '"' + (motivo ? ' · ' + motivo : ''), { contaId: c.id }); });
    a.recorrencias.forEach(function (r) { var velha = r.area || ''; if (velha === nova) return; r.area = nova; evento(s, 'Área jurídica alterada', '"' + (velha || 'Sem área') + '" → "' + (nova || 'Sem área') + '"' + (motivo ? ' · ' + motivo : ''), { recorrenciaId: r.id }); });
    gravar(s);
    return { ok: true, contas: a.contas.length, recorrencias: a.recorrencias.length };
  });
  function visao(s, t) {
    var c = achar(s.contas, t.contaId) || {}, rec = recebido(s, t), sd = saldo(s, t);
    var todos = titulosDa(s, c), sit = situacaoTitulo(s, t);
    return {
      id: t.id, lote: c.id, contaId: c.id, recorrenciaId: c.recorrenciaId || null, origem: c.origem ? copia(c.origem) : null, grupo: c.origem ? (c.origem.grupo || 'contratual') : '',
      natureza: c.natureza || '', recebedor: t.recebedor || 'escritorio', tipoValor: c.tipoValor || 'receita', clienteId: c.clienteId,
      modalidade: t.modalidade || '', numero: t.numero || 1, totalParcelas: todos.length, valor: t.valor, vencimento: t.vencimento,
      situacao: sit, cancelado: !!t.cancelado, atrasada: !t.cancelado && sd > 0 && t.vencimento < hoje(), recebido: rec, saldo: sd,
      canceladaEm: t.cancelamento ? t.cancelamento.em : null, canceladaPor: t.cancelamento ? t.cancelamento.por : null, motivoCancelamento: t.cancelamento ? t.cancelamento.motivo : null,
      podeReceber: !t.cancelado && sd > 0, podeEditar: !t.cancelado, podeCancelar: !t.cancelado, motivoTrava: '',
      baixas: recebimentosDo(s, t).map(function (pg) {
        return { id: pg.id, data: pg.data, valor: pg.valor, forma: pg.forma || 'Não informado', obs: '', em: pg.em, por: pg.por,
          estorno: pg.estorno ? { em: pg.estorno.em, por: pg.estorno.por, motivo: pg.estorno.motivo, data: pg.estorno.data } : null };
      })
    };
  }
  var gerarContasReceber = acao(function (pedido) {
    var p = pedido || {};
    exigir(p.origem && p.origem.tipo && p.origem.id != null, 'Origem não informada.');
    exigir(p.clienteId, 'Cliente não informado.');
    exigir(Array.isArray(p.parcelas) && p.parcelas.length, 'Nenhuma parcela informada.');
    exigir(p.parcelas.length <= 60, 'No máximo 60 parcelas por lançamento.');
    p.parcelas.forEach(function (x) {
      exigir(centavos(x.valor) > 0, 'A parcela ' + x.numero + ' está sem valor.');
      exigir(dataValida(x.vencimento), 'A parcela ' + x.numero + ' está sem vencimento.');
    });
    var assinatura = JSON.stringify(p), s = lerSomente(), existente = p.chaveIdempotencia && s.contas.filter(function (c) { return c.chaveIdempotencia === p.chaveIdempotencia; })[0];
    if (existente) { exigir(existente.solicitacaoOriginal === assinatura, 'Chave de idempotência usada com dados diferentes.'); return { ok: true, lote: existente.id, contas: titulosDa(s, existente).map(function (t) { return visao(s, t); }) }; }
    s = paraAlterar(); var natureza = p.natureza || 'Honorário contratual';
    var origem = copia(p.origem); origem.grupo = origem.grupo || 'contratual';
    var modalidade = MODALIDADE_DA_NATUREZA[natureza] || 'Honorários';
    var c = { id: uid('CT'), fluxo: 'receber', descricao: natureza + ' · ' + String(origem.descricao || origem.tipo).split(' · ')[0],
      pessoa: nomeCliente(p.clienteId) || String(origem.descricao || '').split(' · ')[1] || '', clienteId: p.clienteId, pessoaClienteId: p.clienteId || null, criadaEm: hoje(),
      origemCadastro: origem.tipo, recorrenciaId: null, ocorrenciaChave: null, modalidadePadrao: modalidade,
      origem: origem, natureza: natureza, tipoValor: p.tipoValor || 'receita', area: p.modalidadeSugerida || '', chaveIdempotencia: p.chaveIdempotencia || null, solicitacaoOriginal: p.chaveIdempotencia ? assinatura : null };
    s.contas.push(c);
    var total = p.parcelas.reduce(function (a, x) { return a + centavos(x.valor); }, 0) / 100;
    evento(s, 'Conta criada', 'Lançada pelo ' + (origem.descricao || origem.tipo) + ' · ' + p.parcelas.length + ' título(s) · ' + din(total), { contaId: c.id });
    var criados = p.parcelas.map(function (x, i) {
      var t = { id: uid('T'), contaId: c.id, numero: x.numero || i + 1, valor: r2(x.valor), vencimento: x.vencimento, modalidade: modalidade, recebedor: x.recebedor || 'escritorio', cancelado: false };
      s.titulos.push(t);
      evento(s, 'Título criado', din(t.valor) + ' · Vencimento ' + dt(t.vencimento), escopoTitulo(t));
      return t;
    });
    gravar(s);
    return { ok: true, lote: c.id, contas: criados.map(function (t) { return visao(s, t); }) };
  });
  /* FIN-42: despesa do caso paga pelo escritório → conta a pagar já paga (título + pagamento na data do gasto) */
  var lancarDespesaDoCaso = acao(function (p) {
    p = p || {};
    exigir(p.origem && p.origem.tipo && p.origem.id != null, 'Origem não informada.');
    var valor = valorValido(p.valor), descricao = String(p.descricao || '').trim();
    exigir(descricao, 'Descreva a despesa.');
    exigir(valor > 0, 'Informe um valor positivo.');
    exigir(dataValida(p.data) && p.data <= hoje(), 'Informe a data do gasto (até hoje).');
    exigir(!p.forma || FORMAS.indexOf(p.forma) >= 0, 'Selecione um método de pagamento válido.');
    var s = paraAlterar(), origem = copia(p.origem); origem.grupo = 'despesas';
    var rotulo = String(origem.descricao || ('Caso ' + origem.id)).split(' · ')[0];
    var c = { id: uid('CT'), fluxo: 'pagar', descricao: descricao + ' · ' + rotulo, pessoa: String(p.pessoa || '').trim() || 'Despesa do caso', clienteId: p.clienteId || null,
      criadaEm: hoje(), area: String(p.area || '').trim(), origemCadastro: 'Caso', recorrenciaId: null, ocorrenciaChave: null, modalidadePadrao: 'Despesas de processo',
      origem: origem, natureza: 'Despesa do caso', tipoValor: 'despesa', despesaId: p.despesaId || null };
    s.contas.push(c);
    evento(s, 'Conta criada', 'Despesa lançada pelo ' + rotulo + ' · ' + din(valor), { contaId: c.id }, p.lancadaPor);
    if (p.lancadaEm) s.eventos[0].em = p.lancadaEm;                    /* migração: mantém quem e quando lançou no caso */
    var t = { id: uid('T'), contaId: c.id, numero: 1, valor: valor, vencimento: p.data, modalidade: c.modalidadePadrao, cancelado: false };
    s.titulos.push(t);
    evento(s, 'Título criado', din(valor) + ' · Vencimento ' + dt(p.data), escopoTitulo(t));
    lancarRecebimento(s, t, valor, p.data, p.forma || '', lex('pagar'));
    gravar(s);
    return { ok: true, contaId: c.id, tituloId: t.id };
  });
  /* =====================================================================
     VALORES DE CLIENTES (FIN-43, 09/12/2026) — calendário do dinheiro que é do cliente.
     Entrada = recebimento do título "Valor destinado ao cliente"; saída = repasse ao cliente.
     Só registra o que aconteceu: sem divisão automática de honorários/despesas.
     ===================================================================== */
  function repassadoDo(t) { return r2((t.repasses || []).reduce(function (a, x) { return a + (x.desfeito ? 0 : Number(x.valor)); }, 0)); }
  function visaoValorCliente(s, t) {
    var c = achar(s.contas, t.contaId) || {}, rec = recebido(s, t), rep = repassadoDo(t), direto = (t.recebedor || 'escritorio') === 'cliente';
    var sit = direto ? (rec > 0 ? 'Recebido pelo cliente' : 'Previsto')
      : rec <= 0 ? 'Previsto' : centavos(rep) < centavos(rec) ? 'A repassar' : 'Repassado';
    return { id: t.id, contaId: c.id, data: t.vencimento, valor: t.valor, pessoa: c.pessoa, clienteId: c.clienteId, origem: c.origem ? copia(c.origem) : null,
      numero: t.numero || 1, totalParcelas: titulosDa(s, c).length, direto: direto, recebido: rec, repassado: rep, emCaixa: direto ? 0 : r2(rec - rep),
      atrasado: rec <= 0 && t.vencimento < hoje(), situacao: sit,
      entradas: recebimentosDo(s, t).filter(function (p) { return !p.estorno; }).map(function (p) { return { id: p.id, data: p.data, valor: p.valor, forma: p.forma || '' }; }),
      repasses: (t.repasses || []).map(copia) };
  }
  var registrarRepasse = acao(function (tituloId, d) {
    d = d || {};
    var s = paraAlterar(), t = achar(s.titulos, tituloId), c = t && achar(s.contas, t.contaId);
    exigir(t && !t.cancelado && c && c.tipoValor === 'terceiros', 'O repasse só vale para valores do cliente.');
    exigir((t.recebedor || 'escritorio') !== 'cliente', 'Este valor vai direto para o cliente: não há repasse.');
    var valor = valorValido(d.valor);
    exigir(valor > 0, 'Informe o valor repassado.');
    exigir(dataValida(d.data) && d.data <= hoje(), 'Informe a data do repasse (até hoje).');
    exigir(!d.forma || FORMAS.indexOf(d.forma) >= 0, 'Selecione um método de pagamento válido.');
    var disp = r2(recebido(s, t) - repassadoDo(t));
    exigir(disp > 0, 'Registre antes a entrada deste valor.');
    exigir(centavos(valor) <= centavos(disp), 'O valor passa do que está em caixa deste cliente (' + din(disp) + ').');
    var rp = { id: uid('RP'), data: d.data, valor: valor, forma: d.forma || '', obs: String(d.obs || '').trim(), em: agoraISO(), por: usuario() };
    t.repasses = (t.repasses || []).concat([rp]);
    evento(s, 'Repasse ao cliente registrado', rp.id + ' · ' + din(valor) + ' · ' + dt(d.data) + (rp.forma ? ' · ' + rp.forma : '') + (rp.obs ? ' · ' + rp.obs : ''), escopoTitulo(t));
    gravar(s);
    return { ok: true, repasse: rp };
  });
  var desfazerRepasse = acao(function (tituloId, repasseId, motivo) {
    motivo = String(motivo || '').trim();
    var s = paraAlterar(), t = achar(s.titulos, tituloId), rp = t && (t.repasses || []).filter(function (x) { return x.id === repasseId; })[0];
    exigir(rp && !rp.desfeito, 'Repasse não encontrado ou já desfeito.');
    exigir(motivo, 'Informe o motivo.');
    rp.desfeito = { em: agoraISO(), por: usuario(), motivo: motivo };
    evento(s, 'Repasse ao cliente desfeito', rp.id + ' · ' + din(rp.valor) + ' · ' + motivo, escopoTitulo(t));
    gravar(s);
    return { ok: true };
  });
  function consultarPorOrigem(origem) {
    var s = lerSomente(), lista = [];
    s.contas.filter(function (c) { return mesmaOrigem(c, origem); }).forEach(function (c) { titulosDa(s, c).forEach(function (t) { lista.push(visao(s, t)); }); });
    return lista;
  }
  /* A porta de leitura não inicializa, reconcilia nem grava armazenamento. */
  function lerSomente() {
    var bruto = lerBruto(), s = null;
    try { s = bruto ? JSON.parse(bruto) : null; } catch (e) { s = null; }
    return valido(s) ? s : vazio();
  }
  var solicitarCobrancaRecorrente = acao(function (p) {
    p = p || {}; var o = p.origem || {}, b = p.cobranca || {}, v = b.vigencia || {}, dia = Number((b.vencimento || {}).dia);
    exigir(p.versaoContrato === 1 && typeof p.chaveIdempotencia === 'string' && p.chaveIdempotencia.trim(), 'Solicitação ou chave de idempotência inválida.');
    exigir(o.tipo === 'Caso' && o.id != null && String(o.id).trim() && typeof o.grupo === 'string' && o.grupo.trim() && p.clienteId, 'Origem ou cliente inválido.');
    exigir(Number.isSafeInteger(b.valorCentavos) && b.valorCentavos > 0 && b.moeda === 'BRL', 'Valor ou moeda inválidos.');
    var periodos = { mensal: 'Mensal', bimestral: 'Bimestral', trimestral: 'Trimestral', semestral: 'Semestral', anual: 'Anual' };
    exigir(periodos[b.periodicidade] && dataValida(v.inicio) && (!v.fim || (dataValida(v.fim) && v.fim >= v.inicio)) && Number.isInteger(dia) && dia >= 1 && dia <= 31 && String(b.descricao || '').trim() && b.natureza, 'Dados da recorrência inválidos.');
    var primeiro = diaNoMes(v.inicio, dia); if (primeiro < v.inicio) primeiro = diaNoMes(somarMeses(primeiroDoMes(v.inicio), 1), dia);
    exigir(!v.fim || primeiro <= v.fim, 'Não há vencimento dentro da vigência.');
    var s = lerSomente(), assinatura = JSON.stringify(p), anterior = s.recorrencias.filter(function (r) { return r.chaveIdempotencia === p.chaveIdempotencia; })[0];
    if (anterior) { exigir(anterior.solicitacaoOriginal === assinatura, 'Chave de idempotência usada com dados diferentes.'); return { ok: true, resultado: 'ja_processada', referencia: { tipo: 'recorrencia', id: anterior.id } }; }
    s = paraAlterar();
    exigir(!s.recorrencias.some(function (r) { return r.origem && mesmaOrigem({ origem: r.origem }, o) && situacaoRecorrencia(r) === 'Ativa'; }), 'Já existe uma recorrência ativa para este caso e grupo.');
    var r = { id: uid('REC'), fluxo: 'receber', pessoa: nomeCliente(p.clienteId) || String(o.descricao || ''), clienteId: p.clienteId, pessoaClienteId: p.clienteId || null, descricao: String(b.descricao).trim(), valor: b.valorCentavos / 100,
      primeiroVencimento: primeiro, inicioAutomatico: hoje(), periodicidade: periodos[b.periodicidade], terminoVigencia: v.fim || '', modalidade: MODALIDADE_DA_NATUREZA[b.natureza] || 'Honorários',
      encerradaEm: '', motivoEncerramento: '', encerramentoProgramado: '', criadaEm: hoje(), origem: copia(o), natureza: b.natureza, area: b.areaJuridica || '', diaVencimento: dia, chaveIdempotencia: p.chaveIdempotencia, solicitacaoOriginal: assinatura };
    s.recorrencias.push(r); evento(s, 'Recorrência criada', 'Origem ' + o.tipo + ' ' + o.id + ' · ' + o.grupo + ' · Primeiro vencimento ' + dt(primeiro), { recorrenciaId: r.id });
    gravar(s); return { ok: true, resultado: 'criada', referencia: { tipo: 'recorrencia', id: r.id } };
  });
  function consultarCobrancasPorOrigem(o) {
    var s = lerSomente(), recs = s.recorrencias.filter(function (r) { return r.origem && mesmaOrigem({ origem: r.origem }, o); });
    var contas = s.contas.filter(function (c) { return mesmaOrigem(c, o); });
    return { ok: true, cobrancas: recs.map(function (r) { return { referencia: { tipo: 'recorrencia', id: r.id }, origem: copia(r.origem), situacao: situacaoRecorrencia(r), titulos: contas.filter(function (c) { return c.recorrenciaId === r.id; }).reduce(function (a, c) { return a.concat(titulosDa(s, c).map(function (t) { return visao(s, t); })); }, []), ocorrenciasPrevistas: proximasOcorrencias(s, r), historico: auditoria(s, 'recorrencia', r.id) }; }).concat(contas.filter(function (c) { return !c.recorrenciaId; }).map(function (c) { return { referencia: { tipo: 'lote_legado', id: c.id }, origem: copia(c.origem), situacao: situacaoConta(s, c), titulos: titulosDa(s, c).map(function (t) { return visao(s, t); }), ocorrenciasPrevistas: [], historico: auditoria(s, 'conta', c.id) }; })) };
  }
  function diagnosticarMensalistasLegados(origens) {
    var s = lerSomente(); origens = Array.isArray(origens) ? origens : [];
    return s.contas.filter(function (c) { return c.origem && !c.recorrenciaId && origens.some(function (o) { return o && o.grupo && mesmaOrigem(c, o); }); }).map(function (c) { return { origem: copia(c.origem), referencia: { tipo: 'lote_legado', id: c.id }, titulos: titulosDa(s, c).map(function (t) { return visao(s, t); }) }; });
  }
  function preverEncerramentoPorOrigem(o, corte) {
    var s = lerSomente(); corte = corte || hoje();
    if (!o || o.tipo !== 'Caso' || o.id == null || !dataValida(corte)) return { ok: false, erro: 'Origem ou data inválida.' };
    var recs = s.recorrencias.filter(function (r) { return r.origem && mesmaOrigem({ origem: r.origem }, o) && situacaoRecorrencia(r) === 'Ativa'; });
    var titulos = [];
    s.contas.filter(function (c) { return mesmaOrigem(c, o); }).forEach(function (c) { titulosDa(s, c).forEach(function (t) {
      var recebidoValor = recebido(s, t); titulos.push({ id: t.id, contaId: c.id, vencimento: t.vencimento, valor: t.valor, recebido: recebidoValor, cancelado: !!t.cancelado, elegivel: !t.cancelado && recebidoValor === 0 && saldo(s, t) > 0 && t.vencimento > corte });
    }); });
    recs.sort(function (a,b) { return a.id.localeCompare(b.id); }); titulos.sort(function (a,b) { return a.id.localeCompare(b.id); });
    var dados = { origem: { tipo: o.tipo, id: String(o.id), grupo: o.grupo || '' }, corte: corte, recorrencias: recs.map(function (r) { return { id: r.id, encerradaEm: r.encerradaEm || '', encerramentoProgramado: r.encerramentoProgramado || '' }; }), titulos: titulos };
    return { ok: true, versaoPrevia: JSON.stringify(dados), corte: corte, recorrencias: dados.recorrencias, afetaveis: titulos.filter(function (t) { return t.elegivel; }), preservados: titulos.filter(function (t) { return !t.elegivel; }) };
  }
  var confirmarEncerramentoPorOrigem = acao(function (p) {
    p = p || {}; exigir(typeof p.chaveIdempotencia === 'string' && p.chaveIdempotencia.trim() && String(p.motivo || '').trim() && typeof p.cancelarTitulosFuturos === 'boolean', 'Informe chave, motivo e escolha explícita.');
    var s = lerSomente(), assinatura = JSON.stringify(p), ops = s.operacoesOrigem || [], anterior = ops.filter(function (x) { return x.chave === p.chaveIdempotencia; })[0];
    if (anterior) { exigir(anterior.assinatura === assinatura, 'Chave de idempotência usada com dados diferentes.'); return copia(anterior.resultado); }
    var previa = preverEncerramentoPorOrigem(p.origem, p.dataCorte); exigir(previa.ok && previa.versaoPrevia === p.versaoPrevia, 'Prévia desatualizada. Revise e confirme novamente.');
    var encerradas = [], cancelados = [], motivo = String(p.motivo).trim();
    previa.recorrencias.forEach(function (x) { var r = achar(s.recorrencias, x.id); r.encerradaEm = previa.corte; r.encerramentoProgramado = ''; r.motivoEncerramento = 'Caso cancelado'; evento(s, 'Recorrência encerrada pela origem', motivo + ' · Data final ' + dt(previa.corte), { recorrenciaId: r.id }); encerradas.push(r.id); });
    if (p.cancelarTitulosFuturos) previa.afetaveis.forEach(function (x) { var t = achar(s.titulos, x.id); t.cancelado = true; t.cancelamento = { data: hoje(), em: agoraISO(), por: usuario(), motivo: motivo }; evento(s, 'Título cancelado pela origem', motivo, escopoTitulo(t)); cancelados.push(t.id); });
    var resultado = { ok: true, recorrenciasEncerradas: encerradas, titulosCancelados: cancelados, preservados: previa.preservados.map(function (x) { return x.id; }) };
    (s.operacoesOrigem = ops).push({ chave: p.chaveIdempotencia, assinatura: assinatura, resultado: copia(resultado) }); gravar(s, true); return resultado;
  });
  var cancelarAbertasDaOrigem = acao(function (origem, motivo) {
    var s = paraAlterar(), canceladas = [], naoCanceladas = [], data = hoje(), em = agoraISO(), por = usuario(), tocadas = {};
    s.contas.filter(function (c) { return mesmaOrigem(c, origem); }).forEach(function (c) {
      titulosDa(s, c).forEach(function (t) {
        if (t.cancelado) return;
        var rec = recebido(s, t);
        if (rec >= t.valor) return;
        if (rec > 0) { naoCanceladas.push({ conta: visao(s, t), motivo: 'Já tem recebimento de ' + din(rec) + '. O saldo de ' + din(r2(t.valor - rec)) + ' continua no financeiro.' }); return; }
        t.cancelado = true; t.cancelamento = { data: data, motivo: motivo || '', em: em, por: por };
        evento(s, 'Título cancelado', motivo || 'Cancelado pela origem', escopoTitulo(t));
        tocadas[c.id] = c; canceladas.push(visao(s, t));
      });
    });
    Object.keys(tocadas).forEach(function (k) { if (contaCancelada(s, tocadas[k])) evento(s, 'Conta cancelada', motivo || '', { contaId: k }); });
    if (canceladas.length) gravar(s);
    return { canceladas: canceladas, naoCanceladas: naoCanceladas };
  });
  var cancelarLancamento = acao(function (origem, motivo) {
    motivo = String(motivo || '').trim();
    exigir(motivo, 'Informe o motivo.');
    var s = paraAlterar(), vivas = [];
    s.contas.filter(function (c) { return mesmaOrigem(c, origem); }).forEach(function (c) { titulosDa(s, c).forEach(function (t) { if (!t.cancelado) vivas.push(t); }); });
    exigir(vivas.length, 'Não há contas em aberto neste lançamento.');
    var bloqueadas = vivas.filter(function (t) { return recebido(s, t) > 0; });
    if (bloqueadas.length) {
      var de = function (t) { return titulosDa(s, achar(s.contas, t.contaId)).length; };
      return { ok: false, erro: 'Não é possível cancelar o lançamento: ' + bloqueadas.map(function (t) { return 'a parcela ' + t.numero + '/' + de(t); }).join(', ') +
        (bloqueadas.length > 1 ? ' já têm' : ' já tem') + ' recebimento. Estorne no financeiro antes, se foi lançado por engano.', bloqueadas: bloqueadas.map(function (t) { return visao(s, t); }) };
    }
    var data = hoje(), em = agoraISO(), por = usuario(), contas = {};
    vivas.forEach(function (t) {
      t.cancelado = true; t.cancelamento = { data: data, motivo: motivo, em: em, por: por };
      evento(s, 'Título cancelado', 'Cancelado junto com todo o lançamento. ' + motivo, escopoTitulo(t));
      contas[t.contaId] = true;
    });
    Object.keys(contas).forEach(function (k) { if (contaCancelada(s, achar(s.contas, k))) evento(s, 'Conta cancelada', motivo, { contaId: k }); });
    gravar(s);
    return { ok: true, canceladas: vivas.map(function (t) { return visao(s, t); }), total: r2(vivas.reduce(function (a, t) { return a + Number(t.valor); }, 0)) };
  });
  var adicionarParcela = acao(function (origem, dados, motivo) {
    var d = dados || {};
    exigir(centavos(d.valor) > 0, 'Informe o valor da parcela.');
    exigir(dataValida(d.vencimento), 'Informe o vencimento.');
    exigir(String(motivo || '').trim(), 'Informe o motivo.');
    var contas = ler().contas.filter(function (c) { return mesmaOrigem(c, origem); });
    exigir(contas.length, 'Este lançamento ainda não foi enviado ao financeiro.');
    var r = adicionarTitulo(contas[contas.length - 1].id, d, String(motivo).trim());
    if (!r.ok) return r;
    return { ok: true, conta: visao(ler(), achar(ler().titulos, r.titulo.id)) };
  });
  /* Ações antigas por parcela (o "id da conta" agora é o id do título) */
  var registrarBaixa = acao(function (id, d) {
    d = d || {};
    var r = registrarRecebimento(id, { valor: d.valor, data: d.data, forma: d.forma });
    if (!r.ok) return r;
    return { ok: true, parcial: r.parcial, conta: visao(ler(), achar(ler().titulos, id)) };
  });
  var estornarBaixa = acao(function (id, baixaId, motivo) {
    var r = estornarRecebimento(baixaId, motivo);
    return r.ok ? { ok: true, conta: visao(ler(), achar(ler().titulos, id)) } : r;
  });
  var editarConta = acao(function (id, d) {
    var r = editarTitulo(id, d);
    return r.ok ? { ok: true, resumo: r.resumo, conta: visao(ler(), achar(ler().titulos, id)) } : r;
  });
  var cancelarConta = acao(function (id, motivo) {
    var r = cancelar({ tipo: 'titulo', id: id }, motivo, true);
    return r.ok ? { ok: true, conta: visao(ler(), achar(ler().titulos, id)) } : r;
  });
  function historico(id) {
    return auditoria(ler(), 'titulo', id).map(function (ev) { return { em: ev.em, por: ev.por, tipo: ev.acao, texto: ev.acao + (ev.detalhe ? ': ' + ev.detalhe : ''), motivo: '' }; });
  }
  function obterConta(id) { var s = ler(), t = achar(s.titulos, id); return t ? visao(s, t) : null; }

  /* =====================================================================
     LEITURA PARA AS TELAS (FinanceiroAPI.consulta) — nunca altera dados
     ===================================================================== */
  function com(fn) { return function () { var a = [ler()].concat(Array.prototype.slice.call(arguments)); return fn.apply(null, a); }; }
  var consulta = {
    estado: function () { return ler(); },
    conta: com(function (s, id) { return achar(s.contas, id); }),
    titulo: com(function (s, id) { return achar(s.titulos, id); }),
    /* FIN-43: todos os valores de clientes (títulos "terceiros" não cancelados) */
    valoresClientes: com(function (s) {
      var ids = {}; s.contas.forEach(function (c) { if (c.tipoValor === 'terceiros') ids[c.id] = true; });
      return s.titulos.filter(function (t) { return ids[t.contaId] && !t.cancelado; }).map(function (t) { return visaoValorCliente(s, t); });
    }),
    recebimento: com(function (s, id) { return achar(s.recebimentos, id); }),
    recorrencia: com(function (s, id) { return achar(s.recorrencias, id); }),
    contas: com(function (s, fluxo) { return s.contas.filter(function (c) { return (c.fluxo || 'receber') === fluxo; }); }),
    recorrencias: com(function (s, fluxo) { return s.recorrencias.filter(function (r) { return (r.fluxo || 'receber') === fluxo; }); }),
    titulosDoFluxo: com(function (s, fluxo) {
      var ids = {}; s.contas.forEach(function (c) { if ((c.fluxo || 'receber') === fluxo) ids[c.id] = c; });
      return s.titulos.filter(function (t) { return !!ids[t.contaId]; });
    }),
    titulosDa: com(function (s, c) { return titulosDa(s, c); }),
    /* FIN-46 (11/12/2026): as despesas do caso existem só aqui; o caso consulta por esta função */
    despesasDaOrigem: com(function (s, o) {
      return s.contas.filter(function (c) { return c.fluxo === 'pagar' && c.origem && c.origem.grupo === 'despesas' && mesmaOrigem(c, { tipo: o.tipo, id: o.id }); }).map(function (c) {
        var t = titulosDa(s, c)[0] || {}, criada = s.eventos.filter(function (e) { return e.contaId === c.id && e.acao === 'Conta criada'; }).slice(-1)[0] || {};
        return { id: c.id, descricao: String(c.descricao).split(' · ')[0], valor: t.valor || 0, data: t.vencimento || c.criadaEm, por: criada.por || '', em: criada.em || c.criadaEm,
          cancelada: contaCancelada(s, c), cancelamento: t.cancelamento || null };
      });
    }),
    abertasDaOrigem: com(function (s, o) { var a = abertasDaOrigem(s, o); return { contas: a.contas.length, recorrencias: a.recorrencias.length, areas: a.contas.map(function (c) { return c.area || ''; }) }; }),
    recebimentosDo: com(function (s, t) { return recebimentosDo(s, t); }),
    recebido: com(recebido), saldo: com(saldo), situacaoTitulo: com(situacaoTitulo),
    contaCancelada: com(contaCancelada), totalAtivo: com(totalAtivo), recebidoConta: com(recebidoConta), saldoConta: com(saldoConta),
    modalidadeConta: com(modalidadeConta), situacaoConta: com(situacaoConta),
    ultimoRecebimento: com(ultimoRecebimento),
    situacaoRecorrencia: situacaoRecorrencia,
    proximasOcorrencias: com(proximasOcorrencias), proximaDataPrevista: proximaDataPrevista,
    contasDaRecorrencia: com(contasDaRecorrencia), dataOcorrencia: dataOcorrencia,
    projecao: com(projecao), auditoria: com(auditoria),
    retroativas: retroativas,
    /* FIN-39: ocorrências do mês corrente que serão geradas ao salvar uma recorrência nova */
    geradasAoSalvar: function (f) {
      f = f || {};
      if (!dataValida(f.primeiroVencimento) || PERIODICIDADES.indexOf(f.periodicidade) < 0) return [];
      return aGerarNoMes({ id: 'rascunho', primeiroVencimento: f.primeiroVencimento, periodicidade: f.periodicidade, terminoVigencia: f.terminoVigencia || '', inicioAutomatico: hoje() }, null);
    },
    avisoEncerramento: com(avisoEncerramento), contasFuturasApos: com(contasFuturasApos),
    previaCancelamento: com(detalhesCancelamento),
    gerarParcelas: gerarParcelas,
    modalidades: com(function (s, fluxo) {
      var lista = [];
      (MODALIDADES_PADRAO[fluxo === 'pagar' ? 'pagar' : 'receber']).concat(s.modalidades || []).forEach(function (m) { if (m && lista.indexOf(m) < 0) lista.push(m); });
      return lista;
    }),
    /* Prévia de "Alterar vencimento" (mesma periodicidade) */
    previaReprogramacao: com(function (s, id, dia) {
      var r = achar(s.recorrencias, id);
      try {
        var entrada = entradaReprogramacao(s, r, dia, r.terminoVigencia || '');
        var previa = Object.assign(copia(r), { calendarios: calendarioAtualizado(r, entrada) });
        var anteriores = {}; ocorrencias(r, entrada.vencimentoAnterior, somarMeses(entrada.vencimentoAnterior, 72)).forEach(function (it) { anteriores[it.chave] = it.venc; });
        return { ok: true, entrada: entrada, linhas: ocorrencias(previa, entrada.inicio, somarMeses(entrada.inicio, 72)).slice(0, 6).map(function (it) {
          return { anterior: anteriores[it.chave] || '', novo: it.venc, conta: ocorrenciaExistente(s, r, it) };
        }) };
      } catch (e) { if (e instanceof Falha) return { ok: false, erro: e.message }; throw e; }
    }),
    /* Prévia de "Alterar periodicidade" */
    previaPeriodicidade: com(function (s, id, periodicidade, inicio, termino) {
      var r = achar(s.recorrencias, id);
      if (!dataValida(inicio) || inicio < hoje() || inicio < r.primeiroVencimento) return { ok: false, erro: 'Escolha o primeiro vencimento da nova programação, a partir de hoje e do primeiro vencimento original.' };
      var previa = { id: r.id, primeiroVencimento: inicio, periodicidade: periodicidade, terminoVigencia: termino, encerradaEm: r.encerradaEm, encerramentoProgramado: r.encerramentoProgramado };
      var datas = ocorrencias(previa, inicio, somarMeses(inicio, 36)).slice(0, 3);
      if (!datas.length) return { ok: false, erro: 'Nenhum vencimento dentro da vigência.' };
      return { ok: true, linhas: datas.map(function (it) {
        return { venc: it.venc, contas: contasDaRecorrencia(s, r).filter(function (c) { return (dataOcorrencia(c, r) || c.vencimentoManual || '').slice(0, 7) === it.venc.slice(0, 7); }) };
      }) };
    }),
    limites: function (horizonte, de, ate) {
      var h = hoje();
      if (horizonte === 'semana') return limitesSemana(h);
      if (horizonte === 'ano') return limitesAno(h);
      if (horizonte === 'personalizado') return { de: de || '', ate: ate || '' };
      return limitesMes(h);
    },
    lex: lex, dataValida: dataValida, somarDias: somarDias, somarMeses: somarMeses
  };

  window.FinanceiroAPI = {
    /* constantes */
    FORMAS: FORMAS, PERIODICIDADES: PERIODICIDADES, MODALIDADES_PADRAO: MODALIDADES_PADRAO, hoje: hoje,
    /* leitura */
    consulta: consulta,
    /* porta do caso */
    gerarContasReceber: gerarContasReceber, consultarPorOrigem: consultarPorOrigem, solicitarCobrancaRecorrente: solicitarCobrancaRecorrente, consultarCobrancasPorOrigem: consultarCobrancasPorOrigem, diagnosticarMensalistasLegados: diagnosticarMensalistasLegados, preverEncerramentoPorOrigem: preverEncerramentoPorOrigem, confirmarEncerramentoPorOrigem: confirmarEncerramentoPorOrigem,
    cancelarAbertasDaOrigem: cancelarAbertasDaOrigem, cancelarLancamento: cancelarLancamento, adicionarParcela: adicionarParcela,
    lancarDespesaDoCaso: lancarDespesaDoCaso, alterarAreaPorOrigem: alterarAreaPorOrigem, registrarRepasse: registrarRepasse, desfazerRepasse: desfazerRepasse, registrarBaixa: registrarBaixa, estornarBaixa: estornarBaixa, editarConta: editarConta, cancelarConta: cancelarConta,
    historico: historico, obterConta: obterConta,
    /* ações das telas */
    criarConta: criarConta, adicionarTitulo: adicionarTitulo, alterarModalidadeConta: alterarModalidadeConta,
    editarTitulo: editarTitulo, aplicarDesconto: aplicarDesconto, registrarRecebimento: registrarRecebimento,
    estornarRecebimento: estornarRecebimento, cancelar: cancelar,
    criarRecorrencia: criarRecorrencia, editarRecorrencia: editarRecorrencia, reprogramarVencimento: reprogramarVencimento,
    alterarPeriodicidade: alterarPeriodicidade, encerrarRecorrencia: encerrarRecorrencia,
    cancelarEncerramentoProgramado: cancelarEncerramentoProgramado, anteciparOcorrencia: anteciparOcorrencia
  };
})();
