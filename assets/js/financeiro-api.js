/* =========================================================================
   NextJuri — PORTA DO FINANCEIRO (contas a receber)
   Nenhum outro módulo mexe na lista "contasReceber" diretamente: só chama
   estas funções. No Blazor isto vira a interface IFinanceiroService, implementada
   pelo módulo Financeiro. As REGRAS de dinheiro (o que pode ser recebido,
   alterado, cancelado ou estornado) ficam SÓ aqui — regras-de-negocio/financeiro.md.

   Lançamento (usado pelo contrato e, no futuro, por lead/mensalista/acordo):
     gerarContasReceber({ origem:{tipo, id, grupo, descricao}, clienteId, modalidadeSugerida,
                          natureza, tipoValor:'receita'|'terceiros',
                          parcelas:[{numero, valor, vencimento, recebedor}] })   -> { ok, lote, contas } | { ok:false, erro }
     consultarPorOrigem(origem)            -> [visão da conta]   (sem "grupo" = todos os grupos da origem)
     cancelarAbertasDaOrigem(origem, motivo)  -> { canceladas, naoCanceladas }   (cancelar contrato)
     cancelarLancamento(origem, motivo)    -> tudo ou nada: só se nenhuma conta tiver recebimento
     adicionarParcela(origem, {valor, vencimento, recebedor}, motivo)

   Ações sobre uma conta (as mesmas da futura tela Contas a receber):
     registrarBaixa(contaId, {data, valor, forma, obs})
     estornarBaixa(contaId, baixaId, motivo)
     editarConta(contaId, {valor, vencimento}, motivo)
     cancelarConta(contaId, motivo)
     historico(contaId)                    -> eventos do mais novo para o mais antigo

   Situação (calculada): Aberta, Vencida, Parcialmente recebida, Recebida, Cancelada.
   Dados em localStorage: "nextjuri.contasReceber".
   ========================================================================= */
