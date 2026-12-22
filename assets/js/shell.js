/* =========================================================================
   NextJuri — shell do protótipo
   Monta sidebar + barra superior em todas as páginas. O MENU EXISTE SÓ AQUI.
   Também oferece utilitários comuns (window.NJ): armazenamento, tema,
   modais, menus, dicas, notificações rápidas, máscaras e formatação.

   Como usar numa página:
     <head> ... tokens.css, base.css, mock-data.js, shell.js (nesta ordem) </head>
     <body data-page="id-do-item-do-menu">
       <main class="nj-main"> ...conteúdo... </main>
       (modais .nj-modal-backdrop podem ficar soltos no body)
     </body>

   Equivalente Blazor: MainLayout.razor + NavMenu.razor + serviços
   (ISnackbar, IDialogService, preferência de tema/sidebar no localStorage).
   ========================================================================= */
(function () {
  'use strict';

  /* ---------- Raiz do protótipo (funciona abrindo direto do disco) ---------- */
  var script = document.currentScript;
  var ROOT = script ? script.src.replace(/assets\/js\/shell\.js.*$/, '') : './';

  /* ---------- Área de trabalho com abas (GER-07) ----------
     index.html (data-area) = área de trabalho: menu, barra de abas e uma tela por aba.
     Cada tela (paginas/*.html) roda DENTRO de uma aba (EMBUTIDA): sem menu e sem topo próprios.
     Abrir uma tela direto pelo arquivo leva para a área de trabalho, já com ela numa aba. */
  var EMBUTIDA = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  var AREA = !!(script && script.hasAttribute('data-area'));
  var REDIRECIONANDO = false;
  if (!EMBUTIDA && !AREA) {
    REDIRECIONANDO = true;
    document.documentElement.style.visibility = 'hidden';
    var relativo = location.href.split('#')[0].replace(ROOT, '');
    location.replace(ROOT + 'index.html?abrir=' + encodeURIComponent(relativo));
  }
  if (EMBUTIDA) {
    document.documentElement.classList.add('is-embutida');
    /* tabela empilhada etc. seguem a largura da JANELA (informada pela área de trabalho), não só da aba */
    try { if (JSON.parse(localStorage.getItem('nextjuri.janelaEstreita'))) document.documentElement.classList.add('nj-janela-estreita'); } catch (e) { /* ignora */ }
  }
  if (AREA && !EMBUTIDA) document.documentElement.classList.add('is-area');
  function relativoAtual() { return location.href.split('#')[0].replace(ROOT, ''); }
  function postarTopo(msg) { try { msg.nj = true; window.parent.postMessage(msg, '*'); } catch (e) { /* ignora */ } }

  /* ---------- MENU (único lugar) — mapa em regras-de-negocio/00-indice-e-mapa.md ---------- */
  /* grupo: null = itens sem rótulo de grupo. Clientes e Casos e Processos (antes "Contratos", 03/12/2026). */
  var MENU = [
    { grupo: null, itens: [
      { id: 'crm',       rotulo: 'CRM',       icone: 'view_kanban', href: 'paginas/crm-leads.html' },   /* 17/12/2026 — crm.md (CRM-xx) */
      { id: 'clientes',  rotulo: 'Clientes',  icone: 'people',      href: 'paginas/clientes.html' },
      { id: 'contratos', rotulo: 'Casos e Processos', icone: 'cases', href: 'paginas/contratos.html' }
    ]},
    /* Financeiro (07/12/2026): migrado do laboratório FinancialModule — regras em financeiro.md (FIN-xx).
       Os três itens usam a permissão "financeiro" (ACE-04). */
    { grupo: 'Financeiro', itens: [
      { id: 'financeiro-receber',      rotulo: 'Contas a receber', icone: 'payments',     href: 'paginas/contas-receber.html' },
      { id: 'financeiro-pagar',        rotulo: 'Contas a pagar',   icone: 'receipt_long', href: 'paginas/contas-pagar.html' },
      { id: 'financeiro-recorrencias', rotulo: 'Recorrências',     icone: 'autorenew',    href: 'paginas/recorrencias.html' },
      { id: 'financeiro-clientes',     rotulo: 'Valores de clientes', icone: 'event_available', href: 'paginas/valores-clientes.html' }   /* FIN-43 */
    ]}
  ];

  /* ---------- PERFIS E PERMISSÕES (ACE-01 e ACE-04) ---------- */
  var PERFIS = [
    { id: 'administrador', rotulo: 'Administrador' },
    { id: 'advogado',      rotulo: 'Advogado' },
    { id: 'estagiario',    rotulo: 'Estagiário' }
  ];
  var PERMISSOES = {
    administrador: ['painel', 'agenda', 'crm', 'clientes', 'contratos', 'processos', 'modelos', 'financeiro', 'configuracoes'],
    advogado:      ['painel', 'agenda', 'crm', 'clientes', 'contratos', 'processos', 'modelos', 'financeiro'],
    estagiario:    ['painel', 'agenda', 'crm', 'clientes', 'processos', 'modelos']
  };
  function itemDoPrototipo(id) {
    return MENU.some(function (g) { return g.prototipo && g.itens.some(function (i) { return i.id === id; }); });
  }

  /* ---------- Áreas jurídicas (lista única do sistema: casos, processos e financeiro) ----------
     Padrões + as cadastradas pelos usuários ("Cadastrar nova área…"), sem repetir (ignora maiúsculas e acentos). */
  var AREAS_PADRAO = ['Previdenciário', 'Trabalhista', 'Cível', 'Família', 'Tributário', 'Empresarial', 'Consumidor', 'Criminal', 'Imobiliário'];
  function chaveArea(t) { return String(t || '').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function areasJuridicas() {
    var lista = AREAS_PADRAO.slice();
    (store.get('areas.extras', []) || []).forEach(function (a) { if (a && !lista.some(function (x) { return chaveArea(x) === chaveArea(a); })) lista.push(a); });
    return lista;
  }
  function cadastrarArea(nome) {
    nome = String(nome || '').trim().replace(/\s+/g, ' ');
    if (!nome) return '';
    var igual = areasJuridicas().filter(function (a) { return chaveArea(a) === chaveArea(nome); })[0];
    if (igual) return igual;
    var extras = store.get('areas.extras', []) || [];
    extras.push(nome); store.set('areas.extras', extras);
    return nome;
  }

  /* ---------- Armazenamento (localStorage com try/catch) ---------- */
  var PREFIX = 'nextjuri.';
  var store = {
    get: function (chave, padrao) {
      try {
        var v = window.localStorage.getItem(PREFIX + chave);
        return v === null ? padrao : JSON.parse(v);
      } catch (e) { return padrao; }
    },
    set: function (chave, valor) {
      try { window.localStorage.setItem(PREFIX + chave, JSON.stringify(valor)); return true; }
      catch (e) { return false; }
    },
    remove: function (chave) {
      try { window.localStorage.removeItem(PREFIX + chave); } catch (e) { /* ignora */ }
    }
  };
  /* GER-08 (09/12/2026): o protótipo começa ZERADO (como um escritório novo). Os exemplos entram pelo menu do perfil
     ("Restaurar dados de exemplo" ou "Carregar exemplo: …"). "dadosZerados" ausente = primeira abertura. */
  if (store.get('dadosZerados', null) === null && store.get('clientes', null) === null) {
    ['clientes', 'contratos', 'processos', 'contasReceber'].forEach(function (k) { store.set(k, []); });
    store.set('dadosZerados', true);
  }

  /* Perfil "logado" (no protótipo, escolhido pelo seletor de teste) */
  var perfilAtual = store.get('perfil', 'administrador');
  if (!PERMISSOES[perfilAtual]) perfilAtual = 'administrador';
  function pode(idModulo) {
    var chave = /^financeiro-/.test(idModulo) ? 'financeiro' : idModulo;          /* itens do menu Financeiro → permissão "financeiro" */
    return itemDoPrototipo(chave) || PERMISSOES[perfilAtual].indexOf(chave) >= 0;
  }
  function perfilRestrito() { return PERMISSOES[perfilAtual].length < PERMISSOES.administrador.length; }

  /* ---------- Aplica tema e sidebar ANTES de desenhar (evita piscar) ---------- */
  var html = document.documentElement;
  function temaInicial() {
    var salvo = store.get('tema', null);
    if (salvo === 'claro' || salvo === 'escuro') return salvo;
    try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'; }
    catch (e) { return 'claro'; }
  }
  function aplicarTema(t) {
    html.classList.toggle('theme-dark', t === 'escuro');
    html.classList.toggle('theme-light', t !== 'escuro');
  }
  aplicarTema(temaInicial());
  if (store.get('sidebarRecolhida', false)) html.classList.add('is-sidebar-mini');
  if (store.get('anotacoes', false)) html.classList.add('nj-annot');

  /* ---------- Utilitários de DOM ---------- */
  function el(tag, attrs, filhos) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f) n.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return n;
  }
  function icon(nome, cls) { return el('span', { class: 'material-icons' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true', text: nome }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Logo: usa o PNG de assets/img; se não existir, cai para o logotipo em texto */
  function logo(arquivo, cls, fallback) {
    var img = el('img', { src: ROOT + 'assets/img/' + arquivo, alt: 'NextJuri', class: cls });
    img.addEventListener('error', function () { img.replaceWith(fallback()); });
    return img;
  }
  function wordmark() { return el('span', { class: 'nj-wordmark', html: 'Next<b>Juri</b>' }); }
  function monogram() { return el('span', { class: 'nj-monogram nj-logo-icon', text: 'N' }); }

  /* ---------- Formatação (máscaras só na exibição) ---------- */
  var TZ = 'America/Sao_Paulo';
  function digitos(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  var fmt = {
    cpf: function (v) { var d = digitos(v); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : d; },
    cnpj: function (v) { var d = digitos(v); return d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : d; },
    documento: function (v) { var d = digitos(v); return d.length === 14 ? fmt.cnpj(d) : fmt.cpf(d); },
    telefone: function (v) {
      var d = digitos(v);
      if (d.length === 11) return d.replace(/(\d{2})(\d)(\d{4})(\d{4})/, '($1) $2 $3-$4');
      if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
      return d;
    },
    cep: function (v) { var d = digitos(v); return d.length === 8 ? d.replace(/(\d{5})(\d{3})/, '$1-$2') : d; },
    data: function (v) {
      if (!v) return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { var p = v.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
      try { return new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(v)); }
      catch (e) { return String(v); }
    },
    dataHora: function (v) {
      if (!v) return '';
      try {
        var d = new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(v) ? v : v + '-03:00');
        var dia = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
        var hora = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
        return dia + ' às ' + hora;
      } catch (e) { return String(v); }
    },
    dinheiro: function (v) {
      try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v) || 0); }
      catch (e) { return 'R$ ' + v; }
    },
    digitos: digitos
  };

  /* ---------- Notificações rápidas (snackbar) ---------- */
  function toast(texto, tipo) {
    if (tipo === 'error' && Date.now() < silencioErro) return;   /* o aviso de conflito (GER-09) já explicou o motivo */
    var host = document.querySelector('.nj-snackbar-host');
    if (!host) { host = el('div', { class: 'nj-snackbar-host', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(host); }
    var t = tipo || 'success';
    var ic = { success: 'check_circle', warning: 'warning', error: 'error', info: 'info' }[t] || 'info';
    var s = el('div', { class: 'nj-snackbar nj-snackbar--' + t }, [icon(ic), el('span', { text: texto })]);
    host.appendChild(s);
    setTimeout(function () { s.remove(); }, 4000);
  }

  /* ---------- Modais ---------- */
  var modal = {
    open: function (id) {
      var m = document.getElementById(id); if (!m) return;
      m.classList.add('is-open');
      var foco = m.querySelector('input, select, textarea, button:not(.nj-icon-btn)');
      if (foco) setTimeout(function () { foco.focus(); }, 30);
    },
    close: function (id) { var m = document.getElementById(id); if (m) m.classList.remove('is-open'); }
  };
  /* Confirmação (exclusões etc.). Retorna Promise<boolean>. */
  /* Chaves com dados cadastrados (usadas por "Restaurar" e "Zerar") */
  var CHAVES_DADOS = ['clientes', 'clientes.filtros', 'contratos', 'contratos.filtros', 'contasReceber', 'financeiro', 'financeiro.filtros.receber',
    'financeiro.filtros.pagar', 'financeiro.filtros.recorrencias', 'financeiro.valoresClientes', 'areas.extras', 'processos', 'processos.filtros', 'dev.registro', 'abas'];
  /* Apaga o conteúdo dos arquivos guardados no navegador (IndexedDB) */
  function limparArquivos(depois) {
    var feito = false; function fim() { if (!feito) { feito = true; depois(); } }
    setTimeout(fim, 1500);
    try {
      var req = window.indexedDB.open('nextjuri-arquivos', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('conteudos'); };
      req.onsuccess = function () {
        try { var tx = req.result.transaction('conteudos', 'readwrite'); tx.objectStore('conteudos').clear(); tx.oncomplete = fim; tx.onerror = fim; }
        catch (e) { fim(); }
      };
      req.onerror = fim;
    } catch (e) { fim(); }
  }
  function carregarExemplo(qual) {
    function aplicar() {
      var pacote = window.NJ_DADOS_EXEMPLO && window.NJ_DADOS_EXEMPLO[qual];
      if (!pacote) { toast('Não foi possível ler os dados de exemplo.', 'error'); return; }
      confirmar({ titulo: pacote.nome + '?', texto: pacote.descricao + ' Tudo o que está cadastrado neste protótipo será substituído. Tema, menu e perfil continuam como estão.', botao: 'Carregar', perigo: true })
        .then(function (ok) {
          if (!ok) return;
          CHAVES_DADOS.forEach(store.remove);
          Object.keys(pacote.chaves).forEach(function (k) { store.set(k, pacote.chaves[k]); });
          store.remove('dev.registro'); store.set('avisoPerfil', null);
          limparArquivos(function () { window.location.reload(); });
        });
    }
    if (window.NJ_DADOS_EXEMPLO) return aplicar();
    var sc = document.createElement('script'); sc.src = ROOT + 'assets/js/dados-exemplo.js';
    sc.onload = aplicar; sc.onerror = function () { toast('Não foi possível ler os dados de exemplo.', 'error'); };
    document.head.appendChild(sc);
  }
  function confirmar(op) {
    op = op || {};
    return new Promise(function (resolve) {
      var fundo = el('div', { class: 'nj-modal-backdrop is-open', role: 'dialog', 'aria-modal': 'true' });
      function fim(r) { fundo.remove(); resolve(r); }
      var caixa = el('div', { class: 'nj-modal nj-modal--small' }, [
        el('div', { class: 'nj-modal-header' }, [
          el('div', { class: 'nj-modal-heading' }, [el('div', { class: 'nj-modal-title', text: op.titulo || 'Confirmar' })])
        ]),
        el('div', { class: 'nj-modal-body', text: op.texto || '' }),
        el('div', { class: 'nj-modal-footer' }, [
          el('button', { class: 'nj-btn nj-btn--secondary', type: 'button', text: op.cancelar || 'Cancelar', onclick: function () { fim(false); } }),
          el('span', { class: 'nj-spacer' }),
          el('button', { class: 'nj-btn ' + (op.perigo ? 'nj-btn--danger-filled' : 'nj-btn--primary'), type: 'button', text: op.botao || 'Confirmar', onclick: function () { fim(true); } })
        ])
      ]);
      fundo.appendChild(caixa);
      document.body.appendChild(fundo);
    });
  }

  /* ---------- Menu suspenso ----------
     itens: [{ icone, texto, acao, perigo }, '-' (divisor), { titulo }, { html }] */
  var menuAberto = null;
  function fecharMenu() { if (menuAberto) { menuAberto.remove(); menuAberto = null; } }
  function abrirMenu(ancora, itens) {
    fecharMenu();
    var m = el('div', { class: 'nj-menu', role: 'menu' });
    itens.forEach(function (it) {
      if (it === '-') { m.appendChild(el('div', { class: 'nj-menu-divider' })); return; }
      if (it.titulo) { m.appendChild(el('div', { class: 'nj-menu-title', text: it.titulo })); return; }
      if (it.html) { m.appendChild(el('div', { html: it.html })); return; }
      m.appendChild(el('button', {
        class: 'nj-menu-item' + (it.perigo ? ' nj-menu-item--danger' : ''), type: 'button', role: 'menuitem',
        onclick: function () { fecharMenu(); if (it.acao) it.acao(); }
      }, [it.icone ? icon(it.icone) : null, el('span', { text: it.texto })]));
    });
    document.body.appendChild(m);
    var r = ancora.getBoundingClientRect();
    var w = m.offsetWidth, h = m.offsetHeight;
    var left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8);
    var top = r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
    m.style.left = left + 'px'; m.style.top = top + 'px';
    menuAberto = m;
    return m;
  }
  document.addEventListener('mousedown', function (e) {
    if (menuAberto && !menuAberto.contains(e.target)) fecharMenu();
  });

  /* ---------- Dica (tooltip): qualquer elemento com data-tip ---------- */
  var tip = null;
  function mostrarDica(alvo) {
    var texto = alvo.getAttribute('data-tip');
    if (alvo.hasAttribute('data-tip-mini') && !html.classList.contains('is-sidebar-mini')) return;
    if (!texto) return;
    esconderDica();
    tip = el('div', { class: 'nj-tooltip', role: 'tooltip', text: texto });
    document.body.appendChild(tip);
    var r = alvo.getBoundingClientRect();
    var lateral = alvo.closest('.nj-sidebar');
    var left, top;
    if (lateral) { left = r.right + 8; top = r.top + (r.height - tip.offsetHeight) / 2; }
    else { left = r.left + (r.width - tip.offsetWidth) / 2; top = r.bottom + 6; }
    left = Math.min(Math.max(8, left), window.innerWidth - tip.offsetWidth - 8);
    if (top + tip.offsetHeight > window.innerHeight - 8) top = r.top - tip.offsetHeight - 6;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  function esconderDica() { if (tip) { tip.remove(); tip = null; } }
  document.addEventListener('mouseover', function (e) {
    var a = e.target.closest && e.target.closest('[data-tip]');
    if (a) mostrarDica(a); else esconderDica();
  });
  document.addEventListener('focusin', function (e) { var a = e.target.closest && e.target.closest('[data-tip]'); if (a) mostrarDica(a); });
  document.addEventListener('focusout', esconderDica);
  window.addEventListener('scroll', esconderDica, true);

  /* ---------- Anotações de regra (data-regra) ---------- */
  var camada = null, agendado = false, contagemAba = 0;
  function contarRegras() { return document.querySelectorAll('[data-regra]').length; }
  function desenharAnotacoes() {
    agendado = false;
    if (!camada) return;
    camada.innerHTML = '';
    if (!html.classList.contains('nj-annot')) return;
    var sx = window.scrollX, sy = window.scrollY;
    var regras = window.NJ_REGRAS || {};
    document.querySelectorAll('[data-regra]').forEach(function (alvo) {
      var r = alvo.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return; // invisível
      var codigos = alvo.getAttribute('data-regra');
      var desc = codigos.split(/[\s,]+/).map(function (c) { return regras[c] ? c + ': ' + regras[c] : null; }).filter(Boolean).join('\n');
      var tag = el('span', { class: 'nj-regra-tag', text: codigos });
      if (desc) tag.setAttribute('title', desc);
      tag.style.left = (r.left + sx) + 'px';
      tag.style.top = Math.max(0, r.top + sy - 14) + 'px';
      camada.appendChild(tag);
    });
  }
  function agendarAnotacoes() { if (!agendado) { agendado = true; requestAnimationFrame(desenharAnotacoes); } }
  function alternarAnotacoes(btn) {
    var on = !html.classList.contains('nj-annot');
    html.classList.toggle('nj-annot', on);
    store.set('anotacoes', on);
    enviarAbas({ tipo: 'anotacoes', valor: on });
    atualizarBotaoAnotacoes(btn);
    agendarAnotacoes();
  }
  function atualizarBotaoAnotacoes(btn) {
    if (!btn) return;
    var on = html.classList.contains('nj-annot');
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.querySelector('.nj-btn-label-wide').textContent = (on ? 'Ocultar' : 'Mostrar') + ' anotações';
    btn.querySelector('.nj-annot-count').textContent = '(' + (contarRegras() + contagemAba) + ')';
  }

  /* =====================================================================
     GER-09 (10/12/2026) — O MESMO REGISTRO EM MAIS DE UM LUGAR
     1) Não abre o mesmo caso/cliente/processo em duas abas: vai para a aba que já tem.
     2) Cada registro tem versão. Salvar a partir de uma versão antiga é bloqueado (nada é sobrescrito).
        BACKEND: o PUT envia a versão lida (If-Match / campo versao); diferente da do banco → 409 Conflict.
     3) Se o registro mudar em outro lugar: sem edição em andamento, a tela recarrega sozinha e avisa;
        com edição, aparece uma faixa. Aqui o aviso vem do evento "storage" do navegador; no sistema real,
        do servidor (WebSocket/SignalR ou SSE publicando "caso.atualizado { id, versao, por }").
     ===================================================================== */
  /* ---------- Módulo único de eventos (GER-09) ----------
     As telas só fazem NJ.eventos.on('caso.atualizado', fn). Hoje a fonte é o evento "storage" do navegador (outras abas)
     e a volta para a tela; na fase 2 passa a ser a conexão SignalR, sem mudar as telas:
       conexao.on('evento', function (e) { NJ.eventos.emitir(e.tipo, e); });
     Contrato do evento: { tipo, escritorioId, entidade, id, versao, por, em } — nunca os dados do registro. */
  var EVENTO_DA_CHAVE = { contratos: 'caso.atualizado', processos: 'processo.atualizado', clientes: 'cliente.atualizado', financeiro: 'financeiro.alterado' };
  var eventos = (function () {
    var ouvintes = {};
    function on(tipo, fn) { (ouvintes[tipo] = ouvintes[tipo] || []).push(fn); return function () { ouvintes[tipo] = ouvintes[tipo].filter(function (f) { return f !== fn; }); }; }
    function emitir(tipo, dados) {
      (ouvintes[tipo] || []).concat(ouvintes['*'] || []).forEach(function (fn) { try { fn(dados || {}, tipo); } catch (e) { if (window.console) console.error(e); } });
    }
    return { on: on, emitir: emitir };
  })();
  if (!(AREA && !EMBUTIDA)) {
    window.addEventListener('storage', function (e) {
      if (!e.key) { Object.keys(EVENTO_DA_CHAVE).forEach(function (k) { eventos.emitir(EVENTO_DA_CHAVE[k], { origem: 'outra-aba', entidade: k }); }); return; }
      var k = e.key.indexOf(PREFIX) === 0 ? e.key.slice(PREFIX.length) : '';
      if (EVENTO_DA_CHAVE[k]) eventos.emitir(EVENTO_DA_CHAVE[k], { origem: 'outra-aba', entidade: k });
    });
    window.addEventListener('focus', function () { eventos.emitir('tela.voltou', { origem: 'foco' }); });
  }
  var ROTULO_REGISTRO = { contratos: 'caso', processos: 'processo', clientes: 'cliente' };
  var versoesGravadas = {}, silencioErro = 0, descartando = false, vigia = null;
  function chaveRegistro(url) { var m = String(url || '').match(/^([^?#]*\.html)\?(?:[^#]*&)?id=(\d+)/); return m ? m[1].replace(/^.*\//, '') + '#' + m[2] : ''; }
  /* ---------- Gravação com versão e mescla de três vias (GER-09, 11/12/2026) ----------
     Cada registro carregado leva "_base" (como estava ao ser lido; nunca é gravado). Ao salvar:
     - ninguém mudou desde a leitura → grava direto;
     - mudou em outro lugar → junta: campo que só eu mudei entra; campo que só o outro mudou fica; itens de coleções
       (evoluções, arquivos, histórico) são juntados um a um — incluir não conflita com nada;
     - o MESMO campo (ou o mesmo item) mudou dos dois lados → nada é gravado e abre a revisão "meu valor × valor atual".
     BACKEND: equivale ao 409 com o registro atual no corpo; a revisão reenvia com a versão nova. */
  var IGNORAR_NA_MESCLA = { _base: 1, versao: 1, versaoEm: 1, atualizadoEm: 1 };
  function json(v) { return JSON.stringify(v === undefined ? null : v); }
  function semBase(o) { var c = {}; Object.keys(o || {}).forEach(function (k) { if (k !== '_base') c[k] = o[k]; }); return c; }
  function marcarBase(o) { if (o && typeof o === 'object') { delete o._base; o._base = JSON.stringify(o); } return o; }
  function chaveItem(it) { return it && typeof it === 'object' && it.id != null ? 'id:' + it.id : 'j:' + json(it); }
  function mesclarLista(campo, b, m, g, conflitos) {
    var mapa = function (l) { var r = {}; (l || []).forEach(function (x) { r[chaveItem(x)] = x; }); return r; };
    var B = mapa(b), M = mapa(m), G = mapa(g), res = (g || []).slice();
    (m || []).forEach(function (it) {
      var k = chaveItem(it);
      if (!B[k] && !G[k]) { res.push(it); return; }                                   /* incluído por mim */
      if (B[k] && json(it) !== json(B[k]) && G[k]) {                                  /* editado por mim */
        if (json(G[k]) === json(B[k])) res[res.indexOf(G[k])] = it;
        else if (json(G[k]) !== json(it)) conflitos.push({ campo: campo, item: k, meu: it, atual: G[k] });
      }
    });
    Object.keys(B).forEach(function (k) {                                              /* excluído por mim */
      if (!M[k] && G[k] && json(G[k]) === json(B[k])) res.splice(res.indexOf(G[k]), 1);
    });
    return res;
  }
  function mesclarGravacao(chave, ent, guardado, op) {
    op = op || {};
    var vg = guardado ? guardado.versao || 0 : 0;
    var semMudancaFora = !guardado || vg === (ent.versao || 0) || versoesGravadas[chave + ':' + ent.id] === vg;
    if (!semMudancaFora) {
      var base = null; try { base = ent._base ? JSON.parse(ent._base) : null; } catch (e) { base = null; }
      var colecoes = op.colecoes || [], ignorar = op.ignorar || {}, conflitos = [], res = semBase(guardado);
      var chaves = {}; [ent, guardado, base || {}].forEach(function (o) { Object.keys(o).forEach(function (k) { chaves[k] = 1; }); });
      Object.keys(chaves).forEach(function (k) {
        if (IGNORAR_NA_MESCLA[k] || ignorar[k]) return;
        if (colecoes.indexOf(k) >= 0 && base) { res[k] = mesclarLista(k, base[k], ent[k], guardado[k], conflitos); return; }
        var meuMudou = base ? json(ent[k]) !== json(base[k]) : json(ent[k]) !== json(guardado[k]);
        var outroMudou = base ? json(guardado[k]) !== json(base[k]) : true;
        if (!meuMudou) return;
        if (!outroMudou || json(ent[k]) === json(guardado[k])) { res[k] = ent[k]; return; }
        conflitos.push({ campo: k, meu: ent[k], atual: guardado[k] });
      });
      if (conflitos.length) { revisarConflito(chave, ent, guardado, res, conflitos, op); return null; }
      Object.keys(ent).forEach(function (k) { if (!(k in res) && k !== '_base') delete ent[k]; });
      Object.keys(res).forEach(function (k) { ent[k] = res[k]; });
      ent._mesclado = true;
    }
    ent.versao = vg + 1;
    ent.versaoEm = new Date().toISOString();
    if (ent.id) versoesGravadas[chave + ':' + ent.id] = ent.versao;
    return ent;
  }
  /* Registro novo: começa na versão 1 */
  function versionar(chave, ent) { ent.versao = 1; ent.versaoEm = new Date().toISOString(); if (ent.id) versoesGravadas[chave + ':' + ent.id] = 1; return true; }

  var ROTULO_CAMPO = { titulo: 'Título', area: 'Área jurídica', descricao: 'Descrição', observacoes: 'Observações', responsaveis: 'Responsáveis',
    prioridade: 'Prioridade', situacao: 'Situação', clienteId: 'Cliente', envolvidos: 'Outros envolvidos', etiquetas: 'Etiquetas', cobranca: 'Cobrança do caso',
    assinado: 'Contrato assinado', motivoCancelamento: 'Motivo do cancelamento', evolucoes: 'Evolução', arquivos: 'Arquivo', historico: 'Histórico',
    nome: 'Nome', fantasia: 'Nome fantasia', documento: 'CPF/CNPJ', tipo: 'Tipo de pessoa', email: 'E-mail', celular: 'Celular', telefone: 'Telefone',
    cep: 'CEP', logradouro: 'Endereço', numero: 'Número', bairro: 'Bairro', cidade: 'Cidade', uf: 'UF', status: 'Status', dataNascimento: 'Data de nascimento',
    numeroProcesso: 'Número do processo', tribunal: 'Tribunal', vara: 'Vara', comarca: 'Comarca', instancia: 'Instância', parteContraria: 'Parte contrária',
    clienteQualificacao: 'Qualificação do cliente', casoId: 'Caso', juizo: 'Juízo' };
  function valorLegivel(v) {
    if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return '(vazio)';
    if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
    if (Array.isArray(v)) return v.map(valorLegivel).join(', ');
    if (typeof v === 'object') {
      var t = v.texto || v.nome || v.titulo || v.descricao;
      if (t) return String(t).slice(0, 160) + (v.em ? ' (' + fmt.dataHora(v.em) + ')' : '');
      return Object.keys(v).length + ' informação(ões) alterada(s)';
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(String(v))) return String(v).length > 10 ? fmt.dataHora(v) : fmt.data(v);
    return String(v).slice(0, 200);
  }
  function revisarConflito(chave, ent, guardado, res, conflitos, op) {
    silencioErro = Date.now() + 2500;
    var r = ROTULO_REGISTRO[chave] || 'registro';
    var fundo = el('div', { class: 'nj-modal-backdrop is-open', role: 'dialog', 'aria-modal': 'true' });
    var linhas = conflitos.map(function (c, i) {
      var rot = (ROTULO_CAMPO[c.campo] || c.campo) + (c.item ? ' (item já existente)' : '');
      return '<div class="nj-conflito-linha"><div class="nj-conflito-campo">' + esc(rot) + '</div>' +
        '<label class="nj-conflito-op"><input type="radio" name="cf' + i + '" value="meu"><span><b>Manter o meu</b><span>' + esc(valorLegivel(c.meu)) + '</span></span></label>' +
        '<label class="nj-conflito-op"><input type="radio" name="cf' + i + '" value="atual"><span><b>Manter o atual</b><span>' + esc(valorLegivel(c.atual)) + '</span></span></label></div>';
    }).join('');
    fundo.innerHTML = '<div class="nj-modal" role="document"><div class="nj-modal-header"><div class="nj-modal-heading"><div class="nj-modal-title">Este ' + r + ' foi alterado em outra aba</div>' +
      '<div class="nj-modal-subtitle">Salvo ' + (guardado.versaoEm ? 'em ' + esc(fmt.dataHora(guardado.versaoEm)) : 'depois que esta tela foi aberta') + '. Nada foi gravado ainda.</div></div></div>' +
      '<div class="nj-modal-body"><p class="nj-field-help" style="margin:0 0 12px">As alterações que não se cruzam já foram juntadas. ' +
        (conflitos.length === 1 ? 'Este campo foi alterado' : 'Estes ' + conflitos.length + ' campos foram alterados') + ' nos dois lugares: escolha o que fica.</p>' + linhas + '</div>' +
      '<div class="nj-modal-footer"><button class="nj-btn nj-btn--secondary" type="button" data-cf-voltar>Voltar e continuar editando</button><span class="nj-spacer"></span>' +
        '<button class="nj-btn nj-btn--primary" type="button" data-cf-salvar disabled>Salvar com estas escolhas</button></div></div>';
    document.body.appendChild(fundo);
    var btn = fundo.querySelector('[data-cf-salvar]');
    fundo.addEventListener('change', function () { btn.disabled = conflitos.some(function (c, i) { return !fundo.querySelector('input[name=cf' + i + ']:checked'); }); });
    fundo.querySelector('[data-cf-voltar]').onclick = function () { fundo.remove(); toast('Nada foi salvo. Suas alterações continuam na tela.', 'info'); };
    btn.onclick = function () {
      conflitos.forEach(function (c, i) {
        var meu = fundo.querySelector('input[name=cf' + i + ']:checked').value === 'meu';
        if (!c.item) { res[c.campo] = meu ? c.meu : c.atual; return; }
        if (meu) { var l = res[c.campo] || []; var j = l.indexOf(c.atual); if (j >= 0) l[j] = c.meu; }
      });
      res.versao = guardado.versao || 0; res._base = JSON.stringify(semBase(guardado));
      var salvo = op.salvar ? op.salvar(res) : null;
      fundo.remove();
      if (!salvo) return;
      try { sessionStorage.setItem('nj-salvo-revisao:' + chaveRegistro(relativoAtual()), r); } catch (e) { /* ignora */ }
      recarregarTela();
    };
  }
  function recarregarTela() { descartando = true; location.reload(); }
  /* A tela tem alterações não salvas? Pergunta aos avisos de "sair da página" que as telas já têm */
  function temAlteracoesTela() {
    try { var ev = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(ev); return ev.defaultPrevented; }
    catch (e) { return false; }
  }
  /* A tela de detalhe informa o que mostra: NJ.vigiarRegistro({ chave: 'contratos', id: 1, versao: function () {...} }) */
  function vigiarRegistro(op) { vigia = op; }
  function conferirVigia() {
    if (!vigia || descartando) return;
    var lista = store.get(vigia.chave, null); if (!Array.isArray(lista)) return;
    var g = lista.filter(function (x) { return x.id === Number(vigia.id); })[0]; if (!g) return;
    var v = g.versao || 0;
    if (v === (Number(vigia.versao()) || 0) || versoesGravadas[vigia.chave + ':' + g.id] === v || vigia.avisada === v) return;
    var r = ROTULO_REGISTRO[vigia.chave] || 'registro';
    if (!temAlteracoesTela()) {
      try { sessionStorage.setItem('nj-atualizado:' + chaveRegistro(relativoAtual()), r); } catch (e) { /* ignora */ }
      recarregarTela(); return;
    }
    vigia.avisada = v;
    var main = document.querySelector('main') || document.body, velha = document.getElementById('nj-faixa-conflito'); if (velha) velha.remove();
    var faixa = el('div', { class: 'nj-strip nj-strip--warning nj-faixa-conflito', id: 'nj-faixa-conflito', role: 'alert' }, [icon('sync_problem'),
      el('div', { style: 'flex:1' }, [el('span', { class: 'nj-strip-title', text: 'Este ' + r + ' foi alterado em outra aba' + (g.versaoEm ? ' (' + fmt.dataHora(g.versaoEm) + ')' : '') + '.' }),
        el('span', { text: ' Suas alterações aqui ainda não foram salvas. Ao salvar, o sistema junta as duas; se o mesmo campo mudou nos dois lugares, mostra a comparação para você escolher.' })]),
      el('button', { class: 'nj-btn nj-btn--secondary', type: 'button', text: 'Recarregar e descartar as minhas', onclick: function () { recarregarTela(); } })]);
    main.insertBefore(faixa, main.firstChild);
  }
  /* Recarregar depois de um aviso não pergunta "sair da página?" (o usuário já escolheu descartar) */
  window.addEventListener('beforeunload', function (e) { if (descartando) e.stopImmediatePropagation(); }, true);

  /* ---------- Montagem do shell ---------- */
  function montar() {
    if (REDIRECIONANDO) return;
    if (EMBUTIDA) return montarEmbutida();
    var body = document.body;
    var paginaAtual = body.getAttribute('data-page') || '';
    var usuarios = (window.NJ_MOCK && window.NJ_MOCK.usuarios) || {};
    var usuario = usuarios[perfilAtual] || { nome: 'Usuário', iniciais: 'U', cargo: '' };

    /* Sidebar — só itens permitidos ao perfil (ACE-02); grupo vazio não aparece */
    var nav = el('nav', { class: 'nj-nav', 'aria-label': 'Menu principal', 'data-regra': 'ACE-02 ACE-04' });
    MENU.forEach(function (g) {
      var visiveis = g.itens.filter(function (it) { return pode(it.id); });
      if (!visiveis.length) return;
      var grupo = el('div', { class: 'nj-nav-group' }, [g.grupo ? el('div', { class: 'nj-nav-group-label', text: g.grupo }) : null]);
      visiveis.forEach(function (it) {
        var ativo = it.id === paginaAtual;
        var item = el('a', { class: 'nj-nav-item' + (ativo ? ' is-active' : ''), href: ROOT + it.href, 'data-tip': it.rotulo, 'data-tip-mini': '', 'data-menu': it.id });
        if (ativo) item.setAttribute('aria-current', 'page');
        item.addEventListener('click', function (e) { e.preventDefault(); abrirModulo(it); });
        item.appendChild(icon(it.icone));
        item.appendChild(el('span', { class: 'nj-nav-text', text: it.rotulo }));
        grupo.appendChild(item);
      });
      nav.appendChild(grupo);
    });

    var credito = el('div', { class: 'nj-credit' });
    var imgCredito = el('img', { src: ROOT + 'assets/img/NextSharp.png', alt: '' });
    imgCredito.addEventListener('error', function () { imgCredito.remove(); });
    credito.appendChild(imgCredito);
    credito.appendChild(el('span', { class: 'nj-credit-text', text: 'Desenvolvido por NextSharp' }));

    var sidebar = el('aside', { class: 'nj-sidebar', id: 'nj-sidebar' }, [
      el('div', { class: 'nj-sidebar-header' }, [
        logo('NextJuri_Logo_Transparent.png', 'nj-logo-full', wordmark),
        logo('NextJuri_Icone_Nav.png', 'nj-logo-icon', monogram)
      ]),
      nav,
      el('div', { class: 'nj-sidebar-footer', 'data-regra': 'GER-05' }, [
        el('div', { class: 'nj-profile', 'data-tip': usuario.nome, 'data-tip-mini': '' }, [
          el('span', { class: 'nj-avatar', text: usuario.iniciais }),
          el('div', { class: 'nj-profile-info' }, [
            el('div', { class: 'nj-profile-name', text: usuario.nome }),
            el('div', { class: 'nj-profile-role', text: usuario.cargo })
          ])
        ]),
        credito
      ])
    ]);

    var backdrop = el('div', { class: 'nj-backdrop', onclick: fecharGaveta });

    /* Barra superior */
    var btnRecolher = el('button', { class: 'nj-icon-btn js-btn-collapse', type: 'button', 'data-regra': 'GER-02', onclick: alternarRecolhida });
    btnRecolher.appendChild(icon('menu_open'));
    var btnMenu = el('button', { class: 'nj-icon-btn js-btn-menu', type: 'button', 'aria-label': 'Abrir menu', 'aria-controls': 'nj-sidebar', onclick: abrirGaveta }, [icon('menu')]);

    var btnAnot = el('button', { class: 'nj-toggle-btn', type: 'button', 'data-tip': 'Destaca os elementos que cumprem uma regra de negócio' }, [
      icon('rule'), el('span', { class: 'nj-btn-label-wide' }), el('span', { class: 'nj-annot-count' })
    ]);
    btnAnot.addEventListener('click', function () { alternarAnotacoes(btnAnot); });

    /* Seletor de perfil — SÓ DO PROTÓTIPO (no sistema real o perfil vem do login) */
    var perfilRotulo = PERFIS.filter(function (p) { return p.id === perfilAtual; })[0].rotulo;
    var btnPerfil = el('button', { class: 'nj-toggle-btn', type: 'button', 'data-regra': 'ACE-01', 'aria-haspopup': 'menu',
      'data-tip': 'Perfil de teste: simula o menu de cada perfil' }, [
      icon('badge'), el('span', { class: 'nj-btn-label-wide', text: 'Perfil: ' + perfilRotulo }), icon('arrow_drop_down')
    ]);
    btnPerfil.addEventListener('click', function () {
      esconderDica();
      var itens = [{ titulo: 'Perfil de teste' }];
      PERFIS.forEach(function (p) {
        itens.push({ icone: p.id === perfilAtual ? 'radio_button_checked' : 'radio_button_unchecked', texto: p.rotulo, acao: function () {
          if (p.id === perfilAtual) return;
          store.set('perfil', p.id);
          store.set('avisoPerfil', p.rotulo);
          window.location.reload();
        }});
      });
      itens.push('-');
      itens.push({ icone: 'restart_alt', texto: 'Restaurar dados de exemplo', acao: function () {
        confirmar({ titulo: 'Restaurar dados de exemplo?', texto: 'Tudo o que você cadastrou ou alterou neste protótipo será descartado e os dados fictícios originais voltam. Tema, menu e perfil continuam como estão.', botao: 'Restaurar', perigo: true })
          .then(function (ok) {
            if (!ok) return;
            CHAVES_DADOS.forEach(store.remove);
            store.set('dadosZerados', false);                   /* false = exemplos embutidos (o padrão agora é zerado) */
            store.set('avisoPerfil', null);
            window.location.reload();
          });
      }});
      /* GER-08 (09/12/2026): carrega um pacote de dados de exemplo (dados-exemplo/*.json, embutidos em assets/js/dados-exemplo.js) */
      [['soClientes', 'group', 'Carregar exemplo: só clientes'], ['completo', 'domain', 'Carregar exemplo: escritório em uso']].forEach(function (op) {
        itens.push({ icone: op[1], texto: op[2], acao: function () { carregarExemplo(op[0]); } });
      });
      /* GER-08: começa do zero — sistema vazio, como num escritório novo */
      itens.push({ icone: 'delete_forever', texto: 'Zerar todos os dados', perigo: true, acao: function () {
        confirmar({ titulo: 'Zerar todos os dados?', texto: 'Apaga tudo deste protótipo neste navegador: clientes, casos, processos, contas a receber e a pagar, recorrências, arquivos enviados e o registro do painel de dados. ' +
          'O sistema fica vazio, como num escritório novo, e a numeração recomeça do 0001. Não dá para desfazer; para ter os exemplos de volta, use "Restaurar dados de exemplo". Tema, menu e perfil continuam como estão.',
          botao: 'Zerar tudo', perigo: true })
          .then(function (ok) {
            if (!ok) return;
            CHAVES_DADOS.forEach(store.remove);
            ['clientes', 'contratos', 'processos', 'contasReceber'].forEach(function (k) { store.set(k, []); });
            store.set('dadosZerados', true);
            store.remove('dev.registro');                       /* o painel registra os sets acima; limpa depois */
            store.set('avisoPerfil', null);
            limparArquivos(function () { window.location.reload(); });
          });
      }});
      abrirMenu(btnPerfil, itens);
    });

    var btnTema = el('button', { class: 'nj-icon-btn', type: 'button', 'data-regra': 'GER-01' });
    function atualizarBotaoTema() {
      var escuro = html.classList.contains('theme-dark');
      btnTema.innerHTML = '';
      btnTema.appendChild(icon(escuro ? 'light_mode' : 'dark_mode'));
      btnTema.setAttribute('data-tip', escuro ? 'Usar tema claro' : 'Usar tema escuro');
      btnTema.setAttribute('aria-label', btnTema.getAttribute('data-tip'));
    }
    btnTema.addEventListener('click', function () {
      var novo = html.classList.contains('theme-dark') ? 'claro' : 'escuro';
      aplicarTema(novo); store.set('tema', novo); atualizarBotaoTema(); esconderDica();
      enviarAbas({ tipo: 'tema', valor: novo });
    });
    atualizarBotaoTema();

    var notifs = (window.NJ_MOCK && window.NJ_MOCK.notificacoes) || [];
    var naoLidas = notifs.filter(function (n) { return !n.lida; }).length;
    var btnNotif = el('button', { class: 'nj-icon-btn', type: 'button', 'aria-label': 'Notificações', 'data-tip': 'Notificações', 'data-regra': 'GER-03' }, [icon('notifications')]);
    if (naoLidas) btnNotif.appendChild(el('span', { class: 'nj-badge', text: String(naoLidas) }));
    btnNotif.addEventListener('click', function () {
      esconderDica();
      var itens = [{ titulo: 'Notificações' }];
      if (!notifs.length) itens.push({ html: '<div class="nj-notif nj-muted">Nenhuma notificação.</div>' });
      notifs.forEach(function (n) {
        itens.push({ html: '<div class="nj-notif"' + (n.lida ? ' style="opacity:.7"' : '') + '>' + esc(n.texto) +
          '<div class="nj-notif-time">' + esc(fmt.dataHora(n.quando)) + '</div></div>' });
      });
      abrirMenu(btnNotif, itens);
    });

    var barraAbas = el('div', { class: 'nj-abas', role: 'tablist', 'aria-label': 'Abas abertas', 'data-regra': 'GER-07' });
    var topbar = el('header', { class: 'nj-topbar' }, [
      btnRecolher, btnMenu,
      el('div', { class: 'nj-topbar-logo' }, [logo('NextJuri_Logo_So_Texto.png', '', wordmark)]),
      barraAbas,
      btnPerfil, btnAnot, btnTema, btnNotif
    ]);

    function atualizarBotaoRecolher() {
      var mini = html.classList.contains('is-sidebar-mini');
      btnRecolher.firstChild.textContent = mini ? 'menu' : 'menu_open';
      btnRecolher.setAttribute('data-tip', mini ? 'Expandir menu' : 'Recolher menu');
      btnRecolher.setAttribute('aria-label', btnRecolher.getAttribute('data-tip'));
    }
    function alternarRecolhida() {
      var mini = !html.classList.contains('is-sidebar-mini');
      html.classList.toggle('is-sidebar-mini', mini);
      store.set('sidebarRecolhida', mini);
      atualizarBotaoRecolher(); esconderDica();
      setTimeout(agendarAnotacoes, 220);
    }
    function abrirGaveta() { html.classList.add('is-drawer-open'); }
    function fecharGaveta() { html.classList.remove('is-drawer-open'); }
    atualizarBotaoRecolher();

    /* Monta: o conteúdo da página (main) vai para dentro de .nj-content */
    var main = body.querySelector('main.nj-main') || el('main', { class: 'nj-main' });

    aplicarGuarda(main, perfilRotulo);
    var areaFrames = el('div', { class: 'nj-frames' });
    var content = el('div', { class: 'nj-content' }, [topbar, areaFrames]);
    main.remove();
    body.insertBefore(backdrop, body.firstChild);
    body.insertBefore(content, backdrop.nextSibling);
    body.insertBefore(sidebar, body.firstChild);

    camada = el('div', { class: 'nj-annot-layer', 'aria-hidden': 'true' });
    body.appendChild(camada);
    atualizarBotaoAnotacoes(btnAnot);

    /* Eventos gerais */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { fecharMenu(); fecharGaveta(); esconderDica(); }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1280) fecharGaveta();
      agendarAnotacoes();
    });
    window.addEventListener('scroll', agendarAnotacoes, true);
    botaoAnotacoes = btnAnot;
    iniciarAbas(barraAbas, areaFrames, fecharGaveta);
    document.addEventListener('click', function (e) {
      var abrir = e.target.closest('[data-modal-open]');
      if (abrir) { modal.open(abrir.getAttribute('data-modal-open')); agendarAnotacoes(); return; }
      var fechar = e.target.closest('[data-modal-close]');
      if (fechar) { var m = fechar.closest('.nj-modal-backdrop'); if (m) m.classList.remove('is-open'); agendarAnotacoes(); }
    });
    agendarAnotacoes();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(agendarAnotacoes);

    var aviso = store.get('avisoPerfil', null);
    if (aviso) { store.remove('avisoPerfil'); toast('Você está vendo o sistema como ' + aviso + '.', 'info'); }
  }

  /* ---------- ACE-03: tela sem permissão mostra "Acesso restrito" no lugar do conteúdo ---------- */
  function aplicarGuarda(main, perfilRotulo) {
    var paginaAtual = document.body.getAttribute('data-page') || '';
    if (!paginaAtual || pode(paginaAtual)) return;
    var titulo = main.querySelector('.nj-page-title');
    var nomeTela = titulo ? titulo.textContent : 'esta área';
    main.innerHTML = '';
    main.appendChild(el('div', { class: 'nj-page-header' }, [el('div', null, [
      el('h1', { class: 'nj-page-title', text: nomeTela }),
      el('p', { class: 'nj-page-subtitle', text: 'Acesso restrito' })
    ])]));
    main.appendChild(el('div', { class: 'nj-card', 'data-regra': 'ACE-03' }, [
      el('div', { class: 'nj-empty' }, [
        icon('lock'),
        el('p', { class: 'nj-empty-text', text: 'O perfil ' + perfilRotulo + ' não tem acesso a ' + nomeTela + '. Se precisar, peça a liberação a um administrador do escritório.' }),
        el('button', { class: 'nj-btn nj-btn--secondary', type: 'button', onclick: function () { history.back(); } }, [icon('arrow_back'), 'Voltar'])
      ])
    ]));
    document.title = 'Acesso restrito · NextJuri';
  }

  /* =====================================================================
     TELA DENTRO DE UMA ABA (EMBUTIDA)
     ===================================================================== */
  function montarEmbutida() {
    var body = document.body;
    if (AREA) { history.back(); return; }                    /* a área de trabalho não abre dentro de uma aba */
    /* GER-09: este registro já está aberto em outra aba? Volta esta aba para onde estava e vai para a outra */
    var minhaChave = chaveRegistro(relativoAtual());
    if (minhaChave) {
      var meuId = ''; try { meuId = window.frameElement ? window.frameElement.getAttribute('data-aba') || '' : ''; } catch (e) { meuId = ''; }
      var salvasAbas = store.get('abas', null), listaAbas = salvasAbas && Array.isArray(salvasAbas.lista) ? salvasAbas.lista : [];
      var outra = listaAbas.filter(function (a) { return a.id !== meuId && chaveRegistro(a.url) === minhaChave; })[0];
      if (outra && meuId) {
        var minha = listaAbas.filter(function (a) { return a.id === meuId; })[0];
        postarTopo({ tipo: 'registroJaAberto', aba: outra.id });
        if (minha && minha.url && chaveRegistro(minha.url) !== minhaChave) { descartando = true; location.replace(ROOT + minha.url); }
        else postarTopo({ tipo: 'fecharMe' });
        return;
      }
    }
    eventos.on('*', function (d, tipo) { if (vigia && (tipo === 'tela.voltou' || tipo === EVENTO_DA_CHAVE[vigia.chave])) conferirVigia(); });
    try {
      var avisoChave = 'nj-atualizado:' + minhaChave, avisoR = minhaChave && sessionStorage.getItem(avisoChave);
      if (avisoR) { sessionStorage.removeItem(avisoChave); setTimeout(function () { toast('Atualizado: este ' + avisoR + ' foi alterado em outra aba.', 'info'); }, 300); }
      var revChave = 'nj-salvo-revisao:' + minhaChave, revR = minhaChave && sessionStorage.getItem(revChave);
      if (revR) { sessionStorage.removeItem(revChave); setTimeout(function () { toast('Salvo, juntando as suas alterações com as da outra aba.', 'success'); }, 300); }
    } catch (e) { /* ignora */ }
    var perfilRotulo = PERFIS.filter(function (p) { return p.id === perfilAtual; })[0].rotulo;
    var main = body.querySelector('main.nj-main') || el('main', { class: 'nj-main' });
    aplicarGuarda(main, perfilRotulo);
    var content = el('div', { class: 'nj-content' }, [main]);
    body.insertBefore(content, body.firstChild);
    camada = el('div', { class: 'nj-annot-layer', 'aria-hidden': 'true' });
    body.appendChild(camada);

    function info() {
      postarTopo({ tipo: 'info', titulo: document.title.replace(/\s*·\s*NextJuri\s*$/, ''), url: relativoAtual(),
        pagina: body.getAttribute('data-page') || '', contagem: contarRegras() });
    }
    /* Há alterações não salvas? Pergunta aos avisos de "sair da página" que as telas já têm */
    function temAlteracoes() {
      try { var ev = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(ev); return ev.defaultPrevented; }
      catch (e) { return false; }
    }
    var ultimoSujo = false, timerSujo = null, timerSujo2 = null;
    function checarSujo() { var s = temAlteracoes(); if (s !== ultimoSujo) { ultimoSujo = s; postarTopo({ tipo: 'sujo', valor: s }); } }
    /* confere logo depois e de novo um pouco mais tarde (salvamentos levam ~0,6 s) */
    function verificarSujo() {
      clearTimeout(timerSujo); clearTimeout(timerSujo2);
      timerSujo = setTimeout(checarSujo, 350);
      timerSujo2 = setTimeout(checarSujo, 1500);
    }
    /* página nova na aba: começa sem alterações (limpa o ponto deixado pela página anterior) */
    postarTopo({ tipo: 'sujo', valor: false });
    ['input', 'change', 'click'].forEach(function (ev) { document.addEventListener(ev, verificarSujo, true); });

    window.addEventListener('message', function (e) {
      var d = e.data; if (!d || !d.nj || e.source !== window.parent) return;
      if (d.tipo === 'tema') { aplicarTema(d.valor); }
      if (d.tipo === 'janela') { html.classList.toggle('nj-janela-estreita', !!d.estreita); agendarAnotacoes(); }
      if (d.tipo === 'anotacoes') { html.classList.toggle('nj-annot', !!d.valor); agendarAnotacoes(); }
      if (d.tipo === 'perguntaSujo') postarTopo({ tipo: 'respostaSujo', pedido: d.pedido, valor: temAlteracoes() });
      if (d.tipo === 'mostrada') { agendarAnotacoes(); info(); eventos.emitir('tela.voltou', { origem: 'aba' }); }
    });
    /* Links para fora da aba (target=_blank ou Ctrl/clique do meio) abrem uma aba nova na área de trabalho */
    function linkInterno(a) { return a && a.href && a.href.indexOf(ROOT) === 0 && !/^(mailto|tel):/.test(a.getAttribute('href') || ''); }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!linkInterno(a)) return;
      if (a.target === '_blank' || e.ctrlKey || e.metaKey) { e.preventDefault(); postarTopo({ tipo: 'novaAba', url: a.href.replace(ROOT, '') }); }
    });
    document.addEventListener('auxclick', function (e) {
      var a = e.target.closest('a[href]');
      if (e.button === 1 && linkInterno(a)) { e.preventDefault(); postarTopo({ tipo: 'novaAba', url: a.href.replace(ROOT, '') }); }
    });

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { fecharMenu(); esconderDica(); } });
    window.addEventListener('resize', agendarAnotacoes);
    window.addEventListener('scroll', agendarAnotacoes, true);
    var tituloEl = document.querySelector('title');
    if (tituloEl) new MutationObserver(info).observe(tituloEl, { childList: true, characterData: true, subtree: true });
    var timerInfo = null;
    new MutationObserver(function () { agendarAnotacoes(); clearTimeout(timerInfo); timerInfo = setTimeout(info, 200); })
      .observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-regra', 'class', 'style', 'hidden'] });
    document.addEventListener('click', function (e) {
      var abrir = e.target.closest('[data-modal-open]');
      if (abrir) { modal.open(abrir.getAttribute('data-modal-open')); agendarAnotacoes(); return; }
      var fechar = e.target.closest('[data-modal-close]');
      if (fechar) { var m = fechar.closest('.nj-modal-backdrop'); if (m) m.classList.remove('is-open'); agendarAnotacoes(); }
    });
    agendarAnotacoes(); info();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(agendarAnotacoes);
  }

  /* =====================================================================
     ÁREA DE TRABALHO: ABAS (GER-07)
     ===================================================================== */
  var LIMITE_ABAS = 12;
  var abas = null, frames = {}, barra = null, areaFramesEl = null, fecharGavetaFn = null, botaoAnotacoes = null, pedidos = {};
  function enviarAbas(msg) {
    if (EMBUTIDA) return;
    msg.nj = true;
    Object.keys(frames).forEach(function (id) { try { frames[id].contentWindow.postMessage(msg, '*'); } catch (e) { /* ignora */ } });
  }
  function itemMenuDaPagina(pagina) {
    var achado = null;
    MENU.forEach(function (g) { g.itens.forEach(function (it) { if (it.id === pagina) achado = it; }); });
    return achado;
  }
  function paginaDaUrl(url) {
    var achado = '';
    MENU.forEach(function (g) { g.itens.forEach(function (it) {
      var base = it.href.replace(/s?\.html.*$/, '');                     /* paginas/clientes.html e paginas/cliente.html → clientes */
      if (url.split('?')[0].replace(/s?\.html$/, '') === base) achado = it.id;
    }); });
    return achado;
  }
  function gravarAbas() {
    store.set('abas', { ativa: abas.ativa, lista: abas.lista.map(function (a) { return { id: a.id, url: a.url, titulo: a.titulo, pagina: a.pagina }; }) });
  }
  function iniciarAbas(barraEl, framesEl, fecharGaveta) {
    barra = barraEl; areaFramesEl = framesEl; fecharGavetaFn = fecharGaveta;
    var ultimaEstreita = null;
    function informarJanela() {
      var estreita = window.innerWidth < 1280;
      if (estreita === ultimaEstreita) return;
      ultimaEstreita = estreita; store.set('janelaEstreita', estreita);
      enviarAbas({ tipo: 'janela', estreita: estreita });
    }
    informarJanela();
    window.addEventListener('resize', informarJanela);
    var salvas = store.get('abas', null);
    abas = { lista: (salvas && Array.isArray(salvas.lista) ? salvas.lista : []).filter(function (a) { return a && a.url; }), ativa: salvas ? salvas.ativa : null };
    abas.lista.forEach(function (a) { a.sujo = false; });
    window.addEventListener('message', aoReceber);
    ligarArrastarAbas();
    barra.addEventListener('click', function (e) {
      if (acabouDeArrastar) { acabouDeArrastar = false; return; }
      var fechar = e.target.closest('[data-fechar]');
      if (fechar) { e.stopPropagation(); fecharAba(fechar.getAttribute('data-fechar')); return; }
      var t = e.target.closest('[data-aba]'); if (t) ativar(t.getAttribute('data-aba'));
    });
    barra.addEventListener('auxclick', function (e) {
      var t = e.target.closest('[data-aba]'); if (t && e.button === 1) { e.preventDefault(); fecharAba(t.getAttribute('data-aba')); }
    });
    barra.addEventListener('keydown', function (e) {
      var t = e.target.closest('[data-aba]'); if (!t) return;
      if (e.key === 'Delete') fecharAba(t.getAttribute('data-aba'));
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.ctrlKey && e.shiftKey) {     /* Ctrl+Shift+← → move a aba */
        e.preventDefault(); moverAba(t.getAttribute('data-aba'), e.key === 'ArrowRight' ? 1 : -1); return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var i = abas.lista.findIndex(function (a) { return a.id === t.getAttribute('data-aba'); });
        var prox = abas.lista[i + (e.key === 'ArrowRight' ? 1 : -1)];
        if (prox) { ativar(prox.id); var b = barra.querySelector('[data-aba="' + prox.id + '"]'); if (b) b.focus(); }
      }
    });
    /* ?abrir=paginas/cliente.html?id=2 (vindo de um arquivo aberto direto) */
    var pedido = new URLSearchParams(location.search).get('abrir');
    if (pedido) { history.replaceState(null, '', location.pathname); abrirUrl(pedido, { reaproveitar: true }); }
    else if (abas.lista.length) ativar(abas.lista.some(function (a) { return a.id === abas.ativa; }) ? abas.ativa : abas.lista[0].id);
    else desenharAbas();
  }
  /* Arrastar a aba para a esquerda/direita para mudar a ordem, como no navegador (GER-07) */
  var acabouDeArrastar = false;
  function ligarArrastarAbas() {
    var arr = null;                                  /* { el, id, inicioX, pega, movendo } */
    barra.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.pointerType === 'touch' || e.target.closest('[data-fechar]')) return;
      var t = e.target.closest('.nj-aba'); if (!t) return;
      arr = { el: t, id: t.getAttribute('data-aba'), inicioX: e.clientX, pega: e.clientX - t.getBoundingClientRect().left, movendo: false, ponteiro: e.pointerId };
    });
    barra.addEventListener('pointermove', function (e) {
      if (!arr || e.pointerId !== arr.ponteiro) return;
      if (!arr.movendo) {
        if (Math.abs(e.clientX - arr.inicioX) < 6) return;
        arr.movendo = true;
        try { barra.setPointerCapture(arr.ponteiro); } catch (er) { /* ignora */ }
        arr.el.classList.add('is-arrastando'); barra.classList.add('is-arrastando');
        document.documentElement.classList.add('nj-arrastando-aba');
      }
      /* troca de lugar quando o ponteiro passa do meio da aba vizinha */
      var irmas = Array.prototype.filter.call(barra.querySelectorAll('.nj-aba'), function (x) { return x !== arr.el; });
      var antes = null;
      for (var i = 0; i < irmas.length; i++) { var r = irmas[i].getBoundingClientRect(); if (e.clientX < r.left + r.width / 2) { antes = irmas[i]; break; } }
      if (antes !== arr.el.nextElementSibling || (!antes && arr.el !== barra.lastElementChild)) barra.insertBefore(arr.el, antes);
      /* a aba acompanha o ponteiro */
      arr.el.style.transform = '';
      var natural = arr.el.getBoundingClientRect().left;
      var b = barra.getBoundingClientRect();
      var x = Math.max(b.left - natural, Math.min(b.right - arr.el.offsetWidth - natural, e.clientX - arr.pega - natural));
      arr.el.style.transform = 'translateX(' + x + 'px)';
    });
    function soltar(e) {
      if (!arr || (e && e.pointerId !== arr.ponteiro)) return;
      var a = arr; arr = null;
      if (!a.movendo) return;
      acabouDeArrastar = true; setTimeout(function () { acabouDeArrastar = false; }, 0);
      a.el.style.transform = ''; a.el.classList.remove('is-arrastando'); barra.classList.remove('is-arrastando');
      document.documentElement.classList.remove('nj-arrastando-aba');
      var ordem = Array.prototype.map.call(barra.querySelectorAll('.nj-aba'), function (x) { return x.getAttribute('data-aba'); });
      abas.lista.sort(function (p, q) { return ordem.indexOf(p.id) - ordem.indexOf(q.id); });
      ativar(a.id);                                   /* como no navegador: a aba arrastada fica selecionada */
    }
    barra.addEventListener('pointerup', soltar);
    barra.addEventListener('pointercancel', soltar);
    barra.addEventListener('lostpointercapture', soltar);
  }
  function moverAba(id, passo) {
    var i = abas.lista.findIndex(function (a) { return a.id === id; }), j = i + passo;
    if (i < 0 || j < 0 || j >= abas.lista.length) return;
    var a = abas.lista.splice(i, 1)[0]; abas.lista.splice(j, 0, a);
    gravarAbas(); desenharAbas();
    var b = barra.querySelector('[data-aba="' + id + '"]'); if (b) b.focus();
  }
  function novaId() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  /* GER-07 (10/12/2026): o menu leva à LISTA do módulo. Se a aba do módulo já virou um registro (ex.: Caso 0002),
     ela fica como está e a lista abre numa aba nova — assim dá para comparar vários registros lado a lado. */
  function abrirModulo(it) {
    var lista = it.href.split('?')[0];
    var existente = abas.lista.filter(function (a) { return a.pagina === it.id && String(a.url || '').split('?')[0] === lista; })[0];
    if (existente) ativar(existente.id);
    else abrirUrl(it.href, {});
    if (fecharGavetaFn) fecharGavetaFn();
  }
  function abrirUrl(url, op) {
    op = op || {};
    if (op.reaproveitar) {
      var igual = abas.lista.filter(function (a) { return a.url === url; })[0];
      if (igual) { ativar(igual.id); return; }
    }
    var chave = chaveRegistro(url), mesma = chave && abas.lista.filter(function (a) { return chaveRegistro(a.url) === chave; })[0];
    if (mesma) { ativar(mesma.id); toast('Esse registro já estava aberto: fomos para a aba dele.', 'info'); return; }   /* GER-09 */
    if (abas.lista.length >= LIMITE_ABAS) { toast('Você já tem ' + LIMITE_ABAS + ' abas abertas. Feche uma para abrir outra.', 'warning'); return; }
    var pagina = paginaDaUrl(url);
    var it = itemMenuDaPagina(pagina);
    var aba = { id: novaId(), url: url, titulo: it ? it.rotulo : 'Carregando...', pagina: pagina, sujo: false };
    var i = abas.lista.findIndex(function (a) { return a.id === abas.ativa; });
    abas.lista.splice(i >= 0 ? i + 1 : abas.lista.length, 0, aba);           /* abre ao lado da aba atual */
    ativar(aba.id);
  }
  function frameDe(aba) {
    if (frames[aba.id]) return frames[aba.id];
    var f = el('iframe', { class: 'nj-frame', src: ROOT + aba.url, title: aba.titulo, 'data-aba': aba.id });
    frames[aba.id] = f;
    areaFramesEl.appendChild(f);
    return f;
  }
  function ativar(id) {
    var aba = abas.lista.filter(function (a) { return a.id === id; })[0]; if (!aba) return;
    abas.ativa = id;
    var f = frameDe(aba);
    Object.keys(frames).forEach(function (k) { frames[k].classList.toggle('is-ativa', k === id); });
    try { f.contentWindow.postMessage({ nj: true, tipo: 'mostrada' }, '*'); } catch (e) { /* ignora */ }
    contagemAba = aba.contagem || 0;
    if (botaoAnotacoes) atualizarBotaoAnotacoes(botaoAnotacoes);
    document.title = (aba.titulo || 'NextJuri') + ' · NextJuri';
    gravarAbas(); desenharAbas();
  }
  /* Fecha a aba; se a tela tiver alteração não salva, pergunta antes */
  function fecharAba(id) {
    var aba = abas.lista.filter(function (a) { return a.id === id; })[0]; if (!aba) return;
    perguntarSujo(aba).then(function (sujo) {
      if (!sujo) return remover(aba);
      confirmar({ titulo: 'Fechar a aba?', texto: 'Há alterações não salvas em "' + aba.titulo + '". Se fechar agora, elas serão perdidas.', botao: 'Fechar sem salvar', perigo: true, cancelar: 'Continuar editando' })
        .then(function (ok) { if (ok) remover(aba); else ativar(aba.id); });
    });
  }
  function perguntarSujo(aba) {
    var f = frames[aba.id];
    if (!f) return Promise.resolve(false);
    return new Promise(function (resolve) {
      var pedido = novaId();
      pedidos[pedido] = resolve;
      try { f.contentWindow.postMessage({ nj: true, tipo: 'perguntaSujo', pedido: pedido }, '*'); } catch (e) { resolve(!!aba.sujo); return; }
      setTimeout(function () { if (pedidos[pedido]) { delete pedidos[pedido]; resolve(!!aba.sujo); } }, 400);
    });
  }
  function remover(aba) {
    var i = abas.lista.indexOf(aba);
    abas.lista.splice(i, 1);
    if (frames[aba.id]) { frames[aba.id].remove(); delete frames[aba.id]; }
    if (abas.ativa === aba.id) {
      var prox = abas.lista[i] || abas.lista[i - 1];
      if (prox) { ativar(prox.id); return; }
      abas.ativa = null; contagemAba = 0; document.title = 'NextJuri';
      if (botaoAnotacoes) atualizarBotaoAnotacoes(botaoAnotacoes);
    }
    gravarAbas(); desenharAbas();
  }
  function aoReceber(e) {
    var d = e.data; if (!d || !d.nj) return;
    var id = Object.keys(frames).filter(function (k) { return frames[k].contentWindow === e.source; })[0];
    if (d.tipo === 'novaAba') { abrirUrl(d.url, {}); return; }
    if (d.tipo === 'respostaSujo' && pedidos[d.pedido]) { var r = pedidos[d.pedido]; delete pedidos[d.pedido]; r(!!d.valor); return; }
    var aba = abas.lista.filter(function (a) { return a.id === id; })[0]; if (!aba) return;
    if (d.tipo === 'registroJaAberto') { ativar(d.aba); toast('Esse registro já estava aberto: fomos para a aba dele.', 'info'); return; }   /* GER-09 */
    if (d.tipo === 'fecharMe') { remover(aba); return; }
    if (d.tipo === 'info') {
      aba.titulo = d.titulo || aba.titulo; aba.url = d.url || aba.url; aba.pagina = d.pagina || paginaDaUrl(aba.url); aba.contagem = d.contagem || 0;
      if (frames[id]) frames[id].title = aba.titulo;
      if (id === abas.ativa) { contagemAba = aba.contagem; if (botaoAnotacoes) atualizarBotaoAnotacoes(botaoAnotacoes); document.title = aba.titulo + ' · NextJuri'; }
      gravarAbas(); desenharAbas();
    }
    if (d.tipo === 'sujo') { aba.sujo = !!d.valor; desenharAbas(); }
  }
  function desenharAbas() {
    if (!barra) return;
    var ativa = abas.lista.filter(function (a) { return a.id === abas.ativa; })[0];
    /* menu lateral: destaca o módulo da aba ativa */
    Array.prototype.forEach.call(document.querySelectorAll('.nj-nav-item[data-menu]'), function (n) {
      var on = !!ativa && n.getAttribute('data-menu') === ativa.pagina;
      n.classList.toggle('is-active', on);
      if (on) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
    });
    barra.innerHTML = abas.lista.map(function (a) {
      var it = itemMenuDaPagina(a.pagina);
      var on = a.id === abas.ativa;
      return '<div class="nj-aba' + (on ? ' is-ativa' : '') + '" role="tab" tabindex="0" aria-selected="' + on + '" data-aba="' + a.id + '" title="' + esc(a.titulo) + '">' +
        '<span class="material-icons" aria-hidden="true">' + (it ? it.icone : 'tab') + '</span>' +
        '<span class="nj-aba-titulo">' + esc(a.titulo) + '</span>' +
        (a.sujo ? '<span class="nj-aba-sujo" title="Alterações não salvas" aria-label="Alterações não salvas"></span>' : '') +
        '<button class="nj-aba-fechar" type="button" data-fechar="' + a.id + '" aria-label="Fechar aba ' + esc(a.titulo) + '" title="Fechar aba"><span class="material-icons">close</span></button></div>';
    }).join('');
    var on = barra.querySelector('.is-ativa'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    /* área vazia: atalhos para abrir os módulos */
    var vazio = areaFramesEl.querySelector('.nj-area-vazia');
    if (!abas.lista.length) {
      if (!vazio) {
        vazio = el('div', { class: 'nj-area-vazia' });
        var itens = [];
        MENU.forEach(function (g) { g.itens.forEach(function (it) { if (pode(it.id)) itens.push(it); }); });
        /* ACE-05: aviso de perfil restrito */
        if (perfilRestrito()) vazio.appendChild(el('div', { class: 'nj-strip nj-strip--warning', 'data-regra': 'ACE-05' }, [icon('lock'),
          el('div', { html: '<span class="nj-strip-title">Perfil restrito</span> Utilize o menu lateral para acessar somente as áreas disponibilizadas para o seu perfil de acesso.' })]));
        vazio.appendChild(el('div', { class: 'nj-empty' }, [icon('tab'),
          el('p', { class: 'nj-empty-text', text: 'Nenhuma aba aberta. Escolha no menu lateral o que quer usar agora: cada item abre numa aba, e você pode alternar entre elas sem perder o que estava fazendo.' }),
          el('div', { class: 'nj-row', style: 'justify-content:center' }, itens.map(function (it) {
            return el('button', { class: 'nj-btn nj-btn--secondary', type: 'button', onclick: function () { abrirModulo(it); } }, [icon(it.icone), it.rotulo]);
          }))]));
        areaFramesEl.appendChild(vazio);
      }
    } else if (vazio) vazio.remove();
  }

  /* ---------- API pública ---------- */
  window.NJ = {
    root: ROOT,
    menu: MENU,
    perfis: PERFIS,
    permissoes: PERMISSOES,
    perfil: perfilAtual,
    pode: pode,
    perfilRestrito: perfilRestrito,
    store: store,
    areasJuridicas: areasJuridicas,
    cadastrarArea: cadastrarArea,
    fmt: fmt,
    esc: esc,
    toast: toast,
    modal: modal,
    confirmar: confirmar,
    abrirMenu: abrirMenu,
    fecharMenu: fecharMenu,
    atualizarAnotacoes: agendarAnotacoes,
    embutida: EMBUTIDA,
    area: AREA && !EMBUTIDA,
    versionar: versionar,
    mesclarGravacao: mesclarGravacao,
    marcarBase: marcarBase,
    semBase: semBase,
    eventos: eventos,
    vigiarRegistro: vigiarRegistro,
    abrirAba: function (url) { if (EMBUTIDA) postarTopo({ tipo: 'novaAba', url: url }); else if (abas) abrirUrl(url, {}); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();

  /* Painel "Dados para o banco" (só do protótipo): botão no canto inferior direito */
  if (!REDIRECIONANDO) try {
    var dev = document.createElement('script');
    dev.src = ROOT + 'assets/js/painel-dados.js';
    document.head.appendChild(dev);
  } catch (e) { /* sem painel, a tela segue normal */ }
})();
