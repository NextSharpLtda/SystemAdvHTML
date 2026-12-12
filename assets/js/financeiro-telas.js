/* =========================================================================
   NextJuri — telas do Financeiro (FIN-35)
     paginas/contas-receber.html  → abas Projeção · Contas · Títulos (fluxo "receber")
     paginas/contas-pagar.html    → as mesmas abas para o fluxo "pagar"
     paginas/recorrencias.html    → regras de recorrência (A receber | A pagar)
   A página diz o que é em <body data-fin-tela="fluxo|recorrencias" data-fluxo="receber|pagar">.
   Parâmetros de endereço: ?aba=projecao|contas|titulos  ?busca=texto  ?conta=ID  ?titulo=ID  ?recorrencia=ID  ?fluxo=pagar
   Depende de: shell.js (NJ), financeiro-api.js, financeiro-ui.js.
   ========================================================================= */
(function () {
  'use strict';
  var F = window.FinanceiroAPI, Q = F.consulta, U = window.NJFinUI;
  var esc = NJ.esc, din = NJ.fmt.dinheiro;
  function dt(v) { return v ? NJ.fmt.data(String(v).slice(0, 10)) : '—'; }
  var POR_PAGINA = 10;
  var $ = function (id) { return document.getElementById(id); };
  function lc(s) { return String(s || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  var body = document.body, tela = body.getAttribute('data-fin-tela') || 'fluxo';
  var params = new URLSearchParams(location.search);
  var fluxo = params.get('fluxo') || body.getAttribute('data-fluxo') || 'receber';
  var chaveFiltros = 'financeiro.filtros.' + (tela === 'recorrencias' ? 'recorrencias' : fluxo);
  var f = NJ.store.get(chaveFiltros, null) || {};
  var estado = {
    aba: params.get('aba') || f.aba || 'projecao', busca: params.get('busca') != null ? params.get('busca') : (f.busca || ''),
    situacao: f.situacao || '', agrupar: f.agrupar !== false, abertos: {}, pagina: 1, horizonte: 'mes', de: '', ate: '', selecao: null, fluxoRec: params.get('fluxo') || f.fluxoRec || 'receber'
  };
  function guardar() { NJ.store.set(chaveFiltros, { aba: estado.aba, busca: estado.busca, situacao: estado.situacao, fluxoRec: estado.fluxoRec, agrupar: estado.agrupar }); }
  function L() { return Q.lex(tela === 'recorrencias' ? estado.fluxoRec : fluxo); }

  /* ---------- Peças ---------- */
  function vazio(icone, texto, acao) {
    return '<div class="nj-card"><div class="nj-empty"><span class="material-icons">' + icone + '</span><p class="nj-empty-text">' + texto + '</p>' + (acao || '') + '</div></div>';
  }
  function filtros(placeholder, opcoesSituacao, regra) {
    var tem = !!(estado.busca || estado.situacao);
    return '<div class="nj-filters">' +
      '<div class="nj-field" style="flex:1 1 320px;max-width:520px" data-regra="' + regra + '"><label class="nj-label" for="f-busca">Pesquisar</label>' +
        '<div class="nj-input-wrap has-start has-end"><span class="material-icons">search</span>' +
        '<input class="nj-input" id="f-busca" type="text" autocomplete="off" placeholder="' + esc(placeholder) + '" value="' + esc(estado.busca) + '">' +
        '<button class="nj-icon-btn nj-input-end' + (estado.busca ? '' : ' nj-hidden') + '" id="f-busca-x" type="button" aria-label="Limpar pesquisa" data-tip="Limpar pesquisa"><span class="material-icons">close</span></button></div></div>' +
      '<div class="nj-field"><label class="nj-label" for="f-situacao">Situação</label><select class="nj-select" id="f-situacao" style="min-width:180px">' +
        opcoesSituacao.map(function (o) { return '<option value="' + o[0] + '"' + (estado.situacao === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<button class="nj-btn nj-btn--text' + (tem ? '' : ' nj-hidden') + '" id="f-limpar" type="button" style="align-self:flex-end;height:40px"><span class="material-icons">filter_alt_off</span>Limpar</button></div>';
  }
  function paginar(lista) {
    var paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    estado.pagina = Math.min(Math.max(1, estado.pagina), paginas);
    var ini = (estado.pagina - 1) * POR_PAGINA;
    return { itens: lista.slice(ini, ini + POR_PAGINA), rodape: lista.length ? '<div class="nj-table-footer"><span>Mostrando ' + (ini + 1) + '–' + Math.min(ini + POR_PAGINA, lista.length) + ' de ' + lista.length + '</span>' +
      '<div class="nj-pagination"><button class="nj-page-btn" type="button" data-pag="1" aria-label="Primeira página"' + (estado.pagina <= 1 ? ' disabled' : '') + '><span class="material-icons">first_page</span></button>' +
      '<button class="nj-page-btn" type="button" data-pag="' + (estado.pagina - 1) + '" aria-label="Página anterior"' + (estado.pagina <= 1 ? ' disabled' : '') + '><span class="material-icons">chevron_left</span></button>' +
      '<button class="nj-page-btn" type="button" data-pag="' + (estado.pagina + 1) + '" aria-label="Próxima página"' + (estado.pagina >= paginas ? ' disabled' : '') + '><span class="material-icons">chevron_right</span></button>' +
      '<button class="nj-page-btn" type="button" data-pag="' + paginas + '" aria-label="Última página"' + (estado.pagina >= paginas ? ' disabled' : '') + '><span class="material-icons">last_page</span></button></div></div>' : '' };
  }
  function semResultado() {
    return '<div class="nj-empty"><span class="material-icons">search_off</span><p class="nj-empty-text">Nada encontrado para este filtro.</p>' +
      '<button class="nj-btn nj-btn--text" type="button" data-limpar><span class="material-icons">filter_alt_off</span>Limpar filtros</button></div>';
  }
  function acoesBtn(attr, rotulo) { return '<button class="nj-icon-btn" type="button" ' + attr + ' aria-label="' + esc(rotulo) + '" data-tip="Mais ações"><span class="material-icons">more_vert</span></button>'; }

  /* =====================================================================
     CONTAS A RECEBER / A PAGAR
     ===================================================================== */
  /* Conta lançada por um caso: a descrição "Honorário contratual · Caso 0001" vira duas colunas (Conta | Caso) */
  var comCaso = true;   /* a receber: honorários e reembolsos do caso · a pagar: despesas do caso (CON-45) */
  function descricaoSemCaso(c) {
    if (!c.origem || c.origem.tipo !== 'Caso') return c.descricao;
    var rotulo = String(c.origem.descricao || '').split(' · ')[0];
    return rotulo ? String(c.descricao).replace(' · ' + rotulo, '') : c.descricao;
  }
  function celulaCaso(c) {
    if (!c.origem || c.origem.tipo !== 'Caso') return '<td data-label="Caso"><span class="nj-muted">—</span></td>';
    var rotulo = String(c.origem.descricao || ('Caso ' + c.origem.id)).split(' · ')[0];
    return '<td data-label="Caso"><a href="#" data-abrir-caso="' + esc(c.origem.id) + '" data-tip="Abrir o caso">' + esc(rotulo) + '</a></td>';
  }
  function resumoFluxo() {
    var contas = Q.contas(fluxo), abertos = 0, vencidos = 0;
    Q.titulosDoFluxo(fluxo).forEach(function (t) {
      var sd = Q.saldo(t); if (sd <= 0) return;
      if (t.vencimento < F.hoje()) vencidos += Math.round(sd * 100); else abertos += Math.round(sd * 100);
    });
    return contas.length + ' conta(s) · ' + din(abertos / 100) + ' em aberto · ' + din(vencidos / 100) + ' vencido';
  }
  function abasFluxo() {
    return [['projecao', 'Projeção', 'insights'], ['contas', 'Contas', 'receipt_long'], ['titulos', 'Títulos', 'request_quote']].map(function (a) {
      return '<button class="nj-tab' + (estado.aba === a[0] ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (estado.aba === a[0]) + '" data-aba="' + a[0] + '">' + a[1] + '</button>';
    }).join('');
  }

  /* ---------- Projeção (FIN-34) ---------- */
  function desenharProjecao() {
    var lim = Q.limites(estado.horizonte, estado.de, estado.ate), p = Q.projecao({ fluxo: fluxo, de: lim.de, ate: lim.ate }), l = L();
    var hz = [['mes', 'Mês atual'], ['semana', 'Semana atual'], ['ano', 'Ano atual'], ['personalizado', 'Personalizado']];
    var html = '<p class="nj-field-help" style="margin:0 0 12px">' + l.projecao + '</p>' +
      '<div class="nj-fin-proj-barra"><div class="nj-segmented" role="group" aria-label="Período" data-regra="FIN-34">' + hz.map(function (h) {
        return '<button type="button" class="nj-segment' + (estado.horizonte === h[0] ? ' is-active' : '') + '" aria-pressed="' + (estado.horizonte === h[0]) + '" data-hz="' + h[0] + '">' + h[1] + '</button>';
      }).join('') + '</div>' +
      (estado.horizonte === 'personalizado'
        ? '<div class="nj-row"><div class="nj-field"><label class="nj-label">De</label><input class="nj-input" type="date" id="p-de" value="' + esc(lim.de) + '"></div>' +
          '<div class="nj-field"><label class="nj-label">Até</label><input class="nj-input" type="date" id="p-ate" value="' + esc(lim.ate) + '"></div></div>'
        : '<span class="nj-field-help">' + dt(lim.de) + ' a ' + dt(lim.ate) + '</span>') + '</div>';
    /* Os campos De/Até ficam fora do bloco de resultado: mudar a data só redesenha o resultado,
       nunca o próprio campo (senão o cursor sai do campo a cada número digitado). */
    return html + '<div id="proj-resultado">' + resultadoProjecao(lim, p) + '</div>';
  }
  function resultadoProjecao(lim, p) {
    var l = L(), html = '';
    if (!p.valido) return vazio('event_busy', 'Revise o período: a data final precisa ser igual ou posterior à data inicial.');
    /* FIN-34 (08/12/2026): "A vencer" não inclui vencidos; cada card tem um (i) explicando a soma; linha "Em aberto no período" = A vencer + Vencidos */
    var receb = fluxo === 'pagar' ? 'pago' : 'recebido', receber = fluxo === 'pagar' ? 'pagar' : 'receber', recebimentos = fluxo === 'pagar' ? 'pagamentos' : 'recebimentos';
    var EXPLICA = {
      realizado: 'Soma dos ' + recebimentos + ' com data dentro do período, menos os estornos feitos no período.',
      aReceber: 'Soma do que falta ' + receber + ' nos títulos que vencem de hoje até o fim do período, mais as ocorrências previstas das recorrências que ainda não foram geradas. Não inclui os vencidos.',
      vencidos: 'Soma do que falta ' + receber + ' nos títulos com vencimento antes de hoje, até o fim do período. Inclui os atrasados de meses anteriores.'
    };
    var cards = [
      /* cores dos valores (pedido de 07/12/2026): verde = já entrou/saiu · azul = ainda vai acontecer · vermelho = vencido; zero fica neutro */
      ['realizado', l.recebido + ' líquido', p.totais.realizado, l.notaRecebido, 'payments', p.totais.realizado < 0 ? 'nj-text-danger' : p.totais.realizado > 0 ? 'nj-text-success' : ''],
      ['aReceber', 'A vencer', p.totais.aReceber, 'Ainda não venceu: de hoje até o fim do período, com as recorrências previstas.', 'schedule', p.totais.aReceber > 0 ? 'nj-text-info' : ''],
      ['vencidos', 'Vencidos', p.totais.vencidos, 'Já venceram e não foram ' + receb + 's, até o fim do período.', 'warning', p.totais.vencidos > 0 ? 'nj-text-danger' : '']
    ];
    var info = function (texto) { return '<span class="material-icons nj-info-soma" tabindex="0" role="img" aria-label="' + esc(texto) + '" data-tip="' + esc(texto) + '">info_outline</span>'; };
    html += '<div class="nj-kpi-grid nj-kpi-grid--3">' + cards.map(function (c) {
      return '<button type="button" class="nj-kpi nj-kpi--botao' + (estado.selecao === c[0] ? ' is-active' : '') + '" aria-pressed="' + (estado.selecao === c[0]) + '" data-sel="' + c[0] + '">' +
        '<div class="nj-kpi-top"><span class="nj-kpi-label">' + c[1] + ' ' + info(EXPLICA[c[0]]) + '</span><span class="material-icons">' + c[4] + '</span></div>' +
        '<div class="nj-kpi-value ' + c[5] + '">' + din(c[2]) + '</div><div class="nj-kpi-caption">' + c[3] + ' <span class="nj-fin-ver">' + (estado.selecao === c[0] ? 'Ocultar detalhes' : 'Ver detalhes') + '</span></div></button>';
    }).join('') + '</div>';
    var emAberto = Math.round((p.totais.aReceber + p.totais.vencidos) * 100) / 100;
    html += '<div class="nj-fin-em-aberto" data-regra="FIN-34"><span>Em aberto no período ' + info('A vencer + Vencidos: tudo o que ainda falta ' + receber + ' até o fim do período (' + din(p.totais.aReceber) + ' + ' + din(p.totais.vencidos) + ').') + '</span>' +
      '<b class="' + (emAberto > 0 ? (p.totais.vencidos > 0 ? 'nj-text-danger' : 'nj-text-info') : '') + '">' + din(emAberto) + '</b></div>';
    if (fluxo === 'receber') html += '<p class="nj-field-help" style="margin:-8px 0 16px" data-regra="FIN-38">Valores destinados ao cliente (repasse) não entram: não são receita do escritório.</p>';
    var sel = cards.filter(function (c) { return c[0] === estado.selecao; })[0];
    if (sel) {
      var itens = p[sel[0]].slice().sort(function (a, b) { return a.data.localeCompare(b.data); });
      html += '<div class="nj-card" id="proj-detalhe" tabindex="-1"><div class="nj-card-header"><div><div class="nj-card-title">' + sel[1] + '</div>' +
        '<div class="nj-card-subtitle">' + (sel[0] === 'vencidos' ? 'Até ' + dt(lim.ate) : dt(lim.de) + ' a ' + dt(lim.ate)) + ' · ' + itens.length + ' lançamento(s)</div></div></div>' +
        (itens.length ? '<div class="nj-table-wrap nj-table-wrap--flat"><table class="nj-table"><thead><tr><th>Data</th><th>Lançamento</th><th>Modalidade</th><th>' + l.pessoa + '</th><th class="nj-num">Valor</th></tr></thead><tbody>' +
          itens.map(function (it) {
            return '<tr class="is-clickable" data-abrir="' + (it.tipo === 'recorrencia' ? 'recorrencia' : 'titulo') + ':' + esc(it.id) + '"><td data-label="Data">' + dt(it.data) + '</td>' +
              '<td data-label="Lançamento"><div><span class="nj-cell-main">' + esc(it.rotulo) + '</span>' + (it.previsto ? ' <span class="nj-chip" data-tip="Ocorrência de recorrência ainda não gerada">Previsto</span>' : '') + '<div class="nj-cell-sub">' + esc(it.id) + '</div></div></td>' +
              '<td data-label="Modalidade">' + (it.modalidade ? esc(it.modalidade) : '<span class="nj-muted">Sem modalidade</span>') + '</td>' +
              '<td data-label="' + l.pessoa + '">' + (it.pessoa ? esc(it.pessoa) : '<span class="nj-muted">—</span>') + '</td><td data-label="Valor" class="nj-num' + (it.valor < 0 ? ' nj-text-danger' : '') + '">' + din(it.valor) + '</td></tr>';
          }).join('') + '</tbody><tfoot><tr><td colspan="4">Total</td><td class="nj-num">' + din(sel[2]) + '</td></tr></tfoot></table></div>'
          : '<div class="nj-empty" style="padding:24px"><span class="material-icons">inbox</span><p class="nj-empty-text">Nenhum lançamento neste período.</p></div>') + '</div>';
    }
    return html;
  }

  /* ---------- Contas (FIN-12, FIN-13) ---------- */
  var SIT_CONTA = [['', 'Todas'], ['Aberta', 'Abertas'], ['Vencida', 'Vencidas'], ['Parcial', 'Parciais'], ['Quitada', 'Quitadas'], ['Cancelada', 'Canceladas']];
  /* Agrupamento por caso (FIN-40): caso com 2+ contas vira uma linha que abre e fecha; avulsas continuam linha simples */
  var PIOR = ['Vencida', 'Parcial', 'Aberta', 'Quitada', 'Cancelada'];
  function chaveCaso(c) { return c.origem && c.origem.tipo === 'Caso' ? 'caso:' + c.origem.id : null; }
  function montarItens(lista) {
    if (!comCaso || !estado.agrupar) return lista.map(function (c) { return { conta: c }; });
    var cont = {};
    lista.forEach(function (c) { var k = chaveCaso(c); if (k) cont[k] = (cont[k] || 0) + 1; });
    var itens = [], grupos = {};
    lista.forEach(function (c) {
      var k = chaveCaso(c);
      if (!k || cont[k] < 2) { itens.push({ conta: c }); return; }
      if (!grupos[k]) { grupos[k] = { chave: k, contas: [] }; itens.push(grupos[k]); }
      grupos[k].contas.push(c);
    });
    return itens;
  }
  function linhaConta(c, l, filho) {
    var sit = Q.situacaoConta(c);
    return '<tr class="is-clickable' + (sit === 'Cancelada' ? ' is-muted' : '') + (filho ? ' nj-fin-filho' : '') + '" data-abrir="conta:' + esc(c.id) + '">' +
      (comCaso ? (filho ? '<td data-label="" class="nj-fin-filho-marca"></td>' : celulaCaso(c)) : '') +
      '<td data-label="Conta"><div><span class="nj-cell-main">' + esc(descricaoSemCaso(c)) + '</span><div class="nj-cell-sub">' + esc(c.id) + ' · ' + dt(c.criadaEm) +
        (c.recorrenciaId ? ' · recorrente' : '') + (c.tipoValor === 'terceiros' ? ' · valor de terceiros' : '') + '</div></div></td>' +
      '<td data-label="' + l.pessoa + '">' + (c.pessoa ? esc(c.pessoa) : '<span class="nj-muted">—</span>') + '</td>' +
      '<td data-label="Títulos">' + Q.titulosDa(c).length + '</td>' +
      '<td data-label="Total ativo" class="nj-num">' + din(Q.totalAtivo(c)) + '</td>' +
      '<td data-label="' + l.recebido + '" class="nj-num">' + din(Q.recebidoConta(c)) + '</td>' +
      '<td data-label="Saldo" class="nj-num"><b>' + din(Q.saldoConta(c)) + '</b></td>' +
      '<td data-label="Situação">' + U.chip(sit) + '</td>' +
      '<td data-label="" class="nj-col-actions">' + acoesBtn('data-menu-conta="' + esc(c.id) + '"', 'Ações da conta') + '</td></tr>';
  }
  /* Fechado por padrão; com pesquisa, abre sozinho (o usuário ainda pode fechar) */
  function grupoAberto(k) { return estado.abertos[k] !== undefined ? estado.abertos[k] : !!estado.busca; }
  function linhaGrupo(g, l) {
    var c0 = g.contas[0], aberto = grupoAberto(g.chave);
    var soma = function (fn) { return g.contas.reduce(function (a, c) { return a + Math.round(fn(c) * 100); }, 0) / 100; };
    var sits = g.contas.map(function (c) { return Q.situacaoConta(c); });
    var vivas = sits.filter(function (x) { return x !== 'Cancelada'; });
    var sit = vivas.length ? PIOR.filter(function (x) { return vivas.indexOf(x) >= 0; })[0] : 'Cancelada';
    var naturezas = g.contas.map(function (c) { return descricaoSemCaso(c); }).join(', ');
    var rotulo = String(c0.origem.descricao || ('Caso ' + c0.origem.id)).split(' · ')[0];
    var html = '<tr class="is-clickable nj-fin-grupo-linha' + (aberto ? ' is-aberto' : '') + '" data-grupo-caso="' + esc(g.chave) + '" aria-expanded="' + aberto + '">' +
      '<td data-label="Caso"><span class="nj-fin-grupo-caso"><span class="material-icons nj-fin-seta" aria-hidden="true">' + (aberto ? 'expand_more' : 'chevron_right') + '</span>' +
        '<a href="#" data-abrir-caso="' + esc(c0.origem.id) + '" data-tip="Abrir o caso">' + esc(rotulo) + '</a></span></td>' +
      '<td data-label="Conta"><div><span class="nj-cell-main">' + g.contas.length + ' contas</span><div class="nj-cell-sub">' + esc(naturezas) + '</div></div></td>' +
      '<td data-label="' + l.pessoa + '">' + esc(c0.pessoa) + '</td>' +
      '<td data-label="Títulos">' + g.contas.reduce(function (a, c) { return a + Q.titulosDa(c).length; }, 0) + '</td>' +
      '<td data-label="Total ativo" class="nj-num">' + din(soma(Q.totalAtivo)) + '</td>' +
      '<td data-label="' + l.recebido + '" class="nj-num">' + din(soma(Q.recebidoConta)) + '</td>' +
      '<td data-label="Saldo" class="nj-num"><b>' + din(soma(Q.saldoConta)) + '</b></td>' +
      '<td data-label="Situação">' + U.chip(sit) + '</td>' +
      '<td data-label="" class="nj-col-actions"><button class="nj-icon-btn" type="button" data-grupo-alternar="' + esc(g.chave) + '" aria-label="' + (aberto ? 'Fechar' : 'Abrir') + ' as contas do caso" data-tip="' + (aberto ? 'Fechar' : 'Ver as contas') + '">' +
        '<span class="material-icons">' + (aberto ? 'unfold_less' : 'unfold_more') + '</span></button></td></tr>';
    if (aberto) {
      html += g.contas.map(function (c, i) { return linhaConta(c, l, true).replace('nj-fin-filho', 'nj-fin-filho' + (i === g.contas.length - 1 ? ' nj-fin-filho--ultimo' : '')); }).join('');
      /* Respiro depois da última conta: separa o fim do caso do próximo lançamento */
      html += '<tr class="nj-fin-grupo-fim" aria-hidden="true"><td colspan="9"></td></tr>';
    }
    return html;
  }
  function desenharContas() {
    var l = L(), todas = Q.contas(fluxo);
    if (!todas.length) return vazio('receipt_long', 'Nenhuma conta ' + (fluxo === 'pagar' ? 'a pagar' : 'a receber') + ' ainda. ' + l.notaContas,
      '<button class="nj-btn nj-btn--primary" type="button" data-nova><span class="material-icons">add</span>Nova conta</button>');
    var q = lc(estado.busca);
    var lista = todas.filter(function (c) {
      return (!q || lc(c.id + ' ' + c.descricao + ' ' + c.pessoa + ' ' + (c.origem ? c.origem.descricao : '')).indexOf(q) >= 0) && (!estado.situacao || Q.situacaoConta(c) === estado.situacao);
    }).slice().reverse();
    var itens = montarItens(lista), pg = paginar(itens);
    var agrupar = comCaso ? '<label class="nj-check nj-fin-agrupar" data-regra="FIN-40"><input type="checkbox" id="f-agrupar"' + (estado.agrupar ? ' checked' : '') + '><span>Agrupar por caso</span></label>' : '';
    return filtros(l.buscaConta, SIT_CONTA, 'FIN-35').replace(/<\/div>$/, agrupar + '</div>') +
      '<div class="nj-table-wrap"><table class="nj-table"><thead><tr>' + (comCaso ? '<th>Caso</th>' : '') + '<th>Conta</th><th>' + l.pessoa + '</th><th>Títulos</th><th class="nj-num">Total ativo</th><th class="nj-num">' + l.recebido + '</th><th class="nj-num">Saldo</th><th>Situação</th><th class="nj-col-actions"></th></tr></thead><tbody>' +
      pg.itens.map(function (it) { return it.contas ? linhaGrupo(it, l) : linhaConta(it.conta, l, false); }).join('') +
      '</tbody></table>' + (lista.length ? '' : semResultado()) + pg.rodape + '</div>' +
      '<p class="nj-field-help" style="margin-top:12px" data-regra="FIN-13">Os totais consideram só os títulos ativos. Títulos cancelados continuam no histórico da conta.' +
        (comCaso && estado.agrupar ? ' Casos com mais de uma conta aparecem agrupados: a situação do grupo é a que mais pede atenção entre as contas.' : '') + '</p>';
  }
  /* ---------- Títulos ---------- */
  var SIT_TIT = [['', 'Todas'], ['Aberto', 'Em aberto'], ['Parcial', 'Parcial'], ['Quitado', 'Quitado'], ['Vencido', 'Vencido'], ['Cancelado', 'Cancelado']];
  function desenharTitulos() {
    var l = L(), todos = Q.titulosDoFluxo(fluxo);
    if (!todos.length) return vazio('request_quote', 'Nenhum título ainda. Os títulos nascem das contas.',
      '<button class="nj-btn nj-btn--primary" type="button" data-nova><span class="material-icons">add</span>Nova conta</button>');
    var q = lc(estado.busca), contas = {};
    Q.contas(fluxo).forEach(function (c) { contas[c.id] = c; });
    var lista = todos.filter(function (t) {
      var c = contas[t.contaId];
      return (!q || lc(t.id + ' ' + c.id + ' ' + c.descricao + ' ' + c.pessoa).indexOf(q) >= 0) && (!estado.situacao || Q.situacaoTitulo(t) === estado.situacao);
    }).sort(function (a, b) { return a.vencimento.localeCompare(b.vencimento); });
    var pg = paginar(lista);
    return filtros(l.buscaTitulo, SIT_TIT, 'FIN-35') +
      '<div class="nj-table-wrap"><table class="nj-table"><thead><tr><th>Título</th>' + (comCaso ? '<th>Caso</th>' : '') + '<th>Conta / ' + l.pessoa + '</th><th>Vencimento</th><th class="nj-num">Valor</th><th class="nj-num">' + l.recebido + '</th><th class="nj-num">Saldo</th><th>Situação</th><th class="nj-col-actions"></th></tr></thead><tbody>' +
      pg.itens.map(function (t) {
        var c = contas[t.contaId], sit = Q.situacaoTitulo(t), n = Q.titulosDa(c).length;
        return '<tr class="is-clickable' + (t.cancelado ? ' is-muted' : '') + '" data-abrir="titulo:' + esc(t.id) + '">' +
          '<td data-label="Título"><div><span class="nj-cell-main">' + (n > 1 ? 'Parcela ' + t.numero + '/' + n : 'Única') + '</span><div class="nj-cell-sub">' + esc(t.id) + '</div></div></td>' +
          (comCaso ? celulaCaso(c) : '') +
          '<td data-label="Conta"><div><span>' + esc(descricaoSemCaso(c)) + '</span><div class="nj-cell-sub">' + (c.pessoa ? esc(c.pessoa) + ' · ' : '') + esc(c.id) + '</div></div></td>' +
          '<td data-label="Vencimento"' + (sit === 'Vencido' ? ' class="nj-text-danger"' : '') + '>' + dt(t.vencimento) + '</td>' +
          '<td data-label="Valor" class="nj-num"><b>' + din(t.valor) + '</b></td>' +
          '<td data-label="' + l.recebido + '" class="nj-num">' + din(Q.recebido(t)) + '</td>' +
          '<td data-label="Saldo" class="nj-num">' + din(Q.saldo(t)) + '</td>' +
          '<td data-label="Situação">' + U.chip(sit) + '</td>' +
          '<td data-label="" class="nj-col-actions">' + acoesBtn('data-menu-titulo="' + esc(t.id) + '"', 'Ações do título') + '</td></tr>';
      }).join('') + '</tbody></table>' + (lista.length ? '' : semResultado()) + pg.rodape + '</div>' +
      '<p class="nj-field-help" style="margin-top:12px" data-regra="FIN-13">O valor mostrado é sempre o valor cheio do título. Situações: Aberto, Vencido, Parcial (já recebeu parte), Quitado e Cancelado.</p>';
  }

  /* =====================================================================
     RECORRÊNCIAS
     ===================================================================== */
  var SIT_REC = [['', 'Todas'], ['Ativa', 'Ativas'], ['Encerrada', 'Encerradas']];
  function desenharRecorrencias() {
    var fl = estado.fluxoRec, l = Q.lex(fl), todas = Q.recorrencias(fl);
    var html = '<div class="nj-row" style="justify-content:space-between;margin-bottom:16px"><div class="nj-segmented nj-segmented--destaque" role="tablist" aria-label="Tipo de recorrência" data-regra="FIN-14">' +
      [['receber', 'A receber', 'south_west'], ['pagar', 'A pagar', 'north_east']].map(function (x) {
        return '<button type="button" class="nj-segment' + (fl === x[0] ? ' is-active' : '') + '" aria-pressed="' + (fl === x[0]) + '" data-fluxo-rec="' + x[0] + '"><span class="material-icons">' + x[2] + '</span>' + x[1] + '</button>';
      }).join('') + '</div><span class="nj-field-help">Periodicidades: semanal, quinzenal, mensal, bimestral, trimestral, semestral e anual.</span></div>';
    if (!todas.length) return html + vazio('autorenew', 'Nenhuma recorrência ' + (fl === 'pagar' ? 'a pagar' : 'a receber') + '. As regras de recorrência definem contas futuras, sem reescrever as já geradas.',
      '<button class="nj-btn nj-btn--primary" type="button" data-nova><span class="material-icons">add</span>Nova recorrência</button>');
    var q = lc(estado.busca);
    var lista = todas.filter(function (r) {
      return (!q || lc(r.id + ' ' + r.pessoa + ' ' + r.descricao + ' ' + r.periodicidade).indexOf(q) >= 0) && (!estado.situacao || Q.situacaoRecorrencia(r) === estado.situacao);
    }).slice().reverse();
    var pg = paginar(lista);
    return html + filtros(l.buscaRecorrencia, SIT_REC, 'FIN-33') +
      '<div class="nj-table-wrap"><table class="nj-table"><thead><tr><th>Recorrência</th><th>' + l.pessoa + '</th><th>Periodicidade</th><th>Primeiro vencimento</th><th>Próxima ocorrência</th><th class="nj-num">Valor padrão</th><th>Situação</th><th class="nj-col-actions"></th></tr></thead><tbody>' +
      pg.itens.map(function (r) {
        var prox = Q.proximasOcorrencias(r)[0], enc = Q.situacaoRecorrencia(r) === 'Encerrada';
        return '<tr class="is-clickable' + (enc ? ' is-muted' : '') + '" data-abrir="recorrencia:' + esc(r.id) + '">' +
          '<td data-label="Recorrência"><div><span class="nj-cell-main">' + esc(r.descricao) + '</span><div class="nj-cell-sub">' + esc(r.id) + (r.modalidade ? ' · ' + esc(r.modalidade) : '') + '</div></div></td>' +
          '<td data-label="' + l.pessoa + '">' + (r.pessoa ? esc(r.pessoa) : '<span class="nj-muted">—</span>') + '</td><td data-label="Periodicidade">' + esc(r.periodicidade) + '</td>' +
          '<td data-label="Primeiro vencimento">' + dt(r.primeiroVencimento) + '</td><td data-label="Próxima ocorrência">' + (prox ? dt(prox.venc) : '—') + '</td>' +
          '<td data-label="Valor padrão" class="nj-num"><b>' + din(r.valor) + '</b></td><td data-label="Situação">' + U.chipRecorrencia(r) + '</td>' +
          '<td data-label="" class="nj-col-actions">' + acoesBtn('data-menu-rec="' + esc(r.id) + '"', 'Ações da recorrência') + '</td></tr>';
      }).join('') + '</tbody></table>' + (lista.length ? '' : semResultado()) + pg.rodape + '</div>' +
      '<div class="nj-strip nj-strip--info" style="margin-top:16px" data-regra="FIN-25 FIN-39"><span class="material-icons">info</span><div>As contas de cada mês são geradas no dia 1, sem duplicar; uma recorrência cadastrada no meio do mês já gera na hora as ocorrências restantes do mês. ' +
        'Os meses seguintes aparecem como previsão na Projeção e podem ser antecipados no detalhe de cada recorrência.</div></div>';
  }

  /* =====================================================================
     MONTAGEM E EVENTOS
     ===================================================================== */
  function desenhar() {
    if (tela === 'recorrencias') {
      var todas = Q.recorrencias('receber').concat(Q.recorrencias('pagar'));
      var ativas = todas.filter(function (r) { return Q.situacaoRecorrencia(r) === 'Ativa'; }).length;
      $('resumo').textContent = todas.length + ' recorrência(s) · ' + ativas + ' ativa(s) · ' + (todas.length - ativas) + ' encerrada(s)';
      $('conteudo').innerHTML = desenharRecorrencias();
    } else {
      $('resumo').textContent = resumoFluxo();
      $('abas').innerHTML = abasFluxo();
      $('conteudo').innerHTML = estado.aba === 'contas' ? desenharContas() : estado.aba === 'titulos' ? desenharTitulos() : desenharProjecao();
    }
    guardar();
  }
  /* Redesenha mantendo o foco e o cursor na pesquisa */
  function redesenharBusca() {
    var el = $('f-busca'), pos = el ? el.selectionStart : 0;
    desenhar();
    var novo = $('f-busca'); if (novo) { novo.focus(); try { novo.setSelectionRange(pos, pos); } catch (e) { /* ignora */ } }
  }
  function iniciar() {
    var principal = $('btn-nova');
    if (!principal || !$('conteudo')) return;                 /* perfil sem acesso: a tela mostra "Acesso restrito" (ACE-03) */
    principal.addEventListener('click', function () { if (tela === 'recorrencias') U.novaRecorrencia(estado.fluxoRec); else U.novaConta(fluxo); });
    U.configurar({ aoAlterar: function () { desenhar(); ultimoBruto = lerBruto(); } });
    if (tela !== 'recorrencias') {
      $('abas').addEventListener('click', function (e) {
        var a = e.target.closest('[data-aba]'); if (!a) return;
        estado.aba = a.getAttribute('data-aba'); estado.busca = ''; estado.situacao = ''; estado.pagina = 1; desenhar();
      });
      $('abas').addEventListener('keydown', function (e) {
        var ordem = ['projecao', 'contas', 'titulos'], i = ordem.indexOf(estado.aba);
        var destino = { ArrowLeft: (i + 2) % 3, ArrowRight: (i + 1) % 3, Home: 0, End: 2 }[e.key];
        if (destino == null) return;
        e.preventDefault(); estado.aba = ordem[destino]; estado.busca = ''; estado.situacao = ''; desenhar();
        var b = $('abas').querySelector('[data-aba="' + estado.aba + '"]'); if (b) b.focus();
      });
    }
    var c = $('conteudo');
    c.addEventListener('input', function (e) { if (e.target.id === 'p-de' || e.target.id === 'p-ate') { mudarPeriodo(e.target); return; } if (e.target.id === 'f-busca') { estado.busca = e.target.value; estado.pagina = 1; estado.abertos = {}; redesenharBusca(); } });
    c.addEventListener('change', function (e) {
      if (e.target.id === 'f-agrupar') { estado.agrupar = e.target.checked; estado.pagina = 1; desenhar(); return; }
      if (e.target.id === 'f-situacao') { estado.situacao = e.target.value; estado.pagina = 1; desenhar(); }
      if (e.target.id === 'p-de' || e.target.id === 'p-ate') mudarPeriodo(e.target);
    });
    c.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('#f-busca-x'))) { estado.busca = ''; desenhar(); var b = $('f-busca'); if (b) b.focus(); return; }
      if (e.target.closest('#f-limpar') || e.target.closest('[data-limpar]')) { estado.busca = ''; estado.situacao = ''; estado.pagina = 1; desenhar(); return; }
      if (e.target.closest('[data-nova]')) { principal.click(); return; }
      if ((t = e.target.closest('[data-pag]'))) { estado.pagina = Number(t.getAttribute('data-pag')); desenhar(); return; }
      if ((t = e.target.closest('[data-hz]'))) {
        estado.horizonte = t.getAttribute('data-hz'); estado.selecao = null;
        if (estado.horizonte === 'personalizado' && !estado.de) { var m = Q.limites('mes'); estado.de = m.de; estado.ate = m.ate; }
        desenhar(); var foco = c.querySelector('[data-hz="' + estado.horizonte + '"]'); if (foco) foco.focus(); return;
      }
      if ((t = e.target.closest('[data-sel]'))) {
        var k = t.getAttribute('data-sel'); estado.selecao = estado.selecao === k ? null : k; desenhar();
        var d = $('proj-detalhe'); if (d) { d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
        return;
      }
      if ((t = e.target.closest('[data-fluxo-rec]'))) { estado.fluxoRec = t.getAttribute('data-fluxo-rec'); estado.busca = ''; estado.situacao = ''; estado.pagina = 1; desenhar(); return; }
      if ((t = e.target.closest('[data-menu-conta]'))) { menuConta(t, t.getAttribute('data-menu-conta')); return; }
      if ((t = e.target.closest('[data-menu-titulo]'))) { U.menuTitulo(t, t.getAttribute('data-menu-titulo')); return; }
      if ((t = e.target.closest('[data-menu-rec]'))) { menuRecorrencia(t, t.getAttribute('data-menu-rec')); return; }
      if ((t = e.target.closest('[data-grupo-alternar]')) || ((t = e.target.closest('[data-grupo-caso]')) && !e.target.closest('[data-abrir-caso]'))) {
        var kg = t.getAttribute('data-grupo-alternar') || t.getAttribute('data-grupo-caso');
        estado.abertos[kg] = !grupoAberto(kg);
        desenhar(); return;
      }
      if ((t = e.target.closest('[data-abrir-caso]'))) { e.preventDefault(); NJ.abrirAba('paginas/contrato.html?id=' + t.getAttribute('data-abrir-caso') + '&aba=financeiro'); return; }
      if ((t = e.target.closest('[data-abrir]'))) { var p = t.getAttribute('data-abrir').split(':'); U.abrirGaveta(p[0], p[1], { nova: true }); }
    });
    desenhar();
    ultimoBruto = lerBruto();
    /* Atualização automática (FIN-35): um lançamento feito em OUTRA aba (caso, recorrências, outra aba do financeiro)
       aparece aqui sem recarregar — ao voltar para esta aba e, se o navegador avisar, na mesma hora. */
    NJ.eventos.on('financeiro.alterado', atualizarSeMudou);   /* GER-09: módulo único de eventos (hoje outras abas; depois SignalR) */
    window.addEventListener('message', function (e) { var d = e.data; if (d && d.nj && d.tipo === 'mostrada') atualizarSeMudou(); });
    window.addEventListener('focus', atualizarSeMudou);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) atualizarSeMudou(); });
    /* ?conta= / ?titulo= / ?recorrencia= abrem o detalhe direto */
    ['conta', 'titulo', 'recorrencia'].forEach(function (k) { if (params.get(k)) U.abrirGaveta(k, params.get(k), { nova: true }); });
  }
  /* Período personalizado: só recalcula com a data completa (ano de 4 dígitos, a partir de 1900) e sem recriar os campos */
  var timerPeriodo = null;
  function mudarPeriodo(campo) {                       /* espera parar de digitar (datas intermediárias não piscam na tela) */
    clearTimeout(timerPeriodo);
    timerPeriodo = setTimeout(function () { aplicarPeriodo(campo); }, 450);
  }
  function aplicarPeriodo(campo) {
    if (!document.body.contains(campo)) return;
    var v = campo.value;
    if (!Q.dataValida(v) || v < '1900-01-01' || v > '2999-12-31') return;   /* ainda digitando (ou apagado): mantém o último período válido */
    var chave = campo.id === 'p-de' ? 'de' : 'ate';
    if (estado[chave] === v) return;
    estado[chave] = v; estado.selecao = null;
    var lim = Q.limites(estado.horizonte, estado.de, estado.ate), box = $('proj-resultado');
    if (box) box.innerHTML = resultadoProjecao(lim, Q.projecao({ fluxo: fluxo, de: lim.de, ate: lim.ate }));
    else desenhar();
    guardar();
  }
  var ultimoBruto = null;
  function lerBruto() { try { return window.localStorage.getItem('nextjuri.financeiro'); } catch (e) { return null; } }
  function atualizarSeMudou() {
    var bruto = lerBruto();
    if (bruto === ultimoBruto) return;
    ultimoBruto = bruto;
    var foco = document.activeElement && document.activeElement.id === 'f-busca';
    if (foco) redesenharBusca(); else desenhar();
    U.atualizarGaveta();
  }
  function menuConta(ancora, id) {
    var c = Q.conta(id), cancelada = Q.contaCancelada(c), itens = [{ icone: 'visibility', texto: 'Ver detalhes', acao: function () { U.abrirGaveta('conta', id, { nova: true }); } }];
    if (c.tipoValor === 'terceiros') itens.push({ icone: 'event_available', texto: 'Registrar entrada ou repasse em Valores de clientes', acao: function () { NJ.abrirAba('paginas/valores-clientes.html'); } });   /* FIN-43 */
    else if (!cancelada) itens.push({ icone: 'add', texto: 'Adicionar título', acao: function () { U.adicionarTitulo(c); } },
      { icone: 'sell', texto: 'Alterar modalidade', acao: function () { U.alterarModalidade(c); } }, '-',
      { icone: 'block', texto: 'Cancelar conta', perigo: true, acao: function () { U.cancelar({ tipo: 'conta', id: id }); } });
    NJ.abrirMenu(ancora, itens);
  }
  function menuRecorrencia(ancora, id) {
    var r = Q.recorrencia(id), itens = [
      { icone: 'visibility', texto: 'Ver detalhes', acao: function () { U.abrirGaveta('recorrencia', id, { nova: true }); } },
      { icone: 'edit', texto: 'Editar regra', acao: function () { U.editarRecorrencia(r); } },
      { icone: 'event', texto: 'Alterar vencimento', acao: function () { U.alterarVencimento(r); } }];
    if (Q.situacaoRecorrencia(r) === 'Ativa') itens.push('-', { icone: 'stop_circle', texto: 'Encerrar', perigo: true, acao: function () { U.encerrar(r); } });
    NJ.abrirMenu(ancora, itens);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