(function () {
  'use strict';

  var CHAVE = 'contasReceber';
  var FORMAS = ['Pix', 'Boleto', 'Transferência', 'Depósito judicial / alvará', 'Dinheiro', 'Cartão'];
  function centavos(v) { return Math.round((Number(v) || 0) * 100); }
  function reais(c) { return Math.round(c) / 100; }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function agoraISO() { return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19); }
  function hoje() { return agoraISO().slice(0, 10); }
  function usuario() { return window.NJArquivos ? NJArquivos.usuarioAtual() : 'Usuário'; }
  function novoId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function din(v) { return NJ.fmt.dinheiro(v); }

  /* Contas antigas (protótipo anterior) ganham os campos novos ao carregar */
  function normalizar(c) {
    /* 03/12/2026: o módulo "Contratos" passou a se chamar "Casos" — origem tipo "Contrato" vira "Caso" */
    if (c.origem && c.origem.tipo === 'Contrato') {
      c.origem.tipo = 'Caso';
      if (c.origem.descricao) c.origem.descricao = c.origem.descricao.replace(/^Contrato /, 'Caso ');
    }
    c.grupo = c.grupo || (c.origem && c.origem.grupo) || 'contratual';
    if (c.origem && !c.origem.grupo) c.origem.grupo = c.grupo;
    c.natureza = c.natureza || 'Honorário contratual';
    c.recebedor = c.recebedor || 'escritorio';
    c.tipoValor = c.tipoValor || 'receita';
    c.eventos = c.eventos || [{ em: c.criadaEm, por: 'Sistema', tipo: 'criacao', texto: 'Conta criada: ' + din(c.valor) + ', vence ' + NJ.fmt.data(c.vencimento) + '.' }];
    c.baixas = (c.baixas || []).map(function (b, i) {
      return { id: b.id || ('b' + i + '-' + c.id), data: b.data, valor: b.valor, forma: b.forma || 'Não informada', obs: b.obs || '',
        em: b.em || (b.data + 'T12:00:00'), por: b.por || 'Sistema', estorno: b.estorno || null };
    });
    return c;
  }
  function carregar() {
    var salvas = NJ.store.get(CHAVE, null);
    return (Array.isArray(salvas) ? salvas : copia((window.NJ_MOCK && NJ_MOCK.contasReceber) || [])).map(normalizar);
  }
  function gravar(lista) { return NJ.store.set(CHAVE, lista); }
  function mesmaOrigem(conta, filtro) {
    var a = conta.origem;
    if (!a || !filtro || a.tipo !== filtro.tipo || String(a.id) !== String(filtro.id)) return false;
    return !filtro.grupo || (a.grupo || 'contratual') === filtro.grupo;
  }
  function ativas(c) { return c.baixas.filter(function (b) { return !b.estorno; }); }
  function recebidoC(c) { return ativas(c).reduce(function (s, b) { return s + centavos(b.valor); }, 0); }
  function evento(c, tipo, texto, motivo) { c.eventos.push({ em: agoraISO(), por: usuario(), tipo: tipo, texto: texto, motivo: motivo || '' }); }

  /* ---------- Regra única do que pode ser feito com cada conta ---------- */
  function situacao(c) {
    if (c.cancelada) return 'Cancelada';
    var rec = recebidoC(c), valor = centavos(c.valor);
    if (rec >= valor) return 'Recebida';
    if (rec > 0) return 'Parcialmente recebida';
    if (c.vencimento < hoje()) return 'Vencida';
    return 'Aberta';
  }
  function trava(c) {
    if (c.cancelada) return 'Conta cancelada.';
    if (ativas(c).length) return 'Já tem recebimento. Para alterar ou cancelar, estorne o recebimento antes.';
    return '';
  }
  function visao(c) {
    var rec = recebidoC(c), saldo = c.cancelada ? 0 : Math.max(0, centavos(c.valor) - rec), motivoTrava = trava(c);
    return {
      id: c.id, lote: c.lote, origem: copia(c.origem), grupo: c.grupo, natureza: c.natureza, recebedor: c.recebedor, tipoValor: c.tipoValor,
      clienteId: c.clienteId, modalidade: c.modalidade, numero: c.numero, totalParcelas: c.totalParcelas,
      valor: c.valor, vencimento: c.vencimento, situacao: situacao(c),
      atrasada: !c.cancelada && saldo > 0 && c.vencimento < hoje(),
      recebido: reais(rec), saldo: reais(saldo),
      canceladaEm: c.canceladaEm || null, canceladaPor: c.canceladaPor || null, motivoCancelamento: c.motivoCancelamento || null,
      podeReceber: !c.cancelada && saldo > 0,
      podeEditar: !motivoTrava, podeCancelar: !motivoTrava, motivoTrava: motivoTrava,
      baixas: copia(c.baixas)
    };
  }
  function achar(lista, id) { return lista.filter(function (c) { return c.id === id; })[0]; }
  function erro(t) { return { ok: false, erro: t }; }

  /* ---------- 1. Gerar contas a receber ---------- */
  function gerarContasReceber(pedido) {
    var p = pedido || {};
    if (!p.origem || !p.origem.tipo || p.origem.id == null) return erro('Origem não informada.');
    if (!p.clienteId) return erro('Cliente não informado.');
    if (!Array.isArray(p.parcelas) || !p.parcelas.length) return erro('Nenhuma parcela informada.');
    if (p.parcelas.length > 60) return erro('No máximo 60 parcelas por lançamento.');
    for (var i = 0; i < p.parcelas.length; i++) {
      var x = p.parcelas[i];
      if (!(centavos(x.valor) > 0)) return erro('A parcela ' + x.numero + ' está sem valor.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(x.vencimento || '')) return erro('A parcela ' + x.numero + ' está sem vencimento.');
    }
    var lista = carregar(), lote = novoId('L'), em = agoraISO();
    var criadas = p.parcelas.map(function (x) {
      var c = {
        id: novoId('cr'), lote: lote, origem: copia(p.origem), grupo: p.origem.grupo || 'contratual',
        natureza: p.natureza || 'Honorário contratual', tipoValor: p.tipoValor || 'receita', recebedor: x.recebedor || 'escritorio',
        clienteId: p.clienteId, modalidade: p.modalidadeSugerida || '',
        numero: x.numero, totalParcelas: p.parcelas.length, valor: reais(centavos(x.valor)), vencimento: x.vencimento,
        baixas: [], cancelada: false, criadaEm: em, eventos: []
      };
      evento(c, 'criacao', 'Lançada pelo ' + (p.origem.descricao || p.origem.tipo) + ': ' + din(c.valor) + ', vence ' + NJ.fmt.data(c.vencimento) + '.');
      return c;
    });
    if (!gravar(lista.concat(criadas))) return erro('Não foi possível gravar as contas.');
    return { ok: true, lote: lote, contas: criadas.map(visao) };
  }

  /* ---------- 2. Consultar pela origem ---------- */
  function consultarPorOrigem(origem) {
    return carregar().filter(function (c) { return mesmaOrigem(c, origem); })
      .sort(function (a, b) { return a.criadaEm === b.criadaEm ? a.numero - b.numero : (a.criadaEm < b.criadaEm ? -1 : 1); })
      .map(visao);
  }

  /* ---------- 3. Cancelar contrato: só as abertas e sem nenhuma baixa ---------- */
  function cancelarAbertasDaOrigem(origem, motivo) {
    var lista = carregar(), canceladas = [], naoCanceladas = [];
    lista.forEach(function (c) {
      if (!mesmaOrigem(c, origem) || c.cancelada) return;
      var rec = recebidoC(c);
      if (rec >= centavos(c.valor)) return;
      if (rec > 0) {
        naoCanceladas.push({ conta: visao(c), motivo: 'Já tem recebimento de ' + din(reais(rec)) + '. O saldo de ' + din(reais(centavos(c.valor) - rec)) + ' continua no financeiro.' });
        return;
      }
      c.cancelada = true; c.canceladaEm = agoraISO(); c.canceladaPor = usuario(); c.motivoCancelamento = motivo || '';
      evento(c, 'cancelamento', 'Conta cancelada.', motivo);
      canceladas.push(visao(c));
    });
    if (canceladas.length) gravar(lista);
    return { canceladas: canceladas, naoCanceladas: naoCanceladas };
  }

  /* ---------- 4. Cancelar o lançamento inteiro (tudo ou nada) ---------- */
  function cancelarLancamento(origem, motivo) {
    if (!String(motivo || '').trim()) return erro('Informe o motivo.');
    var lista = carregar();
    var vivas = lista.filter(function (c) { return mesmaOrigem(c, origem) && !c.cancelada; });
    if (!vivas.length) return erro('Não há contas em aberto neste lançamento.');
    var bloqueadas = vivas.filter(function (c) { return ativas(c).length; });
    if (bloqueadas.length) {
      return { ok: false, erro: 'Não é possível cancelar o lançamento: ' + bloqueadas.map(function (c) { return 'a parcela ' + c.numero + '/' + c.totalParcelas; }).join(', ') +
        (bloqueadas.length > 1 ? ' já têm' : ' já tem') + ' recebimento. Estorne no financeiro antes, se foi lançado por engano.', bloqueadas: bloqueadas.map(visao) };
    }
    var em = agoraISO();
    vivas.forEach(function (c) {
      c.cancelada = true; c.canceladaEm = em; c.canceladaPor = usuario(); c.motivoCancelamento = motivo;
      evento(c, 'cancelamento', 'Cancelada junto com todo o lançamento.', motivo);
    });
    if (!gravar(lista)) return erro('Não foi possível gravar.');
    return { ok: true, canceladas: vivas.map(visao), total: reais(vivas.reduce(function (s, c) { return s + centavos(c.valor); }, 0)) };
  }

  /* ---------- 5. Adicionar parcela a um lançamento existente ---------- */
  function adicionarParcela(origem, dados, motivo) {
    var d = dados || {};
    if (!(centavos(d.valor) > 0)) return erro('Informe o valor da parcela.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.vencimento || '')) return erro('Informe o vencimento.');
    if (!String(motivo || '').trim()) return erro('Informe o motivo.');
    var lista = carregar();
    var doLote = lista.filter(function (c) { return mesmaOrigem(c, origem); });
    if (!doLote.length) return erro('Este lançamento ainda não foi enviado ao financeiro.');
    var ultimo = doLote.reduce(function (m, c) { return c.criadaEm > m.criadaEm ? c : m; });
    var mesmoLote = lista.filter(function (c) { return c.lote === ultimo.lote; });
    var numero = mesmoLote.reduce(function (m, c) { return Math.max(m, c.numero); }, 0) + 1;
    var nova = {
      id: novoId('cr'), lote: ultimo.lote, origem: copia(ultimo.origem), grupo: ultimo.grupo, natureza: ultimo.natureza, tipoValor: ultimo.tipoValor,
      recebedor: d.recebedor || ultimo.recebedor, clienteId: ultimo.clienteId, modalidade: ultimo.modalidade,
      numero: numero, totalParcelas: numero, valor: reais(centavos(d.valor)), vencimento: d.vencimento,
      baixas: [], cancelada: false, criadaEm: ultimo.criadaEm, eventos: []
    };
    evento(nova, 'criacao', 'Parcela adicionada: ' + din(nova.valor) + ', vence ' + NJ.fmt.data(nova.vencimento) + '.', motivo);
    mesmoLote.forEach(function (c) { c.totalParcelas = numero; });
    lista.push(nova);
    if (!gravar(lista)) return erro('Não foi possível gravar.');
    return { ok: true, conta: visao(nova) };
  }

  /* ---------- 6. Ações sobre uma conta ---------- */
  function registrarBaixa(contaId, d) {
    d = d || {};
    var lista = carregar(), c = achar(lista, contaId); if (!c) return erro('Conta não encontrada.');
    if (c.cancelada) return erro('Conta cancelada não pode receber.');
    var saldo = centavos(c.valor) - recebidoC(c), v = centavos(d.valor);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data || '')) return erro('Informe a data do recebimento.');
    if (d.data > hoje()) return erro('A data do recebimento não pode ser futura.');
    if (!(v > 0)) return erro('Informe um valor maior que zero.');
    if (v > saldo) return erro('O valor não pode passar do saldo de ' + din(reais(saldo)) + '.');
    if (!d.forma) return erro('Escolha a forma de pagamento.');
    c.baixas.push({ id: novoId('b'), data: d.data, valor: reais(v), forma: d.forma, obs: d.obs || '', em: agoraISO(), por: usuario(), estorno: null });
    var parcial = v < saldo;
    evento(c, 'baixa', (parcial ? 'Recebimento parcial' : 'Recebimento') + ' de ' + din(reais(v)) + ' em ' + NJ.fmt.data(d.data) + ' (' + d.forma + ').' +
      (parcial ? ' Saldo: ' + din(reais(saldo - v)) + '.' : ''), d.obs);
    if (!gravar(lista)) return erro('Não foi possível gravar.');
    return { ok: true, conta: visao(c), parcial: parcial };
  }
  function estornarBaixa(contaId, baixaId, motivo) {
    if (!String(motivo || '').trim()) return erro('Informe o motivo do estorno.');
    var lista = carregar(), c = achar(lista, contaId); if (!c) return erro('Conta não encontrada.');
    var b = c.baixas.filter(function (x) { return x.id === baixaId; })[0];
    if (!b) return erro('Recebimento não encontrado.');
    if (b.estorno) return erro('Este recebimento já foi estornado.');
    b.estorno = { em: agoraISO(), por: usuario(), motivo: motivo };
    evento(c, 'estorno', 'Recebimento de ' + din(b.valor) + ' de ' + NJ.fmt.data(b.data) + ' estornado.', motivo);
    if (!gravar(lista)) return erro('Não foi possível gravar.');
    return { ok: true, conta: visao(c) };
  }
  function editarConta(contaId, d, motivo) {
    d = d || {};
    var lista = carregar(), c = achar(lista, contaId); if (!c) return erro('Conta não encontrada.');
    var t = trava(c); if (t) return erro(t);
    if (!String(motivo || '').trim()) return erro('Informe o motivo da alteração.');
    if (!(centavos(d.valor) > 0)) return erro('Informe um valor maior que zero.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.vencimento || '')) return erro('Informe o vencimento.');
    var mud = [];
    if (centavos(d.valor) !== centavos(c.valor)) mud.push('valor ' + din(c.valor) + ' → ' + din(reais(centavos(d.valor))));
    if (d.vencimento !== c.vencimento) mud.push('vencimento ' + NJ.fmt.data(c.vencimento) + ' → ' + NJ.fmt.data(d.vencimento));
    if (!mud.length) return erro('Nada foi alterado.');
    c.valor = reais(centavos(d.valor)); c.vencimento = d.vencimento;
    evento(c, 'alteracao', 'Alterada: ' + mud.join('; ') + '.', motivo);
    if (!gravar(lista)) return erro('Não foi possível gravar.');
    return { ok: true, conta: visao(c), resumo: mud.join('; ') };
  }
  function cancelarConta(contaId, motivo) {
    var m = String(motivo || '').trim();
    if (m.length < 5 || m.length > 500) return erro('O motivo deve ter de 5 a 500 caracteres.');
    var lista = carregar(), c = achar(lista, contaId); if (!c) return erro('Conta não encontrada.');
    var t = trava(c); if (t) return erro(t);
    c.cancelada = true; c.canceladaEm = agoraISO(); c.canceladaPor = usuario(); c.motivoCancelamento = m;
    evento(c, 'cancelamento', 'Parcela cancelada.', m);
    if (!gravar(lista)) return erro('Não foi possível gravar.');
    return { ok: true, conta: visao(c) };
  }
  function historico(contaId) {
    var c = achar(carregar(), contaId); if (!c) return [];
    return c.eventos.slice().reverse();
  }
  function obterConta(contaId) { var c = achar(carregar(), contaId); return c ? visao(c) : null; }

  window.FinanceiroAPI = {
    FORMAS: FORMAS, hoje: hoje,
    gerarContasReceber: gerarContasReceber, consultarPorOrigem: consultarPorOrigem,
    cancelarAbertasDaOrigem: cancelarAbertasDaOrigem, cancelarLancamento: cancelarLancamento, adicionarParcela: adicionarParcela,
    registrarBaixa: registrarBaixa, estornarBaixa: estornarBaixa, editarConta: editarConta, cancelarConta: cancelarConta,
    historico: historico, obterConta: obterConta
  };
})();
