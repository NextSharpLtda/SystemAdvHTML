/* =========================================================================
   NextJuri — módulo Clientes (lógica compartilhada pela lista e pela página)
   Regras: regras-de-negocio/clientes.md (códigos CLI-xx).
   No Blazor isto vira um ClienteService + validações no DTO/FluentValidation.
   Depende de: mock-data.js, shell.js (window.NJ) e arquivos.js (NJArquivos).
   ========================================================================= */
(function () {
  'use strict';

  var CHAVE = 'clientes';

  /* ---------- Persistência (localStorage, com cópia dos dados de exemplo) ---------- */
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function carregar() {
    var salvos = NJ.store.get(CHAVE, null);
    return Array.isArray(salvos) ? salvos : copia(NJ_MOCK.clientes);
  }
  function gravar(lista) { return NJ.store.set(CHAVE, lista); }
  function obter(id) {
    var n = Number(id);
    return carregar().filter(function (c) { return c.id === n; })[0] || null;
  }
  /* Salva (cria ou atualiza). Retorna o cliente salvo ou null se o navegador recusar. */
  function salvar(cliente) {
    var lista = carregar();
    var agora = agoraISO();
    if (!cliente.id) {
      cliente.id = lista.reduce(function (m, c) { return Math.max(m, c.id); }, 0) + 1;
      cliente.criadoEm = agora;
      lista.push(cliente);
    } else {
      var i = lista.findIndex(function (c) { return c.id === cliente.id; });
      if (i < 0) lista.push(cliente); else lista[i] = cliente;
    }
    cliente.atualizadoEm = agora;
    return gravar(lista) ? cliente : null;
  }
  function vazio() {
    return {
      id: null, tipo: 'PF', nome: '', documento: '', fantasia: '', simples: false, status: 'ativo',
      celular: '', telefone: '', email: '',
      cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', pais: 'Brasil',
      observacoes: '', foto: null, arquivos: [],
      rg: '', ctps: '', pis: '', tituloEleitor: '', cnh: '', passaporte: '', reservista: '',
      dataNascimento: '', receita: null
    };
  }
  /* Data/hora atual em ISO no horário de Brasília (sem fuso no texto) */
  function agoraISO() {
    var d = new Date(Date.now() - 3 * 3600 * 1000);
    return d.toISOString().slice(0, 19);
  }

  /* ---------- Texto ---------- */
  function normalizar(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }
  /* CLI-04: nome em "Título Próprio" na exibição. Partículas ficam minúsculas
     (exceto na 1ª palavra) e siglas de empresa ficam em maiúsculas. */
  var PARTICULAS = ['da', 'de', 'do', 'das', 'dos', 'e', 'em', 'para'];
  var SIGLAS = ['me', 'mei', 'epp', 'ltda', 'ltda.', 's/a', 's.a.', 'sa', 'eireli', 'ss', 'cia', 'cia.'];
  function nomeProprio(s) {
    return String(s || '').trim().split(/\s+/).map(function (p, i) {
      var low = p.toLocaleLowerCase('pt-BR');
      if (SIGLAS.indexOf(low) >= 0) return low === 'ltda' || low === 'ltda.' ? 'Ltda' + (low.slice(-1) === '.' ? '.' : '') : low === 'cia' || low === 'cia.' ? 'Cia' + (low.slice(-1) === '.' ? '.' : '') : p.toLocaleUpperCase('pt-BR');
      if (i > 0 && PARTICULAS.indexOf(low) >= 0) return low;
      return low.split('-').map(function (q) { return q.charAt(0).toLocaleUpperCase('pt-BR') + q.slice(1); }).join('-');
    }).join(' ');
  }

  /* ---------- Máscaras (CLI-14): aplicam enquanto digita; grava só dígitos ---------- */
  var PADROES = {
    cpf: '000.000.000-00',
    cnpj: '00.000.000/0000-00',
    celular: '(00) 0 0000-0000',
    telefone: '(00) 0000-0000',
    cep: '00000-000',
    pis: '000.00000.00-0',
    titulo: '0000 0000 0000',
    cnh: '00000000000'
  };
  function mascarar(valor, padrao) {
    var d = NJ.fmt.digitos(valor), out = '', j = 0;
    for (var i = 0; i < padrao.length && j < d.length; i++) {
      out += padrao[i] === '0' ? d[j++] : padrao[i];
    }
    return out;
  }
  function maxDigitos(padrao) { return (padrao.match(/0/g) || []).length; }

  /* ---------- Exibição ---------- */
  function documentoFmt(c) {
    if (!c.documento) return '';
    return c.tipo === 'PJ' ? NJ.fmt.cnpj(c.documento) : NJ.fmt.cpf(c.documento);
  }
  function telefonePrincipal(c) {
    if (c.celular) return NJ.fmt.telefone(c.celular);
    if (c.telefone) return NJ.fmt.telefone(c.telefone);
    return '';
  }
  function tipoRotulo(t) { return t === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'; }

  /* ---------- Busca (CLI-02): nome, documento, telefone ou e-mail, sem máscara e sem acento ---------- */
  function combina(c, termo) {
    var q = normalizar(termo);
    if (!q) return true;
    var qd = NJ.fmt.digitos(termo);
    if (normalizar(c.nome).indexOf(q) >= 0) return true;
    if (normalizar(c.fantasia).indexOf(q) >= 0) return true;
    if (normalizar(c.email).indexOf(q) >= 0) return true;
    /* Só compara dígitos quando o termo é "numérico" (ex.: 123.456 ou (11) 9...) */
    if (qd.length >= 3 && /^[\d\s.\-\/()]+$/.test(termo.trim())) {
      return [c.documento, c.celular, c.telefone].some(function (v) { return v && v.indexOf(qd) >= 0; });
    }
    return false;
  }
  function ordenar(lista) {
    return lista.slice().sort(function (a, b) { return normalizar(a.nome).localeCompare(normalizar(b.nome), 'pt-BR'); });
  }

  /* ---------- Possível duplicado (CLI-19): só avisa, nunca bloqueia ---------- */
  var IGNORAR_NOME = PARTICULAS.concat(SIGLAS);
  function tokensNome(s) {
    return normalizar(s).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (t) { return t.length >= 2 && IGNORAR_NOME.indexOf(t) < 0; });
  }
  function semelhantes(rascunho, lista) {
    var achados = [];
    var tn = tokensNome(rascunho.nome);
    var fones = [rascunho.celular, rascunho.telefone].map(NJ.fmt.digitos).filter(function (d) { return d.length >= 10; });
    var email = normalizar(rascunho.email);
    var doc = NJ.fmt.digitos(rascunho.documento);
    lista.forEach(function (c) {
      if (rascunho.id && c.id === rascunho.id) return;
      var motivos = [];
      if (tn.length >= 2) {
        var tc = tokensNome(c.nome);
        var comuns = tn.filter(function (t) { return tc.indexOf(t) >= 0; }).length;
        if (comuns >= 2) motivos.push('nome parecido');
      }
      if (doc.length >= 11 && c.documento === doc) motivos.push(c.tipo === 'PJ' ? 'mesmo CNPJ' : 'mesmo CPF');
      if (fones.length && [c.celular, c.telefone].some(function (f) { return f && fones.indexOf(f) >= 0; })) motivos.push('mesmo telefone');
      if (email && email.indexOf('@') > 0 && normalizar(c.email) === email) motivos.push('mesmo e-mail');
      if (motivos.length) achados.push({ cliente: c, motivos: motivos });
    });
    achados.sort(function (a, b) { return b.motivos.length - a.motivos.length; });
    return achados.slice(0, 3);
  }
  /* Dados parcialmente ocultos no aviso de duplicado */
  function ocultarDoc(c) {
    if (!c.documento) return '';
    if (c.tipo === 'PJ') return NJ.fmt.cnpj(c.documento).replace(/^(\d{2})\.(\d{3})\.(\d{3})/, '**.***.$3');
    return '***.' + c.documento.substr(3, 3) + '.' + c.documento.substr(6, 3) + '-**';
  }
  function ocultarFone(c) {
    var f = c.celular || c.telefone;
    if (!f) return '';
    var fmt = NJ.fmt.telefone(f);
    return fmt.replace(/\d(?=[\d ]*-\d{4}$)/g, '*');
  }
  function ocultarEmail(c) {
    if (!c.email) return '';
    var p = c.email.split('@');
    return p[0].charAt(0) + '***@' + p[1];
  }

  /* ---------- CEP fictício (CLI-15) ---------- */
  function consultarCep(cep) {
    var d = NJ.fmt.digitos(cep);
    return new Promise(function (resolve) {
      setTimeout(function () { resolve((NJ_MOCK.ceps || {})[d] || null); }, 900);
    });
  }
  /* ---------- Consulta na Receita (CLI-25 a CLI-27) ----------
     CNPJ: dados públicos (no sistema real, API gratuita de CNPJ ou Consulta CNPJ do Serpro).
     CPF: só com a data de nascimento, pela Consulta CPF do Serpro (paga por consulta; liga/desliga por escritório).
     No protótipo, as respostas são fictícias (NJ_MOCK.receita) e demoram ~0,9 s, como o CEP.
     Resposta: { ok:true, dados } | { ok:false, motivo:'desligada'|'nao_encontrado'|'nao_confere'|'indisponivel' } */
  var SITUACOES_RUINS = { cpf: ['Suspensa', 'Cancelada', 'Nula', 'Titular falecido', 'Pendente de regularização'], cnpj: ['Suspensa', 'Inapta', 'Baixada', 'Nula'] };
  function situacaoComProblema(tipo, situacao) { return (SITUACOES_RUINS[tipo] || []).indexOf(situacao) >= 0; }
  function consultaCpfLigada() { var cfg = NJ.store.get('config.consultaCpf', null); return cfg === null ? !!(NJ_MOCK.config && NJ_MOCK.config.consultaCpf) : !!cfg; }
  function responder(valor) { return new Promise(function (resolve) { setTimeout(function () { resolve(valor); }, 900); }); }
  function consultarCnpj(cnpj) {
    var d = NJ.fmt.digitos(cnpj), r = ((NJ_MOCK.receita || {}).cnpj || {})[d];
    return responder(r ? { ok: true, dados: copia(r) } : { ok: false, motivo: 'nao_encontrado' });
  }
  function consultarCpf(cpf, nascimento) {
    if (!consultaCpfLigada()) return Promise.resolve({ ok: false, motivo: 'desligada' });
    var d = NJ.fmt.digitos(cpf), r = ((NJ_MOCK.receita || {}).cpf || {})[d];
    if (!r) return responder({ ok: false, motivo: 'nao_encontrado' });
    if (r.nascimento !== nascimento) return responder({ ok: false, motivo: 'nao_confere' });   /* CPF + data de nascimento precisam bater */
    var dados = copia(r); delete dados.nascimento;
    return responder({ ok: true, dados: dados });
  }

  var UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

  /* ---------- Validação (CLI-13) — mensagens em português, dizendo o que fazer ---------- */
  function validar(c) {
    var e = {};
    if (!String(c.nome).trim()) e.nome = c.tipo === 'PJ' ? 'Informe a razão social.' : 'Informe o nome completo.';
    else if (String(c.nome).trim().length < 3) e.nome = 'O nome deve ter pelo menos 3 letras.';
    var doc = NJ.fmt.digitos(c.documento);
    if (doc) {
      if (c.tipo === 'PJ' && doc.length !== 14) e.documento = 'O CNPJ deve conter exatamente 14 dígitos.';
      if (c.tipo !== 'PJ' && doc.length !== 11) e.documento = 'O CPF deve conter exatamente 11 dígitos.';
    }
    var cel = NJ.fmt.digitos(c.celular);
    if (cel && cel.length !== 11) e.celular = 'O celular deve ter 11 dígitos, com DDD.';
    var tel = NJ.fmt.digitos(c.telefone);
    if (tel && tel.length !== 10) e.telefone = 'O telefone deve ter 10 dígitos, com DDD.';
    if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(c.email).trim())) e.email = 'Informe um e-mail válido, como nome@dominio.com.br.';
    var cep = NJ.fmt.digitos(c.cep);
    if (cep && cep.length !== 8) e.cep = 'O CEP deve conter 8 dígitos.';
    /* CLI-26: data de nascimento (opcional, só Pessoa Física) */
    if (c.tipo !== 'PJ' && c.dataNascimento) {
      var hojeBr = agoraISO().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c.dataNascimento) || c.dataNascimento < '1900-01-01') e.dataNascimento = 'Informe uma data de nascimento válida.';
      else if (c.dataNascimento > hojeBr) e.dataNascimento = 'A data de nascimento não pode ser futura.';
    }
    /* CLI-22: documentos de identificação (todos opcionais) */
    if (c.tipo !== 'PJ') {
      var pis = NJ.fmt.digitos(c.pis);
      if (pis && pis.length !== 11) e.pis = 'O PIS deve conter exatamente 11 dígitos.';
      var tit = NJ.fmt.digitos(c.tituloEleitor);
      if (tit && tit.length !== 12) e.tituloEleitor = 'O título de eleitor deve conter exatamente 12 dígitos.';
      var cnh = NJ.fmt.digitos(c.cnh);
      if (cnh && cnh.length !== 11) e.cnh = 'A CNH deve conter exatamente 11 dígitos.';
      if (c.passaporte && !/^[A-Z]{2}[0-9]{6}$/.test(String(c.passaporte).trim())) e.passaporte = 'O passaporte deve ter 2 letras e 6 números, como FX123456.';
    }
    return e;
  }

  window.NJClientes = {
    carregar: carregar, gravar: gravar, obter: obter, salvar: salvar, vazio: vazio, copia: copia, agoraISO: agoraISO,
    normalizar: normalizar, nomeProprio: nomeProprio,
    PADROES: PADROES, mascarar: mascarar, maxDigitos: maxDigitos,
    documentoFmt: documentoFmt, telefonePrincipal: telefonePrincipal, tipoRotulo: tipoRotulo,
    combina: combina, ordenar: ordenar,
    semelhantes: semelhantes, ocultarDoc: ocultarDoc, ocultarFone: ocultarFone, ocultarEmail: ocultarEmail,
    consultarCep: consultarCep, UFS: UFS, validar: validar,
    consultarCnpj: consultarCnpj, consultarCpf: consultarCpf, consultaCpfLigada: consultaCpfLigada, situacaoComProblema: situacaoComProblema,
    /* utilidades de arquivo ficam em arquivos.js (NJArquivos) */
  };
})();
