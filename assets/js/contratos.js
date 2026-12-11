/* =========================================================================
   NextJuri — módulo Casos (lógica compartilhada pela lista e pela página)
   Regras: regras-de-negocio/casos.md (CON-xx).
   O financeiro só é acessado por window.FinanceiroAPI (financeiro-api.js).
   Depende de: mock-data.js, shell.js, arquivos.js, clientes.js, financeiro-api.js.
   ========================================================================= */
(function () {
  'use strict';

  var CHAVE = 'contratos';
  var C = window.NJClientes;
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function agoraISO() { return NJArquivos.agoraISO(); }
  function hoje() { return agoraISO().slice(0, 10); }
  function usuario() { return NJArquivos.usuarioAtual(); }
  function centavos(v) { return Math.round((Number(v) || 0) * 100); }
  function din(v) { return NJ.fmt.dinheiro(v); }

  /* ---------- Listas fixas ---------- */
  var SITUACOES = {
    /* CON-32: o registro é o CASO; "contrato" é o acordo dentro dele (assinado ou aceite confirmado) */
    aguardando_assinatura: { rotulo: 'Aguardando contrato',   tom: 'warning' },
    aguardando_inicio:     { rotulo: 'Contratado',            tom: 'warning' },
    em_andamento:          { rotulo: 'Em andamento',          tom: '' },
    concluido:             { rotulo: 'Concluído',             tom: '' },
    nao_fechado:           { rotulo: 'Não fechado',           tom: '' },
    cancelado:             { rotulo: 'Cancelado',             tom: 'danger' }
  };
  var ORDEM_SITUACOES = ['aguardando_assinatura', 'aguardando_inicio', 'em_andamento', 'concluido', 'nao_fechado', 'cancelado'];
  var AREAS = ['Previdenciário', 'Trabalhista', 'Cível', 'Família', 'Tributário', 'Empresarial', 'Consumidor', 'Criminal', 'Imobiliário'];
  var TIPOS = ['Judicial', 'Extrajudicial', 'Consultivo', 'Recorrente/mensalista'];
  var PERIODICIDADES = { mensal: { rotulo: 'Mensal', meses: 1 }, bimestral: { rotulo: 'Bimestral', meses: 2 }, trimestral: { rotulo: 'Trimestral', meses: 3 },
    semestral: { rotulo: 'Semestral', meses: 6 }, anual: { rotulo: 'Anual', meses: 12 } };
  var PAGADORES = ['Cliente', 'Parte contrária', 'Outro'];

  /* CON-22: os quatro lançamentos da cobrança (mesmo formato do calendário da conclusão do sistema antigo) */
  var GRUPOS = [
    { id: 'contratual',  rotulo: 'Honorário contratual',          curto: 'Contratual',       natureza: 'Honorário contratual',          recebedor: 'escritorio', pagador: 'Cliente',         tipoValor: 'receita' },
    { id: 'exito',       rotulo: 'Honorário de êxito', curto: 'Êxito',            natureza: 'Honorário de êxito', recebedor: 'escritorio', pagador: 'Cliente',         tipoValor: 'receita' },
    { id: 'sucumbencia', rotulo: 'Honorário sucumbencial',        curto: 'Sucumbência',      natureza: 'Honorário sucumbencial',        recebedor: 'escritorio', pagador: 'Parte contrária', tipoValor: 'receita' },
    { id: 'cliente',     rotulo: 'Valor destinado ao cliente',    curto: 'Valor do cliente', natureza: 'Valor destinado ao cliente',    recebedor: 'cliente',    pagador: 'Parte contrária', tipoValor: 'terceiros' }
  ];
  function meta(gid) { return GRUPOS.filter(function (g) { return g.id === gid; })[0]; }
  var STATUS = {
    enviado:     { rotulo: 'enviado ao financeiro', tom: 'success' },
    configurado: { rotulo: 'configurado',           tom: 'ok' },
    pendente:    { rotulo: 'pendente',              tom: 'warning' },
    nao_aplica:  { rotulo: 'não se aplica',         tom: '' }
  };

  /* CON-04: responsáveis = usuários com perfil Administrador ou Advogado */
  /* CON-40 (08/12/2026): quem pode ser responsável = TODOS os usuários do escritório (qualquer perfil) */
  function responsaveis() {
    var nomes = [], add = function (n) { if (n && nomes.indexOf(n) < 0) nomes.push(n); };
    ((window.NJ_MOCK && NJ_MOCK.equipe) || []).forEach(function (p) { add(p.nome); });
    var u = (window.NJ_MOCK && NJ_MOCK.usuarios) || {};
    Object.keys(u).forEach(function (k) { add(u[k] && u[k].nome); });
    return nomes;
  }
  function nomesResponsaveis(k) { return (k && k.responsaveis || []).join(', '); }
  /* CON-41: prioridade do caso */
  var PRIORIDADES = { baixa: { rotulo: 'Baixa', tom: '' }, normal: { rotulo: 'Normal', tom: '' }, alta: { rotulo: 'Alta', tom: 'warning' }, urgente: { rotulo: 'Urgente', tom: 'danger' } };
  function chipPrioridade(p) {
    if (!p || p === 'normal' || !PRIORIDADES[p]) return '';
    var x = PRIORIDADES[p];
    return '<span class="nj-chip' + (x.tom ? ' nj-chip--' + x.tom : '') + '" data-regra="CON-41"><span class="material-icons" style="font-size:13px">' + (p === 'baixa' ? 'south' : 'priority_high') + '</span>Prioridade ' + x.rotulo.toLowerCase() + '</span>';
  }
  function chip(situacao) {
    var s = SITUACOES[situacao] || { rotulo: situacao, tom: '' };
    return '<span class="nj-chip' + (s.tom ? ' nj-chip--' + s.tom : '') + '">' + s.rotulo + '</span>';
  }
  function encerrado(k) { return k.situacao === 'cancelado' || k.situacao === 'concluido' || k.situacao === 'nao_fechado'; }
  /* CON-33: tem contrato = documento assinado OU aceite confirmado sem documento */
  function temContrato(k) { return !!k.assinado; }
  function descreverContrato(k) {
    var a = k.assinado;
    if (!a) return 'Sem contrato';
    return a.semDocumento ? 'Aceite ' + ({ verbal: 'verbal', whatsapp: 'por WhatsApp', email: 'por e-mail' }[a.forma] || 'confirmado') + ' (sem documento)' : 'Contrato assinado';
  }

  /* ---------- Cobrança: grupos ---------- */
  function grupoVazio(gid, aplica) {
    var m = meta(gid);
    return { aplica: aplica, forma: 'parcelado', total: null, qtd: 1, primeiroVencimento: '', parcelas: [],
      pagador: m.pagador, formaPagamento: '', percentual: null, base: null, sucTipo: 'percentual',
      rec: { valor: null, periodicidade: 'mensal', dia: 10, inicio: '', fim: '' }, envio: null, cancelados: [] };
  }
  /* Contratos do protótipo anterior (plano único) viram o grupo "contratual" */
  /* CON-36: cadastro curto do caso. "servico" do protótipo anterior virou "titulo". */
  function normalizarCaso(k) {
    if (k.titulo == null) k.titulo = k.servico || '';
    delete k.servico;
    if (k.descricao == null) k.descricao = '';
    if (k.observacoes == null) k.observacoes = '';
    if (!Array.isArray(k.envolvidos)) k.envolvidos = [];
    if (!Array.isArray(k.etiquetas)) k.etiquetas = [];
    if (!Array.isArray(k.responsaveis)) k.responsaveis = k.responsavel ? [k.responsavel] : [];
    delete k.responsavel;
    if (!PRIORIDADES[k.prioridade]) k.prioridade = 'normal';
    return k;
  }
  function normalizar(k) {
    normalizarCaso(k);
    if (k.cobranca && k.cobranca.grupos) {
      GRUPOS.forEach(function (m) { if (!k.cobranca.grupos[m.id]) k.cobranca.grupos[m.id] = grupoVazio(m.id, false); });
      if (k.cobranca.valorAcao === undefined) k.cobranca.valorAcao = k.cobranca.grupos.exito.base || k.cobranca.grupos.sucumbencia.base || null;
      return k;
    }
    var g = {}, p = k.plano;
    var c = grupoVazio('contratual', true);
    if (p && p.modo === 'recorrente') { c.forma = 'recorrente'; c.rec = { valor: p.valor, periodicidade: p.periodicidade, dia: p.dia, inicio: p.inicio, fim: p.fim || '' }; }
    else if (p) {
      c.total = k.valorFixo; c.qtd = p.qtd || 1; c.forma = Number(p.qtd) === 1 ? 'avista' : 'parcelado';
      c.primeiroVencimento = p.primeiroVencimento || '';
      c.parcelas = (p.parcelas || []).map(function (x) { return { numero: x.numero, valor: x.valor, vencimento: x.vencimento, recebedor: 'escritorio' }; });
    } else if (k.valorFixo > 0) c.total = k.valorFixo;
    var l = k.lancamentos || [];
    if (l.length) c.envio = { lote: l[l.length - 1].lote, em: l[0].em, por: l[0].por, total: l.reduce(function (s, x) { return s + (x.total || 0); }, 0) };
    g.contratual = c;
    g.exito = grupoVazio('exito', k.exito > 0 ? true : false); g.exito.percentual = k.exito || null;
    var judicial = k.tipo === 'Judicial';
    g.sucumbencia = grupoVazio('sucumbencia', judicial ? null : false);
    g.cliente = grupoVazio('cliente', judicial ? null : false);
    var extras = k.cobrancaExtras || {};
    Object.keys(extras).forEach(function (gid) { Object.assign(g[gid], extras[gid]); });
    delete k.cobrancaExtras;
    k.cobranca = { grupos: g, valorAcao: g.exito.base || null };
    return k;
  }
  function grupo(k, gid) { return normalizar(k).cobranca.grupos[gid]; }

  /* ---------- Persistência ---------- */
  function carregar() {
    var salvos = NJ.store.get(CHAVE, null);
    return (Array.isArray(salvos) ? salvos : copia((window.NJ_MOCK && NJ_MOCK.contratos) || [])).map(normalizar);
  }
  function gravar(lista) { return NJ.store.set(CHAVE, lista); }
  function obter(id) { var n = Number(id); return carregar().filter(function (c) { return c.id === n; })[0] || null; }
  function doCliente(clienteId) { return carregar().filter(function (c) { return c.clienteId === Number(clienteId); }); }
  function salvar(contrato) {
    var lista = carregar();
    sincronizar(contrato);
    if (!contrato.id) {
      contrato.id = lista.reduce(function (m, c) { return Math.max(m, c.id); }, 0) + 1;
      var maior = lista.reduce(function (m, c) { return Math.max(m, Number(c.numero) || 0); }, (NJ.store.get('dadosZerados', false) ? 1 : (NJ_MOCK.proximoNumeroContrato || 1)) - 1);
      contrato.numero = String(maior + 1).padStart(4, '0');                    /* CON-05: nº sequencial de 4 dígitos */
      contrato.criadoEm = agoraISO();
      if (window.NJ && NJ.versionar) NJ.versionar(CHAVE, contrato, null);
      lista.push(contrato);
    } else {
      var i = lista.findIndex(function (c) { return c.id === contrato.id; });
      if (window.NJ && NJ.versionar && !NJ.versionar(CHAVE, contrato, i >= 0 ? lista[i] : null)) return null;   /* GER-09: salvo em outra aba depois de abrir aqui */
      if (i < 0) lista.push(contrato); else lista[i] = contrato;
    }
    return gravar(lista) ? contrato : null;
  }
  function vazio(clienteId) {
    return normalizar({
      id: null, numero: '', clienteId: clienteId ? Number(clienteId) : null, responsaveis: usuarioEhResponsavel() ? [usuario()] : [], prioridade: 'normal',
      titulo: '', area: '', descricao: '', observacoes: '', envolvidos: [], etiquetas: [],
      valorFixo: null, exito: null, assinado: null,
      situacao: 'aguardando_assinatura', motivoCancelamento: '', iniciadoEm: null, concluidoEm: null,
      evolucoes: [], historico: [], arquivos: []
    });
  }
  function usuarioEhResponsavel() { return responsaveis().indexOf(usuario()) >= 0; }

  /* CON-15: histórico — quem, quando, o quê */
  function registrar(contrato, texto) {
    contrato.historico = contrato.historico || [];
    contrato.historico.push({ em: agoraISO(), por: usuario(), texto: texto });
  }
  function cliente(contrato) { return contrato.clienteId ? C.obter(contrato.clienteId) : null; }
  function nomeCliente(contrato) { var c = cliente(contrato); return c ? C.nomeProprio(c.nome) : '—'; }
  /* CON-21: origem no financeiro = contrato + grupo. Sem grupo = todos os grupos do contrato. */
  function origem(contrato, gid) {
    var o = { tipo: 'Caso', id: contrato.id, descricao: 'Caso ' + contrato.numero + ' · ' + nomeCliente(contrato) + (gid ? ' · ' + meta(gid).curto : '') };
    if (gid) o.grupo = gid;
    return o;
  }

  /* ---------- Datas e dinheiro ---------- */
  function somaMeses(iso, n, dia) {
    var p = iso.split('-').map(Number), y = p[0], m = p[1] - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var ultimo = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var d = Math.min(dia || p[2], ultimo);                                       /* dia 31 em fevereiro → último dia */
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function mascaraMoeda(t) { return NJFinUI.mascaraMoeda(t); }
  function lerMoeda(t) { return NJFinUI.lerMoeda(t); }
  function moedaCampo(v) { return NJFinUI.moedaCampo(v); }

  /* ---------- Parcelas ---------- */
  /* Divide o total; a última parcela absorve os centavos */
  function gerarParcelas(total, qtd, primeiro, recebedor) {
    qtd = Number(qtd);
    if (!(total > 0) || !(qtd >= 1 && qtd <= 60) || !primeiro) return [];
    var tc = centavos(total), base = Math.floor(tc / qtd), resto = tc - base * qtd, out = [];
    for (var i = 0; i < qtd; i++) out.push({ numero: i + 1, valor: (base + (i === 0 ? resto : 0)) / 100, vencimento: somaMeses(primeiro, i), recebedor: recebedor || 'escritorio' });
    return out;
  }
  function somaParcelas(parcelas) { return (parcelas || []).reduce(function (s, p) { return s + centavos(p.valor); }, 0) / 100; }
  function parcelasRecorrentes(rec, n, recebedor) {
    var per = PERIODICIDADES[rec.periodicidade];
    if (!per || !(rec.valor > 0) || !rec.inicio || !(rec.dia >= 1 && rec.dia <= 31)) return [];
    var out = [], primeiro = somaMeses(rec.inicio, 0, rec.dia);
    if (primeiro < rec.inicio) primeiro = somaMeses(rec.inicio, 1, rec.dia);
    for (var i = 0; i < n; i++) {
      var venc = somaMeses(primeiro, i * per.meses, rec.dia);
      if (rec.fim && venc > rec.fim) break;
      out.push({ numero: i + 1, valor: rec.valor, vencimento: venc, recebedor: recebedor || 'escritorio' });
    }
    return out;
  }
  /* Parcelas que o grupo vai mandar. Recorrente: nenhuma — o caso só manda os dados da recorrência e o Financeiro
     decide e gera as cobranças (CON-08, 08/12/2026). parcelasRecorrentes() fica só por compatibilidade, sem uso nas telas. */
  function parcelasDoGrupo(g, gid) { return g.forma === 'recorrente' ? [] : (g.parcelas || []); }
  /* Gera de novo a tabela a partir de total / forma / qtd / 1º vencimento.
     CON-28: parcelas com valor digitado à mão (fixa) mantêm o valor; o resto é redividido. */
  function regenerar(g, gid) {
    if (g.forma === 'recorrente') { g.parcelas = []; return; }
    var qtd = g.forma === 'avista' ? 1 : g.qtd;
    var antigas = g.parcelas || [];
    g.parcelas = gerarParcelas(g.total, qtd, g.primeiroVencimento, meta(gid).recebedor);
    if (qtd > 1) g.parcelas.forEach(function (x, i) {
      var a = antigas[i]; if (!a) return;
      x.recebedor = a.recebedor || x.recebedor;
      if (a.fixa) { x.valor = a.valor; x.fixa = true; }
    });
    redistribuir(g);
  }
  /* CON-28: divide o que falta (total − parcelas fixas) entre as parcelas automáticas; a PRIMEIRA absorve os centavos (08/12/2026) */
  function redistribuir(g) {
    var livres = (g.parcelas || []).filter(function (x) { return !x.fixa; });
    if (!livres.length) return;
    var fixas = g.parcelas.filter(function (x) { return x.fixa; }).reduce(function (s, x) { return s + centavos(x.valor); }, 0);
    var resto = Math.max(0, centavos(g.total) - fixas), n = livres.length, base = Math.floor(resto / n);
    livres.forEach(function (x, i) { x.valor = (base + (i === 0 ? resto - base * n : 0)) / 100; });
  }
  /* CON-27: valor total da ação = base do êxito, da sucumbência em % e do valor do cliente */
  function valorAcao(k) { return normalizar(k).cobranca.valorAcao || null; }
  function usaPercentual(g, gid) { return gid === 'exito' || (gid === 'sucumbencia' && g.sucTipo === 'percentual'); }
  /* % → valor  (30% de R$ 10.000,00 = R$ 3.000,00) */
  function calcularPeloPercentual(g, gid, base) {
    if (usaPercentual(g, gid) && base > 0 && g.percentual > 0) { g.total = Math.round(base * g.percentual) / 100; g.base = base; }
  }
  /* valor → %  (R$ 3.000,00 de R$ 10.000,00 = 30%) */
  function calcularPeloValor(g, gid, base) {
    if (usaPercentual(g, gid) && base > 0 && g.total > 0) { g.percentual = Math.round(g.total / base * 10000) / 100; g.base = base; }
  }
  /* Valor do cliente sugerido = valor da ação − êxito */
  function sugestaoCliente(k, exitoEd) {
    var va = valorAcao(k); if (!(va > 0)) return null;
    var e = exitoEd || grupo(k, 'exito');
    var s = (centavos(va) - centavos(e.aplica === true && e.total > 0 ? e.total : 0)) / 100;
    return s > 0 ? s : null;
  }
  /* Grava o valor da ação e recalcula o que ainda não foi enviado. Devolve o que mudou. */
  function definirValorAcao(k, valor) {
    var c = normalizar(k).cobranca, antes = c.valorAcao, mudou = [];
    c.valorAcao = valor > 0 ? valor : null;
    ['exito', 'sucumbencia'].forEach(function (gid) {
      var g = c.grupos[gid];
      if (g.envio || g.aplica !== true || !(g.percentual > 0) || !usaPercentual(g, gid) || !(valor > 0)) return;
      calcularPeloPercentual(g, gid, valor); regenerar(g, gid); mudou.push(meta(gid).curto + ' recalculado: ' + din(g.total));
    });
    var cl = c.grupos.cliente, sug = sugestaoCliente(k);
    if (!cl.envio && cl.aplica === true && !cl.manual && sug) { cl.total = sug; regenerar(cl, 'cliente'); mudou.push('Valor do cliente recalculado: ' + din(sug)); }
    registrar(k, 'Valor total da ação: ' + (antes > 0 ? din(antes) : 'não informado') + ' → ' + (c.valorAcao ? din(c.valorAcao) : 'não informado') + '.' + (mudou.length ? ' ' + mudou.join('; ') + '.' : ''));
    sincronizar(k);
    return mudou;
  }

  /* O que falta no grupo para poder enviar (lista vazia = completo) */
  function faltasGrupo(k, gid, gEd) {
    var g = gEd || grupo(k, gid), f = [];
    if (g.aplica === false) return f;
    if (g.aplica == null) return ['Defina se este valor se aplica ao contrato'];
    if (g.forma === 'recorrente') {
      var r = g.rec;
      if (!(r.valor > 0)) f.push('Falta informar o valor da mensalidade');
      if (!PERIODICIDADES[r.periodicidade]) f.push('Falta informar a periodicidade');
      if (!(r.dia >= 1 && r.dia <= 31)) f.push('Falta informar o dia de vencimento');
      if (!r.inicio) f.push('Falta informar o início da cobrança');
      if (r.inicio && r.fim && r.fim < r.inicio) f.push('O fim da cobrança é antes do início');
      /* se o período não tiver vencimento, quem responde é o Financeiro ao receber a solicitação */
      return f;
    }
    if (!(g.total > 0)) f.push(gid === 'exito' ? 'Falta informar o valor do êxito' : gid === 'contratual' ? 'Falta informar o valor fixo' : 'Falta informar o valor');
    if (g.forma === 'parcelado' && !(g.qtd >= 1 && g.qtd <= 60)) f.push('Falta informar a quantidade de parcelas (1 a 60)');
    if (!g.primeiroVencimento) f.push(g.forma === 'avista' ? 'Falta informar o vencimento' : 'Falta informar o primeiro vencimento');
    if (!f.length && !(g.parcelas || []).length) f.push('Falta gerar as parcelas');
    if (!f.length && centavos(somaParcelas(g.parcelas)) !== centavos(g.total)) f.push('A soma das parcelas não confere com o total');
    if (!f.length && g.parcelas.some(function (x) { return !(x.valor > 0) || !x.vencimento; })) f.push('Há parcela sem valor ou sem vencimento');
    return f;
  }
  function statusGrupo(k, gid, gEd) {
    var g = gEd || grupo(k, gid);
    if (g.envio) return 'enviado';
    if (g.aplica === false) return 'nao_aplica';
    return faltasGrupo(k, gid, g).length ? 'pendente' : 'configurado';
  }
  function totalGrupo(g) { return g.forma === 'recorrente' ? null : g.total; }
  /* CON-23: o que impede o envio */
  function bloqueioEnvio(k, gid, gEd) {
    if (encerrado(k)) return 'Caso ' + (SITUACOES[k.situacao] || {}).rotulo.toLowerCase() + ': não envia nada ao financeiro.';
    /* 08/12/2026: enviar ao financeiro NÃO exige contrato registrado (CON-23) */
    var f = faltasGrupo(k, gid, gEd); if (f.length) return f[0] + '.';
    return '';
  }

  /* CON-23: envio manual de um grupo ao financeiro */
  function enviarGrupo(k, gid) {
    var g = grupo(k, gid), m = meta(gid);
    if (g.envio) return { ok: false, erro: 'Este lançamento já foi enviado.' };
    var b = bloqueioEnvio(k, gid); if (b) return { ok: false, erro: b };
    if (g.forma === 'recorrente') {
      var chave = 'caso:' + k.id + ':' + gid + ':envio:' + ((g.cancelados || []).length + 1);
      var pedido = { versaoContrato: 1, chaveIdempotencia: chave, origem: origem(k, gid), clienteId: k.clienteId,
        cobranca: { natureza: m.natureza, descricao: m.rotulo + ' · Caso ' + k.numero, valorCentavos: centavos(g.rec.valor), moeda: 'BRL', periodicidade: g.rec.periodicidade,
          vigencia: { inicio: g.rec.inicio, fim: g.rec.fim || null }, vencimento: { dia: Number(g.rec.dia) }, areaJuridica: k.area || '' } };
      var resposta = FinanceiroAPI.solicitarCobrancaRecorrente(pedido);
      if (!resposta.ok) return resposta;
      g.envio = { referencia: resposta.referencia, chaveIdempotencia: chave, em: agoraISO(), por: usuario(), total: null, quantidade: 0 };
      registrar(k, m.rotulo + ': recorrência enviada ao financeiro (' + resposta.referencia.id + ').');
      return { ok: true, referencia: resposta.referencia };
    }
    var parcelas = parcelasDoGrupo(g, gid).map(function (x) { return { numero: x.numero, valor: x.valor, vencimento: x.vencimento, recebedor: x.recebedor || m.recebedor }; });
    var r = FinanceiroAPI.gerarContasReceber({ chaveIdempotencia: 'caso:' + k.id + ':' + gid + ':envio:' + ((g.cancelados || []).length + 1), origem: origem(k, gid), clienteId: k.clienteId, modalidadeSugerida: k.area,
      natureza: m.natureza, tipoValor: m.tipoValor, parcelas: parcelas });
    if (!r.ok) return r;
    var total = somaParcelas(parcelas);
    g.envio = { lote: r.lote, em: agoraISO(), por: usuario(), total: total, quantidade: parcelas.length };
    registrar(k, m.rotulo + ' enviado ao financeiro: ' + parcelas.length + ' parcela(s), total ' + din(total) + '.');
    return { ok: true, quantidade: parcelas.length, total: total };
  }
  /* CON-24: cancelar o lançamento inteiro (tudo ou nada; a regra é do financeiro) */
  function cancelarLancamentoGrupo(k, gid, motivo) {
    var g = grupo(k, gid), m = meta(gid);
    if (!g.envio) return { ok: false, erro: 'Este lançamento não foi enviado.' };
    var r = FinanceiroAPI.cancelarLancamento(origem(k, gid), motivo);
    if (!r.ok) return r;
    g.cancelados = (g.cancelados || []).concat([{ lote: g.envio.lote, enviadoEm: g.envio.em, total: g.envio.total, em: agoraISO(), por: usuario(), motivo: motivo }]);
    g.envio = null;
    registrar(k, m.rotulo + ': lançamento cancelado no financeiro (' + r.canceladas.length + ' parcela(s), ' + din(r.total) + '). Motivo: ' + motivo + '. Voltou a ficar editável.');
    return r;
  }
  /* CON-25: parcela nova no mesmo lançamento */
  function adicionarParcelaGrupo(k, gid, dados, motivo) {
    var r = FinanceiroAPI.adicionarParcela(origem(k, gid), dados, motivo);
    if (r.ok) registrar(k, meta(gid).rotulo + ': parcela ' + r.conta.numero + ' adicionada no financeiro (' + din(r.conta.valor) + ', vence ' + NJ.fmt.data(r.conta.vencimento) + '). Motivo: ' + motivo + '.');
    return r;
  }
  /* Grava as alterações de um grupo ainda não enviado */
  function aplicarGrupo(k, gid, gEd) {
    var atual = grupo(k, gid);
    var novo = copia(gEd); novo.envio = atual.envio; novo.cancelados = atual.cancelados || [];
    k.cobranca.grupos[gid] = novo;
    sincronizar(k);
  }
  /* valorFixo e exito continuam no contrato para a lista e para a página do cliente */
  function sincronizar(k) {
    normalizar(k);
    var c = k.cobranca.grupos.contratual, e = k.cobranca.grupos.exito;
    k.valorFixo = c.aplica && c.forma !== 'recorrente' && c.total > 0 ? c.total : null;
    k.exito = e.aplica === false ? null : (e.percentual > 0 ? e.percentual : null);
  }

  function lancado(k) { return GRUPOS.some(function (m) { return !!grupo(k, m.id).envio; }); }
  /* CON-10: o que falta lançar (selo "Aguardando lançamento") */
  function pendenciasLancamento(k) {
    if (encerrado(k)) return [];
    var out = [];
    GRUPOS.forEach(function (m) {
      var st = statusGrupo(k, m.id);
      if (st === 'configurado') out.push(m.curto + ': pronto, falta enviar ao financeiro');
      else if (st === 'pendente' && m.id === 'contratual') out.push('Honorário contratual: ' + faltasGrupo(k, m.id)[0].toLowerCase());
    });
    if (out.length && !k.assinado) out.unshift('Falta o contrato: anexe o assinado ou confirme a contratação');
    return out;
  }

  /* Valor exibido na lista: fixo, ou mensalidade do plano recorrente */
  function valorResumo(k) {
    var c = grupo(k, 'contratual');
    var principal = '';
    if (c.aplica && c.forma === 'recorrente' && c.rec.valor > 0) principal = din(c.rec.valor) + '/' + ({ mensal: 'mês', bimestral: 'bimestre', trimestral: 'trimestre', semestral: 'semestre', anual: 'ano' }[c.rec.periodicidade] || 'mês');
    else if (k.valorFixo > 0) principal = din(k.valorFixo);
    return { principal: principal, exito: k.exito > 0 ? '+ ' + String(k.exito).replace('.', ',') + '% de êxito' : '' };
  }

  /* CON-03 / CON-36: validação ao salvar (só cliente, título e responsável são obrigatórios) */
  function validar(k) {
    var e = {};
    if (!k.clienteId) e.clienteId = 'Escolha o cliente.';
    if (!k.responsaveis || !k.responsaveis.length) e.responsaveis = 'Escolha pelo menos um responsável.';
    if (!String(k.titulo || '').trim()) e.titulo = 'Dê um título ao caso. Ex.: Aposentadoria especial.';
    else if (String(k.titulo).trim().length > 200) e.titulo = 'O título pode ter até 200 caracteres.';
    var envErr = window.NJCampos ? NJCampos.validarEnvolvidos(k.envolvidos) : null;
    if (envErr) e.envolvidos = envErr;
    return e;
  }

  window.NJContratos = {
    SITUACOES: SITUACOES, ORDEM_SITUACOES: ORDEM_SITUACOES, AREAS: AREAS, TIPOS: TIPOS, PERIODICIDADES: PERIODICIDADES,
    PAGADORES: PAGADORES, GRUPOS: GRUPOS, STATUS: STATUS, meta: meta,
    responsaveis: responsaveis, nomesResponsaveis: nomesResponsaveis, PRIORIDADES: PRIORIDADES, chipPrioridade: chipPrioridade, chip: chip, encerrado: encerrado, temContrato: temContrato, descreverContrato: descreverContrato,
    carregar: carregar, obter: obter, doCliente: doCliente, salvar: salvar, vazio: vazio, copia: copia,
    registrar: registrar, cliente: cliente, nomeCliente: nomeCliente, origem: origem, agoraISO: agoraISO, hoje: hoje, usuario: usuario,
    somaMeses: somaMeses, mascaraMoeda: mascaraMoeda, lerMoeda: lerMoeda, moedaCampo: moedaCampo, centavos: centavos,
    gerarParcelas: gerarParcelas, somaParcelas: somaParcelas, parcelasRecorrentes: parcelasRecorrentes, parcelasDoGrupo: parcelasDoGrupo,
    grupo: grupo, grupoVazio: grupoVazio, regenerar: regenerar, redistribuir: redistribuir, valorAcao: valorAcao, usaPercentual: usaPercentual, calcularPeloPercentual: calcularPeloPercentual,
    calcularPeloValor: calcularPeloValor, sugestaoCliente: sugestaoCliente, definirValorAcao: definirValorAcao, faltasGrupo: faltasGrupo, statusGrupo: statusGrupo,
    totalGrupo: totalGrupo, bloqueioEnvio: bloqueioEnvio, enviarGrupo: enviarGrupo, cancelarLancamentoGrupo: cancelarLancamentoGrupo,
    adicionarParcelaGrupo: adicionarParcelaGrupo, aplicarGrupo: aplicarGrupo, sincronizar: sincronizar,
    lancado: lancado, pendenciasLancamento: pendenciasLancamento, valorResumo: valorResumo, validar: validar
  };
})();
