/* =========================================================================
   NextJuri — telas comuns do financeiro
   Gavetas de detalhe (conta, título, recorrência), diálogos de todas as ações
   e a tabela de parcelas que o caso reaproveita. Visual 100% NextJuri
   (tokens.css + base.css); comportamento e regras vindos do laboratório
   FinancialModule. Toda regra está em FinanceiroAPI: aqui só há telas e mensagens.
   Depende de: shell.js (NJ), financeiro-api.js. Opcional: clientes.js (sugestão de devedor).
   No Blazor: componentes MudDrawer (gaveta), MudDialog (diálogos) e MudTable.
   ========================================================================= */
(function () {
  'use strict';
  var F = window.FinanceiroAPI, Q = F.consulta;
  var esc = NJ.esc, din = NJ.fmt.dinheiro;
  function dt(v) { return v ? NJ.fmt.data(String(v).slice(0, 10)) : '—'; }
  var RECEBEDORES = { escritorio: 'Escritório', cliente: 'Cliente' };
  var NATUREZA_CLASSE = { contratual: 'nj-nat--contratual', exito: 'nj-nat--exito', sucumbencia: 'nj-nat--sucumbencia', cliente: 'nj-nat--cliente' };
  var NOVA_MODALIDADE = '__nova__';
  var config = { aoAlterar: null };
  function configurar(op) { Object.keys(op || {}).forEach(function (k) { config[k] = op[k]; }); }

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
  function inputMoeda(id, valor, nome) {
    return '<div class="nj-input-wrap has-start"><span class="material-icons nj-rs">R$</span>' +
      '<input class="nj-input" id="' + id + '"' + (nome ? ' name="' + nome + '"' : '') + ' data-moeda inputmode="numeric" value="' + moedaCampo(valor) + '" placeholder="0,00" autocomplete="off"></div>';
  }

  /* ---------- Selos (cor só para o que pede atenção — identidade visual, seção 7) ---------- */
  var TOM = { Vencido: 'danger', Vencida: 'danger', Parcial: 'warning', Quitado: 'success', Quitada: 'success' };
  function chip(texto, dica) { return '<span class="nj-chip' + (TOM[texto] ? ' nj-chip--' + TOM[texto] : '') + '"' + (dica ? ' data-tip="' + esc(dica) + '"' : '') + '>' + esc(texto) + '</span>'; }
  function chipRecorrencia(r) {
    var sit = Q.situacaoRecorrencia(r);
    return '<span data-regra="FIN-26">' + chip(sit) + '</span>' + (r.encerramentoProgramado && sit === 'Ativa' ? ' <span class="nj-chip nj-chip--warning">Fim programado: ' + dt(r.encerramentoProgramado) + '</span>' : '');
  }
  function chipNatureza(texto, grupo) { return '<span class="nj-nat ' + (NATUREZA_CLASSE[grupo] || '') + '">' + esc(texto) + '</span>'; }
  /* Visão do caso (FinanceiroAPI.consultarPorOrigem) */
  function chipSituacao(c) {
    var dica = c.cancelado ? 'Cancelada em ' + NJ.fmt.dataHora(c.canceladaEm) + (c.canceladaPor ? ' por ' + c.canceladaPor : '') + '. Motivo: ' + (c.motivoCancelamento || '—')
      : (c.atrasada && c.situacao === 'Parcial' ? 'Saldo em atraso desde ' + dt(c.vencimento) : '');
    return chip(c.situacao, dica);
  }

  /* =====================================================================
     DIÁLOGO (MudDialog) — corpo livre; os campos com name="" são lidos no envio
     ===================================================================== */
  function lerCampos(raiz) {
    var v = {};
    Array.prototype.forEach.call(raiz.querySelectorAll('[name]'), function (el) {
      if (el.disabled) return;
      if (el.type === 'checkbox') v[el.name] = el.checked;
      else if (el.hasAttribute('data-moeda')) v[el.name] = lerMoeda(el.value);
      else v[el.name] = el.value;
    });
    return v;
  }
  function dialogo(op) {
    return new Promise(function (resolve) {
      var fundo = document.createElement('div');
      fundo.className = 'nj-modal-backdrop is-open';
      fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true');
      fundo.innerHTML = '<form class="nj-modal ' + (op.largo ? 'nj-modal--wide' : op.pequeno ? 'nj-modal--small' : '') + '" novalidate>' +
        '<div class="nj-modal-header"><div class="nj-modal-heading">' + (op.rotulo ? '<div class="nj-gaveta-rotulo">' + esc(op.rotulo) + '</div>' : '') +
          '<div class="nj-modal-title">' + esc(op.titulo) + '</div>' + (op.subtitulo ? '<div class="nj-modal-subtitle">' + esc(op.subtitulo) + '</div>' : '') + '</div>' +
          '<button class="nj-icon-btn js-fechar" type="button" aria-label="Fechar"><span class="material-icons">close</span></button></div>' +
        '<div class="nj-modal-body">' + op.corpo +
          '<div class="nj-strip nj-strip--danger nj-hidden js-erro" style="margin:16px 0 0"><span class="material-icons">error</span><div></div></div></div>' +
        (op.semRodape ? '' : '<div class="nj-modal-footer"><button class="nj-btn nj-btn--secondary js-fechar" type="button">' + esc(op.cancelar || 'Cancelar') + '</button><span class="nj-spacer"></span>' +
          '<button class="nj-btn ' + (op.perigo ? 'nj-btn--danger-filled' : 'nj-btn--primary') + '" type="submit">' + esc(op.botao || 'Salvar') + '</button></div>') + '</form>';
      document.body.appendChild(fundo);
      var form = fundo.querySelector('form');
      var ctx = { form: form, fechar: fim, erro: mostrarErro, ler: function () { return lerCampos(form); } };
      function fim(v) { fundo.remove(); document.removeEventListener('keydown', tecla, true); resolve(v === undefined ? null : v); }
      function tecla(e) {
        if (e.key !== 'Escape' || !fundo.parentNode || fundo !== ultimoDialogo()) return;
        var aberta = form.querySelector('[data-combo-lista]:not(.nj-hidden)');
        if (aberta) { e.stopPropagation(); aberta.classList.add('nj-hidden'); return; }   /* Esc fecha primeiro a lista do combo */
        e.stopPropagation(); fim(null);
      }
      document.addEventListener('keydown', tecla, true);
      function mostrarErro(texto) {
        var g = form.querySelector('.js-erro');
        if (!texto) { g.classList.add('nj-hidden'); return; }
        g.querySelector('div').textContent = texto; g.classList.remove('nj-hidden');
        g.scrollIntoView({ block: 'nearest' });
      }
      form.addEventListener('input', function (e) {
        if (e.target.hasAttribute('data-moeda')) e.target.value = mascaraMoeda(e.target.value);
        if (op.aoDigitar) op.aoDigitar(e, ctx);
      });
      form.addEventListener('change', function (e) {
        if (e.target.name === 'area') { var na = form.querySelector('[data-nova-area]'); if (na) { na.classList.toggle('nj-hidden', e.target.value !== NOVA_AREA); if (e.target.value === NOVA_AREA) { var ia = na.querySelector('input'); if (ia) setTimeout(function () { ia.focus(); }, 0); } } }
        if (e.target.name === 'natureza') { var nn = form.querySelector('[data-nova-natureza]'); if (nn) { nn.classList.toggle('nj-hidden', e.target.value !== NOVO_TIPO); if (e.target.value === NOVO_TIPO) { var it = nn.querySelector('input'); if (it) setTimeout(function () { it.focus(); }, 0); } } }
        if (e.target.name === 'modalidade') { var n = form.querySelector('[data-nova-modalidade]'); if (n) n.classList.toggle('nj-hidden', e.target.value !== NOVA_MODALIDADE); }
        if (op.aoMudar) op.aoMudar(e, ctx);
      });
      fundo.addEventListener('click', function (e) {
        if (e.target.closest('.js-fechar')) { fim(null); return; }
        var ab = e.target.closest('[data-fin-abrir]');
        if (ab) { var p = ab.getAttribute('data-fin-abrir').split(':'); fim(null); abrirGaveta(p[0], p[1]); return; }
        if (op.aoClicar) op.aoClicar(e, ctx);
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        mostrarErro('');
        var r = op.enviar ? op.enviar(lerCampos(form), ctx) : { ok: true };
        if (r && r.ok === false) { mostrarErro(r.erro); return; }
        if (r === false) return;
        fim(r || true);
      });
      ligarCombosPessoa(form);
      Array.prototype.forEach.call(form.querySelectorAll('.nj-input-wrap.has-doc'), ajustarDoc);
      if (op.aoMontar) op.aoMontar(ctx);
      var primeiro = form.querySelector('.nj-modal-body input:not([type=checkbox]):not([readonly]), .nj-modal-body select, .nj-modal-body textarea');
      if (primeiro) setTimeout(function () { primeiro.focus(); }, 30);
    });
  }
  /* GER-09 (10/12/2026): o financeiro mudou em outra aba — a gaveta aberta se atualiza e um formulário aberto ganha um aviso.
     As ações já releem os dados na hora (nada é gravado por cima); o aviso é para a pessoa conferir os números que está vendo. */
  NJ.eventos.on('financeiro.alterado', function () {
    if (gaveta.aberta) desenharGaveta();
    var d = ultimoDialogo(), corpo = d && d.querySelector('.nj-modal-body');
    if (corpo && !corpo.querySelector('.nj-fin-desatualizado'))
      corpo.insertAdjacentHTML('afterbegin', '<div class="nj-strip nj-strip--warning nj-fin-desatualizado" style="margin:0 0 16px" role="alert"><span class="material-icons">sync_problem</span>' +
        '<div><span class="nj-strip-title">O financeiro mudou em outra aba.</span> Os valores mostrados aqui podem estar desatualizados. Se preferir, cancele e abra de novo; ao confirmar, o sistema confere com os números atuais.</div></div>');
  });
  function ultimoDialogo() { var l = document.querySelectorAll('.nj-modal-backdrop.is-open'); return l[l.length - 1]; }

  /* ---------- Peças de formulário ---------- */
  function campo(rotulo, controle, op) {
    op = op || {};
    return '<div class="nj-field' + (op.largo ? ' nj-span-full' : '') + (op.classe ? ' ' + op.classe : '') + '"' + (op.attrs || '') + '>' +
      (rotulo ? '<label class="nj-label">' + rotulo + (op.obrigatorio ? ' <span class="nj-label-req" aria-hidden="true">*</span>' : '') + (op.opcional ? ' <span class="nj-label-opt">(opcional)</span>' : '') + '</label>' : '') + controle +
      (op.ajuda ? '<span class="nj-field-help">' + op.ajuda + '</span>' : '') + '</div>';
  }
  function texto(nome, valor, attrs) { return '<input class="nj-input" name="' + nome + '" value="' + esc(valor == null ? '' : valor) + '" autocomplete="off" ' + (attrs || '') + '>'; }
  function data(nome, valor, attrs) { return '<input class="nj-input" type="date" name="' + nome + '" value="' + esc(valor || '') + '" ' + (attrs || '') + '>'; }
  function moeda(nome, valor) { return inputMoeda('f-' + nome + '-' + Math.random().toString(36).slice(2, 6), valor, nome); }
  function selecao(nome, opcoes, atual, attrs) {
    return '<select class="nj-select" name="' + nome + '" ' + (attrs || '') + '>' + opcoes.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(atual == null ? '' : atual) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('') + '</select>';
  }
  function areaTexto(nome, valor, linhas, attrs) { return '<textarea class="nj-textarea" name="' + nome + '" rows="' + (linhas || 3) + '" maxlength="500" ' + (attrs || '') + '>' + esc(valor || '') + '</textarea>'; }
  function caixa(nome, rotulo, marcado, attrs) { return '<label class="nj-check"><input type="checkbox" name="' + nome + '"' + (marcado ? ' checked' : '') + ' ' + (attrs || '') + '><span>' + rotulo + '</span></label>'; }
  function faixa(tipo, html, icone) { return '<div class="nj-strip nj-strip--' + tipo + '"><span class="material-icons">' + (icone || { info: 'info', warning: 'warning', danger: 'error', success: 'check_circle' }[tipo]) + '</span><div>' + html + '</div></div>'; }
  function campoModalidade(fluxo, atual) {
    var lista = Q.modalidades(fluxo);
    if (atual && lista.indexOf(atual) < 0) lista = lista.concat([atual]);
    var ops = [['', 'Sem modalidade']].concat(lista.map(function (m) { return [m, m]; }), [[NOVA_MODALIDADE, 'Cadastrar nova modalidade…']]);
    return campo('Modalidade', selecao('modalidade', ops, atual || ''), { opcional: true, attrs: ' data-regra="FIN-16"' }) +
      campo('Nova modalidade', texto('modalidadeNova', '', 'maxlength="60"'), { classe: 'nj-hidden', attrs: ' data-nova-modalidade' });
  }
  /* Área jurídica (FIN-41): mesma lista do caso (NJ.areasJuridicas) + "Cadastrar nova área…" */
  var NOVA_AREA = '__nova_area__';
  function campoArea(atual) {
    var lista = NJ.areasJuridicas();
    if (atual && lista.indexOf(atual) < 0) lista = lista.concat([atual]);
    var ops = [['', 'Sem área']].concat(lista.map(function (a) { return [a, a]; }), [[NOVA_AREA, 'Cadastrar nova área…']]);
    return campo('Área jurídica', selecao('area', ops, atual || ''), { opcional: true, attrs: ' data-regra="FIN-41"' }) +
      campo('Nova área jurídica', texto('areaNova', '', 'maxlength="60" placeholder="Ex.: Ambiental"'), { classe: 'nj-hidden', attrs: ' data-nova-area' });
  }
  function areaLida(v) {
    if (v.area !== NOVA_AREA) return { ok: true, valor: v.area || '' };
    var n = String(v.areaNova || '').trim();
    return n ? { ok: true, valor: NJ.cadastrarArea(n) } : { ok: false, erro: 'Informe o nome da nova área jurídica.' };
  }
  function modalidadeLida(v) {
    if (v.modalidade !== NOVA_MODALIDADE) return { ok: true, valor: v.modalidade || '' };
    var n = String(v.modalidadeNova || '').trim();
    return n ? { ok: true, valor: n } : { ok: false, erro: 'Informe o nome da modalidade.' };
  }
  function campoFormas(nome) { return campo('Método de pagamento', selecao(nome || 'forma', [['', 'Não informado']].concat(F.FORMAS), ''), { opcional: true }); }

  /* Devedor / credor: sugere os clientes cadastrados (a receber) ou quem já apareceu (a pagar) */
  function clientes() {
    try { return window.NJClientes ? NJClientes.carregar() : (NJ.store.get('clientes', null) || (window.NJ_MOCK && NJ_MOCK.clientes) || []); } catch (e) { return []; }
  }
  function nomeCli(c) { return window.NJClientes && NJClientes.nomeProprio ? NJClientes.nomeProprio(c.nome) : c.nome; }
  function rotuloCli(c) { return window.NJClientes && NJClientes.nomeComDoc ? NJClientes.nomeComDoc(c) : nomeCli(c); }
  /* ---------- Combo de pessoa (Devedor / Credor) — mesmo padrão visual dos seletores do caso (09/12/2026) ----------
     Lista própria (não o datalist do navegador): clientes com CPF/CNPJ embaixo do nome (CLI-28) e quem já apareceu em
     outras contas. Ao escolher um cliente, o CPF/CNPJ aparece DENTRO do campo só para visualização; apagar mexe só no nome. */
  function docCli(c) { return window.NJClientes && NJClientes.docRotulo ? NJClientes.docRotulo(c) : ''; }
  function comboPessoa(nome, fluxo, valor, clienteId, op) {
    op = op || {};
    var cli = clienteId ? clientes().filter(function (c) { return c.id === clienteId; })[0] : null, doc = cli ? docCli(cli) : '';
    var dica = op.placeholder || (fluxo === 'pagar' ? 'Fornecedor ou credor' : 'Digite o nome, CPF/CNPJ ou telefone');
    return campo(op.rotulo, '<div class="nj-combo" data-combo-pessoa="' + fluxo + '" data-combo-nome="' + nome + '" data-combo-rotulo="' + esc(String(op.rotulo || '').toLowerCase()) + '">' +
      '<div class="nj-input-wrap has-start' + (doc ? ' has-doc' : '') + '"><span class="material-icons">' + (op.icone || 'person_search') + '</span>' +
        '<input class="nj-input" name="' + nome + '" data-combo-in autocomplete="off" maxlength="150" placeholder="' + dica + '" value="' + esc(cli ? nomeCli(cli) : (valor || '')) + '" role="combobox" aria-autocomplete="list">' +
        '<span class="nj-combo-doc' + (doc ? '' : ' nj-hidden') + '" data-combo-doc data-tip="CPF/CNPJ do cadastro do cliente. Só para conferir.">' + esc(doc) + '</span></div>' +
      '<input type="hidden" name="' + nome + 'Id" value="' + (cli ? cli.id : (op.id || '')) + '">' +
      '<div class="nj-combo-list nj-hidden" role="listbox" data-combo-lista></div></div>', op);
  }
  /* Caso e processo (09/12/2026): o caso filtra os processos; escolher um processo traz o caso (e o cliente) dele */
  var SEM_VINCULO = { cancelado: true, nao_fechado: true };
  function valorDe(form, nome) { var el = form && form.querySelector('[name="' + nome + '"]'); return el ? el.value : ''; }
  function casoRotulo(k) { return 'Caso ' + k.numero + ' · ' + (window.NJContratos ? NJContratos.nomeCliente(k) : ''); }
  function processoRotulo(p) { var n = window.NJProcessos ? NJProcessos.rotuloNumero(p) : ''; return (n ? n + ' · ' : '') + p.titulo; }
  function opcoesVinculo(fonte, q, form) {
    var K = window.NJContratos, P = window.NJProcessos, n = String(q || '').trim().toLocaleLowerCase('pt-BR'), dig = String(q || '').replace(/\D/g, '');
    if (!K) return [];
    var cliId = Number(valorDe(form, 'clienteId')) || null, casoId = Number(valorDe(form, 'casoId')) || null;
    function bate(txt) { return !n || String(txt).toLocaleLowerCase('pt-BR').indexOf(n) >= 0 || (dig.length >= 3 && String(txt).replace(/\D/g, '').indexOf(dig) >= 0); }
    function docDoCaso(k) { var c = k.clienteId ? clientes().filter(function (x) { return x.id === k.clienteId; })[0] : null; return c ? docCli(c) : ''; }
    var casos = K.carregar().filter(function (k) { return !SEM_VINCULO[k.situacao] && (!cliId || k.clienteId === cliId); });
    if (fonte === 'casos') return casos.filter(function (k) { return bate(casoRotulo(k) + ' ' + k.titulo + ' ' + docDoCaso(k)); }).sort(function (a, b) { return String(b.numero).localeCompare(String(a.numero)); })
      .slice(0, 40).map(function (k) { return { id: k.id, nome: casoRotulo(k), doc: '', sub: [docDoCaso(k), k.titulo, (K.SITUACOES[k.situacao] || {}).rotulo].filter(Boolean).join(' · ') }; });
    if (!P) return [];
    var ids = {}; casos.forEach(function (k) { ids[k.id] = k; });
    return P.carregar().filter(function (p) { return ids[p.casoId] && (!casoId || p.casoId === casoId); })
      .filter(function (p) { var k = ids[p.casoId]; return bate(processoRotulo(p) + ' ' + casoRotulo(k) + ' ' + docDoCaso(k)); })
      .slice(0, 60).map(function (p) { var k = ids[p.casoId]; return { id: p.id, nome: processoRotulo(p), doc: '', sub: [casoRotulo(k), docDoCaso(k), (P.SITUACOES[p.situacao] || {}).rotulo].filter(Boolean).join(' · ') }; });
  }
  function opcoesPessoa(fluxo, q, form) {
    if (fluxo === 'casos' || fluxo === 'processos') return opcoesVinculo(fluxo, q, form);
    var C = window.NJClientes, termo = String(q || '').trim(), n = termo.toLocaleLowerCase('pt-BR'), out = [], vistos = {};
    if (fluxo === 'receber' || fluxo === 'clientes') {
      var lista = clientes().filter(function (c) { return c.status !== 'inativo' && (C && C.combina ? C.combina(c, termo) : nomeCli(c).toLocaleLowerCase('pt-BR').indexOf(n) >= 0); });
      (C && C.ordenar ? C.ordenar(lista) : lista).forEach(function (c) {
        var fone = C && C.telefonePrincipal ? C.telefonePrincipal(c) : '';
        out.push({ id: c.id, nome: nomeCli(c), doc: docCli(c), sub: docCli(c) + (fone ? ' · ' + fone : '') });
      });
      clientes().forEach(function (c) { vistos[nomeCli(c).toLocaleLowerCase('pt-BR')] = true; });
    }
    if (fluxo === 'clientes') return out.slice(0, 40);
    var outros = {};
    Q.contas(fluxo).forEach(function (c) {
      var k = String(c.pessoa || '').toLocaleLowerCase('pt-BR');
      if (c.pessoa && !vistos[k] && !outros[k] && (!n || k.indexOf(n) >= 0)) outros[k] = c.pessoa;
    });
    Object.keys(outros).sort().forEach(function (k) { out.push({ id: '', nome: outros[k], doc: '', sub: fluxo === 'receber' ? 'Não é cliente · já usado em outras contas' : 'Já usado em outras contas' }); });
    return out.slice(0, 40);
  }
  function desenharComboPessoa(combo, abrir) {
    var input = combo.querySelector('[data-combo-in]'), caixa = combo.querySelector('[data-combo-lista]');
    var fonte = combo.getAttribute('data-combo-pessoa'), livre = fonte === 'receber' || fonte === 'pagar';
    var q = input.value.trim(), ops = opcoesPessoa(fonte, q, combo.closest('form')), rot = combo.getAttribute('data-combo-rotulo') || 'devedor';
    var igual = ops.some(function (o) { return o.nome.toLocaleLowerCase('pt-BR') === q.toLocaleLowerCase('pt-BR'); });
    var vazio = { clientes: 'Nenhum cliente ativo encontrado.', casos: 'Nenhum caso encontrado' + (valorDe(combo.closest('form'), 'clienteId') ? ' para este cliente.' : '.'), processos: 'Nenhum processo encontrado' + (valorDe(combo.closest('form'), 'casoId') ? ' neste caso.' : '.') }[fonte];
    var usar = livre && q.length >= 2 && !igual
      ? '<button type="button" class="nj-combo-item nj-combo-novo' + (ops.length ? '' : ' is-active') + '" data-combo-opcao data-id="" data-nome="' + esc(q) + '" data-doc="" role="option"><span class="material-icons">edit</span>' +
        '<span><span>Usar "<b>' + esc(q) + '</b>" como ' + esc(rot) + '</span><small>Não precisa ser cliente cadastrado (ex.: parte contrária, fornecedor).</small></span></button>' : '';
    caixa.innerHTML = ops.map(function (o, i) {
      return '<button type="button" class="nj-combo-item' + (i === 0 ? ' is-active' : '') + '" data-combo-opcao data-id="' + (o.id || '') + '" data-nome="' + esc(o.nome) + '" data-doc="' + esc(o.doc) + '" role="option">' + esc(o.nome) +
        (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</button>';
    }).join('') + usar + (!ops.length && !usar ? '<div class="nj-combo-empty">' + (vazio || 'Digite o nome para buscar.') + '</div>' : '');
    if (abrir !== false) caixa.classList.remove('nj-hidden');
  }
  /* Espaço do nome = campo menos a etiqueta do CPF/CNPJ (a etiqueta muda de largura entre CPF e CNPJ) */
  function ajustarDoc(wrap) {
    var t = wrap.querySelector('.nj-combo-doc'), i = wrap.querySelector('.nj-input');
    i.style.paddingRight = wrap.classList.contains('has-doc') && t && t.offsetWidth ? (t.offsetWidth + 16) + 'px' : '';
  }
  function escolherPessoa(combo, item) {
    var input = combo.querySelector('[data-combo-in]'), tag = combo.querySelector('[data-combo-doc]'), doc = item.getAttribute('data-doc') || '';
    input.value = item.getAttribute('data-nome');
    combo.querySelector('input[type=hidden]').value = item.getAttribute('data-id') || '';
    tag.textContent = doc; tag.classList.toggle('nj-hidden', !doc); combo.querySelector('.nj-input-wrap').classList.toggle('has-doc', !!doc); ajustarDoc(combo.querySelector('.nj-input-wrap'));
    combo.querySelector('[data-combo-lista]').classList.add('nj-hidden');
    combo.dispatchEvent(new CustomEvent('nj-combo-escolha', { bubbles: true, detail: { fonte: combo.getAttribute('data-combo-pessoa'), nome: combo.getAttribute('data-combo-nome'), id: Number(item.getAttribute('data-id')) || null } }));
  }
  /* Preenche um combo pelo código (ex.: escolher o processo traz o caso e o cliente) */
  function definirCombo(form, nome, id, texto, doc) {
    var combo = form.querySelector('[data-combo-nome="' + nome + '"]'); if (!combo) return;
    combo.querySelector('[data-combo-in]').value = texto || '';
    combo.querySelector('input[type=hidden]').value = id || '';
    var tag = combo.querySelector('[data-combo-doc]'), w = combo.querySelector('.nj-input-wrap');
    tag.textContent = doc || ''; tag.classList.toggle('nj-hidden', !doc); w.classList.toggle('has-doc', !!doc); ajustarDoc(w);
  }
  function soltarPessoa(combo) {   /* digitou no campo: deixa de ser o cliente escolhido; o CPF some junto */
    var tinha = combo.querySelector('input[type=hidden]').value;
    combo.querySelector('input[type=hidden]').value = '';
    if (tinha) combo.dispatchEvent(new CustomEvent('nj-combo-solta', { bubbles: true, detail: { fonte: combo.getAttribute('data-combo-pessoa'), nome: combo.getAttribute('data-combo-nome') } }));
    combo.querySelector('[data-combo-doc]').classList.add('nj-hidden'); combo.querySelector('.nj-input-wrap').classList.remove('has-doc'); ajustarDoc(combo.querySelector('.nj-input-wrap'));
  }
  function fecharCombosPessoa(raiz, exceto) {
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-combo-lista]'), function (l) { if (!exceto || !exceto.contains(l)) l.classList.add('nj-hidden'); });
  }
  function ligarCombosPessoa(form) {
    form.addEventListener('input', function (e) { var cb = e.target.closest('[data-combo-pessoa]'); if (cb && e.target.hasAttribute('data-combo-in')) { soltarPessoa(cb); desenharComboPessoa(cb); } });
    form.addEventListener('focusin', function (e) { var cb = e.target.closest('[data-combo-pessoa]'); fecharCombosPessoa(form, cb); });
    form.addEventListener('mousedown', function (e) { var it = e.target.closest('[data-combo-opcao]'); if (it) { e.preventDefault(); escolherPessoa(it.closest('[data-combo-pessoa]'), it); } });
    form.addEventListener('click', function (e) {
      var cb = e.target.closest('[data-combo-pessoa]');
      if (!cb) { fecharCombosPessoa(form); return; }
      if (e.target.hasAttribute('data-combo-in') && cb.querySelector('[data-combo-lista]').classList.contains('nj-hidden')) desenharComboPessoa(cb);
    });
    form.addEventListener('keydown', function (e) {
      if (!e.target.hasAttribute || !e.target.hasAttribute('data-combo-in')) return;
      var cb = e.target.closest('[data-combo-pessoa]'), caixa = cb.querySelector('[data-combo-lista]');
      if (e.key === 'Tab') { caixa.classList.add('nj-hidden'); return; }
      if (caixa.classList.contains('nj-hidden')) { if (e.key === 'ArrowDown') { e.preventDefault(); desenharComboPessoa(cb); } return; }
      var itens = Array.prototype.slice.call(caixa.querySelectorAll('[data-combo-opcao]'));
      var i = itens.findIndex(function (x) { return x.classList.contains('is-active'); });
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!itens.length) return;
        if (i >= 0) itens[i].classList.remove('is-active');
        i = e.key === 'ArrowDown' ? Math.min(itens.length - 1, i + 1) : Math.max(0, i - 1);
        itens[i].classList.add('is-active'); itens[i].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') { e.preventDefault(); if (i >= 0) escolherPessoa(cb, itens[i]); else caixa.classList.add('nj-hidden'); }
    });
  }
  /* Lê o combo: cliente escolhido vem pelo id; nome digitado procura cliente com o mesmo nome (homônimo pede escolher pelo CPF) */
  function pessoaDoCombo(fluxo, v, nome) {
    var id = Number(v[nome + 'Id']) || null;
    if (id && fluxo === 'receber') { var c = clientes().filter(function (x) { return x.id === id; })[0]; if (c) return { ok: true, pessoa: nomeCli(c), clienteId: c.id }; }
    return pessoaLida(fluxo, v[nome]);
  }
  /* Lê o campo Devedor/Credor: "Nome · CPF ..." escolhido na lista liga ao cliente pelo documento; nome com homônimo pede a escolha pelo CPF */
  function pessoaLida(fluxo, texto) {
    var t = String(texto || '').trim();
    if (fluxo !== 'receber') return { ok: true, pessoa: t, clienteId: null };
    var m = t.match(/^(.*?)\s+·\s+(CPF|CNPJ)\s+(.+)$/);
    if (m) {
      var dig = String(m[3]).replace(/\D/g, '');
      var porDoc = clientes().filter(function (x) { return dig && String(x.documento || '').replace(/\D/g, '') === dig; })[0];
      if (porDoc) return { ok: true, pessoa: nomeCli(porDoc), clienteId: porDoc.id };
      var nomeSo = m[1].trim().toLocaleLowerCase('pt-BR');
      var semDoc = clientes().filter(function (x) { return !x.documento && nomeCli(x).toLocaleLowerCase('pt-BR') === nomeSo; });
      if (semDoc.length === 1) return { ok: true, pessoa: nomeCli(semDoc[0]), clienteId: semDoc[0].id };
      t = m[1].trim();
    }
    var n = t.toLocaleLowerCase('pt-BR');
    var iguais = clientes().filter(function (x) { return x.status !== 'inativo' && (nomeCli(x).toLocaleLowerCase('pt-BR') === n || String(x.nome).toLocaleLowerCase('pt-BR') === n); });
    if (iguais.length > 1) return { ok: false, erro: 'Há ' + iguais.length + ' clientes com o nome "' + t + '". Escolha na lista pelo CPF/CNPJ.' };
    return { ok: true, pessoa: iguais.length ? nomeCli(iguais[0]) : t, clienteId: iguais.length ? iguais[0].id : null };
  }

  /* ---------- Depois de cada ação concluída ---------- */
  function concluido(msg, textoHistorico) {
    if (msg) NJ.toast(msg, 'success');
    if (gaveta.aberta) desenharGaveta();
    var txt = textoHistorico || msg || '';
    if (config.aoAlterar) config.aoAlterar(txt ? txt.charAt(0).toUpperCase() + txt.slice(1) : '');
  }
  function lexDaConta(c) { return Q.lex(c && c.fluxo); }
  function lexDoTitulo(t) { return lexDaConta(t && Q.conta(t.contaId)); }
  function nomeTitulo(t) {
    var c = Q.conta(t.contaId), n = Q.titulosDa(c).length;
    return n > 1 ? 'Parcela ' + t.numero + '/' + n + ' · ' + c.descricao : c.descricao;
  }

  /* =====================================================================
     AÇÕES — CONTA, TÍTULO, RECEBIMENTO (FIN-15 a FIN-21)
     ===================================================================== */
  function linhasParcelas(linhas) {
    if (!linhas.length) return '<p class="nj-field-help">Informe o valor, a quantidade e o primeiro vencimento para gerar as parcelas.</p>';
    return '<div class="nj-fin-parcelas">' + linhas.map(function (l, i) {
      return '<div class="nj-fin-parcela"><span class="nj-fin-parcela-n">' + (i + 1) + '</span>' +
        campo(i ? '' : 'Valor da parcela', inputMoeda('p-valor-' + i, l.valor, 'pvalor' + i)) +
        campo(i ? '' : 'Vencimento', data('pvenc' + i, l.vencimento)) + '</div>';
    }).join('') + '</div>';
  }
  /* PRÉVIA 09/12/2026: lançar direto no caso — cliente e caso fixos, com o tipo de lançamento (natureza) */
  var NATUREZAS_CASO = ['Honorário contratual', 'Honorário de êxito', 'Honorário sucumbencial', 'Valor destinado ao cliente', 'Reembolso de despesas', 'Outros'];
  /* 09/12/2026: o escritório cadastra os próprios tipos de lançamento ("Cadastrar novo tipo…"), como na área jurídica.
     Ficam salvos e aparecem nas próximas contas; contam no grupo "Outros" para relatórios. */
  var NOVO_TIPO = '__novo_tipo__';
  function chaveTipo(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function tiposLancamento() {
    var extras = []; try { extras = NJ.store.get('financeiro.tiposLancamento', []) || []; } catch (e) { extras = []; }
    return NATUREZAS_CASO.slice(0, -1).concat(extras, ['Outros']);
  }
  function cadastrarTipo(nome) {
    nome = String(nome || '').trim().replace(/\s+/g, ' ');
    if (!nome) return '';
    var igual = tiposLancamento().filter(function (t) { return chaveTipo(t) === chaveTipo(nome); })[0];
    if (igual) return igual;
    var extras = NJ.store.get('financeiro.tiposLancamento', []) || [];
    extras.push(nome); NJ.store.set('financeiro.tiposLancamento', extras);
    return nome;
  }
  function tipoLido(v) {
    if (v.natureza !== NOVO_TIPO) return { ok: true, valor: v.natureza };
    var n = String(v.naturezaNova || '').trim();
    return n ? { ok: true, valor: cadastrarTipo(n) } : { ok: false, erro: 'Informe o nome do novo tipo de lançamento.' };
  }
  function camposTipo(natureza, comRecebedor) {
    return campo('Tipo de lançamento', selecao('natureza', tiposLancamento().map(function (n) { return [n, n]; }).concat([[NOVO_TIPO, 'Cadastrar novo tipo…']]), natureza || 'Honorário contratual')) +
      campo('Novo tipo de lançamento', texto('naturezaNova', '', 'maxlength="60" placeholder="Ex.: Consultoria avulsa"'), { classe: 'nj-hidden', attrs: ' data-nova-natureza', ajuda: 'Fica salvo e aparece nas próximas contas.' }) +
      (comRecebedor ? campo('Recebedor material', selecao('recebedor', [['escritorio', 'Pelo escritório (depois repassa)'], ['cliente', 'Direto ao cliente']], 'escritorio'),
        { classe: 'nj-hidden', attrs: ' data-recebedor-caso', ajuda: 'Valor do cliente não é receita do escritório; entrada e repasse em Valores de clientes.' }) : '');
  }
  function camposDoCaso(caso, comRecebedor) {
    return campo('Cliente', '<div class="nj-input" style="display:flex;align-items:center;background:var(--nj-subtle)">' + esc(caso.pessoa) + (caso.documento ? '<span class="nj-muted" style="margin-left:6px">· ' + esc(caso.documento) + '</span>' : '') + '</div><input type="hidden" name="pessoa" value="' + esc(caso.pessoa) + '">',
        { ajuda: 'Caso ' + esc(caso.numero) + '. A conta fica ligada a este caso.' }) +
      campoPagador(caso) +
      (comRecebedor && caso.processo ? '<input type="hidden" name="casoId" value="' + esc(caso.origem.id) + '">' +      /* aberto pelo processo: processo fixo */
        campo('Processo', '<div class="nj-input" style="display:flex;align-items:center;background:var(--nj-subtle)">' + esc(caso.processo.rotulo) + '</div>' +
          '<input type="hidden" name="processo" value="' + esc(caso.processo.rotulo) + '"><input type="hidden" name="processoId" value="' + esc(caso.processo.id) + '">',
          { ajuda: 'A conta fica ligada a este processo e aparece também no caso.' }) + '<div class="nj-field" aria-hidden="true"></div>'
      : comRecebedor && window.NJProcessos && caso.origem ? '<input type="hidden" name="casoId" value="' + esc(caso.origem.id) + '">' +
        comboPessoa('processo', 'processos', '', null, { rotulo: 'Processo', opcional: true, icone: 'gavel', placeholder: 'Número ou título do processo',
          ajuda: 'Só os processos deste caso.' }) + '<div class="nj-field" aria-hidden="true"></div>' : '') +
      camposTipo(caso.natureza, comRecebedor);
  }
  /* Conta a receber lançada direto no financeiro (09/12/2026): mesmos campos do caso, mas tudo escolhível.
     Cliente (quem é o cliente do escritório) ao lado do Devedor (quem paga); Caso filtra os Processos; Processo traz o Caso. */
  function camposVinculo() {
    var tem = !!window.NJContratos;
    return comboPessoa('cliente', 'clientes', '', null, { rotulo: 'Cliente', opcional: true, ajuda: 'Cliente do escritório nesta conta. Obrigatório em "Valor destinado ao cliente".' }) +
      comboPessoa('pessoa', 'receber', '', null, { rotulo: 'Devedor', obrigatorio: true, ajuda: 'Quem vai pagar. Pode ser o cliente ou outra pessoa, como a parte contrária.' }) +
      (tem ? comboPessoa('caso', 'casos', '', null, { rotulo: 'Caso', opcional: true, icone: 'cases', placeholder: 'Número do caso, cliente ou título', ajuda: 'Ao escolher o caso, o cliente vem junto e os processos se limitam a ele.' }) +
        comboPessoa('processo', 'processos', '', null, { rotulo: 'Processo', opcional: true, icone: 'gavel', placeholder: 'Número ou título do processo', ajuda: 'Ao escolher o processo, o caso e o cliente vêm junto.' }) : '') +
      camposTipo('Honorário contratual', true);
  }
  /* Amarra cliente → caso → processo dentro do formulário */
  function ligarVinculos(form) {
    var K = window.NJContratos, P = window.NJProcessos;
    function cli(id) { return clientes().filter(function (c) { return c.id === id; })[0] || null; }
    function poeCliente(id) {
      var c = cli(id); if (!c) return;
      definirCombo(form, 'cliente', c.id, nomeCli(c), docCli(c));
      if (!valorDe(form, 'pessoa').trim()) definirCombo(form, 'pessoa', c.id, nomeCli(c), docCli(c));
    }
    function poeCaso(k) {
      definirCombo(form, 'caso', k.id, casoRotulo(k), '');
      if (k.clienteId) poeCliente(k.clienteId);
      var ar = form.querySelector('[name=area]'); if (ar && !ar.value && k.area && Array.prototype.some.call(ar.options, function (o) { return o.value === k.area; })) ar.value = k.area;
      var pid = Number(valorDe(form, 'processoId')); if (pid && P && (P.obter(pid) || {}).casoId !== k.id) definirCombo(form, 'processo', '', '', '');
    }
    form.addEventListener('nj-combo-escolha', function (e) {
      var d = e.detail;
      if (d.nome === 'cliente' && d.id) {
        if (!valorDe(form, 'pessoa').trim()) { var c = cli(d.id); if (c) definirCombo(form, 'pessoa', c.id, nomeCli(c), docCli(c)); }
        var kid = Number(valorDe(form, 'casoId')); if (kid && K && (K.obter(kid) || {}).clienteId !== d.id) { definirCombo(form, 'caso', '', '', ''); definirCombo(form, 'processo', '', '', ''); }
      }
      if (d.nome === 'caso' && d.id && K) { var k = K.obter(d.id); if (k) poeCaso(k); }
      if (d.nome === 'processo' && d.id && P && K && form.querySelector('[data-combo-nome=caso]')) { var p = P.obter(d.id), k2 = p && K.obter(p.casoId); if (k2) poeCaso(k2); }
    });
    form.addEventListener('nj-combo-solta', function (e) {
      if (e.detail.nome === 'cliente') { definirCombo(form, 'caso', '', '', ''); definirCombo(form, 'processo', '', '', ''); }
      if (e.detail.nome === 'caso') definirCombo(form, 'processo', '', '', '');
    });
  }
  /* Lê caso/processo escolhidos: texto digitado sem escolher na lista não vale */
  function vinculoLido(v) {
    if (String(v.caso || '').trim() && !Number(v.casoId)) return { ok: false, erro: 'Escolha o caso na lista ou deixe o campo em branco.' };
    if (String(v.processo || '').trim() && !Number(v.processoId)) return { ok: false, erro: 'Escolha o processo na lista ou deixe o campo em branco.' };
    var K = window.NJContratos, P = window.NJProcessos, k = Number(v.casoId) && K ? K.obter(Number(v.casoId)) : null, p = Number(v.processoId) && P ? P.obter(Number(v.processoId)) : null;
    return { ok: true, caso: k, processo: p };
  }
  function comProcesso(origem, p) {
    if (!origem || !p) return origem;
    var o = JSON.parse(JSON.stringify(origem)); o.processoId = p.id; o.processo = processoRotulo(p); return o;
  }
  /* 09/12/2026: "Devedor" (antes "Quem vai pagar") ao lado do cliente do caso — padrão é o próprio cliente; pode ser outra pessoa
     (parte contrária na sucumbência, empresa que paga pelo cliente, outro cliente...). Clientes aparecem com CPF/CNPJ (CLI-28). */
  function campoPagador(caso) {
    return comboPessoa('pagador', 'receber', caso.pessoa, caso.clienteId, { rotulo: 'Devedor', obrigatorio: true,
      ajuda: 'Vem com o cliente do caso. Troque se outra pessoa for pagar, como a parte contrária.' });
  }
  function pagadorLido(v) {
    if (!String(v.pagador || '').trim()) return { ok: false, erro: 'Informe o devedor.' };
    return pessoaDoCombo('receber', v, 'pagador');
  }
  function novaConta(fluxo, caso) {
    var L = Q.lex(fluxo), linhas = Q.gerarParcelas(0, 1, F.hoje()), descMexida = false;
    function total() { return linhas.reduce(function (a, l) { return a + centavos(l.valor); }, 0) / 100; }
    function regerar(ctx) {
      var v = ctx.ler();
      linhas = Q.gerarParcelas(v.total || 0, Number(v.qtd), v.primeiro);
      ctx.form.querySelector('#fin-parcelas').innerHTML = linhasParcelas(linhas);
      ctx.form.querySelector('#fin-total').textContent = din(total());
    }
    return dialogo({ rotulo: caso ? 'Caso ' + caso.numero : 'Nova conta', titulo: 'Nova conta ' + (fluxo === 'pagar' ? 'a pagar' : 'a receber'), largo: true, botao: 'Criar conta',
      subtitulo: caso ? 'Lançamento deste caso: aparece aqui e em Contas a receber.' : 'Informe os dados da ' + L.obrigacao + ' e componha os títulos.',
      corpo: '<div class="nj-form-grid" data-regra="FIN-15">' + (caso
            ? camposDoCaso(caso, true) + campoArea(caso.area || '') + campo('Descrição da ' + L.obrigacao, texto('descricao', caso.natureza || 'Honorário contratual', 'maxlength="150"'))
            : fluxo === 'pagar'
            ? campo('Descrição da ' + L.obrigacao, texto('descricao', '', 'maxlength="150"'), { obrigatorio: true }) + comboPessoa('pessoa', fluxo, '', null, fluxo === 'receber' ? { rotulo: L.pessoa, ajuda: 'Escolha um cliente da lista ou use o nome de outro pagador.' } : { rotulo: L.pessoa, opcional: true })
            : camposVinculo() + campo('Descrição da ' + L.obrigacao, texto('descricao', 'Honorário contratual', 'maxlength="150"'))) +
          (caso ? '' : campoModalidade(fluxo, '') + campoArea('')) + '</div>' +   /* no caso, a área vem antes da descrição (09/12/2026) */
        '<div class="nj-form-section" style="margin-top:20px">Parcelamento</div>' +
        '<div class="nj-form-grid nj-form-grid--3">' + campo('Valor a parcelar', inputMoeda('f-total', null, 'total')) +
          campo('Quantidade de parcelas', '<input class="nj-input" type="number" name="qtd" min="1" max="120" value="1">') +
          campo('Primeiro vencimento', data('primeiro', F.hoje())) + '</div>' +
        '<p class="nj-field-help" style="margin:8px 0 0">As parcelas são recalculadas ao alterar estes campos; os centavos que sobram vão na primeira. Depois, ajuste cada uma se precisar.</p>' +
        '<div class="nj-fin-total-linha"><span class="nj-form-section" style="border:0;margin:0;padding:0">Títulos da conta</span><span>Total da conta · <b id="fin-total">' + din(0) + '</b></span></div>' +
        '<div id="fin-parcelas">' + linhasParcelas([]) + '</div>',
      aoMontar: function (ctx) { ligarVinculos(ctx.form); },
      aoDigitar: function (e, ctx) {
        if (e.target.name === 'descricao') descMexida = true;
        if (e.target.name === 'naturezaNova' && !descMexida) { var dd = ctx.form.querySelector('[name=descricao]'); if (dd) dd.value = e.target.value; }
        if (['total', 'qtd', 'primeiro'].indexOf(e.target.name) >= 0) regerar(ctx);
        else if (/^pvalor\d+$/.test(e.target.name)) { linhas[Number(e.target.name.slice(6))].valor = lerMoeda(e.target.value) || 0; ctx.form.querySelector('#fin-total').textContent = din(total()); }
      },
      aoMudar: function (e, ctx) {
        if (e.target.name === 'natureza') {
          var rc = ctx.form.querySelector('[data-recebedor-caso]'); if (rc) rc.classList.toggle('nj-hidden', e.target.value !== 'Valor destinado ao cliente');
          var d = ctx.form.querySelector('[name=descricao]'); if (d && !descMexida) d.value = e.target.value === 'Outros' || e.target.value === NOVO_TIPO ? '' : e.target.value;
        }
        if (e.target.name === 'primeiro') regerar(ctx);
        if (/^pvenc\d+$/.test(e.target.name)) linhas[Number(e.target.name.slice(5))].vencimento = e.target.value;
      },
      enviar: function (v) {
        var m = caso ? { ok: true, valor: '' } : modalidadeLida(v); if (!m.ok) return m;
        var ar = areaLida(v); if (!ar.ok) return ar;
        if (!linhas.length) return { ok: false, erro: 'Confira o valor a parcelar, a quantidade e o primeiro vencimento.' };
        var parcelas = linhas.map(function (l, i) { return { valor: v['pvalor' + i], vencimento: v['pvenc' + i] }; });
        var receber = fluxo === 'receber';
        var tp = receber ? tipoLido(v) : { ok: true, valor: '' }; if (!tp.ok) return tp;
        var vi = receber ? vinculoLido(v) : { ok: true }; if (!vi.ok) return vi;
        var pg = caso ? pagadorLido(v) : { ok: true }; if (!pg.ok) return pg;
        if (caso) return F.criarConta({ fluxo: 'receber', pessoa: pg.pessoa, pessoaClienteId: pg.clienteId || null, clienteId: caso.clienteId, descricao: v.descricao || tp.valor, natureza: tp.valor, recebedor: v.recebedor,
          origem: comProcesso(caso.origem, vi.processo), area: ar.valor, parcelas: parcelas });
        if (receber && !String(v.pessoa || '').trim()) return { ok: false, erro: 'Informe o devedor.' };
        var pe = pessoaDoCombo(fluxo, v, 'pessoa'); if (!pe.ok) return pe;
        if (!receber) return F.criarConta({ fluxo: fluxo, pessoa: pe.pessoa, clienteId: pe.clienteId, descricao: v.descricao, modalidade: m.valor, area: ar.valor, parcelas: parcelas });
        if (String(v.cliente || '').trim() && !Number(v.clienteId)) return { ok: false, erro: 'Escolha o cliente na lista ou deixe o campo em branco.' };
        var clienteId = Number(v.clienteId) || pe.clienteId || null;
        if (tp.valor === 'Valor destinado ao cliente' && !Number(v.clienteId)) return { ok: false, erro: 'Escolha o cliente que vai receber o valor.' };
        var origem = vi.caso && window.NJContratos ? comProcesso(NJContratos.origem(vi.caso), vi.processo) : null;
        return F.criarConta({ fluxo: 'receber', pessoa: pe.pessoa, pessoaClienteId: pe.clienteId || null, clienteId: clienteId, descricao: v.descricao || tp.valor, natureza: tp.valor, recebedor: v.recebedor,
          modalidade: m.valor, origem: origem, area: ar.valor, parcelas: parcelas });
      }
    }).then(function (r) { if (!r) return; concluido('Conta criada' + (caso ? ' no caso ' + caso.numero + ': ' + r.conta.descricao.split(' · ')[0] : '') + '.'); if (!caso) abrirGaveta('conta', r.conta.id); return r; });
  }
  function adicionarTitulo(c) {
    return dialogo({ rotulo: 'Conta', titulo: 'Adicionar título', subtitulo: c.descricao, pequeno: true, botao: 'Adicionar título',
      corpo: '<div class="nj-form-grid" data-regra="FIN-17">' + campo('Valor', moeda('valor', null)) + campo('Vencimento', data('vencimento', F.hoje())) + '</div>' +
        '<p class="nj-field-help" style="margin:12px 0 0">O título entra com a modalidade da conta' + (Q.modalidadeConta(c) ? ' (' + esc(Q.modalidadeConta(c)) + ')' : '') + '.</p>',
      enviar: function (v) { return F.adicionarTitulo(c.id, { valor: v.valor, vencimento: v.vencimento }); }
    }).then(function (r) { if (r) concluido('Título adicionado à conta.', 'título adicionado (' + din(r.titulo.valor) + ', vence ' + dt(r.titulo.vencimento) + ').'); });
  }
  function alterarModalidade(c) {
    var n = Q.titulosDa(c).filter(function (t) { return !t.cancelado; }).length;
    return dialogo({ rotulo: 'Conta', titulo: 'Alterar modalidade', subtitulo: 'Aplica a nova modalidade a todos os lançamentos da conta.', pequeno: true, botao: 'Alterar modalidade',
      corpo: '<div class="nj-form-grid">' + campoModalidade(c.fluxo, Q.modalidadeConta(c)) + '</div>' +
        faixa('warning', 'A modalidade será alterada em <b>' + n + '</b> título(s) ativo(s) desta conta, inclusive os já quitados, e passará a ser a padrão para os próximos títulos. Títulos cancelados ficam como estão.'),
      enviar: function (v) { var m = modalidadeLida(v); return m.ok ? F.alterarModalidadeConta(c.id, m.valor) : m; }
    }).then(function (r) { if (r) concluido('Modalidade alterada em todos os lançamentos da conta.'); });
  }
  function editarTitulo(t) {
    var L = lexDoTitulo(t), rec = Q.recebido(t);
    return dialogo({ rotulo: 'Título', titulo: 'Editar título', subtitulo: nomeTitulo(t), pequeno: true, botao: 'Salvar título',
      corpo: '<div class="nj-form-grid" data-regra="FIN-18">' + campo('Valor', moeda('valor', t.valor)) + campo('Vencimento', data('vencimento', t.vencimento)) + '</div>' +
        (rec > 0 ? '<div style="margin-top:16px">' + faixa('info', 'Total ' + L.recebido.toLowerCase() + ': <b>' + din(rec) + '</b>. Para reduzir o valor abaixo desse total, estorne ' + L.plural + ' antes.') + '</div>' : ''),
      enviar: function (v) { return F.editarTitulo(t.id, { valor: v.valor, vencimento: v.vencimento }); }
    }).then(function (r) { if (r) concluido('Título alterado.', 'parcela alterada: ' + r.resumo + '.'); return r; });
  }
  function aplicarDesconto(t) {
    var L = lexDoTitulo(t);
    return dialogo({ rotulo: 'Título', titulo: 'Aplicar desconto', subtitulo: nomeTitulo(t), pequeno: true, botao: 'Aplicar desconto',
      corpo: faixa('info', 'Valor atual: <b>' + din(t.valor) + '</b> · Total ' + L.recebido.toLowerCase() + ': <b>' + din(Q.recebido(t)) + '</b>') +
        '<div class="nj-form-grid" data-regra="FIN-18">' + campo('Valor do desconto', moeda('desconto', null), { largo: true, ajuda: 'O desconto reduz o valor do título. O valor final não pode ficar abaixo do que já foi ' + L.recebido.toLowerCase() + '.' }) + '</div>',
      enviar: function (v) { return F.aplicarDesconto(t.id, v.desconto); }
    }).then(function (r) { if (r) concluido('Desconto aplicado.', 'desconto aplicado: ' + r.resumo + '.'); return r; });
  }
  function registrarRecebimento(t) {
    var L = lexDoTitulo(t), sd = Q.saldo(t);
    return dialogo({ rotulo: 'Título', titulo: L.registrar, subtitulo: nomeTitulo(t), pequeno: true, botao: L.registrar,
      corpo: '<div class="nj-money-summary" style="margin-top:0"><span>Valor <b>' + din(t.valor) + '</b></span><span>Já ' + L.recebido.toLowerCase() + ' <b>' + din(Q.recebido(t)) + '</b></span><span>Saldo <b>' + din(sd) + '</b></span></div>' +
        '<div class="nj-form-grid" data-regra="FIN-19">' + campo(L.valorRecebido, moeda('valor', sd), { largo: true, ajuda: 'Menor que o saldo = ' + L.palavra.toLowerCase() + ' parcial. No MVP, o valor é limitado ao saldo.' }) +
          campo(L.dataRecebimento, data('data', F.hoje(), 'max="' + F.hoje() + '"')) + campoFormas() + '</div>',
      enviar: function (v) { return F.registrarRecebimento(t.id, { valor: v.valor, data: v.data, forma: v.forma }); }
    }).then(function (r) {
      if (r) concluido(L.palavra + ' registrado.', (r.parcial ? L.palavra + ' parcial' : L.palavra) + ' de ' + din(r.recebimento.valor) + ' em ' + dt(r.recebimento.data) + (r.recebimento.forma ? ' (' + r.recebimento.forma + ')' : '') + ' na ' + nomeTitulo(t).toLowerCase() + '.');
      return r;
    });
  }
  function estornar(pg) {
    var t = Q.titulo(pg.tituloId), L = lexDoTitulo(t), novoSaldo = Math.round((Q.saldo(t) + Number(pg.valor)) * 100) / 100;
    return dialogo({ rotulo: L.recebimentos, titulo: L.estornar, subtitulo: nomeTitulo(t), pequeno: true, botao: 'Confirmar estorno', perigo: true, cancelar: 'Voltar',
      corpo: faixa('info', L.palavra + ' de <b>' + din(pg.valor) + '</b> em ' + dt(pg.data) + '. O saldo do título passará a <b>' + din(novoSaldo) + '</b>.') +
        '<p class="nj-field-help" style="margin:0 0 12px">O estorno corrige o lançamento no NextJuri e fica no histórico. Devolução de dinheiro, se houver, é feita fora do sistema.</p>' +
        '<div class="nj-form-grid" data-regra="FIN-20">' + campo('Justificativa do estorno', areaTexto('motivo', '', 2, 'placeholder="Ex.: recebimento lançado na parcela errada"'), { largo: true }) + '</div>',
      enviar: function (v) { return F.estornarRecebimento(pg.id, v.motivo); }
    }).then(function (r) { if (r) concluido(L.palavra + ' estornado.', L.palavra.toLowerCase() + ' de ' + din(pg.valor) + ' de ' + dt(pg.data) + ' estornado: ' + r.recebimento.estorno.motivo + '.'); return r; });
  }
  function cancelar(alvo) {
    var pv = Q.previaCancelamento(alvo);
    if (!pv.ativos.length) { NJ.toast('Todos os títulos selecionados já estão cancelados.', 'warning'); return Promise.resolve(null); }
    var ehConta = alvo.tipo === 'conta', c = Q.conta(ehConta ? alvo.id : pv.ativos[0].contaId), L = lexDaConta(c);
    var tabela = ehConta ? '<div class="nj-table-wrap nj-table-wrap--flat" style="margin:12px 0"><table class="nj-table"><thead><tr><th>Título</th><th>Situação</th><th class="nj-num">Valor</th><th class="nj-num">' + L.recebido + '</th></tr></thead><tbody>' +
      pv.titulos.map(function (t) { return '<tr><td data-label="Título">' + t.numero + ' · ' + dt(t.vencimento) + '</td><td data-label="Situação">' + chip(Q.situacaoTitulo(t)) + '</td><td data-label="Valor" class="nj-num">' + din(t.valor) + '</td><td data-label="' + L.recebido + '" class="nj-num">' + din(Q.recebido(t)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '';
    return dialogo({ rotulo: 'Cancelamento', titulo: ehConta ? 'Cancelar conta' : 'Cancelar título', subtitulo: ehConta ? c.descricao : nomeTitulo(pv.ativos[0]),
      largo: ehConta, botao: ehConta ? 'Cancelar conta' : 'Cancelar título', perigo: true, cancelar: 'Voltar',
      corpo: faixa('warning', pv.ativos.length + ' título(s) serão cancelados. ' + (pv.recebidoTotal > 0 ? 'Será estornado o total de <b>' + din(pv.recebidoTotal) + '</b> em ' + L.plural + ' no mesmo ato.' : L.nenhumEstorno)) +
        '<details class="nj-fin-saiba"><summary>Saiba mais</summary><p>Os títulos cancelados saem do total ativo e continuam no histórico. A conta fica cancelada quando o último título ativo é cancelado. ' +
          'Contas de recorrência mantêm o vínculo original. Os estornos corrigem os lançamentos no NextJuri; devolução de dinheiro é feita fora do sistema.</p></details>' + tabela +
        '<div class="nj-form-grid" data-regra="FIN-21">' + campo('Justificativa', areaTexto('motivo', '', 3), { largo: true }) +
          (pv.exigeCiencia ? '<div class="nj-span-full">' + caixa('ciente', 'Estou ciente do cancelamento' + (pv.recebidoTotal > 0 ? ' e do estorno de ' + din(pv.recebidoTotal) : '') + '.') + '</div>' : '') + '</div>',
      enviar: function (v, ctx) {
        var r = F.cancelar(alvo, v.motivo, !!v.ciente, pv.foto);
        if (r.mudou) { ctx.fechar(null); NJ.toast(r.erro, 'warning'); setTimeout(function () { if (gaveta.aberta) desenharGaveta(); cancelar(alvo); }, 50); return false; }
        return r;
      }
    }).then(function (r) {
      if (!r) return null;
      concluido(ehConta || r.contaCancelada ? 'Conta cancelada.' : 'Título cancelado.', (ehConta ? 'conta cancelada' : 'parcela cancelada') + (r.estornado > 0 ? ' (estornado ' + din(r.estornado) + ')' : '') + '.');
      return r;
    });
  }

  /* =====================================================================
     AÇÕES — RECORRÊNCIAS (FIN-23 a FIN-33)
     ===================================================================== */
  function avisoMesVigente(f) {
    var lista = Q.geradasAoSalvar(f);
    if (!lista.length) return '';
    return '<div style="margin-top:16px" data-regra="FIN-39">' + faixa('info', (lista.length === 1 ? 'A ocorrência de <b>' + dt(lista[0].venc) + '</b> é deste mês e será gerada como conta ao salvar.'
      : 'As ocorrências deste mês (<b>' + lista.map(function (o) { return dt(o.venc); }).join(', ') + '</b>) serão geradas como contas ao salvar.') +
      ' Os meses seguintes são gerados no dia 1 de cada mês.', 'event_available') + '</div>';
  }
  function tabelaRetroativa(f) {
    var ops = Q.retroativas(f), L = Q.lex(f.fluxo);
    if (!ops.length) return avisoMesVigente(f);
    var formas = F.FORMAS.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('');
    return '<div class="nj-form-section" style="margin-top:20px" data-regra="FIN-27">Ocorrências retroativas</div>' +
      '<p class="nj-field-help" style="margin:0 0 8px">O primeiro vencimento é anterior a hoje. Escolha quais ocorrências já devem virar conta e marque as que já foram pagas. As não marcadas não voltam a aparecer.</p>' +
      '<div class="nj-table-wrap nj-table-wrap--flat nj-fin-retro"><table class="nj-table"><thead>' +
      '<tr><th>Gerar</th><th>Vencimento</th><th>Já pago</th><th>' + esc(L.dataRecebimento) + '</th><th>Método</th></tr>' +
      '<tr class="nj-fin-retro-lote"><th><label class="nj-check"><input type="checkbox" data-retro-todas><span>Todas</span></label></th><th></th>' +
        '<th><label class="nj-check"><input type="checkbox" data-retro-todas-pagas disabled><span>Selecionadas</span></label></th>' +
        '<th><select class="nj-select" data-retro-dia disabled aria-label="Aplicar dia"><option value="">Aplicar dia</option>' + Array.from({ length: 31 }, function (_, i) { return '<option>' + (i + 1) + '</option>'; }).join('') + '</select></th>' +
        '<th><select class="nj-select" data-retro-metodo disabled aria-label="Aplicar método"><option value="" selected disabled>Aplicar método</option><option value="none">Não informado</option>' + formas + '</select></th></tr>' +
      '</thead><tbody>' + ops.map(function (o) {
        return '<tr data-retro="' + o.venc + '" class="is-muted"><td data-label="Gerar"><label class="nj-check"><input type="checkbox" data-retro-sel aria-label="Gerar ' + dt(o.venc) + '"></label></td>' +
          '<td data-label="Vencimento">' + dt(o.venc) + '</td>' +
          '<td data-label="Já pago"><label class="nj-check nj-hidden" data-retro-pago-rot><input type="checkbox" data-retro-pago disabled><span>Já pago</span></label></td>' +
          '<td data-label="Data"><input class="nj-input nj-hidden" type="date" data-retro-data value="' + o.venc + '" max="' + F.hoje() + '" disabled></td>' +
          '<td data-label="Método"><select class="nj-select nj-hidden" data-retro-forma disabled><option value="">Não informado</option>' + formas + '</select></td></tr>';
      }).join('') + '</tbody></table></div><p class="nj-field-help" data-retro-resumo role="status" style="margin-top:8px">A recorrência será criada sem gerar ocorrências retroativas.</p>' +
      '<p class="nj-field-help">O dia aplicado no cabeçalho usa o mês e o ano de cada vencimento; em meses mais curtos, o último dia do mês.</p>' + avisoMesVigente(f);
  }
  function sincronizarRetro(raiz) {
    var linhas = Array.prototype.slice.call(raiz.querySelectorAll('[data-retro]'));
    if (!linhas.length) return;
    var sel = 0, pagas = 0;
    linhas.forEach(function (tr) {
      var s = tr.querySelector('[data-retro-sel]').checked, p = tr.querySelector('[data-retro-pago]'), pago = s && p.checked;
      if (s) sel++; if (pago) pagas++;
      tr.classList.toggle('is-muted', !s);
      tr.querySelector('[data-retro-pago-rot]').classList.toggle('nj-hidden', !s); p.disabled = !s;
      ['[data-retro-data]', '[data-retro-forma]'].forEach(function (q) { var el = tr.querySelector(q); el.classList.toggle('nj-hidden', !pago); el.disabled = !pago; });
    });
    var todas = raiz.querySelector('[data-retro-todas]'); todas.checked = sel === linhas.length; todas.indeterminate = sel > 0 && sel < linhas.length;
    var tp = raiz.querySelector('[data-retro-todas-pagas]'); tp.disabled = !sel; tp.checked = sel > 0 && pagas === sel; tp.indeterminate = pagas > 0 && pagas < sel;
    raiz.querySelector('[data-retro-dia]').disabled = !pagas; raiz.querySelector('[data-retro-metodo]').disabled = !pagas;
    raiz.querySelector('[data-retro-resumo]').textContent = !sel ? 'A recorrência será criada sem gerar ocorrências retroativas.'
      : (sel === 1 ? 'Será gerada 1 ocorrência retroativa' : 'Serão geradas ' + sel + ' ocorrências retroativas') + '. ' + (pagas === 1 ? '1 já paga.' : pagas + ' já pagas.');
  }
  function mudarRetro(raiz, alvo) {
    var linhas = Array.prototype.slice.call(raiz.querySelectorAll('[data-retro]'));
    if (alvo.matches('[data-retro-todas]')) linhas.forEach(function (tr) { tr.querySelector('[data-retro-sel]').checked = alvo.checked; });
    var sel = linhas.filter(function (tr) { return tr.querySelector('[data-retro-sel]').checked; });
    if (alvo.matches('[data-retro-todas-pagas]')) sel.forEach(function (tr) { tr.querySelector('[data-retro-pago]').checked = alvo.checked; });
    var dia = raiz.querySelector('[data-retro-dia]').value, met = raiz.querySelector('[data-retro-metodo]').value;
    sel.filter(function (tr) { return tr.querySelector('[data-retro-pago]').checked; }).forEach(function (tr) {
      var d = tr.querySelector('[data-retro-data]'), virouPaga = d.disabled;
      if (dia && (virouPaga || alvo.matches('[data-retro-dia]'))) {
        var venc = tr.getAttribute('data-retro'), ultimo = Number(Q.somarDias(Q.somarMeses(venc.slice(0, 8) + '01', 1), -1).slice(-2));
        d.value = venc.slice(0, 8) + String(Math.min(Number(dia), ultimo)).padStart(2, '0');
      }
      if (met && (virouPaga || alvo.matches('[data-retro-metodo]'))) tr.querySelector('[data-retro-forma]').value = met === 'none' ? '' : met;
    });
    sincronizarRetro(raiz);
  }
  function lerRetro(raiz) {
    return Array.prototype.slice.call(raiz.querySelectorAll('[data-retro]')).filter(function (tr) { return tr.querySelector('[data-retro-sel]').checked; }).map(function (tr) {
      var pago = tr.querySelector('[data-retro-pago]').checked;
      return { venc: tr.getAttribute('data-retro'), pago: pago, data: pago ? tr.querySelector('[data-retro-data]').value : '', forma: pago ? tr.querySelector('[data-retro-forma]').value : '' };
    });
  }
  function avisoContasFuturas(r, corte) {
    var lista = Q.contasFuturasApos(r, corte);
    if (!lista.length) return '';
    return faixa('warning', 'Existem <b>' + lista.length + '</b> conta(s) ativa(s) já gerada(s) com vencimento após ' + dt(corte) + ' (inclusive antecipações). Elas <b>não serão canceladas automaticamente</b> e podem ser revisadas uma a uma:' +
      '<div class="nj-row" style="margin-top:8px">' + lista.map(function (c) { return '<button class="nj-btn nj-btn--secondary nj-btn--sm" type="button" data-fin-abrir="conta:' + esc(c.id) + '">' + esc(c.id) + ' · ' + dt(Q.dataOcorrencia(c, r) || c.vencimentoManual) + '</button>'; }).join('') + '</div>');
  }
  function novaRecorrencia(fluxo, caso) {
    var L = Q.lex(fluxo);
    function rascunho(ctx) { var v = ctx.ler(); return { fluxo: fluxo, primeiroVencimento: v.primeiroVencimento, periodicidade: v.periodicidade, terminoVigencia: v.terminoVigencia }; }
    return dialogo({ rotulo: 'Recorrências', titulo: 'Nova recorrência ' + (fluxo === 'pagar' ? 'a pagar' : 'a receber'), subtitulo: L.regraLead, largo: true, botao: 'Salvar regra',
      corpo: '<div class="nj-form-grid" data-regra="FIN-23 FIN-24">' + (caso
            ? camposDoCaso({ pessoa: caso.pessoa, documento: caso.documento, clienteId: caso.clienteId, numero: caso.numero, natureza: 'Honorário contratual' }, false) + campo('Descrição', texto('descricao', 'Honorário contratual mensal', 'maxlength="150"'))
            : fluxo === 'pagar'
            ? campo('Descrição', texto('descricao', '', 'maxlength="150"'), { obrigatorio: true }) + comboPessoa('pessoa', fluxo, '', null, fluxo === 'receber' ? { rotulo: L.pessoa, ajuda: 'Escolha um cliente da lista ou use o nome de outro pagador.' } : { rotulo: L.pessoa, opcional: true })
            : comboPessoa('pessoa', fluxo, '', null, fluxo === 'receber' ? { rotulo: L.pessoa, ajuda: 'Escolha um cliente da lista ou use o nome de outro pagador.' } : { rotulo: L.pessoa, opcional: true }) + campo('Descrição', texto('descricao', '', 'maxlength="150"'))) +
          campo('Valor padrão', moeda('valor', null)) + campo('Primeiro vencimento', data('primeiroVencimento', F.hoje()), { ajuda: 'É a data-base. Pode ser no passado.' }) +
          campo('Periodicidade', selecao('periodicidade', F.PERIODICIDADES, 'Mensal')) + campo('Término de vigência', data('terminoVigencia', ''), { opcional: true }) +
          (caso ? '' : campoModalidade(fluxo, '')) + campoArea(caso ? caso.area || '' : '') + campo('Próxima revisão', data('proximaRevisao', ''), { opcional: true }) + '</div>' +
        '<div id="fin-retro">' + avisoMesVigente({ fluxo: fluxo, primeiroVencimento: F.hoje(), periodicidade: 'Mensal' }) + '</div>',
      aoMudar: function (e, ctx) {
        var box = ctx.form.querySelector('#fin-retro');
        if (box.contains(e.target)) { mudarRetro(box, e.target); return; }
        if (['primeiroVencimento', 'periodicidade', 'terminoVigencia'].indexOf(e.target.name) >= 0) { box.innerHTML = tabelaRetroativa(rascunho(ctx)); sincronizarRetro(box); }
      },
      enviar: function (v, ctx) {
        var m = modalidadeLida(v); if (!m.ok) return m;
        var ar = areaLida(v); if (!ar.ok) return ar;
        var tp = caso ? tipoLido(v) : { ok: true, valor: '' }; if (!tp.ok) return tp;
        var pe = caso ? pagadorLido(v) : pessoaDoCombo(fluxo, v, 'pessoa'); if (pe.ok === false) return pe;
        var devedorCli = pe.clienteId || null;
        if (caso) pe = { pessoa: pe.pessoa, clienteId: caso.clienteId };
        return F.criarRecorrencia({ area: ar.valor, fluxo: fluxo, pessoa: pe.pessoa, pessoaClienteId: devedorCli, clienteId: pe.clienteId, descricao: v.descricao, valor: v.valor,
          origem: caso ? caso.origem : null, natureza: tp.valor,
          primeiroVencimento: v.primeiroVencimento, periodicidade: v.periodicidade, terminoVigencia: v.terminoVigencia, modalidade: caso ? (m.valor || ({ 'Honorário contratual': 'Assessoria mensal' }[tp.valor] || '')) : m.valor,
          proximaRevisao: v.proximaRevisao, retroativas: lerRetro(ctx.form.querySelector('#fin-retro')) });
      }
    }).then(function (r) {
      if (!r) return;
      var partes = [];
      if (r.geradas) partes.push(r.geradas + ' retroativa(s)');
      if (r.geradasNoMes && r.geradasNoMes.length) partes.push('a de ' + r.geradasNoMes.map(dt).join(', ') + ' deste mês');
      concluido('Recorrência salva' + (partes.length ? '. Contas geradas: ' + partes.join(' e ') + '.' : '.'));
      if (!caso) abrirGaveta('recorrencia', r.recorrencia.id, { aba: r.geradasNoMes && r.geradasNoMes.length ? 'geradas' : 'resumo' });
      return r;
    });
  }
  function editarRecorrencia(r) {
    var L = Q.lex(r.fluxo);
    return dialogo({ rotulo: 'Recorrências', titulo: 'Editar regra de recorrência', subtitulo: r.descricao + (r.pessoa ? ' · ' + r.pessoa : ''), largo: true, botao: 'Salvar regra',
      corpo: faixa('info', L.pessoa + ' (' + esc(r.pessoa || 'não informado') + ') e primeiro vencimento (' + dt(r.primeiroVencimento) + ') não mudam. As alterações valem só para as ocorrências ainda não geradas; contas já geradas não são reescritas.') +
        '<div class="nj-form-grid" data-regra="FIN-28">' + campo('Descrição', texto('descricao', r.descricao, 'maxlength="150"')) + campo('Valor padrão', moeda('valor', r.valor)) +
          campo('Periodicidade', '<div class="nj-fin-campo-acao"><input class="nj-input" value="' + esc(r.periodicidade) + '" readonly data-per-atual><button class="nj-btn nj-btn--secondary" type="button" data-alterar-per>Alterar</button></div>', { attrs: ' data-regra="FIN-30"' }) +
          campo('Término de vigência', data('terminoVigencia', r.terminoVigencia), { opcional: true }) + campoModalidade(r.fluxo, r.modalidade) + campoArea(r.area || '') +
          campo('Próxima revisão', data('proximaRevisao', r.proximaRevisao), { opcional: true }) + '</div>' +
        '<p class="nj-field-help" style="margin-top:12px">A modalidade também é aplicada às contas já geradas por esta recorrência.</p>' +
        '<div id="fin-aviso-termino" style="margin-top:12px">' + avisoContasFuturas(r, r.terminoVigencia) + '</div>',
      aoMudar: function (e, ctx) { if (e.target.name === 'terminoVigencia') ctx.form.querySelector('#fin-aviso-termino').innerHTML = avisoContasFuturas(Q.recorrencia(r.id), e.target.value); },
      aoClicar: function (e, ctx) {
        if (!e.target.closest('[data-alterar-per]')) return;
        alterarPeriodicidade(Q.recorrencia(r.id), ctx.ler().terminoVigencia).then(function (ok) {
          if (ok) ctx.form.querySelector('[data-per-atual]').value = Q.recorrencia(r.id).periodicidade;
        });
      },
      enviar: function (v) {
        var m = modalidadeLida(v); if (!m.ok) return m;
        var ar = areaLida(v); if (!ar.ok) return ar;
        return F.editarRecorrencia(r.id, { descricao: v.descricao, valor: v.valor, terminoVigencia: v.terminoVigencia, modalidade: m.valor, area: ar.valor, proximaRevisao: v.proximaRevisao });
      }
    }).then(function (x) { if (x) concluido(x.semMudanca ? '' : 'Recorrência salva.'); });
  }
  function alterarPeriodicidade(r, terminoInformado) {
    var inicio = Q.proximaDataPrevista(r) || [F.hoje(), r.primeiroVencimento].sort().pop();
    function previa(ctx) {
      var v = ctx.ler(), box = ctx.form.querySelector('#fin-previa-per'), mudou = v.periodicidade !== r.periodicidade;
      ctx.form.querySelector('[data-per-inicio]').classList.toggle('nj-hidden', !mudou);
      if (!mudou) { box.innerHTML = ''; return; }
      var p = Q.previaPeriodicidade(r.id, v.periodicidade, v.inicio, terminoInformado);
      box.innerHTML = !p.ok ? '<p class="nj-field-help">' + esc(p.erro) + '</p>' :
        '<div class="nj-table-wrap nj-table-wrap--flat"><table class="nj-table"><thead><tr><th>Novo vencimento</th><th>Cobrança já gerada na competência</th></tr></thead><tbody>' +
        p.linhas.map(function (l) {
          return '<tr><td data-label="Novo vencimento">' + dt(l.venc) + '</td><td data-label="Já gerada">' + (l.contas.length ? l.contas.map(function (c) {
            var d = Q.dataOcorrencia(c, r) || c.vencimentoManual;
            return '<button class="nj-btn nj-btn--text nj-btn--sm" type="button" data-fin-abrir="conta:' + esc(c.id) + '">' + esc(c.id) + ' · ' + dt(d) + ' · ' + din(Q.totalAtivo(c)) + ' · ' + Q.situacaoConta(c) + (d === l.venc ? ' · preservada' : '') + '</button>';
          }).join('') : '<span class="nj-muted">Nenhuma</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return dialogo({ rotulo: 'Recorrências', titulo: 'Alterar periodicidade', subtitulo: 'A nova periodicidade vale a partir do primeiro vencimento informado.', botao: 'Alterar periodicidade',
      corpo: '<div class="nj-form-grid" data-regra="FIN-30">' + campo('Periodicidade', selecao('periodicidade', F.PERIODICIDADES, r.periodicidade)) +
        campo('Primeiro vencimento da nova programação', data('inicio', inicio, 'min="' + F.hoje() + '"'), { classe: 'nj-hidden', attrs: ' data-per-inicio' }) + '</div>' +
        '<div id="fin-previa-per" style="margin-top:16px"></div>',
      aoMudar: function (e, ctx) { previa(ctx); },
      enviar: function (v) { return F.alterarPeriodicidade(r.id, v.periodicidade, v.inicio, terminoInformado); }
    }).then(function (x) { if (x && !x.semMudanca) concluido('Periodicidade alterada.'); return x; });
  }
  function alterarVencimento(r) {
    return dialogo({ rotulo: 'Recorrências', titulo: 'Alterar vencimento', subtitulo: 'O novo dia vale para as próximas ocorrências. Cobranças já geradas são preservadas.', botao: 'Alterar vencimento',
      corpo: faixa('info', 'Periodicidade atual: <b>' + esc(r.periodicidade) + '</b>.') +
        '<div class="nj-form-grid" data-regra="FIN-29">' + campo('Dia do novo vencimento', selecao('dia', [['', 'Selecione o dia']].concat(Array.from({ length: 31 }, function (_, i) { return String(i + 1); })), '')) + '</div>' +
        '<div id="fin-previa-venc" style="margin-top:16px"></div>',
      aoMudar: function (e, ctx) {
        if (e.target.name !== 'dia') return;
        var box = ctx.form.querySelector('#fin-previa-venc'), p = Q.previaReprogramacao(r.id, e.target.value);
        box.innerHTML = !p.ok ? '<p class="nj-field-help">' + esc(p.erro) + '</p>' :
          '<p style="margin:0 0 8px;font-size:13px">A mudança começa na ocorrência de <b>' + dt(p.entrada.vencimentoAnterior) + '</b>. O novo calendário começa em <b>' + dt(p.entrada.inicio) + '</b>.</p>' +
          '<div class="nj-table-wrap nj-table-wrap--flat"><table class="nj-table"><thead><tr><th>Vencimento anterior</th><th>Novo calendário</th><th>Efeito</th></tr></thead><tbody>' +
          p.linhas.map(function (l) { return '<tr><td data-label="Anterior">' + dt(l.anterior) + '</td><td data-label="Novo">' + dt(l.novo) + '</td><td data-label="Efeito">' + (l.conta ? 'Já gerada · ' + esc(l.conta.id) + ' · cobrança preservada' : 'Vencimento reprogramado') + '</td></tr>'; }).join('') +
          '</tbody></table></div>';
      },
      enviar: function (v) { return F.reprogramarVencimento(r.id, v.dia); }
    }).then(function (x) { if (x) concluido('Vencimento alterado.'); });
  }
  function avisoEncerramentoHtml(r, corte, programado) {
    var a = Q.avisoEncerramento(r, corte);
    if (!a.abertas.length && !a.mantidas.length) return '';
    return faixa('warning', (a.abertas.length === 1 ? '1 conta em aberto com vencimento após ' + dt(corte) + (programado ? ' poderá ser cancelada no início do dia seguinte, se continuar elegível. ' : ' será cancelada. ') : a.abertas.length ? a.abertas.length + ' contas em aberto com vencimento após ' + dt(corte) + (programado ? ' poderão ser canceladas no início do dia seguinte, se continuarem elegíveis. ' : ' serão canceladas. ') : '') +
      (a.mantidas.length ? 'Contas quitadas ou parciais permanecem e podem ser revisadas uma a uma:<div class="nj-row" style="margin-top:8px">' + a.mantidas.map(function (c) {
        return '<button class="nj-btn nj-btn--secondary nj-btn--sm" type="button" data-fin-abrir="conta:' + esc(c.id) + '">' + esc(c.id) + ' · ' + dt(Q.dataOcorrencia(c, r) || c.vencimentoManual) + ' · ' + Q.situacaoConta(c) + '</button>';
      }).join('') + '</div>' : ''));
  }
  function encerrar(r) {
    var tipo = r.encerramentoProgramado ? 'programado' : 'imediato', amanha = Q.somarDias(F.hoje(), 1), dataP = r.encerramentoProgramado || amanha;
    return dialogo({ rotulo: 'Recorrências', titulo: 'Encerrar recorrência', subtitulo: r.descricao, botao: 'Registrar encerramento', perigo: true, cancelar: 'Voltar',
      corpo: '<div class="nj-form-grid" data-regra="FIN-31">' + campo('Tipo de encerramento', selecao('tipo', [['imediato', 'Imediato (hoje)'], ['programado', 'Programado']], tipo)) +
          campo('Data de encerramento', data('data', dataP, 'min="' + amanha + '"' + (r.terminoVigencia ? ' max="' + r.terminoVigencia + '"' : '')), { classe: tipo === 'programado' ? '' : 'nj-hidden', attrs: ' data-enc-data' }) + '</div>' +
        (r.encerramentoProgramado ? '<div style="margin-top:16px">' + faixa('info', 'Há um encerramento programado para <b>' + dt(r.encerramentoProgramado) + '</b>.' +
          '<div class="nj-section-actions"><button class="nj-btn nj-btn--secondary nj-btn--sm" type="button" data-cancelar-agendamento>Cancelar agendamento</button></div>') + '</div>' : '') +
        '<div id="fin-aviso-enc" style="margin-top:16px">' + avisoEncerramentoHtml(r, tipo === 'programado' ? dataP : F.hoje(), tipo === 'programado') + '</div>',
      aoMudar: function (e, ctx) {
        var v = ctx.ler(), prog = v.tipo === 'programado';
        ctx.form.querySelector('[data-enc-data]').classList.toggle('nj-hidden', !prog);
        ctx.form.querySelector('#fin-aviso-enc').innerHTML = avisoEncerramentoHtml(Q.recorrencia(r.id), prog ? v.data : F.hoje(), prog);
      },
      aoClicar: function (e, ctx) {
        if (!e.target.closest('[data-cancelar-agendamento]')) return;
        var x = F.cancelarEncerramentoProgramado(r.id);
        if (!x.ok) { ctx.erro(x.erro); return; }
        ctx.fechar(null); concluido('Encerramento programado cancelado.');
      },
      enviar: function (v) { return F.encerrarRecorrencia(r.id, { tipo: v.tipo, data: v.data }); }
    }).then(function (x) {
      if (x) concluido(x.canceladas === 1 ? 'Encerramento registrado. 1 conta em aberto foi cancelada.' : x.canceladas ? 'Encerramento registrado. ' + x.canceladas + ' contas em aberto foram canceladas.' : 'Encerramento registrado.');
    });
  }
  function antecipar(r, venc) {
    var L = Q.lex(r.fluxo), rotulo = venc === F.hoje() ? L.registrar : 'Antecipar';
    return dialogo({ rotulo: 'Recorrências', titulo: rotulo, subtitulo: r.descricao + ' · vencimento ' + dt(venc), pequeno: true, botao: rotulo,
      corpo: '<p class="nj-field-help" style="margin:0 0 12px">A conta desta ocorrência é criada agora e o ' + L.palavra.toLowerCase() + ' entra nela no mesmo ato. Cada antecipação cobre uma única ocorrência.</p>' +
        '<div class="nj-form-grid" data-regra="FIN-32">' + campo(L.valorRecebido, moeda('valor', r.valor), { largo: true, ajuda: 'Integral ou parcial, até ' + din(r.valor) + '. O saldo segue as regras do título.' }) +
          campo(L.dataRecebimento, data('data', F.hoje(), 'max="' + F.hoje() + '"')) + campoFormas() + '</div>',
      enviar: function (v) { return F.anteciparOcorrencia(r.id, venc, { valor: v.valor, data: v.data, forma: v.forma }); }
    }).then(function (x) { if (x) concluido(L.palavra + ' registrado.'); });
  }

  /* =====================================================================
     GAVETA DE DETALHES (MudDrawer, à direita) — navegação contextual (FIN-35)
     ===================================================================== */
  var gaveta = { aberta: false, pilha: [], aba: 'resumo', el: null, fundo: null };
  function abrirGaveta(tipo, id, op) {
    op = op || {};
    if (!gaveta.el) {
      gaveta.fundo = document.createElement('div'); gaveta.fundo.className = 'nj-gaveta-fundo';
      gaveta.el = document.createElement('aside'); gaveta.el.className = 'nj-gaveta'; gaveta.el.setAttribute('role', 'dialog'); gaveta.el.setAttribute('aria-modal', 'true');
      gaveta.fundo.addEventListener('click', fecharGaveta);
      gaveta.el.addEventListener('click', cliqueGaveta);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && gaveta.aberta && !document.querySelector('.nj-modal-backdrop.is-open')) fecharGaveta(); });
    }
    if (!gaveta.aberta || op.nova) gaveta.pilha = [];
    var topo = gaveta.pilha[gaveta.pilha.length - 1];
    if (!topo || topo.tipo !== tipo || topo.id !== id) gaveta.pilha.push({ tipo: tipo, id: id });
    gaveta.aba = op.aba || 'resumo';
    if (!gaveta.aberta) { document.body.appendChild(gaveta.fundo); document.body.appendChild(gaveta.el); gaveta.aberta = true; }
    desenharGaveta();
    var foco = gaveta.el.querySelector('.nj-gaveta-cab .nj-icon-btn'); if (foco) foco.focus();
  }
  function fecharGaveta() {
    if (!gaveta.aberta) return;
    gaveta.el.remove(); gaveta.fundo.remove(); gaveta.aberta = false; gaveta.pilha = [];
    if (config.aoFecharGaveta) config.aoFecharGaveta();
  }
  function metrica(rotulo, valor, cls) { return '<div class="nj-metrica"><div class="nj-metrica-rotulo">' + rotulo + '</div><div class="nj-metrica-valor ' + (cls || '') + '">' + valor + '</div></div>'; }
  function ro(rotulo, valor) { return '<div><div class="nj-readonly-label">' + rotulo + '</div><div class="nj-readonly-value' + (valor ? '' : ' is-empty') + '">' + (valor || '—') + '</div></div>'; }
  function abas(lista) {
    return '<div class="nj-tabs nj-gaveta-abas" role="tablist">' + lista.concat([['auditoria', 'Auditoria']]).map(function (a) {
      return '<button class="nj-tab' + (gaveta.aba === a[0] ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (gaveta.aba === a[0]) + '" data-g-aba="' + a[0] + '">' + a[1] + '</button>';
    }).join('') + '</div>';
  }
  function linhaTempo(tipo, id) {
    var evs = Q.auditoria(tipo, id);
    if (!evs.length) return vazioHtml('history', 'Sem eventos de auditoria. As ações registradas para este item aparecem aqui.');
    return '<ul class="nj-timeline" data-regra="FIN-36">' + evs.map(function (ev) {
      return '<li><div class="nj-timeline-meta"><b>' + esc(ev.por || 'Usuário não registrado') + '</b> · ' + NJ.fmt.dataHora(ev.em) + (tipo === 'conta' && ev.tituloId ? ' · Título ' + esc(ev.tituloId) : '') + '</div>' +
        '<div class="nj-timeline-text"><b>' + esc(ev.acao) + '</b>' + (ev.detalhe ? '<div class="nj-cell-sub">' + esc(ev.detalhe) + '</div>' : '') + '</div></li>';
    }).join('') + '</ul>';
  }
  function vazioHtml(icone, textoV) { return '<div class="nj-empty" style="padding:32px 8px"><span class="material-icons">' + icone + '</span><p class="nj-empty-text">' + textoV + '</p></div>'; }
  function cabecalho(rotulo, titulo, sub) {
    return '<div class="nj-gaveta-cab">' + (gaveta.pilha.length > 1 ? '<button class="nj-icon-btn" type="button" data-g-voltar aria-label="Voltar" data-tip="Voltar"><span class="material-icons">arrow_back</span></button>' : '') +
      '<div style="flex:1;min-width:0"><div class="nj-gaveta-rotulo">' + esc(rotulo) + '</div><div class="nj-gaveta-titulo">' + esc(titulo) + '</div>' + (sub ? '<div class="nj-gaveta-sub">' + sub + '</div>' : '') + '</div>' +
      '<button class="nj-icon-btn" type="button" data-g-fechar aria-label="Fechar" data-tip="Fechar"><span class="material-icons">close</span></button></div>';
  }
  function botao(texto, attrs, icone, tipo) { return '<button class="nj-btn ' + (tipo || 'nj-btn--secondary') + '" type="button" ' + attrs + '>' + (icone ? '<span class="material-icons">' + icone + '</span>' : '') + texto + '</button>'; }
  /* FIN-43 (09/12/2026): valor do cliente ("terceiros") é só VISUALIZAÇÃO aqui; entrada e repasse são feitos em Valores de clientes */
  function deTerceiros(c) { return !!c && c.tipoValor === 'terceiros'; }
  function avisoTerceiros() {
    var naPropria = /valores-clientes\.html/.test(location.pathname);
    return '<div class="nj-strip nj-strip--info" data-regra="FIN-43" style="margin:0 0 12px"><span class="material-icons">visibility</span><div style="flex:1">' +
      '<b>Valor do cliente: só visualização.</b> Para registrar quando o dinheiro entrou ou foi repassado, use ' + (naPropria ? 'o menu ⋮ da linha em <b>Valores de clientes</b>.' :
      '<b>Financeiro › Valores de clientes</b>.<div class="nj-section-actions" style="margin-top:8px">' + botao('Abrir Valores de clientes', 'data-g-valores', 'event_available', 'nj-btn--secondary nj-btn--sm') + '</div>') + '</div></div>';
  }
  /* Gavetas de outras telas, no mesmo padrão visual (ex.: o dia do calendário de Valores de clientes, 09/12/2026) */
  var gavetasExtras = {};
  var apiGaveta = { cabecalho: function (r, t, sub) { return cabecalho(r, t, sub); }, vazio: function (i, t) { return vazioHtml(i, t); }, botao: function (t, a, i, k) { return botao(t, a, i, k); }, metrica: function (r, v, c) { return metrica(r, v, c); } };
  function registrarGaveta(tipo, def) { gavetasExtras[tipo] = def; }
  function desenharGaveta() {
    var topo = gaveta.pilha[gaveta.pilha.length - 1]; if (!topo) return;
    var html = gavetasExtras[topo.tipo] ? gavetasExtras[topo.tipo].desenhar(topo.id, apiGaveta)
      : topo.tipo === 'conta' ? gavetaConta(topo.id) : topo.tipo === 'titulo' ? gavetaTitulo(topo.id) : gavetaRecorrencia(topo.id);
    gaveta.el.innerHTML = html || cabecalho('Financeiro', 'Registro não encontrado', '') + '<div class="nj-gaveta-corpo">' + vazioHtml('search_off', 'Este registro não existe mais.') + '</div>';
    if (NJ.atualizarAnotacoes) NJ.atualizarAnotacoes();
  }
  function gavetaConta(id) {
    var c = Q.conta(id); if (!c) return '';
    var L = lexDaConta(c), cancelada = Q.contaCancelada(c), ts = Q.titulosDa(c), sit = Q.situacaoConta(c), terc = deTerceiros(c);
    var corpo = gaveta.aba === 'auditoria' ? linhaTempo('conta', id) : (terc ? avisoTerceiros() : '') +
      '<div class="nj-row" style="margin-bottom:12px">' + chip(sit) + (c.tipoValor === 'terceiros' ? '<span class="nj-chip" data-tip="Não entra como receita do escritório.">Valor de terceiros</span>' : '') +
        (c.recorrenciaId ? '<span class="nj-chip"><span class="material-icons" style="font-size:14px">autorenew</span>Recorrente</span>' : '') + '</div>' +
      '<div class="nj-metricas" data-regra="FIN-13">' + metrica('Total ativo', din(Q.totalAtivo(c))) + metrica(L.recebido, din(Q.recebidoConta(c)), 'nj-text-success') + metrica('Saldo', din(Q.saldoConta(c))) + '</div>' +
      '<div class="nj-ro-grid">' + ro(L.pessoa, esc(c.pessoa || '—')) + ro('Cadastro', dt(c.criadaEm)) + ro('Modalidade', esc(Q.modalidadeConta(c))) + ro('Área jurídica', esc(c.area || '')) +
        (c.origem ? ro('Origem', esc(c.origem.descricao || c.origem.tipo) + (c.origem.processo ? '<div class="nj-cell-sub">Processo ' + esc(c.origem.processo) + '</div>' : '')) : '') + '</div>' +
      '<div class="nj-fin-secao"><span class="nj-form-section">Títulos da conta (' + ts.length + ')</span>' +
        (cancelada || terc ? '' : botao('Adicionar título', 'data-g-acao="add-titulo"', 'add', 'nj-btn--text')) + '</div>' +
      '<div class="nj-linhas" data-regra="FIN-12">' + ts.map(function (t) {
        var ult = Q.ultimoRecebimento([t]);
        return '<button class="nj-linha" type="button" data-g-abrir="titulo:' + esc(t.id) + '"><div class="nj-linha-principal"><b>' + (ts.length > 1 ? 'Parcela ' + t.numero + ' · ' : '') + 'Vence ' + dt(t.vencimento) + '</b>' +
          '<div class="nj-cell-sub">' + esc(t.id) + ' · ' + L.recebido + ' ' + din(Q.recebido(t)) + ' de ' + din(t.valor) + (ult ? ' · último em ' + dt(ult) : '') + '</div></div>' +
          '<div class="nj-linha-dir">' + chip(Q.situacaoTitulo(t)) + '<div class="nj-linha-valor">' + din(t.valor) + '</div></div></button>';
      }).join('') + '</div>' +
      (c.recorrenciaId ? '<div class="nj-fin-secao"><span class="nj-form-section">Origem recorrente</span></div>' + botao('Abrir regra de recorrência', 'data-g-abrir="recorrencia:' + esc(c.recorrenciaId) + '"', 'autorenew') : '') +
      (c.origem && c.origem.tipo === 'Caso' ? '<div class="nj-fin-secao"><span class="nj-form-section">Caso de origem</span></div>' +
        '<p class="nj-field-help" style="margin:0 0 8px">' + (terc ? 'Lançada pelo caso (Valor do cliente). Correção do lançamento: no caso, em Honorários e financeiro.' : 'Lançada pelo caso. Ajustes de parcela podem ser feitos aqui ou na aba Financeiro do caso.') + '</p>' +
        botao('Abrir o caso', 'data-g-caso="' + esc(c.origem.id) + '"', 'open_in_new') : '');
    return cabecalho('Conta ' + (c.fluxo === 'pagar' ? 'a pagar' : 'a receber'), c.descricao, pessoaCab(c, esc(c.id))) +
      (cancelada || terc ? '' : '<div class="nj-gaveta-acoes">' + botao('Alterar modalidade', 'data-g-acao="modalidade"', 'sell') + '<span class="nj-spacer"></span>' +
        botao('Cancelar conta', 'data-g-acao="cancelar-conta"', 'block', 'nj-btn--danger') + '</div>') +
      abas([['resumo', 'Resumo']]) + '<div class="nj-gaveta-corpo">' + corpo + '</div>';
  }
  /* Cabeçalho da gaveta (09/12/2026): devedor/credor em destaque, com CPF/CNPJ quando é cliente; cliente do escritório
     aparece embaixo se for outra pessoa; o código fica discreto por último */
  function pessoaCab(o, idTxt) {
    var L = Q.lex(o.fluxo), cli = o.clienteId ? clientes().filter(function (x) { return x.id === o.clienteId; })[0] : null;
    var mesmo = cli && nomeCli(cli).toLocaleLowerCase('pt-BR') === String(o.pessoa || '').toLocaleLowerCase('pt-BR');
    return (o.pessoa ? '<div class="nj-gaveta-pessoa"><span class="material-icons">' + (o.fluxo === 'pagar' ? 'storefront' : 'person') + '</span>' +
        '<span class="nj-gaveta-pessoa-rot">' + esc(L.pessoa) + '</span><b>' + esc(o.pessoa) + '</b>' + (mesmo && docCli(cli) ? '<span class="nj-combo-doc nj-gaveta-doc">' + esc(docCli(cli)) + '</span>' : '') + '</div>' : '') +
      (cli && !mesmo ? '<div class="nj-gaveta-pessoa is-sec"><span class="material-icons">badge</span><span class="nj-gaveta-pessoa-rot">Cliente</span><span>' + esc(nomeCli(cli)) + '</span>' +
        (docCli(cli) ? '<span class="nj-combo-doc nj-gaveta-doc">' + esc(docCli(cli)) + '</span>' : '') + '</div>' : '') +
      '<div class="nj-gaveta-id">' + idTxt + '</div>';
  }
  function gavetaTitulo(id) {
    var t = Q.titulo(id); if (!t) return '';
    var c = Q.conta(t.contaId), L = lexDaConta(c), sd = Q.saldo(t), pgs = Q.recebimentosDo(t).slice().reverse(), terc = deTerceiros(c);
    var reps = (t.repasses || []).slice().reverse();
    var corpo = gaveta.aba === 'auditoria' ? linhaTempo('titulo', id) : (terc ? avisoTerceiros() : '') +
      '<div class="nj-row" style="margin-bottom:12px">' + chip(Q.situacaoTitulo(t)) + (t.modalidade ? '<span class="nj-chip">' + esc(t.modalidade) + '</span>' : '') +
        (t.recebedor === 'cliente' ? '<span class="nj-chip">Recebedor: cliente</span>' : '') + '</div>' +
      '<div class="nj-metricas">' + metrica('Valor do título', din(t.valor)) + metrica(L.recebido, din(Q.recebido(t)), 'nj-text-success') + metrica('Saldo', din(sd), sd > 0 && t.vencimento < F.hoje() ? 'nj-text-danger' : '') + '</div>' +
      '<div class="nj-ro-grid">' + ro('Vencimento', dt(t.vencimento)) + ro('Conta', '<a href="#" data-g-abrir="conta:' + esc(c.id) + '">' + esc(c.id) + '</a> · ' + esc(c.descricao)) + '</div>' +
      (t.cancelamento ? faixa('info', 'Cancelado em ' + dt(t.cancelamento.data) + (t.cancelamento.por ? ' por ' + esc(t.cancelamento.por) : '') + '. Motivo: ' + esc(t.cancelamento.motivo || '—'), 'block') : '') +
      '<div class="nj-fin-secao"><span class="nj-form-section">' + L.recebimentos + '</span></div>' +
      (pgs.length ? '<div class="nj-linhas" data-regra="FIN-19 FIN-20">' + pgs.map(function (pg) {
        return '<div class="nj-linha' + (pg.estorno ? ' is-estornada' : '') + '"><div><div class="nj-linha-principal"><b>' + din(pg.valor) + '</b> em ' + dt(pg.data) + (pg.forma ? ' · ' + esc(pg.forma) : '') + '</div>' +
          '<div class="nj-cell-sub">' + esc(pg.id) + (pg.por ? ' · lançado por ' + esc(pg.por) + ' em ' + NJ.fmt.dataHora(pg.em) : '') + '</div>' +
          (pg.estorno ? '<div class="nj-cell-sub">Estornado em ' + dt(pg.estorno.data) + (pg.estorno.por ? ' por ' + esc(pg.estorno.por) : '') + ' · ' + esc(pg.estorno.motivo) + '</div>' : '') + '</div>' +
          '<div class="nj-linha-dir">' + (pg.estorno ? '<span class="nj-chip">Estornado</span>' : (t.cancelado || terc ? '' : botao('Estornar', 'data-g-estornar="' + esc(pg.id) + '"', 'undo', 'nj-btn--text'))) + '</div></div>';
      }).join('') + '</div>' : '<p class="nj-field-help">Nenhum ' + L.palavra.toLowerCase() + ' registrado.</p>') +
      (terc && t.recebedor !== 'cliente' ? '<div class="nj-fin-secao"><span class="nj-form-section">Repasses ao cliente</span></div>' + (reps.length ? '<div class="nj-linhas">' + reps.map(function (r) {
          return '<div class="nj-linha' + (r.desfeito ? ' is-estornada' : '') + '"><div><div class="nj-linha-principal"><b>' + din(r.valor) + '</b> em ' + dt(r.data) + (r.forma ? ' · ' + esc(r.forma) : '') + '</div>' +
            '<div class="nj-cell-sub">' + esc(r.id) + (r.obs ? ' · ' + esc(r.obs) : '') + (r.por ? ' · lançado por ' + esc(r.por) : '') + '</div>' +
            (r.desfeito ? '<div class="nj-cell-sub">Desfeito · ' + esc(r.desfeito.motivo) + '</div>' : '') + '</div>' +
            '<div class="nj-linha-dir">' + (r.desfeito ? '<span class="nj-chip">Desfeito</span>' : '') + '</div></div>';
        }).join('') + '</div>' : '<p class="nj-field-help">Nenhum repasse registrado.</p>') : '') +
      (terc ? '' : '<p class="nj-field-help" style="margin-top:16px">No MVP, o ' + L.palavra.toLowerCase() + ' é limitado ao saldo do título. Excedentes, créditos e devoluções ficam fora do escopo inicial.</p>');
    var acoes = t.cancelado || terc ? '' : '<div class="nj-gaveta-acoes">' + (sd > 0 ? botao(L.registrar, 'data-g-acao="receber"', 'payments', 'nj-btn--primary') : '') +
      botao('Editar', 'data-g-acao="editar"', 'edit') + botao('Desconto', 'data-g-acao="desconto"', 'percent') + '<span class="nj-spacer"></span>' +
      botao('Cancelar título', 'data-g-acao="cancelar-titulo"', 'block', 'nj-btn--danger') + '</div>';
    var n = Q.titulosDa(c).length;
    return cabecalho(L.tituloCab, (n > 1 ? 'Parcela ' + t.numero + '/' + n : 'Título') + ' · ' + din(t.valor), pessoaCab(c, esc(t.id) + ' · ' + esc(c.descricao))) +
      acoes + abas([['resumo', 'Resumo']]) + '<div class="nj-gaveta-corpo">' + corpo + '</div>';
  }
  function gavetaRecorrencia(id) {
    var r = Q.recorrencia(id); if (!r) return '';
    var L = Q.lex(r.fluxo), geradas = Q.contasDaRecorrencia(r).slice().reverse(), futuras = Q.proximasOcorrencias(r), encerrada = Q.situacaoRecorrencia(r) === 'Encerrada';
    var ultimoCal = r.calendarios && r.calendarios.length ? r.calendarios[r.calendarios.length - 1] : null;
    var corpo;
    if (gaveta.aba === 'auditoria') corpo = linhaTempo('recorrencia', id);
    else if (gaveta.aba === 'geradas') corpo = '<p class="nj-field-help" style="margin:0 0 12px">Contas já lançadas por esta recorrência.</p>' + (geradas.length ? '<div class="nj-linhas">' + geradas.map(function (c) {
        var sit = Q.situacaoConta(c), ult = Q.ultimoRecebimento(Q.titulosDa(c));
        return '<button class="nj-linha" type="button" data-g-abrir="conta:' + esc(c.id) + '"><div class="nj-linha-principal"><b>Vence ' + dt(Q.dataOcorrencia(c, r) || c.vencimentoManual) + '</b>' +
          '<div class="nj-cell-sub">' + esc(c.id) + ' · ' + esc(c.origemCadastro) + ' · ' + L.recebido + ' ' + din(Q.recebidoConta(c)) + (ult ? ' · último em ' + dt(ult) : '') + '</div></div>' +
          '<div class="nj-linha-dir">' + chip(sit) + '<div class="nj-linha-valor">' + din(Q.totalAtivo(c)) + '</div></div></button>';
      }).join('') + '</div>' : vazioHtml('receipt_long', 'Nenhuma conta gerada ainda.'));
    else if (gaveta.aba === 'futuras') corpo = '<p class="nj-field-help" style="margin:0 0 12px">Até seis próximas ocorrências ainda não geradas. Antecipe uma ocorrência para criar a conta e registrar o ' + L.palavra.toLowerCase() + ' de uma vez.</p>' +
      (futuras.length ? '<div class="nj-linhas" data-regra="FIN-32">' + futuras.map(function (o) {
        var hojeMesmo = o.venc === F.hoje(), termos = (r.termosAnteriores || []).filter(function (x) { return o.venc < x.ate; })[0] || r;
        return '<div class="nj-linha" data-ocorrencia="' + esc(o.chave) + '"><div><div class="nj-linha-principal"><b>Vence ' + dt(o.venc) + '</b></div><div class="nj-cell-sub">' + din(termos.valor) + (o.reprogramada ? ' · calendário reprogramado' : '') + '</div></div>' +
          '<div class="nj-linha-dir">' + botao(hojeMesmo ? L.registrar : 'Antecipar', 'data-g-antecipar="' + o.venc + '"', hojeMesmo ? 'payments' : 'fast_forward', 'nj-btn--secondary nj-btn--sm') + '</div></div>';
      }).join('') + '</div>' : vazioHtml('event_busy', encerrada ? 'Recorrência encerrada: não gera novas ocorrências.' : 'Sem ocorrências elegíveis. Confira a vigência.'));
    else corpo = '<div class="nj-ro-grid" data-regra="FIN-33">' + ro('Primeiro vencimento (data-base)', dt(r.primeiroVencimento)) + ro('Término de vigência', r.terminoVigencia ? dt(r.terminoVigencia) : 'Indeterminado') +
        ro('Próxima ocorrência', futuras[0] ? dt(futuras[0].venc) : '') + ro('Modalidade', esc(r.modalidade || '')) + ro('Área jurídica', esc(r.area || '')) + ro('Próxima revisão', r.proximaRevisao ? dt(r.proximaRevisao) : '') +
        (ultimoCal ? ro('Programação de ' + esc(r.periodicidade.toLowerCase()) + ' desde', dt(ultimoCal.inicio)) : '') +
        (r.encerradaEm ? ro('Encerrada em', dt(r.encerradaEm) + (r.motivoEncerramento ? ' · ' + esc(r.motivoEncerramento) : '')) : '') +
        (r.encerramentoProgramado ? ro('Encerramento programado', dt(r.encerramentoProgramado)) : '') + '</div>' +
      '<details class="nj-fin-saiba"><summary>Informações adicionais</summary><p>Início da geração automática: ' + dt(r.inicioAutomatico) +
        '. Ocorrências anteriores a esta data que não foram escolhidas no cadastro não voltam a aparecer. Cadastrada em ' + dt(r.criadaEm) + '.</p></details>' +
      '<p class="nj-field-help" style="margin-top:12px" data-regra="FIN-39">As contas do mês corrente já são geradas (no cadastro e no dia 1 de cada mês). Os meses seguintes aparecem como previsão na Projeção e podem ser antecipados.</p>';
    return cabecalho('Regra de recorrência ' + (r.fluxo === 'pagar' ? 'a pagar' : 'a receber'), r.descricao, pessoaCab(r, esc(r.id))) +
      '<div class="nj-gaveta-acoes" style="flex-direction:column;align-items:stretch;gap:12px"><div class="nj-row">' + chipRecorrencia(r) + '</div>' +
        '<div class="nj-metricas" style="margin:0">' + metrica('Valor padrão', din(r.valor)) + metrica('Periodicidade', esc(r.periodicidade)) + metrica('Geradas', String(geradas.length)) + '</div>' +
        '<div class="nj-row">' + botao('Editar regra', 'data-g-acao="editar-rec"', 'edit') + botao('Alterar vencimento', 'data-g-acao="vencimento-rec"', 'event') +
          '<span class="nj-spacer"></span>' + (encerrada ? '' : botao('Encerrar', 'data-g-acao="encerrar-rec"', 'stop_circle', 'nj-btn--danger')) + '</div></div>' +
      abas([['resumo', 'Resumo'], ['geradas', 'Contas geradas'], ['futuras', 'Próximas ocorrências']]) + '<div class="nj-gaveta-corpo">' + corpo + '</div>';
  }
  function cliqueGaveta(e) {
    var topo = gaveta.pilha[gaveta.pilha.length - 1]; if (!topo) return;
    if (e.target.closest('[data-g-fechar]')) { fecharGaveta(); return; }
    if (e.target.closest('[data-g-voltar]')) { gaveta.pilha.pop(); gaveta.aba = 'resumo'; desenharGaveta(); return; }
    var aba = e.target.closest('[data-g-aba]'); if (aba) { gaveta.aba = aba.getAttribute('data-g-aba'); desenharGaveta(); return; }
    if (gavetasExtras[topo.tipo] && gavetasExtras[topo.tipo].clique && gavetasExtras[topo.tipo].clique(e, topo.id)) return;
    var ab = e.target.closest('[data-g-abrir]');
    if (ab) { e.preventDefault(); var p = ab.getAttribute('data-g-abrir').split(':'); abrirGaveta(p[0], p[1]); return; }
    var caso = e.target.closest('[data-g-caso]'); if (caso) { NJ.abrirAba('paginas/contrato.html?id=' + caso.getAttribute('data-g-caso') + '&aba=financeiro'); return; }
    if (e.target.closest('[data-g-valores]')) { NJ.abrirAba('paginas/valores-clientes.html'); return; }
    var est = e.target.closest('[data-g-estornar]'); if (est) { estornar(Q.recebimento(est.getAttribute('data-g-estornar'))); return; }
    var ant = e.target.closest('[data-g-antecipar]'); if (ant) { antecipar(Q.recorrencia(topo.id), ant.getAttribute('data-g-antecipar')); return; }
    var a = e.target.closest('[data-g-acao]'); if (!a) return;
    var acaoNome = a.getAttribute('data-g-acao');
    if (topo.tipo !== 'recorrencia' && deTerceiros(Q.conta(topo.tipo === 'conta' ? topo.id : (Q.titulo(topo.id) || {}).contaId))) return;   /* FIN-43: só visualização */
    if (topo.tipo === 'conta') {
      var c = Q.conta(topo.id);
      if (acaoNome === 'add-titulo') adicionarTitulo(c);
      if (acaoNome === 'modalidade') alterarModalidade(c);
      if (acaoNome === 'cancelar-conta') cancelar({ tipo: 'conta', id: c.id });
    } else if (topo.tipo === 'titulo') {
      var t = Q.titulo(topo.id);
      if (acaoNome === 'receber') registrarRecebimento(t);
      if (acaoNome === 'editar') editarTitulo(t);
      if (acaoNome === 'desconto') aplicarDesconto(t);
      if (acaoNome === 'cancelar-titulo') cancelar({ tipo: 'titulo', id: t.id });
    } else {
      var r = Q.recorrencia(topo.id);
      if (acaoNome === 'editar-rec') editarRecorrencia(r);
      if (acaoNome === 'vencimento-rec') alterarVencimento(r);
      if (acaoNome === 'encerrar-rec') encerrar(r);
    }
  }

  /* =====================================================================
     PARA O CASO: resumo, tabela de parcelas e menu ⋮ (CON-25, CON-29)
     ===================================================================== */
  function resumo(contas) {
    var r = { recebido: 0, emAberto: 0, vencido: 0, total: 0 };
    contas.forEach(function (c) {
      r.recebido += centavos(c.recebido);
      if (c.cancelado) return;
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
  /* Painel de lançamentos de uma origem (caso ou processo) — 11/12/2026: o mesmo HTML no caso e no processo.
     cobr: F.consultarCobrancasPorOrigem(...).cobrancas (já filtradas). op: { pode, abertos, texto, botoes, vazio, mostrarProcesso } */
  function painelOrigem(cobr, op) {
    op = op || {};
    var kpi = function (rotulo, valor, legenda, cls) { return '<div class="nj-kpi"><div class="nj-kpi-label">' + rotulo + '</div><div class="nj-kpi-value ' + (cls || '') + '">' + valor + '</div><div class="nj-kpi-caption">' + legenda + '</div></div>'; };
    var todas = cobr.reduce(function (a, c) { return a.concat(c.titulos); }, []);
    var receitas = resumo(todas.filter(function (t) { return t.tipoValor !== 'terceiros'; }));
    var terc = todas.filter(function (t) { return t.tipoValor === 'terceiros'; }), rt = resumo(terc), pode = !!op.pode, abertos = op.abertos || {};
    var html = '<div class="nj-kpi-grid nj-fin-kpis" data-regra="CON-29">' +
        kpi('Recebido', din(receitas.recebido), 'Do total de ' + din(receitas.total), receitas.recebido > 0 ? 'nj-text-success' : '') +
        kpi('Em aberto', din(receitas.emAberto), 'A vencer', receitas.emAberto > 0 ? 'nj-text-info' : '') +
        kpi('Vencido', din(receitas.vencido), receitas.vencido > 0 ? 'Cobrar o cliente' : 'Nada vencido', receitas.vencido > 0 ? 'nj-text-danger' : '') +
        (terc.length ? kpi('Valor do cliente', din(rt.recebido) + ' <small>de ' + din(rt.total) + '</small>', 'Não é receita do escritório') : kpi('Valor do cliente', '—', 'Nenhum lançado')) +
      '</div>' +
      '<div class="nj-row" style="flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:20px 0 12px">' +
        '<p class="nj-field-help" style="margin:0;flex:1;min-width:260px">' + (op.texto || '') + '</p>' +
        '<div class="nj-row" style="gap:8px">' + (op.botoes || '') + '</div></div>';
    if (!cobr.length) return html + '<div class="nj-empty"><span class="material-icons">account_balance_wallet</span><div class="nj-empty-text">' + (op.vazio || 'Nenhuma conta.') + '</div></div>';
    cobr.slice().sort(function (a, b) { var va = (a.titulos[0] || {}).vencimento || '', vb = (b.titulos[0] || {}).vencimento || ''; return va < vb ? -1 : 1; }).forEach(function (cb) {
      var rec = cb.referencia.tipo === 'recorrencia', id = cb.referencia.id;
      var obj = rec ? Q.recorrencia(id) : Q.conta(id); if (!obj) return;
      var natureza = obj.natureza || (cb.titulos[0] || {}).natureza || 'Outros', grupo = cb.origem.grupo;
      var cancelada = !rec && Q.contaCancelada(obj), terceiros = obj.tipoValor === 'terceiros';
      var titulo = String(obj.descricao || natureza).split(' · Caso ')[0];
      var proc = op.mostrarProcesso && obj.origem && obj.origem.processo ? obj.origem.processo : '';
      var meta = rec ? 'Recorrência ' + esc(String(obj.periodicidade || '').toLowerCase()) + ' · ' + din(obj.valor) + ' · ' + esc(cb.situacao) +
          (cb.ocorrenciasPrevistas.length ? ' · próximas: ' + cb.ocorrenciasPrevistas.slice(0, 3).map(function (x) { return dt(x.venc); }).join(', ') : '')
        : esc(obj.id) + ' · lançada em ' + dt(obj.criadaEm) + ' · total ' + din(Q.totalAtivo(obj)) + (terceiros ? ' · recebedor ' + (((cb.titulos[0] || {}).recebedor === 'cliente') ? 'cliente' : 'escritório') : '');
      if (obj.pessoa && obj.pessoaClienteId !== obj.clienteId) meta += ' · devedor ' + esc(obj.pessoa);
      var acoes = '<button class="nj-btn nj-btn--text" type="button" data-caso-detalhe="' + (rec ? 'recorrencia' : 'conta') + ':' + esc(id) + '"><span class="material-icons">visibility</span>Detalhes</button>' +
        (pode && !rec && !cancelada && !terceiros ? '<button class="nj-btn nj-btn--text" type="button" data-caso-addtit="' + esc(id) + '"><span class="material-icons">add</span>Adicionar parcela</button>' : '') +
        /* valor do cliente lançado por engano: pode ser cancelado enquanto não houver entrada (FIN-43) */
        (pode && !rec && !cancelada && (!terceiros || !(Q.recebidoConta(obj) > 0)) ? '<button class="nj-btn nj-btn--text nj-btn--danger" type="button" data-caso-cancelar="' + esc(id) + '"><span class="material-icons">block</span>Cancelar conta</button>' : '');
      var chave = (rec ? 'rec:' : 'conta:') + id;
      html += '<details class="nj-fin-painel' + (cancelada ? ' is-muted' : '') + '" data-fin-painel="' + esc(chave) + '"' + (abertos[chave] ? ' open' : '') + '>' +
        '<summary><div class="nj-fin-painel-tit">' + chipNatureza(natureza, grupo) + (titulo !== natureza ? ' <b>' + esc(titulo) + '</b>' : '') +
            (proc ? ' <span class="nj-chip" data-tip="Conta ligada a este processo"><span class="material-icons" style="font-size:14px">gavel</span>' + esc(proc) + '</span>' : '') +
            (terceiros ? ' <span class="nj-chip" data-tip="Entrada e repasse em Financeiro › Valores de clientes.">Valor de terceiros</span>' : '') +
            (cancelada ? ' <span class="nj-chip">Cancelada</span>' : '') +
            '<div class="nj-field-help" style="margin-top:4px">' + meta + '</div></div>' +
          '<div class="nj-fin-painel-res">' + resumoHtml(cb.titulos) + '</div></summary>' +
        '<div class="nj-fin-painel-corpo"><div class="nj-row nj-fin-painel-acoes">' + acoes + '</div>' +
          '<div data-regra="CON-29">' + tabela(cb.titulos, { semNatureza: true }) + '</div></div></details>';
    });
    return html;
  }
  function tabela(contas, op) {
    op = op || {};
    if (!contas.length) return '<p class="nj-field-help">Nenhuma parcela.</p>';
    return '<div class="nj-table-wrap nj-table-wrap--flat"><table class="nj-table nj-fin-table"><thead><tr>' + (op.semNatureza ? '' : '<th>Natureza</th>') + '<th>Parcela</th><th>Vencimento</th>' +
      '<th class="nj-num">Valor</th><th class="nj-num">Recebido</th><th class="nj-num">Saldo</th><th>Recebedor</th><th>Situação</th>' +
      (op.semAcoes ? '' : '<th class="nj-col-actions"></th>') + '</tr></thead><tbody>' +
      contas.map(function (c) {
        return '<tr class="' + (c.cancelado ? 'is-muted' : '') + (op.semAcoes ? '' : ' is-clickable') + '" data-fin-linha="' + esc(c.id) + '">' +
          (op.semNatureza ? '' : '<td data-label="Natureza">' + chipNatureza(c.natureza, c.grupo) + '</td>') +
          '<td data-label="Parcela">' + c.numero + '/' + c.totalParcelas + '</td>' +
          '<td data-label="Vencimento"' + (c.atrasada ? ' class="nj-text-danger"' : '') + '>' + dt(c.vencimento) + '</td>' +
          '<td data-label="Valor" class="nj-num">' + din(c.valor) + '</td>' +
          '<td data-label="Recebido" class="nj-num">' + din(c.recebido) + '</td>' +
          '<td data-label="Saldo" class="nj-num">' + din(c.saldo) + '</td>' +
          '<td data-label="Recebedor">' + (RECEBEDORES[c.recebedor] || '—') + '</td>' +
          '<td data-label="Situação">' + chipSituacao(c) + '</td>' +
          (op.semAcoes ? '' : '<td data-label="" class="nj-col-actions"><button class="nj-icon-btn" type="button" data-fin-conta="' + esc(c.id) + '" aria-label="Ações da parcela ' + c.numero + '" data-tip="Ações da parcela"><span class="material-icons">more_vert</span></button></td>') +
          '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  /* Menu ⋮ de um título (no caso e nas listas). Depois de cada ação, aoAlterar(texto) */
  function menuTitulo(ancora, tituloId, aoAlterar) {
    var t = Q.titulo(tituloId); if (!t) return;
    var L = lexDoTitulo(t), itens = [];
    function feito(p) { p.then(function (r) { if (r && aoAlterar) aoAlterar(r); }); }
    if (deTerceiros(Q.conta(t.contaId))) {                                       /* FIN-43: valor do cliente — só visualização */
      itens.push({ icone: 'receipt_long', texto: 'Ver detalhes e histórico', acao: function () { abrirGaveta('titulo', t.id, { nova: true }); } });
      if (!/valores-clientes\.html/.test(location.pathname)) itens.push({ icone: 'event_available', texto: 'Registrar entrada ou repasse em Valores de clientes', acao: function () { NJ.abrirAba('paginas/valores-clientes.html'); } });
      NJ.abrirMenu(ancora, itens); return;
    }
    if (!t.cancelado && Q.saldo(t) > 0) itens.push({ icone: 'payments', texto: L.registrar, acao: function () { feito(registrarRecebimento(t)); } });
    if (!t.cancelado) itens.push({ icone: 'edit', texto: 'Editar valor ou vencimento', acao: function () { feito(editarTitulo(t)); } },
      { icone: 'percent', texto: 'Aplicar desconto', acao: function () { feito(aplicarDesconto(t)); } });
    itens.push({ icone: 'receipt_long', texto: 'Detalhes, ' + L.recebimentos.toLowerCase() + ' e auditoria', acao: function () { abrirGaveta('titulo', t.id, { nova: true }); } });
    if (!t.cancelado) itens.push('-', { icone: 'block', texto: 'Cancelar título', perigo: true, acao: function () { feito(cancelar({ tipo: 'titulo', id: t.id })); } });
    NJ.abrirMenu(ancora, itens);
  }
  /* Liga as tabelas de parcelas de um painel do caso. aoAlterar(texto) registra no histórico do caso. */
  function ligar(painel, aoAlterar) {
    configurar({ aoAlterar: function (texto) { aoAlterar(texto || 'Financeiro atualizado.'); } });
    painel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fin-conta]');
      if (b) { menuTitulo(b, b.getAttribute('data-fin-conta')); return; }
      var tr = e.target.closest('tr[data-fin-linha].is-clickable');
      if (tr) abrirGaveta('titulo', tr.getAttribute('data-fin-linha'), { nova: true });
    });
  }

  /* ---------- Formulário genérico em modal (usado pelo caso para envio/cancelamento de lançamento) ---------- */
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
        form.querySelectorAll('.nj-field').forEach(function (w) { w.classList.remove('has-error'); var m = w.querySelector('.nj-field-error'); if (m) m.classList.add('nj-hidden'); });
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

  window.NJFinUI = {
    /* comuns */
    RECEBEDORES: RECEBEDORES, mascaraMoeda: mascaraMoeda, lerMoeda: lerMoeda, moedaCampo: moedaCampo, inputMoeda: inputMoeda,
    chip: chip, chipRecorrencia: chipRecorrencia, chipSituacao: chipSituacao, chipNatureza: chipNatureza, configurar: configurar,
    /* caso */
    resumo: resumo, resumoHtml: resumoHtml, tabela: tabela, painelOrigem: painelOrigem, ligar: ligar, formulario: formulario, menuTitulo: menuTitulo,
    /* gavetas e ações */
    abrirGaveta: abrirGaveta, fecharGaveta: fecharGaveta, registrarGaveta: registrarGaveta, atualizarGaveta: function () { if (gaveta.aberta) desenharGaveta(); },
    novaConta: novaConta, adicionarTitulo: adicionarTitulo, alterarModalidade: alterarModalidade, editarTitulo: editarTitulo, aplicarDesconto: aplicarDesconto,
    registrarRecebimento: registrarRecebimento, estornar: estornar, cancelar: cancelar,
    novaRecorrencia: novaRecorrencia, editarRecorrencia: editarRecorrencia, alterarVencimento: alterarVencimento, encerrar: encerrar, antecipar: antecipar
  };
})();
