/* =========================================================================
   NextJuri — módulo CRM / Leads (lógica compartilhada pelas telas do CRM)
   Regras: regras-de-negocio/crm.md (CRM-xx).
   Funil: Qualificação → Contato → Fechamento → Assinatura → Convertido.
   No sistema real: LeadsController (front) é a única camada que conhece as
   rotas; aqui tudo fica em NJ.store('crm') para o protótipo funcionar sozinho.
   Depende de: mock-data.js, shell.js, arquivos.js, clientes.js,
               financeiro-api.js, contratos.js.
   ========================================================================= */
(function () {
  'use strict';

  var CHAVE = 'crm';
  var C = window.NJClientes, K = window.NJContratos, F = window.FinanceiroAPI, A = window.NJArquivos;
  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- Listas fixas ---------- */
  var ETAPAS = [   /* CRM-02: as quatro colunas ativas do Kanban */
    { id: 'qualificacao', rotulo: 'Qualificação', icone: 'fact_check',    ajuda: 'Entender o caso e se o escritório atende.' },
    { id: 'contato',      rotulo: 'Contato',      icone: 'forum',         ajuda: 'Conversa com o lead e coleta de documentos.' },
    { id: 'fechamento',   rotulo: 'Fechamento',   icone: 'request_quote', ajuda: 'Proposta de honorários: valor, êxito e parcelas.' },
    { id: 'assinatura',   rotulo: 'Assinatura',   icone: 'draw',          ajuda: 'Contrato assinado e conversão em cliente.' }
  ];
  var ROTULOS = { qualificacao: 'Qualificação', contato: 'Contato', fechamento: 'Fechamento', assinatura: 'Assinatura',
    convertido: 'Convertido', perdido: 'Perdido', descartado: 'Descartado' };
  var ORIGENS = ['Indicação', 'Instagram', 'Google', 'Site', 'WhatsApp', 'Cliente antigo', 'Outro'];
  var MOTIVOS_PERDA = ['Achou o valor alto', 'Fechou com outro escritório', 'Desistiu da ação', 'Sem retorno do lead', 'Não tem o direito', 'Outro'];
  var TIPOS_DOC = {   /* CRM-07: tipos de documento e etapa em que podem ser anexados */
    IdentityDocument: { rotulo: 'RG', etapa: 'contato', unico: true, icone: 'badge' },
    AddressProof:     { rotulo: 'Comprovante de endereço', etapa: 'contato', unico: true, icone: 'home' },
    Other:            { rotulo: 'Outros documentos', etapa: 'contato', unico: false, icone: 'description' },
    SignedContract:   { rotulo: 'Contrato assinado', etapa: 'assinatura', unico: true, icone: 'history_edu' }
  };
  var LIMITE_ARQUIVO = 10 * 1024 * 1024;   /* 10 MB (CRM-07) */
  var DIAS_LIXEIRA = 40;                   /* CRM-10 */
  var HORAS_FOLLOWUP = 24;                 /* CRM-05 */
  var LIMITE_TENTATIVAS = 3;               /* CRM-05: na 3ª tentativa sem resposta → "Limite atingido" */
  var FOLLOWUP = {
    Active:       { rotulo: 'Pendente', tom: 'warning', icone: 'notifications_active' },
    Scheduled:    { rotulo: 'Agendado', tom: 'info', icone: 'event' },
    LimitReached: { rotulo: 'Limite atingido', tom: 'danger', icone: 'block' }
  };

  /* ---------- Tempo (horário de Brasília, como o resto do protótipo) ---------- */
  function agora() { return C.agoraISO(); }
  function ms(iso) { return iso ? new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(iso) ? iso : iso + '-03:00').getTime() : 0; }
  function isoDe(t) { return new Date(t - 3 * 3600 * 1000).toISOString().slice(0, 19); }
  function maisHoras(iso, h) { return isoDe(ms(iso) + h * 3600 * 1000); }
  function horasDesde(iso) { return (Date.now() - ms(iso)) / 3600000; }
  function hoje() { return agora().slice(0, 10); }
  function tempoRelativo(iso) {
    var h = horasDesde(iso);
    if (h < 1) return 'há ' + Math.max(1, Math.round(h * 60)) + ' min';
    if (h < 24) return 'há ' + Math.round(h) + ' h';
    var d = Math.floor(h / 24); return 'há ' + d + (d === 1 ? ' dia' : ' dias');
  }
  function usuario() { return K.usuario(); }
  function equipe() { var l = K.responsaveis(); return l.length ? l : ['João Marchioro', 'Ivo Neto', 'Carlos Eduardo']; }
  function iniciais(nome) { return String(nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join(''); }

  /* ---------- Persistência ---------- */
  function base() {
    var d = NJ.store.get(CHAVE, null);
    if (!d || !Array.isArray(d.leads)) { d = semente(); NJ.store.set(CHAVE, d); }
    if (d.exemploClientes && C.carregar().length >= 2) { exemplosDeClientes(d); NJ.store.set(CHAVE, d); }
    return d;
  }
  function gravar(d) { return NJ.store.set(CHAVE, d); }
  function carregar() { var d = base(); if (ciclo(d)) gravar(d); return d.leads; }
  function obter(id) { return carregar().filter(function (l) { return l.id === Number(id); })[0] || null; }
  function salvar(lead) {
    var d = base();
    if (!lead.id) { lead.id = ++d.seq; d.leads.push(lead); }
    else { var i = d.leads.findIndex(function (x) { return x.id === lead.id; }); if (i < 0) d.leads.push(lead); else d.leads[i] = lead; }
    lead.atualizadoEm = agora();
    gravar(d);
    if (NJ.eventos && NJ.eventos.publicar) try { NJ.eventos.publicar({ chave: CHAVE, id: lead.id }); } catch (e) { /* aviso entre abas é opcional aqui */ }
    return lead;
  }
  function registrar(lead, tipo, texto) {
    lead.historico = lead.historico || [];
    lead.historico.push({ em: agora(), por: usuario(), tipo: tipo, texto: texto });
  }
  function vazio() {
    return { id: null, clienteId: null, nome: '', tipoPessoa: 'PF', documento: '', celular: '', telefone: '', email: '',
      origem: '', area: '', servico: '', resumo: '', responsavel: equipe().indexOf(usuario()) >= 0 ? usuario() : equipe()[0],
      etapa: 'qualificacao', etapaDesde: null, ultimaAcaoEm: null, criadoEm: null,
      documentos: [], fechamento: { valor: null, exito: null, parcelas: [] },
      followup: null, perda: null, descarte: null, conversao: null, historico: [] };
  }

  /* ---------- Ciclo automático (no sistema real: LeadLifecycleWorker, a cada hora) ----------
     CRM-05: Qualificação e Contato parados há 24 h viram follow-up "Pendente" (e saem do Kanban).
     CRM-10: lixeira com mais de 40 dias é excluída de vez (nunca um lead convertido). */
  function ciclo(d) {
    var mudou = false;
    d.leads.forEach(function (l) {
      if ((l.etapa === 'qualificacao' || l.etapa === 'contato') && !pendente(l) && !l.perda && !l.descarte &&
          horasDesde(l.ultimaAcaoEm || l.etapaDesde || l.criadoEm) >= HORAS_FOLLOWUP) {
        l.followup = { status: 'Active', etapa: l.etapa, desde: maisHoras(l.ultimaAcaoEm || l.etapaDesde || l.criadoEm, HORAS_FOLLOWUP), tentativas: (l.followup && l.followup.tentativas) || 0, agendadoPara: null };
        registrar(l, 'followup', 'Follow-up criado: 24 h sem andamento em ' + ROTULOS[l.etapa] + '.');
        mudou = true;
      }
      if (l.followup && l.followup.status === 'Scheduled' && l.followup.agendadoPara && ms(l.followup.agendadoPara) <= Date.now()) {
        l.followup.status = 'Active'; l.followup.desde = l.followup.agendadoPara; mudou = true;
      }
    });
    var antes = d.leads.length;
    d.leads = d.leads.filter(function (l) { return !(naLixeira(l) && ms(exclusaoEm(l)) <= Date.now()); });
    return mudou || d.leads.length !== antes;
  }

  /* ---------- Situações ---------- */
  function pendente(l) { return !!(l.followup && FOLLOWUP[l.followup.status]); }
  function ativo(l) { return !l.conversao && !l.perda && !l.descarte; }
  function noKanban(l) { return ativo(l) && !pendente(l); }                 /* CRM-06: exclusividade Kanban × Follow-ups */
  function naLixeira(l) { return !l.conversao && !!(l.perda || l.descarte); }   /* CRM-10 */
  function dataLixeira(l) { return (l.descarte && l.descarte.em) || (l.perda && l.perda.em); }
  function exclusaoEm(l) { return maisHoras(dataLixeira(l), DIAS_LIXEIRA * 24); }
  function diasParaExcluir(l) { return Math.max(0, Math.ceil((ms(exclusaoEm(l)) - Date.now()) / 86400000)); }
  function situacao(l) { return l.conversao ? 'convertido' : l.descarte ? 'descartado' : l.perda ? 'perdido' : l.etapa; }
  function horasParaFollowup(l) {
    if (!(l.etapa === 'qualificacao' || l.etapa === 'contato') || !noKanban(l)) return null;
    return Math.max(0, HORAS_FOLLOWUP - horasDesde(l.ultimaAcaoEm || l.etapaDesde || l.criadoEm));
  }
  function docs(l, tipo) { return (l.documentos || []).filter(function (d) { return d.tipo === tipo; }); }
  function temContratoAssinado(l) { return docs(l, 'SignedContract').length > 0; }

  /* ---------- Fechamento (CRM-08): nenhum campo obrigatório ---------- */
  function validarFechamento(f) {
    var e = {};
    if (f.valor != null && f.valor < 0) e.valor = 'O valor não pode ser negativo.';
    if (f.exito != null && (f.exito < 0 || f.exito > 100)) e.exito = 'O percentual de êxito vai de 0 a 100.';
    var ant = '';
    /* 21/12/2026: toda parcela lançada precisa de valor (> 0) e de vencimento */
    (f.parcelas || []).forEach(function (p, i) {
      if (!(Number(p.valor) > 0)) e['pv' + i] = Number(p.valor) < 0 ? 'Valor negativo.' : 'Informe o valor da parcela.';
      if (!p.vencimento) e['pd' + i] = 'Informe o vencimento.';
      else if (ant && p.vencimento < ant) e['pd' + i] = 'Fora de sequência: igual ou depois da parcela anterior.';
      if (p.vencimento) ant = p.vencimento;
    });
    return e;
  }
  function somaParcelas(f) { return (f.parcelas || []).reduce(function (s, p) { return s + Math.round((Number(p.valor) || 0) * 100); }, 0) / 100; }
  /* Completo = valor > 0, parcelas somando o total e todas com vencimento → só assim a conversão gera contas a receber */
  function fechamentoCompleto(f) {
    if (!f || !(f.valor > 0) || !(f.parcelas || []).length) return false;
    if (Math.round(somaParcelas(f) * 100) !== Math.round(f.valor * 100)) return false;
    return f.parcelas.every(function (p) { return !!p.vencimento && p.valor > 0; });
  }
  function pendenciasFechamento(f) {
    var l = [];
    if (!(f && f.valor > 0)) l.push('valor do contrato');
    else if (!(f.parcelas || []).length) l.push('parcelas');
    else {
      if (Math.round(somaParcelas(f) * 100) !== Math.round(f.valor * 100)) l.push('parcelas somando o total (' + NJ.fmt.dinheiro(somaParcelas(f)) + ' de ' + NJ.fmt.dinheiro(f.valor) + ')');
      if (f.parcelas.some(function (p) { return !p.vencimento; })) l.push('vencimento em todas as parcelas');
    }
    return l;
  }

  /* ---------- Possíveis clientes já cadastrados (CRM-12) ---------- */
  var LIGA = ['de', 'da', 'do', 'dos', 'das', 'e'];
  function palavras(n) {
    return String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/).filter(function (p) { return p && LIGA.indexOf(p) < 0; });
  }
  function nomeParecido(a, b) {
    var pa = palavras(a), pb = palavras(b);
    if (pa.length < 2 || pb.length < 2) return false;
    var comuns = pa.filter(function (p) { return pb.indexOf(p) >= 0; }).length;
    if (pa[0] === pb[0] && comuns >= 2) return true;                                   /* 1º nome igual + outra palavra */
    var curto = pa.length <= pb.length ? pa : pb, longo = curto === pa ? pb : pa;
    return curto.every(function (p) { return longo.indexOf(p) >= 0; });                /* todas as palavras do mais curto no mais longo */
  }
  function digitos(v) { return NJ.fmt.digitos(v); }
  function possiveisClientes(q) {
    var doc = digitos(q.documento), fones = [q.celular, q.telefone].map(digitos).filter(function (f) { return f.length >= 10; });
    var email = String(q.email || '').trim().toLowerCase();
    var achados = [];
    C.carregar().forEach(function (c) {
      var m = [], peso = 0;
      if (doc.length >= 11 && c.documento === doc) { m.push(c.tipo === 'PJ' ? 'mesmo CNPJ' : 'mesmo CPF'); peso += 8; }
      if (fones.length && [c.celular, c.telefone].some(function (f) { return f && fones.indexOf(f) >= 0; })) { m.push('mesmo telefone'); peso += 4; }
      if (email.indexOf('@') > 0 && String(c.email || '').toLowerCase() === email) { m.push('mesmo e-mail'); peso += 4; }
      if (nomeParecido(q.nome, c.nome)) { m.push('nome parecido'); peso += 2; }
      if (m.length) achados.push({ cliente: c, motivos: m, peso: peso });
    });
    return achados.sort(function (a, b) { return b.peso - a.peso; }).slice(0, 5);
  }
  /* Privacidade: dados das sugestões voltam mascarados (ex.: ***.456.***-01, (11) ****-7777, th***@dominio.com) */
  function mascaraDoc(c) {
    var d = c.documento || ''; if (!d) return '';
    if (d.length === 14) return '**.***.' + d.substr(5, 3) + '/' + d.substr(8, 4) + '-**';
    return '***.' + d.substr(3, 3) + '.***-' + d.substr(9, 2);
  }
  function mascaraFone(c) {
    var f = c.celular || c.telefone || ''; if (f.length < 10) return '';
    return '(' + f.substr(0, 2) + ') ****-' + f.slice(-4);
  }
  function mascaraEmail(c) {
    var e = c.email || ''; if (e.indexOf('@') < 1) return '';
    var p = e.split('@'); return p[0].substr(0, 2) + '***@' + p[1];
  }

  /* ---------- Ações do funil ---------- */
  function criar(dados) {
    var l = Object.assign(vazio(), dados);
    l.criadoEm = l.etapaDesde = l.ultimaAcaoEm = agora();
    registrar(l, 'criacao', 'Lead criado em Qualificação' + (l.clienteId ? ' como novo atendimento de cliente já cadastrado.' : '.'));
    return salvar(l);
  }
  function mover(l, etapa) {
    if (l.etapa === etapa) return l;
    var de = ROTULOS[l.etapa];
    l.etapa = etapa; l.etapaDesde = l.ultimaAcaoEm = agora();
    registrar(l, 'etapa', 'Etapa: ' + de + ' → ' + ROTULOS[etapa] + '.');
    return salvar(l);
  }
  function tocar(l) { l.ultimaAcaoEm = agora(); return l; }
  function marcarPerdido(l, motivo, obs) {
    l.perda = { em: agora(), por: usuario(), motivo: motivo, obs: obs || '', etapa: l.etapa };
    l.followup = null;
    registrar(l, 'perda', 'Marcado como perdido em ' + ROTULOS[l.etapa] + '. Motivo: ' + motivo + (obs ? ' — ' + obs : '') + '.');
    return salvar(l);
  }
  function descartar(l, motivo) {
    l.descarte = { em: agora(), por: usuario(), motivo: motivo || '' };
    l.followup = null;
    registrar(l, 'descarte', 'Lead descartado' + (motivo ? ': ' + motivo : '') + '. Vai para a lixeira por ' + DIAS_LIXEIRA + ' dias.');
    return salvar(l);
  }
  function restaurar(l) {
    var era = l.descarte ? 'descartado' : 'perdido';
    l.perda = null; l.descarte = null; l.etapaDesde = l.ultimaAcaoEm = agora();
    registrar(l, 'restauracao', 'Restaurado da lixeira (estava ' + era + '). Volta para ' + ROTULOS[l.etapa] + '.');
    return salvar(l);
  }
  /* Follow-ups (CRM-05/CRM-06) */
  function registrarTentativa(l, obs) {
    var f = l.followup; f.tentativas = (f.tentativas || 0) + 1;
    if (f.tentativas >= LIMITE_TENTATIVAS) f.status = 'LimitReached';
    registrar(l, 'followup', 'Tentativa de contato ' + f.tentativas + '/' + LIMITE_TENTATIVAS + ' sem resposta' + (obs ? ': ' + obs : '') + '.' + (f.status === 'LimitReached' ? ' Limite atingido.' : ''));
    return salvar(l);
  }
  function podeReagendar(l) { return !!l.followup && (l.etapa === 'qualificacao' || l.etapa === 'contato'); }
  function reagendar(l, quando, obs) {
    l.followup.status = 'Scheduled'; l.followup.agendadoPara = quando;
    registrar(l, 'followup', 'Follow-up reagendado para ' + NJ.fmt.dataHora(quando) + (obs ? ' — ' + obs : '') + '.');
    return salvar(l);
  }
  function devolver(l, obs) {   /* encerra a pendência e preserva etapa, observações e histórico */
    l.followup = null; l.ultimaAcaoEm = agora();
    registrar(l, 'followup', 'Devolvido ao Kanban em ' + ROTULOS[l.etapa] + (obs ? ': ' + obs : '') + '.');
    return salvar(l);
  }
  /* Arquivos (CRM-07): só metadados no protótipo; no real, base64 só no transporte e conteúdo no S3 */
  function podeAnexar(l, tipo) { return ativo(l) && TIPOS_DOC[tipo] && TIPOS_DOC[tipo].etapa === l.etapa; }
  function anexar(l, tipo, arquivo) {
    if (!podeAnexar(l, tipo)) return { ok: false, erro: 'Este documento só pode ser anexado na etapa ' + ROTULOS[TIPOS_DOC[tipo].etapa] + '.' };
    if (arquivo.size > LIMITE_ARQUIVO) return { ok: false, erro: 'O arquivo tem ' + (arquivo.size / 1048576).toFixed(1).replace('.', ',') + ' MB. O limite é 10 MB.' };
    if (TIPOS_DOC[tipo].unico) l.documentos = l.documentos.filter(function (d) { return d.tipo !== tipo; });
    var d = { id: 'ld-' + A.novoId(), tipo: tipo, nome: arquivo.name, tamanho: arquivo.size, contentType: arquivo.type || '', em: agora(), por: usuario() };
    l.documentos.push(d); tocar(l);
    registrar(l, 'documento', TIPOS_DOC[tipo].rotulo + ' anexado: ' + arquivo.name + '.');
    salvar(l);
    return { ok: true, documento: d };
  }
  function removerDocumento(l, id) {
    var d = l.documentos.filter(function (x) { return x.id === id; })[0]; if (!d) return;
    l.documentos = l.documentos.filter(function (x) { return x.id !== id; });
    registrar(l, 'documento', TIPOS_DOC[d.tipo].rotulo + ' removido: ' + d.nome + '.');
    salvar(l);
  }

  /* ---------- Arrastar entre colunas (CRM-02, 22/12/2026) ----------
     Avançar passando do Fechamento exige as parcelas válidas (valor e vencimento em cada uma).
     Devolve { erro } (bloqueia) ou { aviso } (soma das parcelas ≠ valor do contrato: só pergunta). */
  function checarMudanca(l, para) {
    var ordem = ETAPAS.map(function (e) { return e.id; }), de = ordem.indexOf(l.etapa), ate = ordem.indexOf(para);
    if (ate <= de || ate <= ordem.indexOf('fechamento')) return {};
    var f = l.fechamento || { parcelas: [] };
    if (Object.keys(validarFechamento(f)).length) return { erro: 'Para passar para ' + ROTULOS[para] + ', preencha o valor e o vencimento de todas as parcelas do fechamento.' };
    var soma = somaParcelas(f), total = f.valor || 0;
    if ((f.parcelas || []).length && Math.round(soma * 100) !== Math.round(total * 100))
      return { aviso: 'A soma das parcelas é ' + NJ.fmt.dinheiro(soma) + ' e o valor do contrato é ' + (total ? NJ.fmt.dinheiro(total) : 'vazio') + '. Você pode seguir assim mesmo; na conversão o contrato é criado sem contas a receber.' };
    return {};
  }

  /* ---------- Conversão (CRM-09) ---------- */
  function pastaConversao(l, dataIso) {
    var d = (dataIso || hoje()).slice(0, 10).split('-');
    return 'Lead · ' + (l.servico || l.area || 'Atendimento') + ' · ' + d[2] + '-' + d[1] + '-' + d[0];
  }
  function previaConversao(l) {
    var vinculado = l.clienteId ? C.obter(l.clienteId) : null;
    var porDocumento = !vinculado && digitos(l.documento).length >= 11 ? C.carregar().filter(function (c) { return c.documento === digitos(l.documento); })[0] || null : null;
    var possiveis = !vinculado && !porDocumento ? possiveisClientes(l) : [];
    var completo = fechamentoCompleto(l.fechamento);
    var dataPasta = (l.fechamento && l.fechamento.em) || hoje();
    return {
      vinculado: vinculado, porDocumento: porDocumento, possiveis: possiveis,
      completo: completo, pendencias: completo ? [] : pendenciasFechamento(l.fechamento),
      pasta: pastaConversao(l, dataPasta),
      arquivos: l.documentos.slice()
    };
  }
  /* escolha: { modo: 'vinculado' | 'documento' | 'existente' | 'novo', clienteId? } */
  function converter(l, escolha) {
    if (l.etapa !== 'assinatura') return { ok: false, erro: 'A conversão é feita na etapa Assinatura.' };   /* contrato assinado é opcional (21/12/2026) */
    var prev = previaConversao(l), cliente, nota;
    if (escolha.modo === 'novo') {
      /* CRM-09 (21/12/2026): o cliente novo é cadastrado só com o nome e o tipo de pessoa (CLI-13) */
      cliente = Object.assign(C.vazio(), { nome: C.nomeProprio(l.nome), tipo: l.tipoPessoa === 'PJ' ? 'PJ' : 'PF' });
      cliente.historico = [{ em: agora(), por: usuario(), texto: 'Cliente cadastrado só com o nome pela conversão do lead #' + l.id + ' (CRM).' }];
      nota = 'Novo cliente criado';
    } else {
      cliente = C.obter(escolha.clienteId || (prev.vinculado && prev.vinculado.id) || (prev.porDocumento && prev.porDocumento.id));
      if (!cliente) return { ok: false, erro: 'Escolha o cliente.' };
      /* cliente já cadastrado: o cadastro não muda — só completa o CPF/CNPJ se estiver vazio */
      if (!cliente.documento && digitos(l.documento)) {
        var dono = C.carregar().filter(function (c) { return c.documento === digitos(l.documento) && c.id !== cliente.id; })[0];
        if (dono) return { ok: false, erro: 'O CPF/CNPJ do lead já é de outro cliente (' + C.nomeProprio(dono.nome) + ').' };
        cliente.documento = digitos(l.documento);
      }
      nota = escolha.modo === 'existente' ? 'Vinculado a cliente parecido escolhido na conversão' : 'Vinculado a cliente já cadastrado';
    }
    /* Arquivos → pasta "Lead · Serviço · data" na raiz dos Arquivos do cliente, com a origem de cada um */
    cliente.arquivos = cliente.arquivos || [];
    var nomePasta = prev.pasta, n = 2;
    while (cliente.arquivos.some(function (x) { return x.tipo === 'pasta' && !x.paiId && x.nome === nomePasta; })) nomePasta = prev.pasta + ' (' + (n++) + ')';
    var pastaId = 'p-crm-' + A.novoId();
    cliente.arquivos.push({ id: pastaId, tipo: 'pasta', nome: nomePasta, paiId: null, criadoEm: agora() });
    var contratoArqId = null, copias = [];
    l.documentos.forEach(function (d) {
      var nome = d.nome, k = 2;
      while (cliente.arquivos.some(function (x) { return x.paiId === pastaId && x.nome === nome; })) nome = d.nome.replace(/(\.[^.]*)?$/, ' (' + (k++) + ')$1');
      var id = 'a-crm-' + A.novoId();
      /* 22/12/2026: igual a criar uma pasta nos Arquivos do cliente e enviar os arquivos para ela — só que vindos do lead */
      cliente.arquivos.push({ id: id, tipo: 'arquivo', nome: nome, paiId: pastaId, tamanho: d.tamanho, enviadoEm: d.em, enviadoPor: d.por });
      if (d.tipo === 'SignedContract') contratoArqId = id;
      copias.push({ documentoId: d.id, arquivoId: id, nome: nome });
    });
    cliente = C.salvar(cliente);
    if (!cliente) return { ok: false, erro: 'Não foi possível salvar o cliente.' };

    /* Caso com o contrato de honorários assinado */
    var caso = K.vazio(cliente.id);
    caso.titulo = l.servico || ('Atendimento ' + l.area); caso.area = l.area || ''; caso.responsaveis = [l.responsavel];
    caso.descricao = l.resumo || '';
    var contrato = docs(l, 'SignedContract')[0];
    if (contrato) {   /* com contrato: caso "Contratado"; sem contrato: caso "Aguardando contrato" (registrar depois no caso) */
      caso.assinado = { arquivoId: null, dataAssinatura: contrato.em.slice(0, 10), em: agora(), por: usuario(), origemCrm: { leadId: l.id, arquivoClienteId: contratoArqId } };
      caso.situacao = 'aguardando_inicio';
    }
    /* 22/12/2026: êxito fechado no CRM → card laranja no Financeiro do caso, só informativo (não gera conta) */
    if (l.fechamento && l.fechamento.exito) caso.exitoCombinado = { percentual: Number(l.fechamento.exito), leadId: l.id, em: agora(), por: usuario() };
    K.registrar(caso, 'Caso criado pela conversão do lead #' + l.id + ' (CRM). ' + (contrato ? 'Contrato assinado: ' + contrato.nome + '.' : 'Sem contrato assinado no lead: registrar o contrato no caso.'));
    caso = K.salvar(caso);

    /* Contas a receber: só com fechamento completo */
    var contas = 0;
    if (prev.completo && caso) {
      var r = F.criarConta({ fluxo: 'receber', pessoa: C.nomeProprio(cliente.nome), pessoaClienteId: cliente.id, clienteId: cliente.id, origem: K.origem(caso),
        natureza: 'Honorário contratual', descricao: 'Honorário contratual', area: l.area || '', recebedor: 'escritorio',
        parcelas: l.fechamento.parcelas.map(function (p) { return { valor: p.valor, vencimento: p.vencimento }; }) });
      if (r && r.ok !== false) contas = l.fechamento.parcelas.length;
    }
    l.etapa = 'assinatura';
    l.followup = null;
    l.conversao = { em: agora(), por: usuario(), clienteId: cliente.id, clienteNome: C.nomeProprio(cliente.nome), modo: escolha.modo,
      casoId: caso && caso.id, casoNumero: caso && caso.numero, contasGeradas: contas, pasta: nomePasta, copias: copias };
    registrar(l, 'conversao', nota + ': ' + C.nomeProprio(cliente.nome) + '. Caso ' + (caso && caso.numero) + ' criado' + (contrato ? ' com o contrato assinado. ' : ' sem contrato (aguardando contrato). ') +
      (contas ? contas + ' conta(s) a receber geradas.' : 'Fechamento incompleto: contrato criado sem contas a receber; lançar no Financeiro.') +
      ' Arquivos copiados para "' + nomePasta + '".');
    salvar(l);
    return { ok: true, lead: l, cliente: cliente, caso: caso, contas: contas };
  }

  /* ---------- Resumo agregado (no real: DTO da API; aqui calculado para o protótipo) ---------- */
  function resultados(f) {
    f = f || {};
    var comp = f.competencia || hoje().slice(0, 7);
    var dentro = function (iso) { return iso && iso.slice(0, 7) === comp; };
    var leads = carregar().filter(function (l) { return !f.usuario || l.responsavel === f.usuario; });
    var etapa = f.etapa || '';
    var novos = leads.filter(function (l) { return dentro(l.criadoEm) && (!etapa || l.etapa === etapa); });
    var conv = leads.filter(function (l) { return l.conversao && dentro(l.conversao.em); });
    var perd = leads.filter(function (l) { return l.perda && dentro(l.perda.em); });
    var valor = conv.reduce(function (s, l) { return s + ((l.fechamento && l.fechamento.valor) || 0); }, 0);
    var porEtapa = ETAPAS.map(function (e) { return { etapa: e, total: leads.filter(function (l) { return ativo(l) && l.etapa === e.id; }).length }; });
    var porUsuario = equipe().map(function (u) {
      var meus = carregar().filter(function (l) { return l.responsavel === u; });
      var n = meus.filter(function (l) { return dentro(l.criadoEm); }).length, c = meus.filter(function (l) { return l.conversao && dentro(l.conversao.em); }).length;
      return { usuario: u, novos: n, convertidos: c, ativos: meus.filter(ativo).length, valor: meus.filter(function (l) { return l.conversao && dentro(l.conversao.em); }).reduce(function (s, l) { return s + ((l.fechamento && l.fechamento.valor) || 0); }, 0) };
    });
    var motivos = {};
    perd.forEach(function (l) { motivos[l.perda.motivo] = (motivos[l.perda.motivo] || 0) + 1; });
    var origens = {};
    novos.forEach(function (l) { origens[l.origem || 'Sem origem'] = (origens[l.origem || 'Sem origem'] || 0) + 1; });
    return { competencia: comp, novos: novos.length, convertidos: conv.length, perdidos: perd.length, valorFechado: valor,
      taxa: (conv.length + perd.length) ? Math.round(conv.length * 100 / (conv.length + perd.length)) : 0,
      followups: leads.filter(pendente).length, porEtapa: porEtapa, porUsuario: porUsuario, motivos: motivos, origens: origens };
  }

  /* ---------- Dados de exemplo (só na primeira abertura) ---------- */
  function semente() {
    var eq = equipe(), J = eq[0], I = eq[1] || eq[0], CE = eq[2] || eq[0];
    var h = function (horas) { return isoDe(Date.now() - horas * 3600 * 1000); };
    var dia = function (dias) { return isoDe(Date.now() + dias * 86400000).slice(0, 10); };
    var seq = 0;
    function L(o) {
      var l = Object.assign(vazio(), o); l.id = ++seq;
      l.criadoEm = l.criadoEm || h(5); l.etapaDesde = l.etapaDesde || l.criadoEm; l.ultimaAcaoEm = l.ultimaAcaoEm || l.etapaDesde;
      l.historico = [{ em: l.criadoEm, por: l.responsavel, tipo: 'criacao', texto: 'Lead criado em Qualificação' + (l.clienteId ? ' como novo atendimento de cliente já cadastrado.' : '.') }];
      if (l.etapa !== 'qualificacao') l.historico.push({ em: l.etapaDesde, por: l.responsavel, tipo: 'etapa', texto: 'Etapa: … → ' + ROTULOS[l.etapa] + '.' });
      (o.docs || []).forEach(function (d, i) {
        l.documentos.push({ id: 'ld-s' + seq + i, tipo: d[0], nome: d[1], tamanho: d[2] || 320000 + i * 41000, contentType: /\.pdf$/i.test(d[1]) ? 'application/pdf' : 'image/jpeg', em: d[3] || l.etapaDesde, por: l.responsavel });
      });
      delete l.docs;
      return l;
    }
    var parc = function (total, qtd, primeiro) { return K.gerarParcelas(total, qtd, primeiro).map(function (p) { return { valor: p.valor, vencimento: p.vencimento }; }); };
    var leads = [
      L({ nome: 'Rafael Souza Pinto', celular: '11987650011', email: 'rafael.pinto@email.com', origem: 'Instagram', area: 'Trabalhista', servico: 'Reclamação trabalhista (horas extras)',
        resumo: 'Trabalhou 4 anos como motorista; diz que fazia 3 h extras por dia sem receber.', responsavel: J, criadoEm: h(3) }),
      L({ nome: 'Luciana Prado Monteiro', celular: '19998761122', origem: 'Indicação', area: 'Previdenciário', servico: 'Aposentadoria por idade', responsavel: I, criadoEm: h(20) }),
      L({ nome: 'Pedro Henrique Lima', documento: '52998224725', celular: '11976543210', email: 'pedrohl@email.com', origem: 'Google', area: 'Cível', servico: 'Indenização por negativação indevida',
        responsavel: CE, etapa: 'contato', criadoEm: h(50), etapaDesde: h(9), docs: [['IdentityDocument', 'RG Pedro.jpg', 412000]] }),
      L({ nome: 'Mercado Bom Preço Ltda', tipoPessoa: 'PJ', documento: '11222333000181', telefone: '1932223344', email: 'financeiro@bompreco.com.br', origem: 'Site', area: 'Tributário',
        servico: 'Recuperação de ICMS pago a maior', responsavel: J, etapa: 'contato', criadoEm: h(70), etapaDesde: h(2) }),
      L({ nome: 'Carolina Mendes Araújo', documento: '11144477735', celular: '41991234567', email: 'carol.mendes@email.com', origem: 'Indicação', area: 'Família', servico: 'Divórcio litigioso',
        responsavel: I, etapa: 'fechamento', criadoEm: h(160), etapaDesde: h(30),
        docs: [['IdentityDocument', 'RG Carolina.pdf'], ['AddressProof', 'Conta de luz.pdf'], ['Other', 'Certidão de casamento.pdf']],
        fechamento: { valor: 6000, exito: null, parcelas: parc(6000, 3, dia(10)) } }),
      L({ nome: 'Gustavo Ferreira Nunes', celular: '11965432100', origem: 'WhatsApp', area: 'Trabalhista', servico: 'Rescisão indireta', responsavel: CE, etapa: 'fechamento',
        criadoEm: h(120), etapaDesde: h(12), fechamento: { valor: null, exito: 30, parcelas: [] } }),
      L({ nome: 'Beatriz Almeida Costa', documento: '39053344705', celular: '19987001234', email: 'bia.costa@email.com', origem: 'Instagram', area: 'Previdenciário', servico: 'BPC/LOAS',
        resumo: 'Mãe de criança com deficiência; benefício negado no INSS.', responsavel: J, etapa: 'assinatura', criadoEm: h(240), etapaDesde: h(26),
        docs: [['IdentityDocument', 'RG Beatriz.jpg', 380000, h(200)], ['AddressProof', 'Comprovante de endereço.pdf', 220000, h(200)], ['Other', 'Laudo médico.pdf', 1250000, h(199)],
          ['Other', 'Indeferimento INSS.pdf', 180000, h(199)], ['SignedContract', 'Contrato de honorários assinado - Beatriz.pdf', 290000, h(4)]],
        fechamento: { valor: 3000, exito: 30, parcelas: parc(3000, 3, dia(15)), em: h(30).slice(0, 10) } }),
      L({ nome: 'Renato Cardoso Viana', celular: '11954443322', origem: 'Google', area: 'Consumidor', servico: 'Cobrança indevida de plano de saúde', responsavel: I, etapa: 'assinatura',
        criadoEm: h(100), etapaDesde: h(6), fechamento: { valor: 1800, exito: null, parcelas: parc(1800, 1, dia(7)) } }),
      /* Follow-ups */
      L({ nome: 'Juliana Rocha Batista', celular: '11943218765', origem: 'Instagram', area: 'Consumidor', servico: 'Voo cancelado', responsavel: J, criadoEm: h(54), etapaDesde: h(54),
        followup: { status: 'Active', etapa: 'qualificacao', desde: h(30), tentativas: 1, agendadoPara: null } }),
      L({ nome: 'Marcos Vinícius Teles', celular: '21998887766', origem: 'Site', area: 'Cível', servico: 'Usucapião', responsavel: I, etapa: 'contato', criadoEm: h(120), etapaDesde: h(80),
        followup: { status: 'Scheduled', etapa: 'contato', desde: h(56), tentativas: 1, agendadoPara: isoDe(Date.now() + 20 * 3600000).slice(0, 13) + ':00:00' } }),
      L({ nome: 'Fernanda Lopes Ribeiro', celular: '11932109876', email: 'fernanda.lr@email.com', origem: 'Google', area: 'Família', servico: 'Guarda compartilhada', responsavel: J, etapa: 'contato',
        criadoEm: h(200), etapaDesde: h(150), followup: { status: 'LimitReached', etapa: 'contato', desde: h(126), tentativas: 3, agendadoPara: null } }),
      L({ nome: 'Antônio Batista Neto', celular: '19991112233', origem: 'Indicação', area: 'Imobiliário', servico: 'Revisão de contrato de aluguel', responsavel: CE, etapa: 'fechamento',
        criadoEm: h(400), etapaDesde: h(300), fechamento: { valor: 1500, exito: null, parcelas: [] },
        followup: { status: 'Active', etapa: 'fechamento', desde: h(276), tentativas: 0, agendadoPara: null, legado: true } }),
      /* Histórico e lixeira */
      L({ nome: 'Sônia Regina Dias', documento: '86288366757', celular: '11921212121', origem: 'Indicação', area: 'Previdenciário', servico: 'Revisão da vida toda', responsavel: I, etapa: 'assinatura',
        criadoEm: h(600), etapaDesde: h(300), docs: [['IdentityDocument', 'RG Sônia.jpg'], ['SignedContract', 'Contrato assinado - Sônia.pdf']],
        fechamento: { valor: 4000, exito: 20, parcelas: parc(4000, 4, dia(-10)) },
        conversao: { em: h(240), por: I, clienteId: null, clienteNome: 'Sônia Regina Dias', modo: 'novo', casoId: null, casoNumero: null, contasGeradas: 4, pasta: 'Lead · Revisão da vida toda · ' + dia(-10).split('-').reverse().join('-'), copias: [] } }),
      L({ nome: 'Eduardo Martins Rocha', celular: '11912345678', origem: 'Google', area: 'Trabalhista', servico: 'Adicional de insalubridade', responsavel: J, etapa: 'fechamento',
        criadoEm: h(400), etapaDesde: h(200), perda: { em: h(120), por: J, motivo: 'Achou o valor alto', obs: 'Pediu desconto de 50%.', etapa: 'fechamento' } }),
      L({ nome: 'Clínica Vida Plena', tipoPessoa: 'PJ', telefone: '1133221100', origem: 'Site', area: 'Empresarial', servico: 'Contratos com convênios', responsavel: CE, etapa: 'contato',
        criadoEm: h(800), etapaDesde: h(700), perda: { em: h(12 * 24), por: CE, motivo: 'Fechou com outro escritório', obs: '', etapa: 'contato' } }),
      L({ nome: 'Paulo (contato duplicado)', celular: '11900001111', origem: 'WhatsApp', area: 'Cível', responsavel: J, criadoEm: h(39 * 24), etapaDesde: h(39 * 24),
        descarte: { em: h(38 * 24), por: J, motivo: 'Cadastro duplicado' } })
    ].filter(Boolean);
    leads.forEach(function (l) {
      if (l.perda) l.historico.push({ em: l.perda.em, por: l.perda.por, tipo: 'perda', texto: 'Marcado como perdido. Motivo: ' + l.perda.motivo + '.' });
      if (l.descarte) l.historico.push({ em: l.descarte.em, por: l.descarte.por, tipo: 'descarte', texto: 'Lead descartado: ' + l.descarte.motivo + '.' });
      if (l.conversao) l.historico.push({ em: l.conversao.em, por: l.conversao.por, tipo: 'conversao', texto: 'Convertido em cliente: ' + l.conversao.clienteNome + '.' });
      if (l.followup) l.historico.push({ em: l.followup.desde, por: 'Sistema', tipo: 'followup', texto: 'Follow-up criado: 24 h sem andamento.' });
    });
    var d = { seq: seq, leads: leads, exemploClientes: true };
    if (C.carregar().length >= 2) exemplosDeClientes(d);
    return d;
  }
  /* Dois leads de exemplo ligados a clientes já cadastrados (CRM-04). Entram quando houver clientes no protótipo. */
  function exemplosDeClientes(d) {
    var eq = equipe(), J = eq[0], CE = eq[2] || eq[0];
    var h = function (horas) { return isoDe(Date.now() - horas * 3600 * 1000); };
    var dia = function (dias) { return isoDe(Date.now() + dias * 86400000).slice(0, 10); };
    var cl = C.carregar().filter(function (c) { return c.status !== 'inativo'; }), c1 = cl[0], c2 = cl[1];
    delete d.exemploClientes;
    if (!c1 || !c2) return;
    [[c1, { origem: 'Cliente antigo', area: 'Família', servico: 'Revisão de pensão alimentícia', responsavel: J, criadoEm: h(6) }],
     [c2, { origem: 'Cliente antigo', area: 'Trabalhista', servico: 'Acordo com ex-empregador', responsavel: CE, etapa: 'fechamento', criadoEm: h(80), etapaDesde: h(5),
       fechamento: { valor: 2500, exito: null, parcelas: [{ valor: 1250, vencimento: dia(5) }, { valor: 1250, vencimento: '' }] } }]].forEach(function (x) {
      var c = x[0], l = Object.assign(vazio(), { clienteId: c.id, nome: c.nome, tipoPessoa: c.tipo, documento: c.documento || '', celular: c.celular || '', telefone: c.telefone || '', email: c.email || '' }, x[1]);
      l.id = ++d.seq; l.etapaDesde = l.etapaDesde || l.criadoEm; l.ultimaAcaoEm = l.etapaDesde;
      l.historico = [{ em: l.criadoEm, por: l.responsavel, tipo: 'criacao', texto: 'Lead criado em Qualificação como novo atendimento de cliente já cadastrado.' }];
      if (l.etapa !== 'qualificacao') l.historico.push({ em: l.etapaDesde, por: l.responsavel, tipo: 'etapa', texto: 'Etapa: … → ' + ROTULOS[l.etapa] + '.' });
      d.leads.push(l);
    });
  }

  window.NJCrm = {
    ETAPAS: ETAPAS, ROTULOS: ROTULOS, ORIGENS: ORIGENS, MOTIVOS_PERDA: MOTIVOS_PERDA, TIPOS_DOC: TIPOS_DOC, FOLLOWUP: FOLLOWUP,
    LIMITE_ARQUIVO: LIMITE_ARQUIVO, DIAS_LIXEIRA: DIAS_LIXEIRA, HORAS_FOLLOWUP: HORAS_FOLLOWUP, LIMITE_TENTATIVAS: LIMITE_TENTATIVAS,
    carregar: carregar, obter: obter, salvar: salvar, vazio: vazio, copia: copia, registrar: registrar, criar: criar, mover: mover, tocar: tocar,
    marcarPerdido: marcarPerdido, descartar: descartar, restaurar: restaurar,
    registrarTentativa: registrarTentativa, podeReagendar: podeReagendar, reagendar: reagendar, devolver: devolver,
    podeAnexar: podeAnexar, anexar: anexar, removerDocumento: removerDocumento, docs: docs, temContratoAssinado: temContratoAssinado,
    pendente: pendente, ativo: ativo, noKanban: noKanban, naLixeira: naLixeira, exclusaoEm: exclusaoEm, diasParaExcluir: diasParaExcluir, dataLixeira: dataLixeira,
    situacao: situacao, horasParaFollowup: horasParaFollowup, tempoRelativo: tempoRelativo, horasDesde: horasDesde, maisHoras: maisHoras, agora: agora, hoje: hoje,
    validarFechamento: validarFechamento, fechamentoCompleto: fechamentoCompleto, pendenciasFechamento: pendenciasFechamento, somaParcelas: somaParcelas,
    possiveisClientes: possiveisClientes, mascaraDoc: mascaraDoc, mascaraFone: mascaraFone, mascaraEmail: mascaraEmail,
    checarMudanca: checarMudanca, previaConversao: previaConversao, converter: converter, pastaConversao: pastaConversao,
    resultados: resultados, equipe: equipe, iniciais: iniciais, usuario: usuario,
    zerar: function () { NJ.store.set(CHAVE, semente()); }
  };
})();
