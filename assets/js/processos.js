/* =========================================================================
   NextJuri — módulo Processos (lógica compartilhada pela lista e pela página)
   Regras: regras-de-negocio/processos.md (PRO-xx).
   O processo SEMPRE pertence a um caso (PRO-01). O cliente e o contrato vêm
   do caso: o processo não guarda cópia deles (PRO-03 / PRO-04).
   Depende de: mock-data.js, shell.js, clientes.js, contratos.js, campos.js.
   ========================================================================= */
(function () {
  'use strict';

  var CHAVE = 'processos';
  var K = window.NJContratos, C = window.NJClientes;
  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  var INSTANCIAS = ['1º grau', '2º grau', 'Tribunais superiores'];
  /* PRO-09 (09/12/2026): Suspenso e Em recurso continuam "em andamento" (editáveis); só Arquivado sai do andamento */
  var SITUACOES = { ativo: { rotulo: 'Ativo', tom: '' }, suspenso: { rotulo: 'Suspenso', tom: 'warning' }, em_recurso: { rotulo: 'Em recurso', tom: 'info' }, arquivado: { rotulo: 'Arquivado', tom: '' } };
  function emAndamento(p) { return !!p && p.situacao !== 'arquivado'; }
  /* Qualificação do cliente no processo (PRO-03) */
  var QUALIFICACOES_CLIENTE = ['Autor', 'Réu', 'Requerente', 'Requerido', 'Reclamante', 'Reclamado', 'Exequente', 'Executado', 'Interessado'];

  function chip(s) { var x = SITUACOES[s] || { rotulo: s, tom: '' }; return '<span class="nj-chip' + (x.tom ? ' nj-chip--' + x.tom : '') + '">' + x.rotulo + '</span>'; }

  /* ---------- Persistência ---------- */
  function normalizar(p) {
    if (!Array.isArray(p.envolvidos)) p.envolvidos = [];
    if (!Array.isArray(p.etiquetas)) p.etiquetas = [];
    if (!Array.isArray(p.historico)) p.historico = [];
    if (!Array.isArray(p.responsaveis)) p.responsaveis = p.responsavel ? [p.responsavel] : [];
    delete p.responsavel;
    /* PRO-08 (14/12/2026): só processos judiciais. Registro antigo extrajudicial: órgão e protocolo vão para as observações */
    if (p.tipo === 'extrajudicial') {
      var antigo = [p.orgao ? 'Órgão: ' + p.orgao : '', p.numeroProcesso ? 'Protocolo: ' + p.numeroProcesso : ''].filter(Boolean).join(' · ');
      if (antigo) p.observacoes = (p.observacoes ? p.observacoes + '\n' : '') + antigo;
      p.numeroProcesso = ''; if (!p.instancia) p.instancia = '1º grau';
    }
    delete p.tipo; delete p.orgao;
    return p;
  }
  function carregar() {
    var salvos = NJ.store.get(CHAVE, null);
    var lista = (Array.isArray(salvos) ? salvos : copia((window.NJ_MOCK && NJ_MOCK.processos) || [])).map(normalizar);
    return NJ.marcarBase ? lista.map(NJ.marcarBase) : lista;   /* GER-09: como estava ao ser lido */
  }
  function gravar(lista) { return NJ.store.set(CHAVE, NJ.semBase ? lista.map(NJ.semBase) : lista); }   /* "_base" (GER-09) nunca é gravado */
  function obter(id) { var n = Number(id); return carregar().filter(function (p) { return p.id === n; })[0] || null; }
  function doCaso(casoId) { var n = Number(casoId); return carregar().filter(function (p) { return p.casoId === n; }); }
  function salvar(p) {
    var lista = carregar();
    if (!p.id) {
      p.id = lista.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1;
      p.criadoEm = K.agoraISO();
      if (window.NJ && NJ.versionar) NJ.versionar(CHAVE, p);
      lista.push(p);
    } else {
      var i = lista.findIndex(function (x) { return x.id === p.id; });
      /* GER-09: junta com o que foi salvo em outra aba; se o mesmo campo mudou nos dois lados, abre a revisão e não grava */
      if (i >= 0 && NJ.mesclarGravacao && !NJ.mesclarGravacao(CHAVE, p, lista[i], { colecoes: ['historico', 'evolucoes', 'arquivos'], ignorar: {}, salvar: salvar })) return null;
      if (i < 0 && NJ.versionar) NJ.versionar(CHAVE, p);
      if (i < 0) lista.push(p); else lista[i] = p;
    }
    delete p._mesclado;
    return gravar(lista) ? NJ.marcarBase(p) : null;
  }
  function vazio(casoId) {
    var caso = casoId ? K.obter(casoId) : null;
    return normalizar({
      id: null, casoId: caso ? caso.id : null, titulo: '', clienteQualificacao: '',
      envolvidos: [], etiquetas: [],
      instancia: '1º grau', numeroProcesso: '', juizoNumero: '', vara: '', foro: '', acao: '', link: '',
      objeto: '', valorCausa: null, valorCondenacao: null, distribuidoEm: '', observacoes: '',
      responsaveis: caso ? caso.responsaveis.slice() : (K.responsaveis().indexOf(K.usuario()) >= 0 ? [K.usuario()] : []),
      situacao: 'ativo', historico: []
    });
  }
  function registrar(p, texto) { p.historico = p.historico || []; p.historico.push({ em: K.agoraISO(), por: K.usuario(), texto: texto }); }

  /* ---------- Ligações com o caso ---------- */
  function caso(p) { return p && p.casoId ? K.obter(p.casoId) : null; }
  function cliente(p) { var k = caso(p); return k ? K.cliente(k) : null; }
  function nomeCliente(p) { var k = caso(p); return k ? K.nomeCliente(k) : '—'; }
  /* PRO-04: o contrato mostrado é o do caso (não há cópia no processo) */
  function contratoDoCaso(k) {
    if (!k) return { tem: false, texto: 'Sem caso', arquivo: null };
    var a = k.assinado;
    if (!a) return { tem: false, texto: 'Este caso ainda não tem contrato', arquivo: null };
    var arq = a.semDocumento ? null : (k.arquivos || []).filter(function (x) { return x.id === a.arquivoId; })[0] || null;
    return { tem: true, semDocumento: !!a.semDocumento, texto: K.descreverContrato(k), arquivo: arq, em: a.em, por: a.por };
  }

  /* ---------- Número CNJ (PRO-06): NNNNNNN-DD.AAAA.J.TR.OOOO = 20 dígitos ---------- */
  function soDigitos(t) { return String(t || '').replace(/\D/g, ''); }
  function mascaraCnj(t) {
    var d = soDigitos(t).slice(0, 20), out = '';
    var cortes = [[0, 7, ''], [7, 9, '-'], [9, 13, '.'], [13, 14, '.'], [14, 16, '.'], [16, 20, '.']];
    cortes.forEach(function (c) { if (d.length > c[0]) out += c[2] + d.slice(c[0], c[1]); });
    return out;
  }
  /* PRO-06 (08/12/2026): outros processos com o mesmo número — só para AVISAR, nunca bloqueia */
  function mesmoNumero(numero, exceto) {
    var alvo = soDigitos(numero); if (!alvo) return [];
    return carregar().filter(function (p) { return p.id !== exceto && soDigitos(p.numeroProcesso) === alvo; });
  }
  function rotuloNumero(p) { return p.numeroProcesso ? mascaraCnj(p.numeroProcesso) : ''; }
  function juizoTexto(p) {
    return [p.juizoNumero && p.vara ? p.juizoNumero + ' ' + p.vara : (p.vara || p.juizoNumero), p.foro].filter(Boolean).join(' · ');
  }

  /* PRO-02: obrigatórios só caso, título e responsável */
  function validar(p) {
    var e = {};
    if (!p.casoId) e.casoId = 'Escolha o caso deste processo (ou crie um caso junto).';
    if (!String(p.titulo || '').trim()) e.titulo = 'Dê um título ao processo. Ex.: Ação de aposentadoria especial.';
    if (!p.responsaveis || !p.responsaveis.length) e.responsaveis = 'Escolha pelo menos um responsável.';
    var n = soDigitos(p.numeroProcesso);
    if (n && n.length !== 20) e.numeroProcesso = 'O número no padrão CNJ tem 20 dígitos. Deixe em branco se ainda não foi distribuído.';
    if (p.link && !/^https?:\/\/\S+\.\S+/i.test(String(p.link).trim())) e.link = 'Cole o endereço completo, começando com https://';
    if (p.valorCausa != null && p.valorCausa < 0) e.valorCausa = 'Valor inválido.';
    if (p.valorCondenacao != null && p.valorCondenacao < 0) e.valorCondenacao = 'Valor inválido.';
    var env = NJCampos.validarEnvolvidos(p.envolvidos); if (env) e.envolvidos = env;
    return e;
  }

  window.NJProcessos = {
    INSTANCIAS: INSTANCIAS, SITUACOES: SITUACOES, emAndamento: emAndamento, QUALIFICACOES_CLIENTE: QUALIFICACOES_CLIENTE, chip: chip,
    carregar: carregar, obter: obter, doCaso: doCaso, salvar: salvar, vazio: vazio, registrar: registrar, copia: copia,
    caso: caso, cliente: cliente, nomeCliente: nomeCliente, contratoDoCaso: contratoDoCaso,
    soDigitos: soDigitos, mascaraCnj: mascaraCnj, mesmoNumero: mesmoNumero, rotuloNumero: rotuloNumero, juizoTexto: juizoTexto, validar: validar
  };
})();
