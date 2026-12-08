/* =========================================================================
   NextJuri — PAINEL DE DADOS (só do protótipo; não vai para o Blazor)
   Botão fixo no canto inferior direito. Mostra:
     • Registro ao vivo: o JSON que cada operação enviaria ao servidor e o que
       receberia de volta, capturado na hora em que você salva algo.
     • Por módulo: as operações (método + rota sugerida), os campos, quais são
       obrigatórios, o que entra e o que não entra, com exemplos.
   Carregado pelo shell.js em todas as páginas. Não altera nenhuma tela:
   observa os salvamentos (NJ.store) e as chamadas à FinanceiroAPI.
   ========================================================================= */
(function () {
  'use strict';
  if (window.NJDados) return;

  var esc = function (s) { return NJ.esc(s); };
  var CHAVE_LOG = 'dev.registro', CHAVE_UI = 'dev.painel', MAX_LOG = 80;
  var setOriginal = NJ.store.set, getOriginal = NJ.store.get;
  function copia(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function agoraISO() { return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19); }
  function json(o) { return JSON.stringify(o, null, 2); }

  /* =====================================================================
     1. FORMATO DOS DADOS (DTOs) — o que cada entidade manda para o banco
     ===================================================================== */
  var CAMPOS_CLIENTE = ['tipo', 'nome', 'documento', 'dataNascimento', 'fantasia', 'simples', 'status', 'celular', 'telefone', 'email',
    'cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'uf', 'pais', 'observacoes',
    'rg', 'ctps', 'pis', 'tituloEleitor', 'cnh', 'passaporte', 'reservista'];
  var SO_PF = ['dataNascimento', 'rg', 'ctps', 'pis', 'tituloEleitor', 'cnh', 'passaporte', 'reservista'];
  var SO_PJ = ['fantasia', 'simples'];
  function vazioParaNull(v) { return v === '' || v === undefined ? null : v; }
  function dtoCliente(c) {
    var o = {};
    CAMPOS_CLIENTE.forEach(function (k) {
      var v = vazioParaNull(c[k]);
      if (c.tipo === 'PJ' && SO_PF.indexOf(k) >= 0) v = null;
      if (c.tipo !== 'PJ' && SO_PJ.indexOf(k) >= 0) v = k === 'simples' ? null : null;
      o[k] = v;
    });
    return o;
  }
  var CAMPOS_CONTRATO = ['clienteId', 'responsaveis', 'prioridade', 'titulo', 'area', 'descricao', 'envolvidos', 'etiquetas', 'observacoes'];
  var CAMPOS_PROCESSO = ['casoId', 'tipo', 'titulo', 'responsaveis', 'clienteQualificacao', 'acao', 'distribuidoEm', 'instancia', 'numeroProcesso',
    'juizoNumero', 'vara', 'foro', 'link', 'orgao', 'objeto', 'valorCausa', 'valorCondenacao', 'envolvidos', 'etiquetas', 'observacoes'];
  function dtoProcesso(p) { var o = {}; CAMPOS_PROCESSO.forEach(function (c) { var v = p[c]; o[c] = Array.isArray(v) ? v : vazioParaNull(v); }); return o; }
  function dtoGrupo(g) {
    if (!g) return null;
    var o = { aplica: g.aplica === undefined ? null : g.aplica, forma: g.forma || null };
    if (g.aplica === false || g.aplica === null) return o;
    o.pagador = vazioParaNull(g.pagador); o.formaPagamento = vazioParaNull(g.formaPagamento);
    if (g.percentual != null) o.percentual = g.percentual;
    if (g.sucTipo) o.tipoSucumbencia = g.sucTipo;
    if (g.forma === 'recorrente') {
      o.recorrencia = { valor: g.rec && g.rec.valor, periodicidade: g.rec && g.rec.periodicidade, dia: g.rec && g.rec.dia,
        inicio: vazioParaNull(g.rec && g.rec.inicio), fim: vazioParaNull(g.rec && g.rec.fim) };
    } else {
      o.total = g.total; o.quantidadeParcelas = g.forma === 'avista' ? 1 : g.qtd; o.primeiroVencimento = vazioParaNull(g.primeiroVencimento);
      o.parcelas = (g.parcelas || []).map(function (x) { return { numero: x.numero, valor: x.valor, vencimento: x.vencimento, recebedor: x.recebedor || null, fixa: !!x.fixa }; });
    }
    return o;
  }
  function dtoContrato(k, comCobranca) {
    var o = {};
    CAMPOS_CONTRATO.forEach(function (c) { var v = k[c]; o[c] = Array.isArray(v) ? v : vazioParaNull(v); });
    if (comCobranca && k.cobranca) {
      o.cobranca = { valorAcao: k.cobranca.valorAcao == null ? null : k.cobranca.valorAcao, lancamentos: {} };
      Object.keys(k.cobranca.grupos || {}).forEach(function (gid) { o.cobranca.lancamentos[gid] = dtoGrupo(k.cobranca.grupos[gid]); });
    }
    return o;
  }

  /* =====================================================================
     2. REGISTRO AO VIVO
     ===================================================================== */
  function lerLog() { var l = getOriginal(CHAVE_LOG, []); return Array.isArray(l) ? l : []; }
  function registrar(e) {
    e.em = agoraISO();
    var l = lerLog(); l.unshift(e);
    setOriginal(CHAVE_LOG, l.slice(0, MAX_LOG));
    var ui = estadoUI(); ui.naoVistos = (ui.naoVistos || 0) + 1; salvarUI(ui);
    /* dentro de uma aba: avisa a área de trabalho, que é quem mostra o painel */
    if (NJ.embutida) { try { window.parent.postMessage({ nj: true, tipo: 'dados' }, '*'); } catch (err) { /* ignora */ } return; }
    atualizarBotao();
    if (aberto() && ui.aba === 'registro') desenharCorpo();
  }

  /* Diferença entre dois objetos (só chaves de 1º nível) */
  function mudou(a, b, ignorar) {
    var ks = {};
    Object.keys(a || {}).concat(Object.keys(b || {})).forEach(function (k) { ks[k] = 1; });
    return Object.keys(ks).filter(function (k) { return (ignorar || []).indexOf(k) < 0 && JSON.stringify(a ? a[k] : undefined) !== JSON.stringify(b ? b[k] : undefined); });
  }
  function porId(lista) { var m = {}; (lista || []).forEach(function (x) { m[x.id] = x; }); return m; }

  /* Operações de arquivos (pastas e arquivos de um cliente/caso) */
  function registrarArquivos(base, antes, depois) {
    var A = porId(antes), D = porId(depois);
    Object.keys(D).forEach(function (id) {
      var d = D[id], a = A[id];
      if (!a) {
        if (d.tipo === 'pasta') registrar({ op: 'Criar pasta', metodo: 'POST', rota: base + '/pastas', enviado: { nome: d.nome, paiId: d.paiId || null }, recebido: { id: d.id, nome: d.nome, paiId: d.paiId || null, criadoEm: d.criadoEm } });
        else registrar({ op: 'Enviar arquivo', metodo: 'POST', rota: base + '/arquivos', formato: 'multipart/form-data',
          enviado: { arquivo: '(conteúdo do arquivo: ' + d.nome + ', ' + (window.NJArquivos ? NJArquivos.tamanhoFmt(d.tamanho) : d.tamanho + ' bytes') + ')', paiId: d.paiId || null, nome: d.nome },
          recebido: { id: d.id, nome: d.nome, paiId: d.paiId || null, tamanho: d.tamanho, enviadoEm: d.enviadoEm, enviadoPor: d.enviadoPor } });
        return;
      }
      if (a.nome !== d.nome) registrar({ op: 'Renomear ' + (d.tipo === 'pasta' ? 'pasta' : 'arquivo'), metodo: 'PATCH', rota: base + '/' + (d.tipo === 'pasta' ? 'pastas' : 'arquivos') + '/' + id, enviado: { nome: d.nome }, recebido: { id: id, nome: d.nome } });
      if ((a.paiId || null) !== (d.paiId || null)) registrar({ op: 'Mover ' + (d.tipo === 'pasta' ? 'pasta' : 'arquivo'), metodo: 'PATCH', rota: base + '/' + (d.tipo === 'pasta' ? 'pastas' : 'arquivos') + '/' + id, enviado: { paiId: d.paiId || null }, recebido: { id: id, paiId: d.paiId || null } });
    });
    var removidos = Object.keys(A).filter(function (id) { return !D[id]; });
    /* exclusão de pasta remove os filhos junto: registra só os itens "de cima" */
    removidos.filter(function (id) { return removidos.indexOf(A[id].paiId) < 0; }).forEach(function (id) {
      var a = A[id], filhos = removidos.length - 1;
      registrar({ op: 'Excluir ' + (a.tipo === 'pasta' ? 'pasta' : 'arquivo'), metodo: 'DELETE', rota: base + '/' + (a.tipo === 'pasta' ? 'pastas' : 'arquivos') + '/' + id,
        enviado: null, recebido: a.tipo === 'pasta' && filhos > 0 ? { excluidos: removidos.length, obs: 'A pasta e tudo dentro dela.' } : { excluidos: 1 } });
    });
  }

  function observarClientes(antes, depois) {
    var A = porId(antes);
    depois.forEach(function (c) {
      var a = A[c.id];
      if (!a) {
        registrar({ op: 'Criar cliente', modulo: 'clientes', metodo: 'POST', rota: '/api/clientes', enviado: dtoCliente(c),
          recebido: { id: c.id, criadoEm: c.criadoEm, mensagem: 'Cliente cadastrado com sucesso.' } });
        if (c.foto) registrar({ op: 'Enviar foto do cliente', metodo: 'PUT', rota: '/api/clientes/' + c.id + '/foto', formato: 'multipart/form-data', enviado: { arquivo: '(imagem JPG/PNG, até 5 MB)' }, recebido: { fotoUrl: '/api/clientes/' + c.id + '/foto' } });
        return;
      }
      var m = mudou(a, c, ['atualizadoEm']);
      if (!m.length) return;
      var dados = m.filter(function (k) { return ['foto', 'arquivos'].indexOf(k) < 0; });
      if (m.indexOf('arquivos') >= 0) registrarArquivos('/api/clientes/' + c.id, a.arquivos, c.arquivos);
      if (m.indexOf('foto') >= 0) registrar(c.foto
        ? { op: 'Enviar foto do cliente', metodo: 'PUT', rota: '/api/clientes/' + c.id + '/foto', formato: 'multipart/form-data', enviado: { arquivo: '(imagem JPG/PNG, até 5 MB — guardada com no máximo 800 px)' }, recebido: { fotoUrl: '/api/clientes/' + c.id + '/foto' } }
        : { op: 'Remover foto do cliente', metodo: 'DELETE', rota: '/api/clientes/' + c.id + '/foto', enviado: null, recebido: { ok: true } });
      if (!dados.length) return;
      if (dados.length === 1 && dados[0] === 'status') {
        registrar({ op: c.status === 'ativo' ? 'Reativar cliente' : 'Inativar cliente', metodo: 'PATCH', rota: '/api/clientes/' + c.id + '/status', enviado: { status: c.status }, recebido: { id: c.id, status: c.status } });
        return;
      }
      registrar({ op: 'Editar cliente', modulo: 'clientes', metodo: 'PUT', rota: '/api/clientes/' + c.id, enviado: dtoCliente(c),
        recebido: { id: c.id, atualizadoEm: c.atualizadoEm || agoraISO() }, alterados: dados });
    });
  }

  function observarContratos(antes, depois) {
    var A = porId(antes);
    depois.forEach(function (k) {
      var a = A[k.id], base = '/api/casos/' + k.id;
      if (!a) {
        registrar({ op: 'Criar caso', modulo: 'contratos', metodo: 'POST', rota: '/api/casos', enviado: dtoContrato(k, true),
          recebido: { id: k.id, numero: k.numero, situacao: k.situacao, criadoEm: k.criadoEm } });
        return;
      }
      var m = mudou(a, k, ['historico', 'valorFixo', 'exito', 'atualizadoEm']);
      if (!m.length) return;
      if (m.indexOf('arquivos') >= 0 && !(k.assinado && !a.assinado)) registrarArquivos(base, a.arquivos, k.arquivos);
      if (m.indexOf('assinado') >= 0) {
        if (k.assinado && k.assinado.semDocumento && !(a.assinado && a.assinado.semDocumento)) {
          registrar({ op: 'Confirmar contratação sem documento', metodo: 'POST', rota: base + '/contrato/aceite', enviado: { forma: k.assinado.forma, obs: k.assinado.obs || null },
            recebido: { contrato: { semDocumento: true, forma: k.assinado.forma, em: k.assinado.em, por: k.assinado.por }, situacao: k.situacao } });
        } else if (!k.assinado && a.assinado && a.assinado.semDocumento) {
          registrar({ op: 'Desfazer confirmação sem documento', metodo: 'DELETE', rota: base + '/contrato/aceite', enviado: { motivo: '(pelo menos 5 caracteres)' }, recebido: { contrato: null, situacao: k.situacao } });
        } else if (k.assinado && !k.assinado.semDocumento && (!a.assinado || a.assinado.semDocumento)) {
          var arq = (k.arquivos || []).filter(function (x) { return x.id === k.assinado.arquivoId; })[0];
          /* no sistema real é uma chamada só: tira o "Enviar arquivo" do mesmo arquivo registrado logo antes */
          var l0 = lerLog();
          if (arq && l0[0] && l0[0].op === 'Enviar arquivo' && l0[0].recebido && l0[0].recebido.id === arq.id) { l0.shift(); setOriginal(CHAVE_LOG, l0); var u0 = estadoUI(); u0.naoVistos = Math.max(0, (u0.naoVistos || 1) - 1); salvarUI(u0); }
          registrar({ op: 'Anexar contrato assinado', metodo: 'POST', rota: base + '/contrato/documento', formato: 'multipart/form-data',
            enviado: { arquivo: '(PDF, JPG ou PNG até 10 MB' + (arq ? ': ' + arq.nome : '') + ')' },
            recebido: { assinado: k.assinado, situacao: k.situacao } });
        } else if (!k.assinado && a.assinado && !a.assinado.semDocumento) {
          var ult = (k.historico || []).slice(-1)[0];
          registrar({ op: 'Excluir contrato assinado', metodo: 'DELETE', rota: base + '/contrato/documento', enviado: { motivo: '(5 a 500 caracteres)' + (ult ? ' — ' + ult.texto : '') },
            recebido: { assinado: null, situacao: k.situacao } });
        }
      }
      if (m.indexOf('situacao') >= 0 && !(m.indexOf('assinado') >= 0)) {
        if (a.situacao === 'nao_fechado' || a.situacao === 'concluido') registrar({ op: 'Reabrir caso', metodo: 'POST', rota: base + '/reabrir', enviado: null, recebido: { situacao: k.situacao } });
        else if (k.situacao === 'concluido') {
          var arqJunto = window.NJProcessos ? NJProcessos.doCaso(k.id).filter(function (p) { return p.situacao === 'arquivado' && /junto com a conclusão/.test(((p.historico || []).slice(-1)[0] || {}).texto || ''); }).length : 0;
          registrar({ op: 'Concluir caso', metodo: 'POST', rota: base + '/concluir', enviado: { resultado: k.resultado || null, obs: k.obsConclusao || null, arquivarProcessos: arqJunto > 0 },
            recebido: { situacao: 'concluido', concluidoEm: k.concluidoEm, processosArquivados: arqJunto } });
        }
        else if (k.situacao === 'em_andamento') registrar({ op: 'Iniciar atendimento', metodo: 'POST', rota: base + '/iniciar', enviado: null, recebido: { situacao: k.situacao, iniciadoEm: k.iniciadoEm } });
        else if (k.situacao === 'cancelado') registrar({ op: 'Cancelar caso', metodo: 'POST', rota: base + '/cancelar', enviado: { motivo: k.motivoCancelamento },
          recebido: { situacao: 'cancelado', obs: 'O servidor também cancela no financeiro as contas abertas e sem recebimento (ver a chamada "cancelarAbertasDaOrigem" logo acima).' } });
        else if (k.situacao === 'nao_fechado') registrar({ op: 'Marcar como não fechado', metodo: 'POST', rota: base + '/nao-fechado', enviado: { motivo: k.motivoNaoFechado }, recebido: { situacao: 'nao_fechado' } });
        else registrar({ op: 'Mudar situação', metodo: 'PATCH', rota: base + '/situacao', enviado: { situacao: k.situacao }, recebido: { situacao: k.situacao } });
      }
      if (m.indexOf('evolucoes') >= 0) {
        var novas = (k.evolucoes || []).filter(function (e) { return !(a.evolucoes || []).some(function (x) { return x.id === e.id; }); });
        novas.forEach(function (e) { registrar({ op: 'Registrar evolução', metodo: 'POST', rota: base + '/evolucoes', enviado: { texto: e.texto }, recebido: { id: e.id, autor: e.autor, em: e.em } }); });
      }
      if (m.indexOf('cobranca') >= 0) {
        var ga = (a.cobranca && a.cobranca.grupos) || {}, gd = (k.cobranca && k.cobranca.grupos) || {};
        if (JSON.stringify(a.cobranca && a.cobranca.valorAcao) !== JSON.stringify(k.cobranca && k.cobranca.valorAcao))
          registrar({ op: 'Salvar valor total da ação', metodo: 'PUT', rota: base + '/cobranca/valor-acao', enviado: { valorAcao: k.cobranca.valorAcao },
            recebido: { valorAcao: k.cobranca.valorAcao, obs: 'O servidor recalcula êxito, sucumbência em % e valor do cliente ainda não enviados (CON-27).' } });
        Object.keys(gd).forEach(function (gid) {
          var x = ga[gid] || {}, y = gd[gid];
          var semEnvio = function (g) { var c = copia(g) || {}; delete c.envio; delete c.cancelados; return c; };
          if (!x.envio && y.envio) registrar({ op: 'Enviar ao financeiro: ' + gid, metodo: 'POST', rota: base + '/cobranca/' + gid + '/enviar', enviado: null,
            recebido: { envio: y.envio, obs: 'O servidor do contrato chama a porta do financeiro (gerarContasReceber — ver a chamada registrada logo acima).' } });
          if (x.envio && !y.envio) registrar({ op: 'Cancelar lançamento: ' + gid, metodo: 'POST', rota: base + '/cobranca/' + gid + '/cancelar', enviado: { motivo: ((y.cancelados || []).slice(-1)[0] || {}).motivo || '' },
            recebido: { envio: null, cancelados: y.cancelados } });
          if (JSON.stringify(semEnvio(x)) !== JSON.stringify(semEnvio(y))) registrar({ op: 'Salvar lançamento: ' + gid, metodo: 'PUT', rota: base + '/cobranca/' + gid, enviado: dtoGrupo(y),
            recebido: { ok: true, status: 'configurado ou pendente (calculado pelo servidor)' } });
        });
      }
      var dados = m.filter(function (c) { return CAMPOS_CONTRATO.indexOf(c) >= 0; });
      if (dados.length) registrar({ op: 'Editar caso', modulo: 'contratos', metodo: 'PUT', rota: base, enviado: dtoContrato(k, false),
        recebido: { id: k.id, numero: k.numero, situacao: k.situacao }, alterados: dados });
    });
  }

  /* PRO-xx: processos */
  function observarProcessos(antes, depois) {
    var A = porId(antes);
    depois.forEach(function (p) {
      var a = A[p.id], base = '/api/processos/' + p.id;
      if (!a) {
        var k = window.NJContratos ? NJContratos.obter(p.casoId) : null;
        var junto = k && (k.historico || [])[0] && /^Caso criado junto com o processo/.test(k.historico[0].texto) && (k.historico || []).length <= 2;
        var enviado = dtoProcesso(p);
        if (junto) {
          /* no sistema real é uma chamada só: tira o "Criar caso" registrado logo antes */
          var l0 = lerLog();
          if (l0[0] && l0[0].op === 'Criar caso' && l0[0].recebido && l0[0].recebido.id === k.id) { l0.shift(); setOriginal(CHAVE_LOG, l0); var u0 = estadoUI(); u0.naoVistos = Math.max(0, (u0.naoVistos || 1) - 1); salvarUI(u0); }
          enviado.casoId = null; enviado.novoCaso = { clienteId: k.clienteId };
        }
        registrar({ op: junto ? 'Criar processo (com caso novo)' : 'Criar processo', modulo: 'processos', metodo: 'POST', rota: '/api/processos', enviado: enviado,
          recebido: junto ? { id: p.id, situacao: p.situacao, criadoEm: p.criadoEm, caso: { id: k.id, numero: k.numero, situacao: k.situacao } } : { id: p.id, situacao: p.situacao, criadoEm: p.criadoEm } });
        return;
      }
      var m = mudou(a, p, ['historico']);
      if (!m.length) return;
      if (m.indexOf('situacao') >= 0) {
        var ult = (p.historico || []).slice(-1)[0];
        if (ult && /junto com a conclusão/.test(ult.texto)) return;          /* faz parte do "Concluir caso" */
        registrar(p.situacao === 'arquivado'
          ? { op: 'Arquivar processo', metodo: 'POST', rota: base + '/arquivar', enviado: { motivo: ult && /Motivo: (.*)\.$/.test(ult.texto) ? ult.texto.match(/Motivo: (.*)\.$/)[1] : null }, recebido: { situacao: 'arquivado' } }
          : { op: 'Reativar processo', metodo: 'POST', rota: base + '/reativar', enviado: null, recebido: { situacao: 'ativo' } });
      }
      var dados = m.filter(function (c) { return CAMPOS_PROCESSO.indexOf(c) >= 0; });
      if (dados.length) registrar({ op: 'Editar processo', modulo: 'processos', metodo: 'PUT', rota: base, enviado: dtoProcesso(p), recebido: { id: p.id, situacao: p.situacao }, alterados: dados });
    });
  }

  /* Observa os salvamentos */
  NJ.store.set = function (chave, valor) {
    var antes = null;
    try {
      if (chave === 'clientes') antes = getOriginal('clientes', null) || copia((window.NJ_MOCK && NJ_MOCK.clientes) || []);
      /* lista "antes" já no formato atual (contratos antigos são convertidos ao carregar) */
      if (chave === 'contratos') antes = window.NJContratos ? NJContratos.carregar() : (getOriginal('contratos', null) || []);
      if (chave === 'processos') antes = window.NJProcessos ? NJProcessos.carregar() : (getOriginal('processos', null) || []);
    } catch (e) { antes = null; }
    var ok = setOriginal(chave, valor);
    try {
      if (ok && chave === 'clientes') observarClientes(antes || [], valor || []);
      if (ok && chave === 'contratos') observarContratos(antes || [], valor || []);
      if (ok && chave === 'processos') observarProcessos(antes || [], valor || []);
    } catch (e) { /* o painel nunca pode atrapalhar a tela */ }
    return ok;
  };

  /* Observa a porta do financeiro (só as que alteram dados) */
  var SO_LEITURA = ['consultarPorOrigem', 'historico', 'obterConta', 'hoje', 'FORMAS'];   /* FinanceiroAPI.consulta.* é objeto: não é observado */
  function embrulharFinanceiro() {
    var F = window.FinanceiroAPI; if (!F || F.__observado) return;
    Object.keys(F).forEach(function (nome) {
      if (typeof F[nome] !== 'function' || SO_LEITURA.indexOf(nome) >= 0) return;
      var orig = F[nome];
      F[nome] = function () {
        var args = Array.prototype.slice.call(arguments);
        var r = orig.apply(this, args);
        try {
          registrar({ op: 'Financeiro: ' + nome, modulo: 'financeiro', metodo: 'PORTA', rota: 'IFinanceiroService.' + nome + '(...)',
            enviado: args.length === 1 ? copia(args[0]) : copia(args), recebido: copia(r), interno: true });
        } catch (e) { /* ignora */ }
        return r;
      };
    });
    F.__observado = true;
  }

  /* =====================================================================
     3. DOCUMENTAÇÃO POR MÓDULO
     ===================================================================== */
  function exemploCliente() {
    var c = ((window.NJ_MOCK && NJ_MOCK.clientes) || []).filter(function (x) { return x.id === 2; })[0];
    return c ? dtoCliente(c) : {};
  }
  var T = { S: 'Sim', N: 'Não' };
  var DOCS = {
    clientes: {
      titulo: 'Clientes',
      intro: 'Cadastro de pessoas físicas e jurídicas. Regras em clientes.md (CLI-xx).',
      campos: [
        ['tipo', 'texto: "PF" | "PJ"', T.S, 'Padrão "PF". Trocar o tipo limpa o documento (CLI-12).'],
        ['nome', 'texto (3 a 200)', T.S, 'Nome completo (PF) ou razão social (PJ). Gravado como digitado; a tela exibe em Título Próprio (CLI-04).'],
        ['documento', 'texto só dígitos', T.N, 'CPF com 11 dígitos (PF) ou CNPJ com 14 (PJ). Sem máscara.'],
        ['dataNascimento', 'data aaaa-mm-dd', T.N, 'Só PF (CLI-26). Com o CPF, permite a consulta na Receita.'],
        ['receita', '{tipo, situacao, consultadoEm}', T.N, 'Resultado da última consulta na Receita (CLI-25/27). Some se o documento mudar. O servidor deve gravar a partir da própria consulta, não confiar no que a tela manda.'],
        ['fantasia', 'texto', T.N, 'Só PJ. Em PF vai null.'],
        ['simples', 'booleano', T.N, 'Optante pelo Simples Nacional. Só PJ; em PF vai null.'],
        ['status', 'texto: "ativo" | "inativo"', T.S, 'Padrão "ativo". Cliente nunca é excluído, só inativado (CLI-07).'],
        ['celular', 'texto só dígitos', T.N, '11 dígitos com DDD.'],
        ['telefone', 'texto só dígitos', T.N, '10 dígitos com DDD.'],
        ['email', 'texto', T.N, 'Formato nome@dominio.com.br.'],
        ['cep', 'texto só dígitos', T.N, '8 dígitos. A consulta de CEP é feita pela tela (CLI-15).'],
        ['logradouro, numero, complemento, bairro, cidade', 'texto', T.N, '"numero" é texto (aceita "S/N").'],
        ['uf', 'texto (2 letras)', T.N, 'Sigla do estado.'],
        ['pais', 'texto', T.N, 'Padrão "Brasil".'],
        ['observacoes', 'texto longo', T.N, ''],
        ['rg, ctps, passaporte, reservista', 'texto', T.N, 'Só PF (CLI-22). Passaporte: 2 letras + 6 números, maiúsculas.'],
        ['pis', 'texto só dígitos', T.N, 'Só PF. 11 dígitos.'],
        ['tituloEleitor', 'texto só dígitos', T.N, 'Só PF. 12 dígitos.'],
        ['cnh', 'texto só dígitos', T.N, 'Só PF. 11 dígitos.']
      ],
      geradosServidor: ['id', 'criadoEm', 'atualizadoEm', 'criadoPor (sugestão: guardar quem cadastrou)'],
      operacoes: [
        { op: 'Listar / pesquisar', metodo: 'GET', rota: '/api/clientes?busca=&situacao=ativo|inativo&pagina=1&porPagina=10',
          quando: 'Tela de clientes. A busca ignora acento e máscara (CLI-02).', enviado: null,
          recebido: { total: 15, ativos: 13, inativos: 2, pagina: 1, itens: [{ id: 2, tipo: 'PF', nome: 'Mariana Duarte Lopes', documento: '38291047650', celular: '11987452310', telefone: null, email: 'mariana.lopes@email.com.br', status: 'ativo' }] } },
        { op: 'Obter um cliente', metodo: 'GET', rota: '/api/clientes/{id}', quando: 'Página do cliente.', enviado: null, recebido: '$cliente+id' },
        { op: 'Criar cliente', metodo: 'POST', rota: '/api/clientes', quando: '"Novo cliente" > Salvar.', enviado: '$cliente',
          recebido: { id: 16, criadoEm: '2026-12-03T18:30:00', mensagem: 'Cliente cadastrado com sucesso.' },
          naoEntra: ['id, criadoEm (o servidor gera)', 'foto (vai depois, na rota da foto)', 'arquivos (rotas de arquivos)', 'máscaras: CPF, telefone e CEP vão só com dígitos'],
          erros: { status: 400, erros: { nome: 'Informe o nome completo.', documento: 'O CPF deve conter exatamente 11 dígitos.' } } },
        { op: 'Editar cliente', metodo: 'PUT', rota: '/api/clientes/{id}', quando: 'Página do cliente > Editar > Salvar.', enviado: '$cliente',
          recebido: { id: 2, atualizadoEm: '2026-12-03T18:31:00' },
          naoEntra: ['id (vai na rota)', 'criadoEm', 'foto e arquivos (rotas próprias)', 'Envia o cadastro inteiro (PUT), não só o que mudou: campo vazio vai null'] },
        { op: 'Consultar CNPJ na Receita', metodo: 'GET', rota: '/api/receita/cnpj/{cnpj}', quando: 'Cadastro PJ: CNPJ completo ou lupa do campo (CLI-25). Gratuita.',
          enviado: null, recebido: { situacao: 'Ativa', razaoSocial: 'ESCRITORIO CONTABIL PRISMA LTDA', fantasia: 'Prisma Contabilidade', simples: true, cep: '01310100', logradouro: 'Avenida Paulista', numero: '900',
            complemento: 'Conj. 81', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP', email: 'contato@prismacontabil.com.br', telefone: '1132845500' },
          erros: { status: 404, erro: 'CNPJ não encontrado na Receita.' } },
        { op: 'Consultar CPF na Receita', metodo: 'POST', rota: '/api/receita/cpf', quando: 'Cadastro PF: CPF + data de nascimento completos (CLI-26/27). Paga por consulta (Serpro); só se o escritório ligou.',
          enviado: { cpf: '52637481920', dataNascimento: '1979-03-22' }, recebido: { nome: 'RICARDO ALMEIDA SOUZA', situacao: 'Regular', nomeSocial: null },
          naoEntra: ['POST para o CPF não ir na URL (não fica em log de servidor nem histórico)', 'Cada chamada é cobrada: a tela só chama quando os dois campos estão completos e mudaram'],
          erros: { status: 422, erro: 'CPF e data de nascimento não conferem com a Receita.' } },
        { op: 'Inativar / reativar', metodo: 'PATCH', rota: '/api/clientes/{id}/status', quando: 'Lista > ⋮ > Inativar/Reativar (com confirmação).', enviado: { status: 'inativo' }, recebido: { id: 2, status: 'inativo' } },
        { op: 'Enviar / trocar foto', metodo: 'PUT', rota: '/api/clientes/{id}/foto', formato: 'multipart/form-data', quando: 'Ícone da câmera. JPG ou PNG até 5 MB (CLI-11).',
          enviado: { arquivo: '(imagem)' }, recebido: { fotoUrl: '/api/clientes/2/foto' } },
        { op: 'Remover foto', metodo: 'DELETE', rota: '/api/clientes/{id}/foto', quando: 'Lixeira da foto (com confirmação).', enviado: null, recebido: { ok: true } },
        { op: 'Possíveis duplicados', metodo: 'GET', rota: '/api/clientes/semelhantes?nome=&documento=&celular=&telefone=&email=',
          quando: 'Enquanto digita no cadastro novo (CLI-19). Só avisa, não bloqueia. O servidor devolve os dados já mascarados.', enviado: null,
          recebido: [{ id: 2, nome: 'Mariana Duarte Lopes', status: 'ativo', motivos: ['nome parecido', 'mesmo telefone'], documento: '***.910.476-**', telefone: '(11) * ****-2310', email: 'm***@email.com.br' }] }
      ]
    },
    contratos: {
      titulo: 'Casos',
      intro: 'O CASO é o atendimento (sempre existe). Cadastro curto: só cliente, título e responsável (CON-36). O CONTRATO é o acordo dentro do caso: documento assinado ou aceite confirmado sem documento — é ele que libera a cobrança. Os PROCESSOS ficam dentro do caso (ver aba Processos). Regras em casos.md (CON-xx). O caso só fala com o financeiro pela porta (ver aba Financeiro).',
      campos: [
        ['clienteId', 'número', T.S, 'Só cliente ativo (CON-04). Não pode mudar depois de algo enviado ao financeiro.'],
        ['titulo', 'texto (até 200)', T.S, 'Nome curto do caso. Antes se chamava "servico".'],
        ['responsaveis[]', 'lista de nomes (no banco: tabela caso_responsavel com usuarioId)', T.S, 'Pelo menos 1. Só advogados da equipe (CON-40).'],
        ['prioridade', '"baixa" | "normal" | "alta" | "urgente"', T.N, 'Padrão "normal" (CON-41).'],
        ['area', 'texto (lista)', T.N, 'Previdenciário, Trabalhista, Cível, Família, Tributário, Empresarial, Consumidor, Criminal, Imobiliário.'],
        ['descricao', 'texto longo (até 4.000)', T.N, ''],
        ['envolvidos[]', '{nome, qualificacao}', T.N, 'Até 20. Os dois campos são obrigatórios em cada linha; linha vazia é descartada (CON-37). No banco: tabela própria.'],
        ['etiquetas[]', 'texto (até 30 cada)', T.N, 'Até 10, sem repetir (CON-38).'],
        ['observacoes', 'texto longo (até 4.000)', T.N, 'Anotações internas.'],
        ['cobranca.valorAcao', 'decimal', T.N, 'Valor total da ação: base do êxito e da sucumbência em % (CON-27).'],
        ['cobranca.lancamentos.{contratual|exito|sucumbencia|cliente}', 'objeto', 'Condicional', 'Um por lançamento (CON-22). Contratual sempre existe.'],
        ['  .aplica', 'true | false | null', T.S, 'Sim / Não se aplica / A definir (o contratual não tem "A definir").'],
        ['  .forma', '"avista" | "parcelado" | "recorrente"', 'Se aplica', 'Recorrente só no contratual.'],
        ['  .total, .quantidadeParcelas, .primeiroVencimento', 'decimal, número (1–60), data', 'Se não recorrente', ''],
        ['  .parcelas[]', '{numero, valor, vencimento, recebedor, fixa}', 'Se não recorrente', 'A soma tem de bater com o total. "fixa" = valor digitado à mão (CON-28). recebedor: "escritorio" | "cliente".'],
        ['  .recorrencia', '{valor, periodicidade, dia, inicio, fim}', 'Se recorrente', 'periodicidade: mensal, bimestral, trimestral, semestral, anual. fim opcional.'],
        ['  .percentual / .tipoSucumbencia', 'decimal 0–100 / "percentual" | "valor"', T.N, 'Êxito e sucumbência.'],
        ['  .pagador, .formaPagamento', 'texto', T.N, 'Quem paga (Cliente, Parte contrária, Outro); forma (Pix, Boleto...).']
      ],
      geradosServidor: ['id', 'numero (sequencial de 4 dígitos, CON-05)', 'quantidade de processos (para a lista e o resumo)', 'situacao (começa "aguardando_assinatura" = Aguardando contrato)', 'contrato (documento ou aceite, rotas /contrato)', 'criadoEm', 'historico (CON-15)',
        'assinado (pela rota de assinatura)', 'lancamentos[].envio (pela rota de envio)', 'evolucoes (rota própria)', 'arquivos (rotas de arquivos)'],
      operacoes: [
        { op: 'Listar / pesquisar', metodo: 'GET', rota: '/api/casos?busca=&situacao=&responsavel=&pagina=1 (responsavel = um dos responsáveis)', quando: 'Casos e Processos > Casos. A busca olha cliente, título, área, etiquetas e nº.', enviado: null,
          recebido: { total: 11, porSituacao: { aguardando_assinatura: 1, aguardando_inicio: 3, em_andamento: 4, concluido: 1, nao_fechado: 1, cancelado: 1 }, itens: [{ id: 5, numero: '0005', cliente: { id: 2, nome: 'Mariana Duarte Lopes' }, titulo: 'Reclamação trabalhista...', area: 'Trabalhista', responsaveis: ['Dr. Rafael Monteiro', 'Dra. Beatriz Santos'], prioridade: 'alta', situacao: 'em_andamento', pendenteFinanceiro: false, processos: 1 }] } },
        { op: 'Criar caso', metodo: 'POST', rota: '/api/casos', quando: '"Novo caso" > Salvar.',
          enviado: { clienteId: 2, titulo: 'Reclamação trabalhista por horas extras', responsaveis: ['Dr. Rafael Monteiro'], prioridade: 'normal', area: 'Trabalhista', descricao: null, envolvidos: [{ nome: 'Metalúrgica Paulista S/A', qualificacao: 'Parte contrária' }], etiquetas: ['urgente'], observacoes: null },
          recebido: { id: 14, numero: '0014', situacao: 'aguardando_assinatura', criadoEm: '2026-12-03T18:40:00' },
          naoEntra: ['id, numero, situacao, criadoEm, historico (o servidor gera)', 'assinado, evolucoes, arquivos (rotas próprias)', 'Nada vai ao financeiro ao salvar (o envio é manual, CON-23)'],
          erros: { status: 400, erros: { clienteId: 'Escolha o cliente.', titulo: 'Dê um título ao caso.' } } },
        { op: 'Editar dados do caso', metodo: 'PUT', rota: '/api/casos/{id}', quando: 'Editar > Salvar (aba Resumo).',
          enviado: { clienteId: 2, titulo: '...', responsaveis: ['Dr. Rafael Monteiro'], prioridade: 'normal', area: 'Trabalhista', descricao: '...', envolvidos: [], etiquetas: [], observacoes: null },
          recebido: { id: 5, numero: '0005', situacao: 'em_andamento' }, naoEntra: ['Caso concluído, cancelado ou não fechado: o servidor recusa (409)', 'clienteId não muda se já houve envio ao financeiro (409)'] },
        { op: 'Salvar um lançamento da cobrança', metodo: 'PUT', rota: '/api/casos/{id}/cobranca/{contratual|exito|sucumbencia|cliente}', quando: 'Aba Honorários e financeiro > etapa do lançamento > Salvar (não envia nada).',
          enviado: { aplica: true, forma: 'parcelado', total: 3000, quantidadeParcelas: 3, primeiroVencimento: '2027-01-15', pagador: 'Cliente', formaPagamento: 'Pix',
            parcelas: [{ numero: 1, valor: 500, vencimento: '2027-01-15', recebedor: 'escritorio', fixa: true }, { numero: 2, valor: 1250, vencimento: '2027-02-15', recebedor: 'escritorio', fixa: false }, { numero: 3, valor: 1250, vencimento: '2027-03-15', recebedor: 'escritorio', fixa: false }] },
          recebido: { ok: true, status: 'configurado' }, naoEntra: ['Lançamento já enviado: o servidor recusa; para mudar, cancelar o lançamento antes (CON-24)'] },
        { op: 'Salvar lançamento recorrente (mensalista)', metodo: 'PUT', rota: '/api/casos/{id}/cobranca/contratual', quando: 'Contratual com forma "Recorrente".',
          enviado: { aplica: true, forma: 'recorrente', pagador: 'Cliente', formaPagamento: 'Boleto', recorrencia: { valor: 2500, periodicidade: 'mensal', dia: 5, inicio: '2026-02-05', fim: null } },
          recebido: { ok: true, status: 'configurado' },
          naoEntra: ['O contrato manda só a recorrência; previsão e lançamento das mensalidades são regra do Financeiro (combinado em 03/12/2026). Hoje o protótipo ainda envia 12 parcelas — ajuste pendente.'] },
        { op: 'Enviar lançamentos ao financeiro', metodo: 'POST', rota: '/api/casos/{id}/cobranca/enviar', quando: 'Etapa "Resumo e envio" > Enviar para o financeiro (CON-23).',
          enviado: { lancamentos: ['contratual', 'exito'] }, recebido: { enviados: [{ grupo: 'contratual', lote: 'L...', parcelas: 3, total: 3000 }], obs: 'O servidor chama IFinanceiroService.gerarContasReceber uma vez por lançamento.' } },
        { op: 'Confirmar contratação sem documento', metodo: 'POST', rota: '/api/casos/{id}/contrato/aceite', quando: 'Aba Contrato > Confirmar sem documento (CON-33).',
          enviado: { forma: 'whatsapp', obs: 'Aprovou a proposta de R$ 800,00 por WhatsApp em 02/12' },
          recebido: { contrato: { semDocumento: true, forma: 'whatsapp', em: '2026-12-02T14:30:00', por: 'Dra. Camila Ferreira' }, situacao: 'aguardando_inicio' },
          naoEntra: ['forma: "verbal" | "whatsapp" | "email" | "outro" (obrigatória); obs opcional, até 300 caracteres', 'Libera o envio ao financeiro, como o documento assinado'] },
        { op: 'Marcar como não fechado', metodo: 'POST', rota: '/api/casos/{id}/nao-fechado', quando: 'Caso sem contrato > "Cliente não fechou" (CON-34).', enviado: { motivo: 'Achou o valor alto' }, recebido: { situacao: 'nao_fechado' } },
        { op: 'Reabrir caso', metodo: 'POST', rota: '/api/casos/{id}/reabrir', quando: 'Caso "Não fechado" ou "Concluído" > Reabrir caso. Concluído volta para a situação de antes.', enviado: null, recebido: { situacao: 'aguardando_assinatura' } },
        { op: 'Concluir caso', metodo: 'POST', rota: '/api/casos/{id}/concluir', quando: 'Botão "Concluir caso" — liberado em qualquer situação aberta (CON-42).',
          enviado: { resultado: 'exito | exito_parcial | acordo | sem_exito | entregue | desistencia | outro | null', obs: 'até 500, opcional', arquivarProcessos: true },
          recebido: { situacao: 'concluido', concluidoEm: '2026-12-04T19:00:00', processosArquivados: 2 },
          naoEntra: ['Parcelas em aberto no financeiro NÃO são canceladas', 'Sem contrato, com pendências ou com processos ativos: só avisa, não bloqueia'] },
        { op: 'Anexar contrato assinado', metodo: 'POST', rota: '/api/casos/{id}/contrato/documento', formato: 'multipart/form-data', quando: 'Aba Contrato > Anexar contrato assinado (CON-09).',
          enviado: { arquivo: '(PDF, JPG ou PNG até 10 MB)' }, recebido: { assinado: { arquivoId: 'x...', em: '2026-12-03T18:45:00', por: 'Dra. Camila Ferreira' }, situacao: 'aguardando_inicio' } },
        { op: 'Excluir contrato assinado', metodo: 'DELETE', rota: '/api/casos/{id}/contrato/documento', quando: 'CON-31. Motivo de 5 a 500 caracteres.', enviado: { motivo: 'Arquivo errado anexado' }, recebido: { assinado: null, situacao: 'aguardando_assinatura' } },
        { op: 'Iniciar atendimento', metodo: 'POST', rota: '/api/casos/{id}/iniciar', quando: 'Botão "Iniciar atendimento".', enviado: null, recebido: { situacao: 'em_andamento', iniciadoEm: '2026-12-03T18:50:00' } },
        { op: 'Cancelar contrato', metodo: 'POST', rota: '/api/casos/{id}/cancelar', quando: '⋮ > Cancelar contrato (CON-16).', enviado: { motivo: 'Cliente desistiu da ação' },
          recebido: { situacao: 'cancelado', financeiro: { canceladas: 3, naoCanceladas: [{ parcela: '5/6', motivo: 'Já tem recebimento de R$ 500,00.' }] } } },
        { op: 'Registrar evolução', metodo: 'POST', rota: '/api/casos/{id}/evolucoes', quando: 'Aba Evoluções (CON-17). Até 4.000 caracteres.', enviado: { texto: 'Petição inicial protocolada.' }, recebido: { id: 'e4', autor: 'Dr. Rafael Monteiro', em: '2026-12-03T18:55:00' } }
      ]
    },
    processos: {
      titulo: 'Processos',
      intro: 'Processo judicial ou extrajudicial (INSS, cartório...). Sempre dentro de um caso: o cliente e o contrato vêm do caso, o processo não guarda cópia (PRO-01, PRO-03, PRO-04). Regras em processos.md (PRO-xx).',
      campos: [
        ['casoId', 'número', T.S, 'Caso aberto (não cancelado, concluído ou não fechado). Ou envie novoCaso no lugar (PRO-07).'],
        ['novoCaso', '{clienteId}', 'Só sem casoId', 'Cria o caso junto, com o mesmo título e responsável do processo. Uma chamada só (transação).'],
        ['tipo', '"judicial" | "extrajudicial"', T.S, 'Padrão "judicial" (PRO-08).'],
        ['titulo', 'texto (até 200)', T.S, ''],
        ['responsaveis[]', 'lista (no banco: processo_responsavel)', T.S, 'Pelo menos 1. Padrão: os responsáveis do caso.'],
        ['clienteQualificacao', 'texto (lista)', T.N, 'Autor, Réu, Requerente, Requerido, Reclamante, Reclamado, Exequente, Executado, Interessado.'],
        ['acao', 'texto (até 200)', T.N, 'Tipo de ação ou procedimento.'],
        ['distribuidoEm', 'data aaaa-mm-dd', T.N, 'Distribuição (judicial) ou protocolo (extrajudicial).'],
        ['numeroProcesso', 'texto', T.N, 'Judicial: só os 20 dígitos do padrão CNJ, sem máscara (PRO-06). Extrajudicial: nº do protocolo, livre.'],
        ['instancia, juizoNumero, vara, foro, link', 'texto', T.N, 'Só judicial; no extrajudicial vão null. link começa com http(s)://.'],
        ['orgao', 'texto', T.N, 'Só extrajudicial; no judicial vai null.'],
        ['objeto', 'texto longo (até 4.000)', T.N, ''],
        ['valorCausa, valorCondenacao', 'decimal', T.N, 'Condenação só no judicial.'],
        ['envolvidos[], etiquetas[], observacoes', 'como no caso', T.N, 'O cliente NÃO entra em envolvidos: vem do caso.']
      ],
      geradosServidor: ['id', 'situacao ("ativo" ao criar)', 'criadoEm', 'historico', 'cliente e contrato (lidos do caso na consulta)'],
      operacoes: [
        { op: 'Listar / pesquisar', metodo: 'GET', rota: '/api/processos?busca=&situacao=&responsavel=&tipo=&pagina=1', quando: 'Casos e Processos > Processos (PRO-10). A busca aceita o número com ou sem máscara.', enviado: null,
          recebido: { total: 6, ativos: 6, itens: [{ id: 1, titulo: 'Reclamação trabalhista...', tipo: 'judicial', numeroProcesso: '10023451220265020045', juizo: '45ª Vara do Trabalho · Fórum Trabalhista...', situacao: 'ativo', caso: { id: 5, numero: '0005', temContrato: true }, cliente: { id: 2, nome: 'Mariana Duarte Lopes' } }] } },
        { op: 'Processos de um caso', metodo: 'GET', rota: '/api/casos/{id}/processos', quando: 'Aba Processos do caso.', enviado: null, recebido: '[mesma linha da lista]' },
        { op: 'Obter um processo', metodo: 'GET', rota: '/api/processos/{id}', quando: 'Página do processo. Vem junto o resumo do caso e do contrato (PRO-04).', enviado: null,
          recebido: { id: 1, titulo: '...', caso: { id: 5, numero: '0005', titulo: '...', cliente: { id: 2, nome: 'Mariana Duarte Lopes' } }, contrato: { tem: true, semDocumento: false, arquivoId: 'ass-0005', em: '2026-04-03T11:20:00' } } },
        { op: 'Criar processo', metodo: 'POST', rota: '/api/processos', quando: 'Aba Processos do caso > Adicionar processo, ou Novo processo.',
          enviado: { casoId: 7, tipo: 'judicial', titulo: 'Ação de aposentadoria especial', responsaveis: ['Dra. Camila Ferreira', 'Dr. Henrique Lima'], clienteQualificacao: 'Autor', acao: 'Procedimento comum', distribuidoEm: null,
            instancia: '1º grau', numeroProcesso: null, juizoNumero: null, vara: 'Vara Federal', foro: 'Justiça Federal · Campinas', link: null, orgao: null, objeto: null, valorCausa: null, valorCondenacao: null,
            envolvidos: [{ nome: 'INSS', qualificacao: 'Réu' }], etiquetas: [], observacoes: null },
          recebido: { id: 7, situacao: 'ativo', criadoEm: '2026-12-03T19:00:00' },
          naoEntra: ['clienteId (vem do caso)', 'contrato (é o do caso; o processo só mostra)', 'Caso sem contrato: aceita normalmente (PRO-04)'],
          erros: { status: 400, erros: { titulo: 'Dê um título ao processo.', numeroProcesso: 'O número no padrão CNJ tem 20 dígitos.' } } },
        { op: 'Criar processo com caso novo', metodo: 'POST', rota: '/api/processos', quando: 'Novo processo > "Criar um caso novo junto" (PRO-07).',
          enviado: { casoId: null, novoCaso: { clienteId: 2 }, tipo: 'extrajudicial', titulo: 'Notificação ao condomínio', responsaveis: ['Dra. Camila Ferreira'], orgao: 'Condomínio Solar' },
          recebido: { id: 8, situacao: 'ativo', caso: { id: 16, numero: '0016', situacao: 'aguardando_assinatura' } } },
        { op: 'Editar processo', metodo: 'PUT', rota: '/api/processos/{id}', quando: 'Processo > Editar > Salvar. Arquivado não edita (409).', enviado: '(mesmos campos do criar)', recebido: { id: 1, situacao: 'ativo' } },
        { op: 'Arquivar / reativar', metodo: 'POST', rota: '/api/processos/{id}/arquivar | /reativar', quando: '⋮ do processo (PRO-09). Motivo opcional.', enviado: { motivo: 'Trânsito em julgado' }, recebido: { situacao: 'arquivado' } }
      ]
    },
    arquivos: {
      titulo: 'Arquivos',
      intro: 'O mesmo componente serve Cliente e Contrato. Troque {origem} por "clientes" ou "contratos". Regras CLI-20 e CLI-23.',
      campos: [
        ['nome', 'texto (até 120)', T.S, 'Sem \\ / : * ? " < > |. Não repete na mesma pasta; arquivo repetido no envio vira "nome (2).pdf".'],
        ['paiId', 'id da pasta | null', T.N, 'null = pasta inicial.'],
        ['arquivo', 'binário (multipart)', 'Sim no envio', 'PDF, Word, Excel, PowerPoint, JPG ou PNG, até 10 MB.']
      ],
      geradosServidor: ['id', 'tamanho', 'enviadoEm', 'enviadoPor', 'protegido (arquivo do contrato assinado)'],
      operacoes: [
        { op: 'Listar pasta', metodo: 'GET', rota: '/api/{origem}/{id}/arquivos?pastaId=', quando: 'Aba Arquivos.', enviado: null,
          recebido: { caminho: [{ id: 'p1', nome: 'Pessoais' }], itens: [{ id: 'p3', tipo: 'pasta', nome: 'Comprovantes', itens: 1 }, { id: 'a1', tipo: 'arquivo', nome: 'RG frente.png', tamanho: 535654, enviadoEm: '2026-03-10T14:45:00', enviadoPor: 'Dra. Camila Ferreira' }] } },
        { op: 'Criar pasta', metodo: 'POST', rota: '/api/{origem}/{id}/pastas', quando: 'Nova pasta.', enviado: { nome: 'Audiências', paiId: null }, recebido: { id: 'p9', nome: 'Audiências', paiId: null } },
        { op: 'Enviar arquivos', metodo: 'POST', rota: '/api/{origem}/{id}/arquivos', formato: 'multipart/form-data', quando: 'Enviar arquivos.', enviado: { arquivos: '(1 ou mais arquivos)', paiId: 'p1' },
          recebido: { enviados: [{ id: 'a9', nome: 'Laudo.pdf', tamanho: 120344 }], recusados: [{ nome: 'foto.heic', motivo: 'formato não aceito' }] } },
        { op: 'Visualizar / baixar', metodo: 'GET', rota: '/api/{origem}/{id}/arquivos/{arquivoId}/conteudo', quando: 'Clique no arquivo ou ⋮ > Baixar (CLI-23).', enviado: null, recebido: '(o arquivo, com Content-Type do formato)' },
        { op: 'Renomear', metodo: 'PATCH', rota: '/api/{origem}/{id}/arquivos/{itemId}', quando: '⋮ > Renomear. A extensão é mantida.', enviado: { nome: 'Laudo médico.pdf' }, recebido: { id: 'a9', nome: 'Laudo médico.pdf' } },
        { op: 'Mover', metodo: 'PATCH', rota: '/api/{origem}/{id}/arquivos/{itemId}', quando: '⋮ > Mover.', enviado: { paiId: 'p9' }, recebido: { id: 'a9', paiId: 'p9' } },
        { op: 'Excluir', metodo: 'DELETE', rota: '/api/{origem}/{id}/arquivos/{itemId}', quando: '⋮ > Excluir (com confirmação). Pasta apaga tudo dentro. Protegido: recusa.', enviado: null, recebido: { excluidos: 1 } }
      ]
    },
    financeiro: {
      titulo: 'Financeiro',
      intro: 'Contas a receber, contas a pagar e recorrências (migrado do laboratório FinancialModule em 07/12/2026). Regras em financeiro.md (FIN-xx). ' +
        'Uma CONTA agrupa TÍTULOS; cada título recebe RECEBIMENTOS (com estorno integral); a RECORRÊNCIA gera contas comuns. Totais, saldos e situações são calculados no servidor (FIN-13). ' +
        'As telas chamam as rotas abaixo; o caso chama a porta IFinanceiroService (no servidor).',
      campos: [
        ['conta.fluxo', '"receber" | "pagar"', T.S, 'FIN-14.'],
        ['conta.pessoa', 'texto (até 150)', T.S, 'Devedor (a receber) ou credor (a pagar).'],
        ['conta.clienteId', 'número', T.N, 'Preenchido quando o devedor é um cliente cadastrado.'],
        ['conta.descricao', 'texto (até 150)', T.S, ''],
        ['conta.modalidadePadrao', 'texto', T.N, 'FIN-16. Copiada para os títulos.'],
        ['conta.area / recorrencia.area', 'texto', T.N, 'Área jurídica (FIN-41), da lista única do sistema (padrões + cadastradas). Na conta lançada pelo caso, vem do caso.'],
        ['conta.origem', '{tipo, id, grupo, descricao}', T.N, 'Só quando lançada por outro módulo (caso). FIN-01.'],
        ['conta.natureza / tipoValor', 'texto / "receita" | "terceiros" | "reembolso" | "despesa"', T.N, 'Lançamentos do caso. "terceiros" não entra na projeção (FIN-38). "reembolso" e "despesa" vêm das despesas do caso (CON-45, FIN-42).'],
        ['conta.despesaId', 'texto', T.N, 'Na conta a pagar de uma despesa do caso: id da despesa (CON-45).'],
        ['titulo.valor', 'decimal > 0', T.S, 'Nunca abaixo do já recebido (FIN-18).'],
        ['titulo.vencimento', 'aaaa-mm-dd', T.S, ''],
        ['titulo.modalidade / recebedor', 'texto / "escritorio" | "cliente"', T.N, ''],
        ['recebimento.valor', 'decimal > 0', T.S, 'Até o saldo do título (FIN-19).'],
        ['recebimento.data', 'aaaa-mm-dd', T.S, 'Data efetiva, até hoje.'],
        ['recebimento.forma', 'texto', T.N, 'Pix, Transferência bancária, Boleto, Cartão de crédito, Cartão de débito, Dinheiro, Cheque, Depósito judicial / alvará.'],
        ['recorrencia.periodicidade', 'texto', T.S, 'Semanal, Quinzenal, Mensal, Bimestral, Trimestral, Semestral, Anual (FIN-24).'],
        ['recorrencia.primeiroVencimento', 'aaaa-mm-dd', T.S, 'Data-base; não muda depois (FIN-28). Pode ser no passado (FIN-27).'],
        ['recorrencia.valor / descricao', 'decimal / texto', T.S, 'Valem só para ocorrências ainda não geradas.'],
        ['recorrencia.terminoVigencia / proximaRevisao', 'aaaa-mm-dd', T.N, '']
      ],
      geradosServidor: ['ids (CT-, T-, PG-, EST-, REC-, CAL-, EV-)', 'origemCadastro, criadaEm, inicioAutomatico', 'ocorrenciaChave (identidade estável REC-ID#N — FIN-23)',
        'calendarios[] e termosAnteriores[] da recorrência', 'recebido, saldo, total ativo e situações (calculados — FIN-13)', 'eventos de auditoria (FIN-36)'],
      operacoes: [
        { op: 'Projeção', metodo: 'GET', rota: '/api/financeiro/{receber|pagar}/projecao?de=2026-12-01&ate=2026-12-31', quando: 'Aba Projeção (FIN-34).', enviado: null,
          recebido: { totais: { realizado: 6550, aReceber: 3300, vencidos: 12800 }, realizado: [{ tituloId: 'T-...', data: '2026-12-07', valor: 1200, rotulo: 'Recebimento · Honorários' }],
            aReceber: [{ tipo: 'recorrencia', id: 'REC-...', data: '2026-12-10', valor: 4500, previsto: true }], vencidos: ['(títulos)'] } },
        { op: 'Nova conta', metodo: 'POST', rota: '/api/financeiro/contas', quando: 'Nova conta (FIN-15).',
          enviado: { fluxo: 'receber', pessoa: 'Mariana Duarte Lopes', clienteId: 2, descricao: 'Consulta tributária', modalidade: 'Honorários',
            parcelas: [{ valor: 333.34, vencimento: '2026-12-07' }, { valor: 333.33, vencimento: '2027-01-07' }, { valor: 333.33, vencimento: '2027-02-07' }] },
          recebido: { id: 'CT-8SZE1C', origemCadastro: 'Gerador de parcelas', titulos: ['T-...', 'T-...', 'T-...'] }, erros: { erro: 'Informe valor positivo e vencimento válido em cada parcela.' } },
        { op: 'Adicionar título', metodo: 'POST', rota: '/api/financeiro/contas/{id}/titulos', quando: 'Gaveta da conta (FIN-17).', enviado: { valor: 500, vencimento: '2027-03-07' }, recebido: { id: 'T-...', numero: 4 } },
        { op: 'Alterar modalidade da conta', metodo: 'PUT', rota: '/api/financeiro/contas/{id}/modalidade', quando: 'FIN-16.', enviado: { modalidade: 'Assessoria mensal' }, recebido: { titulosAlterados: 3 } },
        { op: 'Editar título', metodo: 'PUT', rota: '/api/financeiro/titulos/{id}', quando: 'FIN-18.', enviado: { valor: 1200, vencimento: '2027-01-20' },
          recebido: { id: 'T-...', situacao: 'Parcial' }, erros: { erro: 'O valor deve ser igual ou superior ao total recebido (R$ 1.500,00). Estorne recebimentos antes de reduzir abaixo desse total.' } },
        { op: 'Aplicar desconto', metodo: 'POST', rota: '/api/financeiro/titulos/{id}/desconto', quando: 'FIN-18.', enviado: { desconto: 150 }, recebido: { id: 'T-...', valor: 850 } },
        { op: 'Registrar recebimento', metodo: 'POST', rota: '/api/financeiro/titulos/{id}/recebimentos', quando: 'FIN-19.', enviado: { valor: 200, data: '2026-12-07', forma: 'Pix' },
          recebido: { id: 'PG-...', parcial: true, saldo: 133.34 }, erros: { erro: 'O valor supera o saldo disponível do título (R$ 133,34). No MVP, o recebimento é limitado ao saldo.' } },
        { op: 'Estornar recebimento', metodo: 'POST', rota: '/api/financeiro/recebimentos/{id}/estorno', quando: 'FIN-20 (uma única vez).', enviado: { motivo: 'Lançado na parcela errada' },
          recebido: { estorno: { id: 'EST-...', data: '2026-12-07' } }, erros: { erro: 'Este recebimento já foi estornado.' } },
        { op: 'Cancelar título ou conta', metodo: 'POST', rota: '/api/financeiro/{titulos|contas}/{id}/cancelamento', quando: 'FIN-21. "versao" = foto lida na abertura; se mudou, 409.',
          enviado: { motivo: 'Lançado em duplicidade', ciente: true, versao: '(hash)' }, recebido: { titulosCancelados: 1, estornado: 200, contaCancelada: false },
          erros: { erro: 'Os dados mudaram enquanto a confirmação estava aberta. Confira os valores atualizados e confirme novamente.' } },
        { op: 'Nova recorrência', metodo: 'POST', rota: '/api/financeiro/recorrencias', quando: 'FIN-27 (com retroativas quando o 1º vencimento é passado).',
          enviado: { fluxo: 'receber', pessoa: 'Padaria Estrela do Bairro ME', clienteId: 5, descricao: 'Assessoria trabalhista', valor: 1500, primeiroVencimento: '2026-09-05',
            periodicidade: 'Mensal', terminoVigencia: null, modalidade: 'Assessoria mensal', proximaRevisao: null,
            retroativas: [{ venc: '2026-09-05', pago: true, data: '2026-09-05', forma: 'Boleto' }, { venc: '2026-10-05', pago: false }] },
          recebido: { id: 'REC-...', inicioAutomatico: '2026-12-07', contasGeradas: 2 } },
        { op: 'Editar recorrência', metodo: 'PUT', rota: '/api/financeiro/recorrencias/{id}', quando: 'FIN-28 (só futuro; pessoa e 1º vencimento não mudam).',
          enviado: { descricao: 'Assessoria trabalhista (revisada)', valor: 1800, terminoVigencia: null, modalidade: 'Assessoria mensal', proximaRevisao: null }, recebido: { id: 'REC-...' } },
        { op: 'Alterar vencimento', metodo: 'POST', rota: '/api/financeiro/recorrencias/{id}/vencimento', quando: 'FIN-29.', enviado: { dia: 20 }, recebido: { novoCalendarioDesde: '2027-01-20' } },
        { op: 'Alterar periodicidade', metodo: 'POST', rota: '/api/financeiro/recorrencias/{id}/periodicidade', quando: 'FIN-30.', enviado: { periodicidade: 'Trimestral', inicio: '2027-02-05' }, recebido: { ok: true } },
        { op: 'Encerrar recorrência', metodo: 'POST', rota: '/api/financeiro/recorrencias/{id}/encerramento', quando: 'FIN-31.', enviado: { tipo: 'programado', data: '2027-06-30' },
          recebido: { contasCanceladas: 0 }, erros: { erro: 'O encerramento programado não pode ser posterior ao término da vigência (31/05/2027).' } },
        { op: 'Cancelar encerramento programado', metodo: 'DELETE', rota: '/api/financeiro/recorrencias/{id}/encerramento', quando: 'FIN-31.', enviado: null, recebido: { ok: true } },
        { op: 'Antecipar ocorrência', metodo: 'POST', rota: '/api/financeiro/recorrencias/{id}/ocorrencias/{vencimento}/antecipacao', quando: 'FIN-32 (conta + recebimento no mesmo ato).',
          enviado: { valor: 1500, data: '2026-12-07', forma: 'Pix' }, recebido: { contaId: 'CT-...', origemCadastro: 'Antecipação' } },
        { op: 'Auditoria', metodo: 'GET', rota: '/api/financeiro/{contas|titulos|recorrencias}/{id}/auditoria', quando: 'Aba Auditoria das gavetas (FIN-36).', enviado: null,
          recebido: [{ em: '2026-12-07T15:30:00', por: 'Dra. Camila Ferreira', acao: 'Recebimento registrado', detalhe: 'PG-... · R$ 200,00 · Data efetiva 07/12/2026 · Pix' }] },
        { op: 'Porta: gerarContasReceber', metodo: 'PORTA', rota: 'IFinanceiroService.gerarContasReceber(pedido)', quando: 'Envio de um lançamento do caso: 1 conta com 1 título por parcela (FIN-01).',
          enviado: { origem: { tipo: 'Caso', id: 5, grupo: 'contratual', descricao: 'Caso 0005 · Mariana Duarte Lopes · Contratual' }, clienteId: 2, modalidadeSugerida: 'Trabalhista', natureza: 'Honorário contratual', tipoValor: 'receita',
            parcelas: [{ numero: 1, valor: 1000, vencimento: '2026-05-10', recebedor: 'escritorio' }] },
          recebido: { ok: true, lote: 'CT-...', contas: [{ id: 'T-...', numero: 1, totalParcelas: 6, valor: 1000, situacao: 'Aberto', recebido: 0, saldo: 1000 }] } },
        { op: 'Porta: consultarPorOrigem', metodo: 'PORTA', rota: 'IFinanceiroService.consultarPorOrigem(origem)', quando: 'Aba financeiro do caso.', enviado: { tipo: 'Caso', id: 5 },
          recebido: [{ id: 'T-...', lote: 'CT-...', grupo: 'contratual', numero: 5, totalParcelas: 6, valor: 1000, situacao: 'Parcial', atrasada: true, recebido: 500, saldo: 500, podeReceber: true, podeEditar: true, podeCancelar: true }] },
        { op: 'Porta: cancelarAbertasDaOrigem', metodo: 'PORTA', rota: 'IFinanceiroService.cancelarAbertasDaOrigem(origem, motivo)', quando: 'Cancelar o caso (FIN-10).',
          enviado: [{ tipo: 'Caso', id: 6 }, 'Caso cancelado: empresa encerrou atividades'], recebido: { canceladas: ['(títulos)'], naoCanceladas: [{ conta: '(título)', motivo: 'Já tem recebimento de R$ 400,00...' }] } },
        { op: 'Porta: cancelarLancamento', metodo: 'PORTA', rota: 'IFinanceiroService.cancelarLancamento(origem, motivo)', quando: 'FIN-08: tudo ou nada.', enviado: [{ tipo: 'Caso', id: 5, grupo: 'exito' }, 'Valor da ação mudou'], recebido: { ok: true, canceladas: ['(títulos)'], total: 12000 } },
        { op: 'Porta: adicionarParcela', metodo: 'PORTA', rota: 'IFinanceiroService.adicionarParcela(origem, dados, motivo)', quando: 'FIN-09.', enviado: [{ tipo: 'Caso', id: 5, grupo: 'contratual' }, { valor: 500, vencimento: '2027-02-10', recebedor: 'escritorio' }, 'Acordo de custas extras'], recebido: { ok: true, conta: '(título)' } }
      ]
    },
    convencoes: {
      titulo: 'Convenções',
      intro: 'Valem para todas as rotas.',
      lista: [
        'Datas: "aaaa-mm-dd". Data e hora: "aaaa-mm-ddTHH:mm:ss" no horário de Brasília. A tela formata para dd/MM/yyyy.',
        'Dinheiro: número decimal com ponto e 2 casas (1234.56). Nunca texto com "R$". No banco: decimal(12,2).',
        'Documentos, telefones e CEP: só dígitos. A máscara é só da tela.',
        'Campo opcional vazio vai null (não "").',
        'id, número do contrato, datas de criação, situação calculada e histórico são do servidor: a tela nunca envia.',
        'Erro de validação: status 400 com { "erros": { "campo": "mensagem em português" } }. Mensagens iguais às da tela.',
        'Regra que impede a ação (ex.: caso cancelado, conta com recebimento): status 409 com { "erro": "mensagem" }.',
        'Rotas e nomes são sugestões para o projeto .NET; os campos e as regras são o que vale.',
        'O menu e a proteção por perfil (ACE-xx) também valem na API: esconder na tela não basta.'
      ]
    }
  };

  /* =====================================================================
     4. INTERFACE
     ===================================================================== */
  var ABAS = [['registro', 'Registro ao vivo'], ['clientes', 'Clientes'], ['contratos', 'Casos'], ['processos', 'Processos'], ['arquivos', 'Arquivos'], ['financeiro', 'Financeiro'], ['convencoes', 'Convenções']];
  function estadoUI() {
    var u = getOriginal(CHAVE_UI, null) || {};
    if (!u.aba) u.aba = 'registro';
    return u;
  }
  function salvarUI(u) { setOriginal(CHAVE_UI, u); }
  function aberto() { return !!estadoUI().aberto; }

  var botao, gaveta;
  function montar() {
    document.body.classList.add('has-dev-fab');
    botao = document.createElement('button');
    botao.type = 'button'; botao.className = 'nj-dev-fab';
    botao.setAttribute('aria-label', 'Dados para o banco (JSON)'); botao.setAttribute('data-tip', 'Dados para o banco (JSON) — só no protótipo');
    botao.innerHTML = '<span class="material-icons">data_object</span>';
    botao.addEventListener('click', function () { var u = estadoUI(); u.aberto = !u.aberto; if (u.aberto) u.naoVistos = 0; salvarUI(u); desenhar(); });
    document.body.appendChild(botao);

    gaveta = document.createElement('aside');
    gaveta.className = 'nj-dev-drawer'; gaveta.setAttribute('aria-label', 'Dados para o banco');
    document.body.appendChild(gaveta);
    gaveta.addEventListener('click', aoClicar);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto()) { var u = estadoUI(); u.aberto = false; salvarUI(u); desenhar(); } });
    desenhar();
  }
  function atualizarBotao() {
    if (!botao) return;
    var n = estadoUI().naoVistos || 0;
    var b = botao.querySelector('.nj-badge');
    if (n && !aberto()) { if (!b) { b = document.createElement('span'); b.className = 'nj-badge'; botao.appendChild(b); } b.textContent = n > 99 ? '99+' : n; }
    else if (b) b.remove();
    botao.classList.toggle('is-on', aberto());
  }
  function desenhar() {
    var u = estadoUI();
    gaveta.classList.toggle('is-open', !!u.aberto);
    document.body.classList.toggle('has-dev-drawer', !!u.aberto);
    atualizarBotao();
    if (!u.aberto) { gaveta.innerHTML = ''; return; }
    if (u.aba === 'registro' && u.naoVistos) { u.naoVistos = 0; salvarUI(u); atualizarBotao(); }
    gaveta.innerHTML =
      '<div class="nj-dev-head"><div style="flex:1;min-width:0"><div class="nj-modal-title">Dados para o banco</div>' +
        '<div class="nj-modal-subtitle">Só no protótipo: o que cada tela envia (JSON) e recebe de volta.</div></div>' +
        '<button class="nj-icon-btn" type="button" data-dev="fechar" aria-label="Fechar" data-tip="Fechar"><span class="material-icons">close</span></button></div>' +
      '<div class="nj-tabs nj-dev-tabs" role="tablist">' + ABAS.map(function (a) {
        return '<button class="nj-tab' + (a[0] === u.aba ? ' is-active' : '') + '" type="button" role="tab" data-dev-aba="' + a[0] + '">' + a[1] + '</button>';
      }).join('') + '</div><div class="nj-dev-body" id="nj-dev-body"></div>';
    desenharCorpo();
  }
  function desenharCorpo() {
    var corpo = document.getElementById('nj-dev-body'); if (!corpo) return;
    var aba = estadoUI().aba;
    corpo.innerHTML = aba === 'registro' ? corpoRegistro() : aba === 'convencoes' ? corpoConvencoes() : corpoModulo(DOCS[aba]);
  }

  function blocoJson(rotulo, valor) {
    if (valor === undefined) return '';
    var txt = typeof valor === 'string' ? valor : (valor === null ? '(sem corpo)' : json(valor));
    return '<div class="nj-dev-json"><div class="nj-dev-json-head"><span>' + rotulo + '</span>' +
      (typeof valor === 'object' && valor !== null ? '<button class="nj-btn nj-btn--text" type="button" data-dev="copiar"><span class="material-icons">content_copy</span>Copiar</button>' : '') +
      '</div><pre class="nj-code">' + esc(txt) + '</pre></div>';
  }
  function metodo(m) { return '<span class="nj-dev-method nj-dev-method--' + String(m).toLowerCase() + '">' + m + '</span>'; }

  function corpoRegistro() {
    var l = lerLog();
    var topo = '<div class="nj-row" style="justify-content:space-between;margin-bottom:12px"><span class="nj-field-help">' +
      'Use as telas normalmente: cada salvamento aparece aqui, do mais recente para o mais antigo. Chamadas de "Financeiro:" são internas do servidor.</span>' +
      (l.length ? '<button class="nj-btn nj-btn--text" type="button" data-dev="limpar"><span class="material-icons">delete_sweep</span>Limpar</button>' : '') + '</div>';
    if (!l.length) return topo + '<div class="nj-empty"><span class="material-icons">data_object</span><p class="nj-empty-text">Nada registrado ainda. Salve um cliente, anexe um contrato assinado ou envie um lançamento para ver o JSON aqui.</p></div>';
    return topo + l.map(function (e, i) {
      return '<details class="nj-dev-op"' + (i === 0 ? ' open' : '') + '><summary>' + metodo(e.metodo) + '<span class="nj-dev-op-title">' + esc(e.op) + '</span>' +
        '<span class="nj-dev-time">' + esc(NJ.fmt.dataHora(e.em).split(' às ')[1] || '') + '</span></summary>' +
        '<div class="nj-dev-op-body"><div class="nj-dev-route">' + esc(e.rota) + (e.formato ? ' · ' + esc(e.formato) : '') + '</div>' +
        (e.alterados ? '<p class="nj-field-help">Campos alterados nesta edição: <b>' + esc(e.alterados.join(', ')) + '</b></p>' : '') +
        blocoJson(e.interno ? 'Chamada (parâmetros)' : 'Envia', e.enviado) + blocoJson(e.interno ? 'Resposta' : 'Recebe', e.recebido) + '</div></details>';
    }).join('');
  }
  function corpoConvencoes() {
    var d = DOCS.convencoes;
    return '<p class="nj-field-help" style="margin-bottom:12px">' + d.intro + '</p><ul class="nj-dev-list">' + d.lista.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
  }
  function corpoModulo(d) {
    var ex = { '$cliente': exemploCliente(), '$cliente+id': Object.assign({ id: 2, criadoEm: '2026-03-10T14:32:00', fotoUrl: '/api/clientes/2/foto' }, exemploCliente()) };
    var html = '<p class="nj-field-help" style="margin-bottom:12px">' + esc(d.intro) + '</p>';
    html += '<details class="nj-dev-op" open><summary><span class="material-icons nj-muted">table_rows</span><span class="nj-dev-op-title">Campos</span></summary><div class="nj-dev-op-body">' +
      '<div class="nj-dev-fields">' + d.campos.map(function (c) {
        return '<div class="nj-dev-field"><div class="nj-dev-field-top"><code>' + esc(c[0]) + '</code>' +
          (c[2] === 'Sim' ? '<span class="nj-chip nj-chip--warning">Obrigatório</span>' : c[2] === 'Não' ? '<span class="nj-chip">Opcional</span>' : '<span class="nj-chip">' + esc(c[2]) + '</span>') + '</div>' +
          '<div class="nj-dev-field-meta">' + esc(c[1]) + (c[3] ? ' — ' + esc(c[3]) : '') + '</div></div>';
      }).join('') + '</div>' +
      '<p class="nj-field-help" style="margin-top:8px"><b>O servidor gera (a tela nunca envia):</b> ' + esc(d.geradosServidor.join(' · ')) + '</p></div></details>';
    html += d.operacoes.map(function (o) {
      var env = typeof o.enviado === 'string' && ex[o.enviado] ? ex[o.enviado] : o.enviado;
      var rec = typeof o.recebido === 'string' && ex[o.recebido] ? ex[o.recebido] : o.recebido;
      return '<details class="nj-dev-op"><summary>' + metodo(o.metodo) + '<span class="nj-dev-op-title">' + esc(o.op) + '</span></summary><div class="nj-dev-op-body">' +
        '<div class="nj-dev-route">' + esc(o.rota) + (o.formato ? ' · ' + esc(o.formato) : '') + '</div>' +
        (o.quando ? '<p class="nj-field-help">Quando: ' + esc(o.quando) + '</p>' : '') +
        (o.naoEntra ? '<div class="nj-dev-note"><b>Não entra / atenção:</b><ul>' + o.naoEntra.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
        blocoJson('Envia', env) + blocoJson('Recebe', rec) + (o.erros ? blocoJson('Se der erro', o.erros) : '') + '</div></details>';
    }).join('');
    return html;
  }

  function aoClicar(e) {
    var u = estadoUI();
    var aba = e.target.closest('[data-dev-aba]');
    if (aba) { u.aba = aba.getAttribute('data-dev-aba'); if (u.aba === 'registro') u.naoVistos = 0; salvarUI(u); desenhar(); return; }
    var acao = e.target.closest('[data-dev]'); if (!acao) return;
    var a = acao.getAttribute('data-dev');
    if (a === 'fechar') { u.aberto = false; salvarUI(u); desenhar(); }
    else if (a === 'limpar') { setOriginal(CHAVE_LOG, []); desenharCorpo(); }
    else if (a === 'copiar') {
      var txt = acao.closest('.nj-dev-json').querySelector('pre').textContent;
      try { navigator.clipboard.writeText(txt).then(function () { NJ.toast('JSON copiado.', 'success'); }, function () { NJ.toast('Não foi possível copiar. Selecione o texto e copie.', 'warning'); }); }
      catch (err) { NJ.toast('Não foi possível copiar. Selecione o texto e copie.', 'warning'); }
    }
  }

  /* O botão e a gaveta ficam só na área de trabalho; as telas dentro das abas só registram */
  function iniciar() { embrulharFinanceiro(); if (!NJ.embutida) montar(); }
  embrulharFinanceiro();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
  if (!NJ.embutida) window.addEventListener('message', function (e) {
    if (!e.data || !e.data.nj || e.data.tipo !== 'dados' || !botao) return;
    atualizarBotao();
    if (aberto() && estadoUI().aba === 'registro') { var u = estadoUI(); u.naoVistos = 0; salvarUI(u); atualizarBotao(); desenharCorpo(); }
  });

  window.NJDados = { registrar: registrar, dtoCliente: dtoCliente, dtoContrato: dtoContrato, DOCS: DOCS };
})();
