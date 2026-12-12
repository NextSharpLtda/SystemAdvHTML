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
  /* CON-39 (11/12/2026): o caso não guarda plano de cobrança; o financeiro do caso fica no módulo financeiro (FIN-46).
     Só sobra o rótulo curto usado na descrição da origem ("Caso 0001 · Nome · Êxito"). */
  var CURTOS = { contratual: 'Contratual', exito: 'Êxito', sucumbencia: 'Sucumbência', cliente: 'Valor do cliente', despesas: 'Despesas', outros: 'Outros' };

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
  /* Dados de cobrança de versões anteriores saem do caso (o dinheiro vive no financeiro: FIN-46) */
  var LEGADO_COBRANCA = ['cobranca', 'cobrancaExtras', 'plano', 'lancamentos', 'valorFixo', 'exito'];
  function normalizar(k) {
    normalizarCaso(k);
    LEGADO_COBRANCA.forEach(function (c) { delete k[c]; });
    return k;
  }

  /* ---------- Persistência ---------- */
  function carregar() {
    var salvos = NJ.store.get(CHAVE, null);
    var lista = (Array.isArray(salvos) ? salvos : copia((window.NJ_MOCK && NJ_MOCK.contratos) || [])).map(normalizar);
    return NJ.marcarBase ? lista.map(NJ.marcarBase) : lista;   /* GER-09: como estava ao ser lido */
  }
  function gravar(lista) { return NJ.store.set(CHAVE, NJ.semBase ? lista.map(NJ.semBase) : lista); }   /* "_base" (GER-09) nunca é gravado */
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
      if (window.NJ && NJ.versionar) NJ.versionar(CHAVE, contrato);
      lista.push(contrato);
    } else {
      var i = lista.findIndex(function (c) { return c.id === contrato.id; });
      /* GER-09: junta com o que foi salvo em outra aba; se o mesmo campo mudou nos dois lados, abre a revisão e não grava */
      if (i >= 0 && NJ.mesclarGravacao && !NJ.mesclarGravacao(CHAVE, contrato, lista[i], { colecoes: ['evolucoes', 'arquivos', 'historico'], ignorar: { valorFixo: 1, exito: 1 }, salvar: salvar })) return null;
      if (i < 0 && NJ.versionar) NJ.versionar(CHAVE, contrato);
      if (i < 0) lista.push(contrato); else lista[i] = contrato;
    }
    if (contrato._mesclado) { delete contrato._mesclado; sincronizar(contrato); }
    return gravar(lista) ? NJ.marcarBase(contrato) : null;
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
    var o = { tipo: 'Caso', id: contrato.id, descricao: 'Caso ' + contrato.numero + ' · ' + nomeCliente(contrato) + (gid ? ' · ' + (CURTOS[gid] || gid) : '') };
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
  function sincronizar(k) { return k; }       /* compatibilidade: o caso não tem mais valores de cobrança para derivar */
  /* O caso tem lançamento no financeiro? (trava a troca de cliente — CON-04) */
  function lancado(k) {
    var F = window.FinanceiroAPI; if (!F || !k || !k.id) return false;
    return F.consultarCobrancasPorOrigem(origem(k)).cobrancas.length > 0;
  }
  /* Não há mais "honorário configurado e não enviado": o lançamento é feito direto no financeiro */
  function pendenciasLancamento() { return []; }
  /* Valor exibido nas listas, lido do financeiro: mensalidade ativa ou total das contas do escritório (sem valor do cliente) */
  function valorResumo(k) {
    var F = window.FinanceiroAPI; if (!F || !k || !k.id) return { principal: '', exito: '' };
    var cobr = F.consultarCobrancasPorOrigem(origem(k)).cobrancas.filter(function (c) { return (c.origem && c.origem.grupo) !== 'despesas'; });
    var rec = cobr.filter(function (c) { return c.referencia.tipo === 'recorrencia' && c.situacao === 'Ativa'; })[0];
    var total = 0;
    cobr.forEach(function (c) { if (c.referencia.tipo === 'recorrencia') return; c.titulos.forEach(function (t) { if (!t.cancelado && t.tipoValor !== 'terceiros') total += centavos(t.valor); }); });
    var r = rec ? F.consulta.recorrencia(rec.referencia.id) : null;
    return { principal: r ? din(r.valor) + '/' + String(r.periodicidade || 'mês').toLowerCase().replace('mensal', 'mês') : (total > 0 ? din(total / 100) : ''),
      exito: r && total > 0 ? '+ ' + din(total / 100) + ' em contas' : '' };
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

  /* FIN-46 (11/12/2026): a despesa do caso existe só no financeiro. Migração (idempotente): despesas antigas guardadas dentro
     do caso viram contas a pagar (se ainda não tiverem) e saem do caso. Roda ao carregar, sempre que encontrar alguma. */
  function migrarDespesasParaFinanceiro() {
    var F = window.FinanceiroAPI; if (!F || !F.lancarDespesaDoCaso) return;
    var bruto = NJ.store.get(CHAVE, null); if (!Array.isArray(bruto)) return;
    var mudou = false;
    bruto.forEach(function (k) {
      if (!Array.isArray(k.despesas)) return;
      k.despesas.forEach(function (d) {
        var c = d.contaPagarId ? F.consulta.conta(d.contaPagarId) : null;
        if (!c && !d.excluida) F.lancarDespesaDoCaso({ origem: origem(k), clienteId: k.clienteId, descricao: d.descricao, pessoa: 'Despesa do caso', valor: d.valor, data: d.data,
          area: k.area || '', lancadaPor: d.por, lancadaEm: d.em });
        if (c && d.excluida && !F.consulta.contaCancelada(c)) F.cancelar({ tipo: 'conta', id: c.id }, 'Despesa excluída no caso: ' + (d.excluida.motivo || ''), true);
      });
      delete k.despesas; k.versao = (k.versao || 0) + 1; mudou = true;
    });
    if (mudou) NJ.store.set(CHAVE, bruto);
  }
  try { migrarDespesasParaFinanceiro(); } catch (e) { if (window.console) console.error(e); }

  window.NJContratos = {
    SITUACOES: SITUACOES, ORDEM_SITUACOES: ORDEM_SITUACOES, AREAS: AREAS, TIPOS: TIPOS, PERIODICIDADES: PERIODICIDADES,
    
    responsaveis: responsaveis, nomesResponsaveis: nomesResponsaveis, PRIORIDADES: PRIORIDADES, chipPrioridade: chipPrioridade, chip: chip, encerrado: encerrado, temContrato: temContrato, descreverContrato: descreverContrato,
    carregar: carregar, obter: obter, doCliente: doCliente, salvar: salvar, vazio: vazio, copia: copia,
    registrar: registrar, cliente: cliente, nomeCliente: nomeCliente, origem: origem, agoraISO: agoraISO, hoje: hoje, usuario: usuario,
    somaMeses: somaMeses, mascaraMoeda: mascaraMoeda, lerMoeda: lerMoeda, moedaCampo: moedaCampo, centavos: centavos,
    gerarParcelas: gerarParcelas, somaParcelas: somaParcelas, parcelasRecorrentes: parcelasRecorrentes, 
    
    
    
    sincronizar: sincronizar,
    lancado: lancado, pendenciasLancamento: pendenciasLancamento, valorResumo: valorResumo, validar: validar
  };
})();
