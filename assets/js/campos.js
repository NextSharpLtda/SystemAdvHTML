/* =========================================================================
   NextJuri — campos compartilhados por Caso e Processo
     • Outros envolvidos (nome + qualificação)  — CON-37 / PRO-05
     • Etiquetas (palavras curtas para achar e agrupar) — CON-38
   No Blazor: um componente para cada (lista de linhas e MudChipSet + campo).
   O chamador guarda a lista; aqui só desenhamos e tratamos os cliques.
   ========================================================================= */
(function () {
  'use strict';
  var esc = function (s) { return NJ.esc(s); };

  /* CON-37: lista fixa de qualificações (no banco, uma tabela que o escritório poderá editar) */
  var QUALIFICACOES = ['Parte contrária', 'Autor', 'Réu', 'Requerente', 'Requerido', 'Reclamante', 'Reclamado',
    'Advogado da parte contrária', 'Testemunha', 'Perito', 'Cônjuge', 'Herdeiro', 'Representante legal', 'Terceiro interessado', 'Outro'];
  var LIMITE_ENVOLVIDOS = 20, LIMITE_ETIQUETAS = 10, TAMANHO_ETIQUETA = 30;

  /* ---------------- Outros envolvidos ---------------- */
  function envolvidosEditor(lista, op) {
    op = op || {};
    var linhas = (lista || []).map(function (x, i) {
      return '<div class="nj-env-row" data-env="' + i + '">' +
        '<input class="nj-input" data-env-campo="nome" value="' + esc(x.nome || '') + '" maxlength="200" placeholder="Nome do envolvido" aria-label="Nome do envolvido ' + (i + 1) + '" autocomplete="off">' +
        '<select class="nj-select" data-env-campo="qualificacao" aria-label="Qualificação do envolvido ' + (i + 1) + '"><option value="">Qualificação</option>' +
          QUALIFICACOES.map(function (q) { return '<option' + (q === x.qualificacao ? ' selected' : '') + '>' + esc(q) + '</option>'; }).join('') + '</select>' +
        '<button class="nj-icon-btn" type="button" data-env-remover aria-label="Remover envolvido" data-tip="Remover"><span class="material-icons">delete</span></button></div>';
    }).join('');
    var cheio = (lista || []).length >= LIMITE_ENVOLVIDOS;
    return '<div class="nj-env-list" data-regra="' + (op.regra || 'CON-37') + '">' + linhas +
      (cheio ? '<span class="nj-field-help">Limite de ' + LIMITE_ENVOLVIDOS + ' envolvidos.</span>'
        : '<button class="nj-btn nj-btn--text nj-env-add" type="button" data-env-add><span class="material-icons">person_add</span>Adicionar envolvido</button>') + '</div>';
  }
  /* Liga os eventos uma vez no painel. obter() devolve a lista atual; redesenhar() desenha o formulário de novo. */
  function ligarEnvolvidos(raiz, obter, redesenhar, aoMudar) {
    function linha(el) { var r = el.closest('[data-env]'); return r ? Number(r.getAttribute('data-env')) : -1; }
    function digitar(e) {
      var el = e.target.closest('[data-env-campo]'); if (!el) return;
      var l = obter(); if (!l) return;
      var i = linha(el); if (!l[i]) return;
      l[i][el.getAttribute('data-env-campo')] = el.value;
      if (aoMudar) aoMudar();
    }
    raiz.addEventListener('input', digitar);
    raiz.addEventListener('change', digitar);
    raiz.addEventListener('click', function (e) {
      var l = obter(); if (!l) return;
      if (e.target.closest('[data-env-add]')) {
        l.push({ nome: '', qualificacao: '' }); redesenhar(); if (aoMudar) aoMudar();
        var ins = raiz.querySelectorAll('[data-env-campo="nome"]'); if (ins.length) ins[ins.length - 1].focus();
        return;
      }
      var rm = e.target.closest('[data-env-remover]');
      if (rm) { l.splice(linha(rm), 1); redesenhar(); if (aoMudar) aoMudar(); }
    });
  }
  /* Linhas totalmente vazias são descartadas ao salvar */
  function limparEnvolvidos(lista) {
    return (lista || []).map(function (x) { return { nome: String(x.nome || '').trim(), qualificacao: x.qualificacao || '' }; })
      .filter(function (x) { return x.nome || x.qualificacao; });
  }
  function validarEnvolvidos(lista) {
    var l = limparEnvolvidos(lista);
    for (var i = 0; i < l.length; i++) {
      if (!l[i].nome) return 'Informe o nome do envolvido da linha ' + (i + 1) + ' (ou remova a linha).';
      if (!l[i].qualificacao) return 'Escolha a qualificação de ' + l[i].nome + '.';
    }
    return null;
  }
  function envolvidosLeitura(lista) {
    var l = limparEnvolvidos(lista);
    if (!l.length) return '';
    return '<ul class="nj-env-view">' + l.map(function (x) {
      return '<li><span class="material-icons">person</span><span>' + esc(x.nome) + '</span><span class="nj-chip">' + esc(x.qualificacao) + '</span></li>';
    }).join('') + '</ul>';
  }

  /* ---------------- Etiquetas ---------------- */
  function etiquetasEditor(lista, id) {
    var l = lista || [];
    return '<div class="nj-tags-input" data-regra="CON-38">' + l.map(function (t, i) {
      return '<span class="nj-chip">' + esc(t) + '<button type="button" class="nj-chip-x" data-tag-remover="' + i + '" aria-label="Remover etiqueta ' + esc(t) + '"><span class="material-icons">close</span></button></span>';
    }).join('') +
      (l.length >= LIMITE_ETIQUETAS ? '' : '<input id="' + (id || 'k-etiquetas') + '" data-tag-input maxlength="' + TAMANHO_ETIQUETA + '" autocomplete="off" placeholder="' + (l.length ? 'Mais uma...' : 'Digite e tecle Enter. Ex.: urgente, INSS') + '">') + '</div>';
  }
  function normalizarEtiqueta(t) { return String(t || '').replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TAMANHO_ETIQUETA); }
  function ligarEtiquetas(raiz, obter, redesenhar, aoMudar) {
    function adicionar(input, foco) {
      var l = obter(); if (!l) return false;
      var t = normalizarEtiqueta(input.value); if (!t) return false;
      var ja = l.some(function (x) { return x.toLowerCase() === t.toLowerCase(); });
      if (!ja && l.length < LIMITE_ETIQUETAS) l.push(t);
      input.value = ''; redesenhar(); if (aoMudar) aoMudar();
      if (foco) { var novo = raiz.querySelector('[data-tag-input]'); if (novo) novo.focus(); }
      return true;
    }
    raiz.addEventListener('keydown', function (e) {
      var input = e.target.closest('[data-tag-input]'); if (!input) return;
      if (e.key === 'Enter' || e.key === ',' || e.key === ';') { e.preventDefault(); adicionar(input, true); }
      else if (e.key === 'Backspace' && !input.value) {
        var l = obter(); if (!l || !l.length) return;
        l.pop(); redesenhar(); if (aoMudar) aoMudar();
        var n = raiz.querySelector('[data-tag-input]'); if (n) n.focus();
      }
    });
    /* sair do campo com texto digitado também vira etiqueta (não perde o que foi digitado) */
    raiz.addEventListener('focusout', function (e) {
      var input = e.target.closest && e.target.closest('[data-tag-input]');
      if (input && normalizarEtiqueta(input.value)) setTimeout(function () { if (document.body.contains(input)) adicionar(input, false); }, 0);
    });
    raiz.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tag-remover]');
      if (b) { var l = obter(); l.splice(Number(b.getAttribute('data-tag-remover')), 1); redesenhar(); if (aoMudar) aoMudar(); return; }
      var caixa = e.target.closest('.nj-tags-input');
      if (caixa && !e.target.closest('input')) { var inp = caixa.querySelector('input'); if (inp) inp.focus(); }
    });
  }
  function etiquetasLeitura(lista) {
    return (lista || []).map(function (t) { return '<span class="nj-chip nj-chip--tag"><span class="material-icons">sell</span>' + esc(t) + '</span>'; }).join(' ');
  }

  /* ---------------- Escolha múltipla (responsáveis — CON-40) ----------------
     No Blazor: MudSelect com MultiSelection e chips. */
  var multiAberto = null;
  function multiEditor(id, selecionados, opcoes, op) {
    op = op || {};
    var sel = selecionados || [], aberto = multiAberto === id;
    return '<div class="nj-combo nj-multi" data-multi="' + id + '">' +
      '<div class="nj-tags-input nj-multi-campo" id="' + id + '" tabindex="0" role="combobox" aria-haspopup="listbox" aria-expanded="' + aberto + '">' +
        sel.map(function (n, i) {
          return '<span class="nj-chip">' + esc(n) + (i === 0 && op.principal ? ' <small class="nj-multi-principal">principal</small>' : '') +
            '<button type="button" class="nj-chip-x" data-multi-remover="' + esc(n) + '" aria-label="Remover ' + esc(n) + '"><span class="material-icons">close</span></button></span>';
        }).join('') +
        (sel.length ? '' : '<span class="nj-multi-ph">' + esc(op.placeholder || 'Selecione') + '</span>') +
        '<span class="material-icons nj-multi-seta">' + (aberto ? 'arrow_drop_up' : 'arrow_drop_down') + '</span></div>' +
      '<div class="nj-combo-list' + (aberto ? '' : ' nj-hidden') + '" role="listbox" aria-multiselectable="true">' +
        (op.todos && opcoes.length > 1 ? '<label class="nj-combo-item nj-multi-op nj-multi-todos"><input type="checkbox" data-multi-op data-multi-todos value="__todos__"' +
          (opcoes.every(function (o) { return sel.indexOf(o) >= 0; }) ? ' checked' : '') + '> <b>Todos</b></label>' : '') +
        opcoes.map(function (o) {
          return '<label class="nj-combo-item nj-multi-op"><input type="checkbox" data-multi-op value="' + esc(o) + '"' + (sel.indexOf(o) >= 0 ? ' checked' : '') + '> ' + esc(o) + '</label>';
        }).join('') + '</div></div>';
  }
  function ligarMulti(raiz, id, obter, redesenhar, aoMudar) {
    function dono(el) { var m = el.closest('[data-multi]'); return m && m.getAttribute('data-multi') === id ? m : null; }
    function reabrir() { var c = document.getElementById(id); if (c) c.focus(); }
    raiz.addEventListener('click', function (e) {
      if (!dono(e.target)) return;
      var l = obter(); if (!l) return;
      var rm = e.target.closest('[data-multi-remover]');
      if (rm) {
        var n = rm.getAttribute('data-multi-remover'), i = l.indexOf(n);
        if (i >= 0) l.splice(i, 1);
        redesenhar(); if (aoMudar) aoMudar(); reabrir(); return;
      }
      if (e.target.closest('.nj-multi-campo')) { multiAberto = multiAberto === id ? null : id; redesenhar(); reabrir(); }
    });
    raiz.addEventListener('change', function (e) {
      var cb = e.target.closest('[data-multi-op]'); if (!cb || !dono(cb)) return;
      var l = obter(); if (!l) return;
      if (cb.hasAttribute('data-multi-todos')) {                  /* "Todos": marca ou desmarca todas as opções de uma vez */
        var vals = Array.prototype.map.call(dono(cb).querySelectorAll('[data-multi-op]:not([data-multi-todos])'), function (x) { return x.value; });
        l.length = 0; if (cb.checked) vals.forEach(function (v) { l.push(v); });
        redesenhar(); if (aoMudar) aoMudar();
        var t = document.querySelector('[data-multi="' + id + '"] [data-multi-todos]'); if (t) t.focus();
        return;
      }
      var i = l.indexOf(cb.value);
      if (cb.checked && i < 0) l.push(cb.value); else if (!cb.checked && i >= 0) l.splice(i, 1);
      redesenhar(); if (aoMudar) aoMudar();
      var lista = document.querySelector('[data-multi="' + id + '"] [value="' + cb.value.replace(/"/g, '\\"') + '"]'); if (lista) lista.focus();
    });
    raiz.addEventListener('keydown', function (e) {
      if (!e.target.closest || !e.target.closest('[data-multi="' + id + '"]')) return;
      if (e.key === 'Escape' && multiAberto === id) { multiAberto = null; redesenhar(); reabrir(); }
      else if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') && e.target.classList.contains('nj-multi-campo')) {
        e.preventDefault(); multiAberto = id; redesenhar();
        var pri = document.querySelector('[data-multi="' + id + '"] [data-multi-op]'); if (pri) pri.focus();
      }
    });
    document.addEventListener('mousedown', function (e) {
      if (multiAberto !== id || e.target.closest('[data-multi="' + id + '"]')) return;
      multiAberto = null;
      var m = document.querySelector('[data-multi="' + id + '"]');
      if (m) { m.querySelector('.nj-combo-list').classList.add('nj-hidden'); m.querySelector('.nj-multi-campo').setAttribute('aria-expanded', 'false'); m.querySelector('.nj-multi-seta').textContent = 'arrow_drop_down'; }
    });
  }

  window.NJCampos = {
    multiEditor: multiEditor, ligarMulti: ligarMulti,
    QUALIFICACOES: QUALIFICACOES,
    envolvidosEditor: envolvidosEditor, ligarEnvolvidos: ligarEnvolvidos, limparEnvolvidos: limparEnvolvidos,
    validarEnvolvidos: validarEnvolvidos, envolvidosLeitura: envolvidosLeitura,
    etiquetasEditor: etiquetasEditor, ligarEtiquetas: ligarEtiquetas, etiquetasLeitura: etiquetasLeitura
  };
})();
