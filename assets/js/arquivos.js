/* =========================================================================
   NextJuri — componente de Arquivos (pastas + arquivos), usado por
   Clientes e Contratos. Regras: CLI-20 (lista, pastas, envio, menu) e
   CLI-23 (visualizar/baixar), que valem para todo lugar que usa este componente.
   No Blazor vira um componente <ArquivosPainel Origem="..."/>.

   Uso:
     var painel = NJArquivos.criar(elemento, {
       obterItens: function () { return [...] },      // lista atual de itens
       gravarItens: function (lista) { return true }, // salva e devolve sucesso
       vazio: 'Nenhum arquivo enviado ainda.'         // texto da pasta inicial vazia
     });
     painel.desenhar();
   Depende de: shell.js (window.NJ).
   ========================================================================= */
(function () {
  'use strict';

  var EXTENSOES = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png'];
  var LIMITE_ARQUIVO = 10 * 1024 * 1024;
  var FORMATOS_TEXTO = 'PDF, Word, Excel, PowerPoint, JPG ou PNG · até 10 MB';
  var esc = function (s) { return NJ.esc(s); };

  function normalizar(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
  function extensao(nome) { var m = /\.([^.]+)$/.exec(nome || ''); return m ? m[1].toLowerCase() : ''; }
  function iconeArquivo(item) {
    if (item.tipo === 'pasta') return 'folder';
    var e = extensao(item.nome);
    if (e === 'pdf') return 'picture_as_pdf';
    if (e === 'jpg' || e === 'jpeg' || e === 'png') return 'image';
    if (e === 'xls' || e === 'xlsx') return 'table_chart';
    if (e === 'ppt' || e === 'pptx') return 'slideshow';
    return 'description';
  }
  function tamanhoFmt(bytes) {
    bytes = bytes || 0;
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' KB';
    return (bytes / 1024 / 1024).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' MB';
  }
  function novoId() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function agoraISO() { return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19); }
  function usuarioAtual() { return ((window.NJ_MOCK && NJ_MOCK.usuarios) || {})[NJ.perfil] ? NJ_MOCK.usuarios[NJ.perfil].nome : 'Usuário'; }
  /* CLI-23: tipo de visualização pelo formato */
  function tipoVisualizacao(nome) {
    var e = extensao(nome);
    if (e === 'jpg' || e === 'jpeg' || e === 'png') return 'imagem';
    if (e === 'pdf') return 'pdf';
    return 'outro';
  }

  /* ---------- Conteúdo dos arquivos enviados no protótipo ----------
     Guardado no IndexedDB do navegador (o localStorage não comporta arquivos).
     Se o navegador não permitir, fica só na memória até fechar a página.
     No sistema real o arquivo fica no servidor. */
  var memoria = {};
  var bancoPromessa = null;
  function banco() {
    if (bancoPromessa) return bancoPromessa;
    bancoPromessa = new Promise(function (resolve) {
      try {
        var req = window.indexedDB.open('nextjuri-arquivos', 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('conteudos'); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return bancoPromessa;
  }
  function salvarConteudo(id, blob) {
    memoria[id] = blob;
    return banco().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('conteudos', 'readwrite');
          tx.objectStore('conteudos').put(blob, id);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }
  function lerConteudo(id) {
    if (memoria[id]) return Promise.resolve(memoria[id]);
    return banco().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var req = db.transaction('conteudos', 'readonly').objectStore('conteudos').get(id);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }
  function apagarConteudos(ids) {
    ids.forEach(function (id) { delete memoria[id]; });
    return banco().then(function (db) {
      if (!db) return;
      try { var st = db.transaction('conteudos', 'readwrite').objectStore('conteudos'); ids.forEach(function (id) { st.delete(id); }); } catch (e) { /* ignora */ }
    });
  }

  /* ---------- Baixar e visualizar (CLI-23) ---------- */
  function baixar(it) {
    lerConteudo(it.id).then(function (blob) {
      if (!blob) { NJ.toast('Este é um arquivo de exemplo do protótipo, sem conteúdo real para baixar.', 'info'); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = it.nome;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    });
  }
  function visualizar(it) {
    var tipo = tipoVisualizacao(it.nome);
    var meta = tamanhoFmt(it.tamanho) + ' · Enviado em ' + NJ.fmt.dataHora(it.enviadoEm) + ' por ' + it.enviadoPor;
    var fundo = document.createElement('div');
    fundo.className = 'nj-modal-backdrop is-open';
    fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true'); fundo.setAttribute('aria-label', it.nome);
    fundo.innerHTML = '<div class="nj-modal nj-file-viewer' + (tipo === 'pdf' ? ' is-pdf' : '') + '" data-regra="CLI-23">' +
      '<div class="nj-modal-header"><span class="material-icons nj-muted" style="margin-top:2px">' + iconeArquivo(it) + '</span>' +
        '<div class="nj-modal-heading"><div class="nj-modal-title" style="overflow-wrap:anywhere">' + esc(it.nome) + '</div>' +
        '<div class="nj-modal-subtitle">' + esc(meta) + '</div></div>' +
        '<button class="nj-icon-btn js-baixar" type="button" aria-label="Baixar" data-tip="Baixar"><span class="material-icons">download</span></button>' +
        '<button class="nj-icon-btn js-fechar" type="button" aria-label="Fechar" data-tip="Fechar"><span class="material-icons">close</span></button></div>' +
      '<div class="nj-modal-body"><div class="nj-field-status">Carregando arquivo...</div></div></div>';
    var urlObjeto = null;
    function fechar() {
      fundo.remove(); document.removeEventListener('keydown', tecla);
      if (urlObjeto) URL.revokeObjectURL(urlObjeto);
    }
    function tecla(e) { if (e.key === 'Escape') fechar(); }
    fundo.addEventListener('click', function (e) {
      if (e.target === fundo || e.target.closest('.js-fechar')) fechar();
      else if (e.target.closest('.js-baixar')) baixar(it);
    });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(fundo);
    fundo.querySelector('.js-fechar').focus();

    var corpo = fundo.querySelector('.nj-modal-body');
    function semPrevia(icone, texto, comBotao) {
      corpo.innerHTML = '<div class="nj-empty"><span class="material-icons">' + icone + '</span><p class="nj-empty-text">' + texto + '</p>' +
        (comBotao ? '<button class="nj-btn nj-btn--secondary js-baixar" type="button"><span class="material-icons">download</span>Baixar arquivo</button>' : '') + '</div>';
    }
    if (tipo === 'outro') {
      semPrevia(iconeArquivo(it), 'Arquivos do Word, Excel e PowerPoint não podem ser visualizados aqui. Baixe o arquivo para abrir no seu computador.', true);
      return;
    }
    lerConteudo(it.id).then(function (blob) {
      if (!document.body.contains(fundo)) return;
      if (!blob) { semPrevia(iconeArquivo(it), 'Este é um arquivo de exemplo do protótipo, sem conteúdo real para mostrar. Envie um PDF ou uma imagem para ver a visualização funcionando.', false); return; }
      urlObjeto = URL.createObjectURL(blob);
      corpo.innerHTML = tipo === 'imagem'
        ? '<img src="' + urlObjeto + '" alt="' + esc(it.nome) + '">'
        : '<iframe src="' + urlObjeto + '" title="' + esc(it.nome) + '"></iframe>';
    });
  }

  /* ---------- PDF de exemplo (só no protótipo) ----------
     Os arquivos dos dados fictícios não têm conteúdo. Para a prévia não ficar vazia,
     montamos na hora um PDF simples de 1 página com o texto dado. No sistema real não existe. */
  function pdfDeExemplo(titulo, linhas) {
    function txt(s) {
      return String(s).replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, function (c) {
        var n = c.charCodeAt(0); return n < 256 ? '\\' + ('00' + n.toString(8)).slice(-3) : '?';
      });
    }
    var y = 780, corpo = 'BT /F1 9 Tf 0.75 0.33 0.05 rg 56 806 Td (' + txt('DOCUMENTO DE EXEMPLO DO PROTOTIPO - SEM VALOR') + ') Tj ET\n' +
      'BT /F2 15 Tf 0 0 0 rg 56 ' + y + ' Td (' + txt(titulo) + ') Tj ET\n';
    y -= 30;
    (linhas || []).forEach(function (l) {
      if (l === '') { y -= 8; return; }
      corpo += 'BT /F1 11 Tf 0.2 0.2 0.2 rg 56 ' + y + ' Td (' + txt(l) + ') Tj ET\n'; y -= 17;
    });
    corpo += '0.6 G 56 120 m 260 120 l S 330 120 m 540 120 l S\n' +
      'BT /F1 9 Tf 0.4 0.4 0.4 rg 56 106 Td (' + txt('Contratante') + ') Tj ET\nBT /F1 9 Tf 0.4 0.4 0.4 rg 330 106 Td (' + txt('Contratado') + ') Tj ET\n';
    var objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
      '<< /Length ' + corpo.length + ' >>\nstream\n' + corpo + 'endstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
    ];
    var pdf = '%PDF-1.4\n', offs = [];
    objs.forEach(function (o, i) { offs.push(pdf.length); pdf += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xref = pdf.length;
    pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(function (o) { return ('0000000000' + o).slice(-10) + ' 00000 n \n'; }).join('') +
      'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([pdf], { type: 'application/pdf' });
  }

  /* ---------- ZIP (CLI-24): sem biblioteca, arquivos guardados sem compressão ----------
     entradas: [{ caminho: 'pasta/arquivo.pdf', dados: Uint8Array }] ou { caminho: 'pasta/', pasta: true }.
     No sistema real o servidor monta o .zip (GET .../arquivos/zip). */
  var tabelaCrc = null;
  function crc32(b) {
    if (!tabelaCrc) { tabelaCrc = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tabelaCrc[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) crc = tabelaCrc[(crc ^ b[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function zipar(entradas) {
    var enc = new TextEncoder(), partes = [], central = [], pos = 0, d = new Date();
    var hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var data = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    function cab(tam) { var b = new Uint8Array(tam); return { b: b, v: new DataView(b.buffer) }; }
    entradas.forEach(function (e) {
      var nome = enc.encode(e.caminho), dados = e.pasta ? new Uint8Array(0) : e.dados, crc = crc32(dados);
      var l = cab(30); var v = l.v;
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
      v.setUint16(10, hora, true); v.setUint16(12, data, true); v.setUint32(14, crc, true);
      v.setUint32(18, dados.length, true); v.setUint32(22, dados.length, true); v.setUint16(26, nome.length, true); v.setUint16(28, 0, true);
      var c = cab(46); var w = c.v;
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(10, 0, true);
      w.setUint16(12, hora, true); w.setUint16(14, data, true); w.setUint32(16, crc, true); w.setUint32(20, dados.length, true); w.setUint32(24, dados.length, true);
      w.setUint16(28, nome.length, true); w.setUint32(38, e.pasta ? 0x10 : 0, true); w.setUint32(42, pos, true);
      partes.push(l.b, nome, dados); central.push(c.b, nome);
      pos += 30 + nome.length + dados.length;
    });
    var tamCentral = central.reduce(function (s, x) { return s + x.length; }, 0);
    var f = cab(22); var z = f.v;
    z.setUint32(0, 0x06054b50, true); z.setUint16(8, entradas.length, true); z.setUint16(10, entradas.length, true);
    z.setUint32(12, tamCentral, true); z.setUint32(16, pos, true);
    return new Blob(partes.concat(central, [f.b]), { type: 'application/zip' });
  }
  function nomeSeguro(n) { return String(n || 'arquivos').replace(/[\\/:*?"<>|]+/g, '-').trim(); }
  /* Junta todos os arquivos (com as pastas) e baixa um .zip */
  function baixarZip(lista, nomeZip) {
    var porId = {}; lista.forEach(function (i) { porId[i.id] = i; });
    function caminhoDe(it) { var partes = [nomeSeguro(it.nome)], p = it.paiId; while (p && porId[p]) { partes.unshift(nomeSeguro(porId[p].nome)); p = porId[p].paiId; } return partes.join('/'); }
    var arquivos = lista.filter(function (i) { return i.tipo !== 'pasta'; });
    var pastas = lista.filter(function (i) { return i.tipo === 'pasta'; });
    return Promise.all(arquivos.map(function (it) { return lerConteudo(it.id).then(function (blob) { return { it: it, blob: blob }; }); })).then(function (res) {
      var semConteudo = [];
      res.forEach(function (r) {
        if (!r.blob && tipoVisualizacao(r.it.nome) === 'pdf') r.blob = pdfDeExemplo(r.it.nome.replace(/\.pdf$/i, ''), ['Arquivo de exemplo do protótipo NextJuri.', '', 'O original não tem conteúdo: este PDF foi gerado só para o .zip.']);
        if (!r.blob) semConteudo.push(caminhoDe(r.it));
      });
      return Promise.all(res.filter(function (r) { return r.blob; }).map(function (r) {
        return r.blob.arrayBuffer().then(function (buf) { return { caminho: caminhoDe(r.it), dados: new Uint8Array(buf) }; });
      })).then(function (entradas) {
        pastas.forEach(function (p) { entradas.push({ caminho: caminhoDe(p) + '/', pasta: true }); });
        entradas.sort(function (a, b) { return a.caminho.localeCompare(b.caminho, 'pt-BR'); });
        if (semConteudo.length) entradas.push({ caminho: 'LEIA-ME - arquivos de exemplo.txt',
          dados: new TextEncoder().encode('Estes arquivos são de exemplo do protótipo e não têm conteúdo, por isso não estão no .zip:\r\n\r\n' + semConteudo.join('\r\n') + '\r\n') });
        var url = URL.createObjectURL(zipar(entradas));
        var a = document.createElement('a'); a.href = url; a.download = nomeSeguro(nomeZip || 'arquivos') + '.zip';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        return { arquivos: arquivos.length, semConteudo: semConteudo.length };
      });
    });
  }

  /* ---------- Diálogo simples com um campo (MudDialog) ----------
     op: { titulo, subtitulo, rotulo, botao, perigo, controle (html com id="dlg-in"), validar(v) -> mensagem | undefined }
     Devolve Promise com o valor, ou null se cancelou. */
  function dialogo(op) {
    return new Promise(function (resolve) {
      var fundo = document.createElement('div');
      fundo.className = 'nj-modal-backdrop is-open';
      fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true');
      fundo.innerHTML = '<form class="nj-modal ' + (op.largo ? '' : 'nj-modal--small') + '" novalidate>' +
        '<div class="nj-modal-header"><div class="nj-modal-heading"><div class="nj-modal-title">' + op.titulo + '</div>' +
          (op.subtitulo ? '<div class="nj-modal-subtitle">' + esc(op.subtitulo) + '</div>' : '') + '</div>' +
          '<button class="nj-icon-btn js-fechar" type="button" aria-label="Fechar"><span class="material-icons">close</span></button></div>' +
        '<div class="nj-modal-body">' + (op.antes || '') + '<div class="nj-field" id="dlg-campo"><label class="nj-label" for="dlg-in">' + op.rotulo + '</label>' + op.controle +
          '<span class="nj-field-error nj-hidden" id="dlg-erro"></span>' + (op.ajuda ? '<span class="nj-field-help">' + op.ajuda + '</span>' : '') + '</div></div>' +
        '<div class="nj-modal-footer"><button class="nj-btn nj-btn--secondary js-fechar" type="button">Cancelar</button><span class="nj-spacer"></span>' +
          '<button class="nj-btn ' + (op.perigo ? 'nj-btn--danger-filled' : 'nj-btn--primary') + '" type="submit">' + op.botao + '</button></div></form>';
      document.body.appendChild(fundo);
      var input = fundo.querySelector('#dlg-in');
      setTimeout(function () { input.focus(); if (input.select && input.tagName === 'INPUT') input.select(); }, 30);
      function fim(v) { fundo.remove(); resolve(v); }
      fundo.addEventListener('click', function (e) { if (e.target.closest('.js-fechar')) fim(null); });
      fundo.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var erro = op.validar ? op.validar(input.value) : null;
        if (erro) {
          fundo.querySelector('#dlg-campo').classList.add('has-error');
          var m = fundo.querySelector('#dlg-erro'); m.textContent = erro; m.classList.remove('nj-hidden');
          input.focus(); return;
        }
        fim(input.value);
      });
    });
  }
  function campoTexto(valor) { return '<input class="nj-input" id="dlg-in" autocomplete="off" maxlength="120" value="' + esc(valor || '') + '">'; }

  /* ---------- Painel de arquivos ---------- */
  function criar(painel, op) {
    var pastaAtual = null;
    var entrada = document.createElement('input');
    entrada.type = 'file'; entrada.multiple = true; entrada.hidden = true;
    entrada.accept = EXTENSOES.map(function (e) { return '.' + e; }).join(',');
    document.body.appendChild(entrada);
    entrada.addEventListener('change', function () { enviar(entrada.files); });

    function itens() { return op.obterItens() || []; }
    function gravar(lista) {
      if (op.gravarItens(lista)) return true;
      NJ.toast('Não foi possível salvar. Tente novamente.', 'error');
      return false;
    }
    function filhos(lista, paiId) {
      return lista.filter(function (i) { return (i.paiId || null) === paiId; }).sort(function (a, b) {
        if (a.tipo !== b.tipo) return a.tipo === 'pasta' ? -1 : 1;
        return a.nome.localeCompare(b.nome, 'pt-BR');
      });
    }
    function caminho(lista, id) {
      var out = [], atual = id;
      while (atual) {
        var p = lista.filter(function (i) { return i.id === atual; })[0];
        if (!p) break; out.unshift(p); atual = p.paiId;
      }
      return out;
    }
    function descendentes(lista, id) {
      var res = [];
      filhos(lista, id).forEach(function (f) { res.push(f); if (f.tipo === 'pasta') res = res.concat(descendentes(lista, f.id)); });
      return res;
    }
    /* Nome único na pasta: "arquivo (2).pdf" */
    function nomeLivre(lista, paiId, nome, ignorarId) {
      var usados = filhos(lista, paiId).filter(function (i) { return i.id !== ignorarId; }).map(function (i) { return normalizar(i.nome); });
      if (usados.indexOf(normalizar(nome)) < 0) return nome;
      var m = /^(.*?)(\.[^.]+)?$/.exec(nome), n = 2, tentativa;
      do { tentativa = m[1] + ' (' + n++ + ')' + (m[2] || ''); } while (usados.indexOf(normalizar(tentativa)) >= 0);
      return tentativa;
    }
    function nomeOcupado(lista, paiId, nome, ignorarId) {
      return filhos(lista, paiId).some(function (i) { return i.id !== ignorarId && normalizar(i.nome) === normalizar(nome); });
    }

    function desenhar() {
      var lista = itens();
      if (pastaAtual && !lista.some(function (i) { return i.id === pastaAtual; })) pastaAtual = null;
      var trilha = caminho(lista, pastaAtual);
      var conteudo = filhos(lista, pastaAtual);

      var rota = '<nav class="nj-folder-path" aria-label="Pasta atual">' +
        (pastaAtual ? '<button type="button" data-ir=""><span class="material-icons">home</span>Arquivos</button>'
                    : '<span class="is-current" style="color:var(--nj-text);display:inline-flex;align-items:center;gap:4px"><span class="material-icons">home</span>Arquivos</span>') +
        trilha.map(function (p, i) {
          return '<span class="material-icons nj-sep">chevron_right</span>' +
            (i === trilha.length - 1 ? '<span class="is-current">' + esc(p.nome) + '</span>' : '<button type="button" data-ir="' + p.id + '">' + esc(p.nome) + '</button>');
        }).join('') + '</nav>';

      var linhas = conteudo.map(function (it) {
        var meta = it.tipo === 'pasta'
          ? (function (n) { return n + (n === 1 ? ' item' : ' itens'); })(filhos(lista, it.id).length)
          : tamanhoFmt(it.tamanho) + ' · Enviado em ' + NJ.fmt.data(it.enviadoEm) + ' por ' + esc(it.enviadoPor);
        return '<div class="nj-file-row' + (it.tipo === 'pasta' ? ' is-folder' : '') + '" data-item="' + it.id + '">' +
          '<span class="material-icons">' + iconeArquivo(it) + '</span>' +
          '<div class="nj-file-info"><div class="nj-file-name">' + esc(it.nome) + (it.etiqueta ? ' <span class="nj-chip">' + esc(it.etiqueta) + '</span>' : '') + '</div><div class="nj-file-meta">' + meta + '</div></div>' +
          '<button class="nj-icon-btn js-item-menu" type="button" aria-label="Ações de ' + esc(it.nome) + '" data-tip="Mais ações"><span class="material-icons">more_vert</span></button>' +
          '</div>';
      }).join('');

      painel.innerHTML =
        '<div class="nj-files-bar">' + rota +
          '<div class="nj-page-actions">' +
            (lista.some(function (i) { return i.tipo !== 'pasta'; })
              ? '<button class="nj-btn nj-btn--secondary" type="button" data-acao="zip" data-regra="CLI-24" data-tip="Baixa todos os arquivos, com as pastas, num arquivo .zip"><span class="material-icons">folder_zip</span>Baixar tudo (.zip)</button>' : '') +
            '<button class="nj-btn nj-btn--secondary" type="button" data-acao="nova-pasta"><span class="material-icons">create_new_folder</span>Nova pasta</button>' +
            '<button class="nj-btn nj-btn--primary" type="button" data-acao="enviar" data-regra="CLI-20"><span class="material-icons">upload_file</span>Enviar arquivos</button>' +
            '<button class="nj-icon-btn" type="button" aria-label="Formatos aceitos: ' + FORMATOS_TEXTO + '" data-tip="' + FORMATOS_TEXTO + '"><span class="material-icons">info_outline</span></button>' +
          '</div>' +
        '</div>' +
        (conteudo.length
          ? '<div class="nj-file-list">' + linhas + '</div>'
          : '<div class="nj-empty"><span class="material-icons">folder_open</span><p class="nj-empty-text">' +
            (pastaAtual ? 'Esta pasta está vazia.' : (op.vazio || 'Nenhum arquivo enviado ainda.')) + '</p></div>');
    }

    painel.addEventListener('click', function (e) {
      var ir = e.target.closest('[data-ir]');
      if (ir) { pastaAtual = ir.getAttribute('data-ir') || null; desenhar(); return; }
      if (e.target.closest('[data-acao="enviar"]')) { entrada.value = ''; entrada.click(); return; }
      if (e.target.closest('[data-acao="nova-pasta"]')) { novaPasta(); return; }
      var bz = e.target.closest('[data-acao="zip"]');
      if (bz) {
        if (bz.disabled) return;
        var htmlOriginal = bz.innerHTML; bz.disabled = true; bz.innerHTML = '<span class="material-icons">hourglass_top</span>Preparando...';
        baixarZip(itens(), typeof op.nomeZip === 'function' ? op.nomeZip() : op.nomeZip).then(function (r) {
          NJ.toast(r.arquivos + ' arquivo(s) no .zip' + (r.semConteudo ? '; ' + r.semConteudo + ' de exemplo sem conteúdo ficaram de fora (veja o LEIA-ME).' : '.'), 'success');
        }, function () { NJ.toast('Não foi possível montar o .zip.', 'error'); })
          .then(function () { bz.disabled = false; bz.innerHTML = htmlOriginal; });
        return;
      }
      var row = e.target.closest('[data-item]'); if (!row) return;
      var it = itens().filter(function (i) { return i.id === row.getAttribute('data-item'); })[0]; if (!it) return;
      var menu = e.target.closest('.js-item-menu');
      if (menu) { menuItem(menu, it); return; }
      if (it.tipo === 'pasta') { pastaAtual = it.id; desenhar(); }
      else visualizar(it);                                    /* CLI-23: clicar no arquivo abre a visualização */
    });

    /* Envia arquivos para a pasta atual (ou para paiId). Devolve os itens criados. */
    function enviar(arquivos, opcoesEnvio) {
      opcoesEnvio = opcoesEnvio || {};
      if (!arquivos || !arquivos.length) return [];
      var destino = 'paiId' in opcoesEnvio ? opcoesEnvio.paiId : pastaAtual;
      var lista = itens(), criados = [], recusados = [];
      Array.prototype.forEach.call(arquivos, function (f) {
        if ((opcoesEnvio.extensoes || EXTENSOES).indexOf(extensao(f.name)) < 0) { recusados.push(f.name + ' (formato não aceito)'); return; }
        if (f.size > LIMITE_ARQUIVO) { recusados.push(f.name + ' (maior que 10 MB)'); return; }
        var item = { id: novoId(), tipo: 'arquivo', nome: nomeLivre(lista, destino, opcoesEnvio.nome || f.name), paiId: destino,
          tamanho: f.size, enviadoEm: agoraISO(), enviadoPor: usuarioAtual(), temConteudo: true };
        if (opcoesEnvio.etiqueta) item.etiqueta = opcoesEnvio.etiqueta;
        if (opcoesEnvio.protegido) item.protegido = true;
        lista.push(item); criados.push(item);
        salvarConteudo(item.id, f);
      });
      if (criados.length && !gravar(lista)) return [];
      desenhar();
      if (!opcoesEnvio.silencioso && criados.length) NJ.toast(criados.length === 1 ? 'Arquivo enviado.' : criados.length + ' arquivos enviados.', 'success');
      if (recusados.length) NJ.toast('Não enviado: ' + recusados.join('; ') + '. Aceitos: ' + (opcoesEnvio.aceitosTexto || FORMATOS_TEXTO.replace(' · ', ', ')) + '.', 'warning');
      return criados;
    }

    function menuItem(ancora, it) {
      var opcoes = [];
      if (it.tipo === 'arquivo') opcoes.push({ icone: 'visibility', texto: 'Visualizar', acao: function () { visualizar(it); } });
      opcoes.push({ icone: 'drive_file_rename_outline', texto: 'Renomear', acao: function () { renomear(it); } });
      opcoes.push({ icone: 'drive_file_move', texto: 'Mover', acao: function () { mover(it); } });
      if (it.tipo === 'arquivo') opcoes.push({ icone: 'download', texto: 'Baixar', acao: function () { baixar(it); } });
      if (!it.protegido) {
        opcoes.push('-');
        opcoes.push({ icone: 'delete', texto: 'Excluir', perigo: true, acao: function () { excluir(it); } });
      }
      NJ.abrirMenu(ancora, opcoes);
    }

    function novaPasta() {
      dialogo({ titulo: 'Nova pasta', rotulo: 'Nome da pasta', botao: 'Criar pasta', controle: campoTexto(''),
        validar: function (v) {
          v = v.trim();
          if (!v) return 'Informe o nome da pasta.';
          if (/[\\\/:*?"<>|]/.test(v)) return 'O nome não pode ter estes caracteres: \\ / : * ? " < > |';
          if (nomeOcupado(itens(), pastaAtual, v)) return 'Já existe um item com esse nome nesta pasta.';
        }
      }).then(function (v) {
        if (v == null) return;
        var lista = itens();
        lista.push({ id: novoId(), tipo: 'pasta', nome: v.trim(), paiId: pastaAtual, criadoEm: agoraISO() });
        if (gravar(lista)) { desenhar(); NJ.toast('Pasta criada.', 'success'); }
      });
    }

    function renomear(it) {
      var ext = it.tipo === 'arquivo' ? extensao(it.nome) : '';
      dialogo({ titulo: it.tipo === 'pasta' ? 'Renomear pasta' : 'Renomear arquivo', subtitulo: it.nome, rotulo: 'Novo nome', botao: 'Renomear', controle: campoTexto(it.nome),
        validar: function (v) {
          v = v.trim();
          if (!v) return 'Informe o novo nome.';
          if (/[\\\/:*?"<>|]/.test(v)) return 'O nome não pode ter estes caracteres: \\ / : * ? " < > |';
          if (ext && extensao(v) !== ext) v += '.' + ext;
          if (nomeOcupado(itens(), it.paiId || null, v, it.id)) return 'Já existe um item com esse nome nesta pasta.';
        }
      }).then(function (v) {
        if (v == null) return;
        v = v.trim(); if (ext && extensao(v) !== ext) v += '.' + ext;   /* mantém a extensão do arquivo */
        var lista = itens();
        lista.forEach(function (i) { if (i.id === it.id) i.nome = v; });
        if (gravar(lista)) { desenhar(); NJ.toast('Nome alterado.', 'success'); if (op.aoAlterar) op.aoAlterar(); }
      });
    }

    function mover(it) {
      var lista = itens();
      var proibidos = [it.id].concat(it.tipo === 'pasta' ? descendentes(lista, it.id).map(function (d) { return d.id; }) : []);
      var destinos = [{ id: '', nome: 'Arquivos (pasta inicial)' }];
      (function percorrer(pai, prefixo) {
        filhos(lista, pai).filter(function (i) { return i.tipo === 'pasta' && proibidos.indexOf(i.id) < 0; }).forEach(function (p) {
          destinos.push({ id: p.id, nome: prefixo + p.nome });
          percorrer(p.id, prefixo + p.nome + ' / ');
        });
      })(null, 'Arquivos / ');
      var atual = it.paiId || '';
      var ctrl = '<select class="nj-select" id="dlg-in">' + destinos.map(function (d) {
        return '<option value="' + d.id + '"' + (d.id === atual ? ' selected' : '') + '>' + esc(d.nome) + (d.id === atual ? ' (atual)' : '') + '</option>';
      }).join('') + '</select>';
      dialogo({ titulo: 'Mover para outra pasta', subtitulo: it.nome, rotulo: 'Pasta de destino', botao: 'Mover', controle: ctrl,
        validar: function (v) {
          if (v === atual) return 'O item já está nesta pasta. Escolha outra.';
          if (nomeOcupado(itens(), v || null, it.nome, it.id)) return 'Já existe um item com esse nome na pasta de destino.';
        }
      }).then(function (v) {
        if (v == null) return;
        var l = itens();
        l.forEach(function (i) { if (i.id === it.id) i.paiId = v || null; });
        if (gravar(l)) { desenhar(); NJ.toast('Item movido.', 'success'); }
      });
    }

    function excluir(it) {
      var lista = itens();
      var dentro = it.tipo === 'pasta' ? descendentes(lista, it.id) : [];
      if (dentro.some(function (d) { return d.protegido; })) {
        NJ.toast('Esta pasta tem um arquivo que não pode ser excluído (' + dentro.filter(function (d) { return d.protegido; })[0].nome + '). Mova-o antes.', 'warning');
        return;
      }
      var texto = it.tipo === 'pasta'
        ? 'A pasta "' + it.nome + '"' + (dentro.length ? ' e os ' + dentro.length + ' itens dentro dela serão apagados' : ' será apagada') + ' definitivamente. O registro da exclusão fica no histórico.'
        : 'O arquivo "' + it.nome + '" será apagado definitivamente. O registro da exclusão fica no histórico.';
      NJ.confirmar({ titulo: it.tipo === 'pasta' ? 'Excluir pasta?' : 'Excluir arquivo?', texto: texto, botao: 'Excluir', perigo: true })
        .then(function (ok) {
          if (!ok) return;
          var fora = [it.id].concat(dentro.map(function (d) { return d.id; }));
          apagarConteudos(fora);
          if (gravar(itens().filter(function (i) { return fora.indexOf(i.id) < 0; }))) {
            desenhar(); NJ.toast(it.tipo === 'pasta' ? 'Pasta excluída.' : 'Arquivo excluído.', 'success');
          }
        });
    }

    return { desenhar: desenhar, enviar: enviar, visualizar: visualizar, baixar: baixar };
  }

  window.NJArquivos = {
    criar: criar, visualizar: visualizar, baixar: baixar, dialogo: dialogo, campoTexto: campoTexto,
    EXTENSOES: EXTENSOES, LIMITE_ARQUIVO: LIMITE_ARQUIVO, FORMATOS_TEXTO: FORMATOS_TEXTO,
    extensao: extensao, iconeArquivo: iconeArquivo, tamanhoFmt: tamanhoFmt, novoId: novoId, agoraISO: agoraISO, usuarioAtual: usuarioAtual,
    tipoVisualizacao: tipoVisualizacao, pdfDeExemplo: pdfDeExemplo, zipar: zipar, baixarZip: baixarZip, salvarConteudo: salvarConteudo, lerConteudo: lerConteudo, apagarConteudos: apagarConteudos
  };
})();
