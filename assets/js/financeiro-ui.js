/* =========================================================================
   NextJuri — telas comuns do financeiro ("mini financeiro")
   Tabela de parcelas + ações de cada parcela (Receber, Alterar, Cancelar,
   Histórico e Estornar). É o MESMO componente que a futura tela Contas a receber
   vai usar: o contrato só o reaproveita. Toda regra vem de FinanceiroAPI;
   aqui só há telas e mensagens.
   Depende de: shell.js (NJ), financeiro-api.js.
   ========================================================================= */
(function () {
  'use strict';
  var F = window.FinanceiroAPI;
  var esc = NJ.esc, din = NJ.fmt.dinheiro;
  var RECEBEDORES = { escritorio: 'Escritório', cliente: 'Cliente' };
  var NATUREZA_CLASSE = { contratual: 'nj-nat--contratual', exito: 'nj-nat--exito', sucumbencia: 'nj-nat--sucumbencia', cliente: 'nj-nat--cliente' };

  /* ---------- Dinheiro nos campos ---------- */
  function centavos(v) { return Math.round((Number(v) || 0) * 100); }
  function mascaraMoeda(texto) {
    var d = String(texto || '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    if (!d) return '';
    while (d.length < 3) d = '0' + d;
    return d.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d.slice(-2);
  }
  function lerMoeda(texto) { var d = String(texto || '').replace(/\D/g, ''); return d ? Number(d) / 100 : null; }
  function moedaCampo(v) { return v == null || v === '' ? '' : mascaraMoeda(String(centavos(v))); }
  function inputMoeda(id, valor) {
    return '<div class="nj-input-wrap has-start"><span class="material-icons" style="font-size:14px;width:auto;font-family:inherit;font-weight:600">R$</span>' +
      '<input class="nj-input" id="' + id + '" data-moeda inputmode="numeric" value="' + moedaCampo(valor) + '" placeholder="0,00" autocomplete="off"></div>';
  }

  /* ---------- Selos ---------- */
  function chipSituacao(c) {
    var tom = c.situacao === 'Vencida' ? ' nj-chip--danger' : c.situacao === 'Parcialmente recebida' ? ' nj-chip--warning' : c.situacao === 'Recebida' ? ' nj-chip--success' : '';
    var dica = c.situacao === 'Cancelada' ? ' data-tip="Cancelada em ' + esc(NJ.fmt.dataHora(c.canceladaEm) + (c.canceladaPor ? ' por ' + c.canceladaPor : '') + '. Motivo: ' + (c.motivoCancelamento || '—')) + '"'
      : (c.atrasada && c.situacao === 'Parcialmente recebida' ? ' data-tip="Saldo em atraso desde ' + NJ.fmt.data(c.vencimento) + '"' : '');
    return '<span class="nj-chip' + tom + '"' + dica + '>' + c.situacao + '</span>';
  }
  function chipNatureza(texto, grupo) { return '<span class="nj-nat ' + (NATUREZA_CLASSE[grupo] || '') + '">' + esc(texto) + '</span>'; }

  /* ---------- Resumo ---------- */
  function resumo(contas) {
    var r = { recebido: 0, emAberto: 0, vencido: 0, total: 0 };
    contas.forEach(function (c) {
      r.recebido += centavos(c.recebido);
      if (c.situacao === 'Cancelada') return;
      r.total += centavos(c.valor);
      if (c.atrasada) r.vencido += centavos(c.saldo); else r.emAberto += centavos(c.saldo);
    });
    return { recebido: r.recebido / 100, emAberto: r.emAberto / 100, vencido: r.vencido / 100, total: r.total / 100 };
  }
  function resumoHtml(contas) {
    var r = resumo(contas);
    return '<div class="nj-money-summary"><span>Recebido <b class="nj-text-success">' + din(r.recebido) + '</b></span><span>Em aberto <b>' + din(r.emAberto) + '</b></span>' +
      '<span>Vencido <b class="' + (r.vencido > 0 ? 'nj-text-danger' : '') + '">' + din(r.vencido) + '</b></span></div>';
  }

  /* ---------- Tabela de parcelas com ações ---------- */
  function tabela(contas, op) {
    op = op || {};
    if (!contas.length) return '<p class="nj-field-help">Nenhuma parcela.</p>';
    return '<div class="nj-table-wrap nj-table-wrap--flat"><table class="nj-table nj-fin-table"><thead><tr>' + (op.semNatureza ? '' : '<th>Natureza</th>') + '<th>Parcela</th><th>Vencimento</th>' +
      '<th class="nj-num">Valor</th><th class="nj-num">Recebido</th><th class="nj-num">Saldo</th><th>Recebedor</th><th>Situação</th>' +
      (op.semAcoes ? '' : '<th class="nj-col-actions"></th>') + '</tr></thead><tbody>' +
      contas.map(function (c) {
        return '<tr class="' + (c.situacao === 'Cancelada' ? 'is-muted' : '') + '">' +
          (op.semNatureza ? '' : '<td data-label="Natureza">' + chipNatureza(c.natureza, c.grupo) + '</td>') +
          '<td data-label="Parcela">' + c.numero + '/' + c.totalParcelas + '</td>' +
          '<td data-label="Vencimento"' + (c.atrasada ? ' class="nj-text-danger"' : '') + '>' + NJ.fmt.data(c.vencimento) + '</td>' +
          '<td data-label="Valor" class="nj-num">' + din(c.valor) + '</td>' +
          '<td data-label="Recebido" class="nj-num">' + din(c.recebido) + '</td>' +
          '<td data-label="Saldo" class="nj-num">' + din(c.saldo) + '</td>' +
          '<td data-label="Recebedor">' + (RECEBEDORES[c.recebedor] || '—') + '</td>' +
          '<td data-label="Situação">' + chipSituacao(c) + '</td>' +
          (op.semAcoes ? '' : '<td data-label="" class="nj-col-actions"><button class="nj-icon-btn" type="button" data-fin-conta="' + esc(c.id) + '" aria-label="Ações da parcela ' + c.numero + '" data-tip="Ações da parcela"><span class="material-icons">more_vert</span></button></td>') +
          '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ---------- Formulário genérico em modal ---------- */
  function formulario(op) {
    return new Promise(function (resolve) {
      var fundo = document.createElement('div');
      fundo.className = 'nj-modal-backdrop is-open';
      fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true');
      fundo.innerHTML = '<form class="nj-modal ' + (op.largo ? '' : 'nj-modal--small') + '" novalidate>' +
        '<div class="nj-modal-header"><div class="nj-modal-heading"><div class="nj-modal-title">' + esc(op.titulo) + '</div>' +
          (op.subtitulo ? '<div class="nj-modal-subtitle">' + esc(op.subtitulo) + '</div>' : '') + '</div>' +
          '<button class="nj-icon-btn js-fechar" type="button" aria-label="Fechar"><span class="material-icons">close</span></button></div>' +
        '<div class="nj-modal-body">' + (op.antes || '') + '<div class="nj-form-grid">' + op.campos.map(function (c) {
          return '<div class="nj-field nj-span-full" data-f="' + c.id + '"><label class="nj-label" for="' + c.id + '">' + c.rotulo +
            (c.opcional ? ' <span class="nj-label-opt">(opcional)</span>' : '') + '</label>' + c.html +
            '<span class="nj-field-error nj-hidden"></span>' + (c.ajuda ? '<span class="nj-field-help">' + c.ajuda + '</span>' : '') + '</div>';
        }).join('') + '</div><div class="nj-strip nj-strip--danger nj-hidden" id="fin-erro-geral" style="margin:12px 0 0"><span class="material-icons">error</span><div></div></div></div>' +
        (op.semRodape ? '' : '<div class="nj-modal-footer"><button class="nj-btn nj-btn--secondary js-fechar" type="button">' + (op.cancelar || 'Cancelar') + '</button><span class="nj-spacer"></span>' +
          '<button class="nj-btn ' + (op.perigo ? 'nj-btn--danger-filled' : 'nj-btn--primary') + '" type="submit">' + op.botao + '</button></div>') + '</form>';
      document.body.appendChild(fundo);
      var form = fundo.querySelector('form');
      form.addEventListener('input', function (e) { if (e.target.hasAttribute('data-moeda')) e.target.value = mascaraMoeda(e.target.value); });
      var primeiro = form.querySelector('input, select, textarea'); if (primeiro) setTimeout(function () { primeiro.focus(); }, 30);
      function fim(v) { fundo.remove(); resolve(v); }
      fundo.addEventListener('click', function (e) { if (e.target.closest('.js-fechar')) fim(null); if (op.aoClicar) op.aoClicar(e, fim); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = {};
        op.campos.forEach(function (c) { var el = form.querySelector('#' + c.id); if (el) v[c.id] = el.hasAttribute('data-moeda') ? lerMoeda(el.value) : el.value; });
        form.querySelectorAll('.nj-field').forEach(function (w) { w.classList.remove('has-error'); w.querySelector('.nj-field-error').classList.add('nj-hidden'); });
        var erros = op.validar ? op.validar(v) || {} : {};
        var chaves = Object.keys(erros);
        if (chaves.length) {
          chaves.forEach(function (k) { var w = form.querySelector('[data-f="' + k + '"]'); if (!w) return; w.classList.add('has-error'); var m = w.querySelector('.nj-field-error'); m.textContent = erros[k]; m.classList.remove('nj-hidden'); });
          var el = form.querySelector('#' + chaves[0]); if (el) el.focus();
          return;
        }
        var r = op.enviar ? op.enviar(v) : { ok: true };
        if (r && r.ok === false) { var g = form.querySelector('#fin-erro-geral'); g.querySelector('div').textContent = r.erro; g.classList.remove('nj-hidden'); return; }
        fim(r || v);
      });
    });
  }
  function opcoes(lista, sel) { return lista.map(function (o) { return '<option' + (o === sel ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join(''); }
  function titulo(c) { return 'Parcela ' + c.numero + '/' + c.totalParcelas + ' · ' + c.natureza; }

  /* ---------- Ações ---------- */
  function receber(c) {
    return formulario({ titulo: 'Receber parcela', subtitulo: titulo(c), botao: 'Confirmar recebimento',
      antes: '<div class="nj-money-summary" style="margin-top:0"><span>Valor <b>' + din(c.valor) + '</b></span><span>Já recebido <b>' + din(c.recebido) + '</b></span><span>Saldo <b>' + din(c.saldo) + '</b></span></div>',
      campos: [
        { id: 'fdata', rotulo: 'Data do recebimento', html: '<input class="nj-input" type="date" id="fdata" value="' + F.hoje() + '" max="' + F.hoje() + '">', ajuda: 'Data em que o dinheiro entrou. É ela que conta no "recebido do mês".' },
        { id: 'fvalor', rotulo: 'Valor recebido', html: inputMoeda('fvalor', c.saldo), ajuda: 'Menor que o saldo = recebimento parcial (a parcela continua em aberto).' },
        { id: 'fforma', rotulo: 'Forma de pagamento', html: '<select class="nj-select" id="fforma"><option value="">Selecione</option>' + opcoes(F.FORMAS) + '</select>' },
        { id: 'fobs', rotulo: 'Observação', opcional: true, html: '<input class="nj-input" id="fobs" maxlength="200">' }
      ],
      validar: function (v) {
        var e = {};
        if (!v.fdata) e.fdata = 'Informe a data do recebimento.'; else if (v.fdata > F.hoje()) e.fdata = 'A data não pode ser futura.';
        if (!(v.fvalor > 0)) e.fvalor = 'Informe um valor maior que zero.'; else if (centavos(v.fvalor) > centavos(c.saldo)) e.fvalor = 'O valor não pode passar do saldo de ' + din(c.saldo) + '.';
        if (!v.fforma) e.fforma = 'Escolha a forma de pagamento.';
        return e;
      },
      enviar: function (v) { return F.registrarBaixa(c.id, { data: v.fdata, valor: v.fvalor, forma: v.fforma, obs: v.fobs }); }
    }).then(function (r) {
      if (!r) return null;
      return (r.parcial ? 'Recebimento parcial' : 'Recebimento') + ' de ' + din(r.conta.recebido - c.recebido) + ' na ' + titulo(c).toLowerCase() + '.';
    });
  }
  function editar(c) {
    return formulario({ titulo: 'Alterar parcela', subtitulo: titulo(c), botao: 'Salvar alteração',
      antes: '<p style="margin:0 0 12px" class="nj-field-help">Só parcelas sem nenhum recebimento podem ser alteradas. A alteração fica no histórico com o motivo.</p>',
      campos: [
        { id: 'fvalor', rotulo: 'Valor', html: inputMoeda('fvalor', c.valor) },
        { id: 'fvenc', rotulo: 'Vencimento', html: '<input class="nj-input" type="date" id="fvenc" value="' + esc(c.vencimento) + '">' },
        { id: 'fmotivo', rotulo: 'Motivo', html: '<textarea class="nj-textarea" id="fmotivo" rows="2" maxlength="500" placeholder="Ex.: cliente pediu para mudar o dia do pagamento"></textarea>' }
      ],
      validar: function (v) {
        var e = {};
        if (!(v.fvalor > 0)) e.fvalor = 'Informe um valor maior que zero.';
        if (!v.fvenc) e.fvenc = 'Informe o vencimento.';
        if (!v.fmotivo.trim()) e.fmotivo = 'Informe o motivo da alteração.';
        return e;
      },
      enviar: function (v) { return F.editarConta(c.id, { valor: v.fvalor, vencimento: v.fvenc }, v.fmotivo.trim()); }
    }).then(function (r) { return r ? titulo(c) + ' alterada: ' + r.resumo + '.' : null; });
  }
  function cancelar(c) {
    return formulario({ titulo: 'Cancelar parcela', subtitulo: titulo(c), botao: 'Cancelar parcela', perigo: true, cancelar: 'Voltar',
      antes: '<p style="margin:0 0 12px">A parcela de <b>' + din(c.valor) + '</b> fica como <b>Cancelada</b> e continua no histórico.</p>',
      campos: [{ id: 'fmotivo', rotulo: 'Motivo', html: '<textarea class="nj-textarea" id="fmotivo" rows="3" maxlength="500"></textarea>', ajuda: 'De 5 a 500 caracteres.' }],
      validar: function (v) { var n = v.fmotivo.trim().length; return n < 5 || n > 500 ? { fmotivo: 'O motivo deve ter de 5 a 500 caracteres.' } : {}; },
      enviar: function (v) { return F.cancelarConta(c.id, v.fmotivo.trim()); }
    }).then(function (r) { return r ? titulo(c) + ' cancelada.' : null; });
  }
  function estornar(c, b) {
    return formulario({ titulo: 'Estornar recebimento', subtitulo: titulo(c), botao: 'Estornar', perigo: true, cancelar: 'Voltar',
      antes: '<p style="margin:0 0 12px">O recebimento de <b>' + din(b.valor) + '</b> em ' + NJ.fmt.data(b.data) + ' (' + esc(b.forma) + ') é anulado e a parcela volta a ficar em aberto. ' +
        'Use só para <b>corrigir um lançamento errado</b>; não é devolução de dinheiro. O registro continua no histórico.</p>',
      campos: [{ id: 'fmotivo', rotulo: 'Motivo do estorno', html: '<textarea class="nj-textarea" id="fmotivo" rows="2" maxlength="500" placeholder="Ex.: recebimento lançado na parcela errada"></textarea>' }],
      validar: function (v) { return v.fmotivo.trim() ? {} : { fmotivo: 'Informe o motivo do estorno.' }; },
      enviar: function (v) { return F.estornarBaixa(c.id, b.id, v.fmotivo.trim()); }
    }).then(function (r) { return r ? 'Estornado o recebimento de ' + din(b.valor) + ' da ' + titulo(c).toLowerCase() + '.' : null; });
  }
  var ICONES = { criacao: 'add_circle', baixa: 'payments', estorno: 'undo', alteracao: 'edit', cancelamento: 'block' };
  function historico(c, aoAlterar) {
    var baixas = c.baixas.slice().reverse();
    var eventos = F.historico(c.id);
    var htmlBaixas = baixas.length ? '<div class="nj-form-section" style="margin-bottom:8px">Recebimentos</div><ul class="nj-fin-baixas">' + baixas.map(function (b) {
      return '<li class="' + (b.estorno ? 'is-estornada' : '') + '"><div><b>' + din(b.valor) + '</b> em ' + NJ.fmt.data(b.data) + ' · ' + esc(b.forma) +
        '<div class="nj-cell-sub">Lançado por ' + esc(b.por) + ' em ' + NJ.fmt.dataHora(b.em) + (b.obs ? ' · ' + esc(b.obs) : '') +
        (b.estorno ? '<br>Estornado por ' + esc(b.estorno.por) + ' em ' + NJ.fmt.dataHora(b.estorno.em) + ' · ' + esc(b.estorno.motivo) : '') + '</div></div>' +
        (b.estorno ? '<span class="nj-chip">Estornado</span>' : '<button class="nj-btn nj-btn--text" type="button" data-estornar="' + esc(b.id) + '"><span class="material-icons">undo</span>Estornar</button>') + '</li>';
    }).join('') + '</ul>' : '';
    var htmlEventos = '<div class="nj-form-section" style="margin:16px 0 8px">Histórico da parcela</div><ul class="nj-timeline">' + eventos.map(function (ev) {
      return '<li><div class="nj-timeline-meta"><span class="material-icons" style="font-size:14px;vertical-align:-2px">' + (ICONES[ev.tipo] || 'info') + '</span> <b>' + esc(ev.por) + '</b> · ' + NJ.fmt.dataHora(ev.em) + '</div>' +
        '<div class="nj-timeline-text">' + esc(ev.texto) + (ev.motivo ? '<div class="nj-cell-sub">Motivo: ' + esc(ev.motivo) + '</div>' : '') + '</div></li>';
    }).join('') + '</ul>';
    return formulario({ titulo: 'Histórico da parcela', subtitulo: titulo(c) + ' · ' + din(c.valor) + ' · vence ' + NJ.fmt.data(c.vencimento), largo: true, semRodape: true,
      antes: htmlBaixas + htmlEventos, campos: [],
      aoClicar: function (e, fim) {
        var bt = e.target.closest('[data-estornar]'); if (!bt) return;
        var b = c.baixas.filter(function (x) { return x.id === bt.getAttribute('data-estornar'); })[0];
        fim(null);
        estornar(c, b).then(function (txt) { if (txt) { aoAlterar(txt); NJ.toast('Recebimento estornado. A parcela voltou a ficar em aberto.', 'success'); } });
      }
    });
  }

  /* Menu ⋮ de uma parcela. aoAlterar(texto) é chamado depois de cada ação concluída. */
  function menu(ancora, contaId, aoAlterar) {
    var c = F.obterConta(contaId); if (!c) return;
    function feito(msg) { return function (txt) { if (txt) { aoAlterar(txt); NJ.toast(msg, 'success'); } }; }
    var itens = [];
    if (c.podeReceber) itens.push({ icone: 'payments', texto: 'Receber', acao: function () { receber(c).then(feito('Recebimento registrado.')); } });
    if (c.podeEditar) itens.push({ icone: 'edit', texto: 'Alterar valor ou vencimento', acao: function () { editar(c).then(feito('Parcela alterada.')); } });
    itens.push({ icone: 'history', texto: 'Histórico e recebimentos', acao: function () { historico(c, aoAlterar); } });
    if (c.podeCancelar) itens.push('-', { icone: 'block', texto: 'Cancelar parcela', perigo: true, acao: function () { cancelar(c).then(feito('Parcela cancelada.')); } });
    if (c.motivoTrava && c.situacao !== 'Cancelada') itens.push('-', { html: '<div class="nj-menu-note"><span class="material-icons">lock</span>' + esc(c.motivoTrava) + '</div>' });
    NJ.abrirMenu(ancora, itens);
  }
  /* Liga os botões ⋮ de um painel (delegação de eventos) */
  function ligar(painel, aoAlterar) {
    painel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fin-conta]'); if (!b) return;
      menu(b, b.getAttribute('data-fin-conta'), aoAlterar);
    });
  }

  window.NJFinUI = {
    RECEBEDORES: RECEBEDORES, mascaraMoeda: mascaraMoeda, lerMoeda: lerMoeda, moedaCampo: moedaCampo, inputMoeda: inputMoeda,
    chipSituacao: chipSituacao, chipNatureza: chipNatureza, resumo: resumo, resumoHtml: resumoHtml, tabela: tabela,
    formulario: formulario, receber: receber, editar: editar, cancelar: cancelar, estornar: estornar, historico: historico, menu: menu, ligar: ligar
  };
})();
