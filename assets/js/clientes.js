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
    var lista = Array.isArray(salvos) ? salvos : copia(NJ_MOCK.clientes);
    return NJ.marcarBase ? lista.map(NJ.marcarBase) : lista;   /* GER-09: como estava ao ser lido */
  }
  function gravar(lista) { return NJ.store.set(CHAVE, NJ.semBase ? lista.map(NJ.semBase) : lista); }   /* "_base" (GER-09) nunca é gravado */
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
      if (window.NJ && NJ.versionar) NJ.versionar(CHAVE, cliente);
      lista.push(cliente);
    } else {
      var i = lista.findIndex(function (c) { return c.id === cliente.id; });
      /* GER-09: junta com o que foi salvo em outra aba; se o mesmo campo mudou nos dois lados, abre a revisão e não grava */
      if (i >= 0 && NJ.mesclarGravacao && !NJ.mesclarGravacao(CHAVE, cliente, lista[i], { colecoes: ['arquivos', 'historico'], ignorar: {}, salvar: salvar })) return null;
      if (i < 0 && NJ.versionar) NJ.versionar(CHAVE, cliente);
      if (i < 0) lista.push(cliente); else lista[i] = cliente;
    }
    cliente.atualizadoEm = agora; delete cliente._mesclado;
    return gravar(lista) ? NJ.marcarBase(cliente) : null;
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
  /* Padrão dos seletores (09/12/2026): nome sempre acompanhado do CPF/CNPJ, para diferenciar homônimos */
  function docRotulo(c) {
    if (!c) return '';
    var d = documentoFmt(c);
    return (c.tipo === 'PJ' ? 'CNPJ ' : 'CPF ') + (d || 'não informado');
  }
  function nomeComDoc(c) { return c ? nomeProprio(c.nome) + ' · ' + docRotulo(c) : ''; }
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
  /* ---------- Consulta do CNPJ (CLI-25) ----------
     08/12/2026: só CNPJ (a consulta de CPF foi retirada). Busca de verdade, em duas fontes gratuitas de dados públicos:
     1º BrasilAPI; se falhar ou não achar, 2º ReceitaWS. Os CNPJs fictícios de exemplo (NJ_MOCK.receita) respondem direto.
     Resposta: { ok:true, dados, fonte } | { ok:false, motivo:'nao_encontrado'|'indisponivel' } */
  var SITUACOES_RUINS = { cnpj: ['Suspensa', 'Inapta', 'Baixada', 'Nula'] };
  function situacaoComProblema(tipo, situacao) { return (SITUACOES_RUINS[tipo] || []).indexOf(situacao) >= 0; }
  function responder(valor) { return new Promise(function (resolve) { setTimeout(function () { resolve(valor); }, 900); }); }
  function primeiraMaiuscula(t) { t = String(t || '').trim().toLowerCase(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; }
  function bonito(t) {                                  /* "AV PAULISTA" → "Av Paulista"; numerais romanos ficam em maiúsculas (Torre II, Rua XV) */
    return t ? nomeProprio(String(t).toLowerCase()).replace(/\b(?=[ivxl]+\b)(x{0,3}(ix|iv|v?i{0,3})|x?l)\b/gi, function (m) { return m ? m.toUpperCase() : m; }) : '';
  }
  function comTempo(promessa, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('tempo')); }, ms);
      promessa.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  /* 1ª fonte: BrasilAPI (JSON com CORS) */
  function viaBrasilApi(d) {
    return comTempo(fetch('https://brasilapi.com.br/api/cnpj/v1/' + d), 8000).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || !j.razao_social) return null;
      var tipo = String(j.descricao_tipo_de_logradouro || '').trim(), logr = String(j.logradouro || '').trim();
      if (tipo && logr.toUpperCase().indexOf(tipo.toUpperCase() + ' ') !== 0) logr = tipo + ' ' + logr;
      return { situacao: primeiraMaiuscula(j.descricao_situacao_cadastral), razaoSocial: j.razao_social, fantasia: bonito(j.nome_fantasia), simples: j.opcao_pelo_simples === true,
        cep: NJ.fmt.digitos(j.cep), logradouro: bonito(logr), numero: String(j.numero || '').trim(), complemento: bonito(j.complemento), bairro: bonito(j.bairro),
        cidade: bonito(j.municipio), uf: String(j.uf || '').toUpperCase(), email: String(j.email || '').toLowerCase().trim(), telefone: NJ.fmt.digitos(j.ddd_telefone_1 || '') };
    });
  }
  /* 2ª fonte: ReceitaWS (JSONP, não depende de CORS) */
  var jsonpSeq = 0;
  function viaReceitaWs(d) {
    return comTempo(new Promise(function (resolve, reject) {
      var nome = '__njReceitaWs' + (++jsonpSeq), sc = document.createElement('script');
      window[nome] = function (j) { limpar(); resolve(j); };
      function limpar() { try { delete window[nome]; } catch (e) { window[nome] = undefined; } if (sc.parentNode) sc.parentNode.removeChild(sc); }
      sc.onerror = function () { limpar(); reject(new Error('rede')); };
      sc.src = 'https://receitaws.com.br/v1/cnpj/' + d + '?callback=' + nome;
      document.head.appendChild(sc);
    }), 10000).then(function (j) {
      if (!j || j.status === 'ERROR' || !j.nome) return null;
      return { situacao: primeiraMaiuscula(j.situacao), razaoSocial: j.nome, fantasia: bonito(j.fantasia), simples: !!(j.simples && j.simples.optante),
        cep: NJ.fmt.digitos(j.cep), logradouro: bonito(j.logradouro), numero: String(j.numero || '').trim(), complemento: bonito(j.complemento), bairro: bonito(j.bairro),
        cidade: bonito(j.municipio), uf: String(j.uf || '').toUpperCase(), email: String(j.email || '').toLowerCase().trim(),
        telefone: NJ.fmt.digitos(String(j.telefone || '').split('/')[0]) };
    });
  }
  function consultarCnpj(cnpj) {
    var d = NJ.fmt.digitos(cnpj), r = ((NJ_MOCK.receita || {}).cnpj || {})[d];
    if (r) return responder({ ok: true, dados: copia(r), fonte: 'exemplo' });
    var falhou = false;
    return viaBrasilApi(d).catch(function () { falhou = true; return null; }).then(function (dados) {
      if (dados) return { ok: true, dados: dados, fonte: 'BrasilAPI' };
      return viaReceitaWs(d).catch(function () { return 'erro'; }).then(function (dados2) {
        if (dados2 && dados2 !== 'erro') return { ok: true, dados: dados2, fonte: 'ReceitaWS' };
        return { ok: false, motivo: falhou && dados2 === 'erro' ? 'indisponivel' : 'nao_encontrado' };
      });
    });
  }

  /* CLI-13 (08/12/2026): dígitos verificadores do CPF/CNPJ — só AVISA, nunca bloqueia */
  function documentoValido(tipo, doc) {
    var d = NJ.fmt.digitos(doc), n = d.split('').map(Number);
    if (tipo === 'PJ') {
      if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
      var w = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      var dv = function (k, pesos) { var r = pesos.reduce(function (a, p, i) { return a + p * n[i]; }, 0) % 11; return r < 2 ? 0 : 11 - r; };
      return dv(12, w) === n[12] && dv(13, [6].concat(w)) === n[13];
    }
    if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    var dvc = function (k) { var soma = 0; for (var i = 0; i < k; i++) soma += n[i] * (k + 1 - i); return (soma * 10) % 11 % 10; };
    return dvc(9) === n[9] && dvc(10) === n[10];
  }
  /* Texto do aviso, ou '' se não há o que avisar (documento vazio/incompleto fica com a validação de quantidade) */
  function avisoDocumento(tipo, doc) {
    var d = NJ.fmt.digitos(doc), cheio = tipo === 'PJ' ? 14 : 11;
    if (d.length !== cheio || documentoValido(tipo, d)) return '';
    return (tipo === 'PJ' ? 'CNPJ' : 'CPF') + ' inválido: os dígitos verificadores não conferem. Confira os números (o cadastro pode ser salvo assim mesmo).';
  }

  var UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

  /* ---------- Validação (CLI-13) — mensagens em português, dizendo o que fazer ---------- */
  function validar(c) {
    var e = {};
    if (!String(c.nome).trim()) e.nome = c.tipo === 'PJ' ? 'Informe a razão social.' : 'Informe o nome completo.';
    else if (String(c.nome).trim().length < 3) e.nome = 'O nome deve ter pelo menos 3 letras.';
    var doc = NJ.fmt.digitos(c.documento);
    if (doc) {                                      /* CPF/CNPJ opcional (09/12/2026); se preenchido, confere a quantidade */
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

  /* Cliente já cadastrado com o mesmo CPF/CNPJ (só dígitos) */
  function porDocumento(doc, lista) {
    var d = NJ.fmt.digitos(doc);
    return (lista || carregar()).filter(function (c) { return d && NJ.fmt.digitos(c.documento) === d; })[0] || null;
  }

  /* 11/12/2026 (CLI-07): o que continua correndo se o cliente for inativado — casos em andamento e parcelas em aberto */
  function pendenciasAoInativar(id) {
    var n = Number(id), out = { casos: [], parcelas: 0, valor: 0 };
    if (window.NJContratos) out.casos = NJContratos.doCliente(n).filter(function (k) { return !NJContratos.encerrado(k); });
    if (window.FinanceiroAPI) {
      var Q = FinanceiroAPI.consulta, cent = 0;
      Q.titulosDoFluxo('receber').forEach(function (t) {
        var c = Q.conta(t.contaId);
        if (c && (c.clienteId === n || c.pessoaClienteId === n) && !t.cancelado && Q.saldo(t) > 0) { out.parcelas++; cent += Math.round(Q.saldo(t) * 100); }
      });
      out.valor = cent / 100;
    }
    return out;
  }
  function textoPendencias(nome, p) {
    var partes = [];
    if (p.casos.length) partes.push(p.casos.length + (p.casos.length === 1 ? ' caso em andamento (' : ' casos em andamento (') + p.casos.map(function (k) { return k.numero; }).join(', ') + ')');
    if (p.parcelas) partes.push(p.parcelas + (p.parcelas === 1 ? ' parcela em aberto' : ' parcelas em aberto') + ' (' + NJ.fmt.dinheiro(p.valor) + ')');
    return nome + ' tem ' + partes.join(' e ') + '. Inativar não encerra os casos nem cancela as cobranças: eles continuam correndo normalmente. ' +
      'Se for o caso, conclua ou cancele os casos antes.';
  }
  /* Pergunta antes de inativar. Promise<boolean> */
  function confirmarInativar(c) {
    var nome = nomeProprio(c.nome), p = pendenciasAoInativar(c.id);
    if (!p.casos.length && !p.parcelas) return NJ.confirmar({ titulo: 'Inativar cliente?', botao: 'Inativar', perigo: true,
      texto: nome + ' ficará como inativo. O cadastro e os arquivos continuam guardados e você pode reativar quando quiser.' });
    return NJ.confirmar({ titulo: 'Este cliente ainda tem pendências', botao: 'Inativar mesmo assim', perigo: true, cancelar: 'Voltar', texto: textoPendencias(nome, p) });
  }

  window.NJClientes = {
    carregar: carregar, gravar: gravar, obter: obter, salvar: salvar, vazio: vazio, copia: copia, agoraISO: agoraISO,
    normalizar: normalizar, nomeProprio: nomeProprio,
    PADROES: PADROES, mascarar: mascarar, maxDigitos: maxDigitos,
    documentoFmt: documentoFmt, docRotulo: docRotulo, nomeComDoc: nomeComDoc, telefonePrincipal: telefonePrincipal, tipoRotulo: tipoRotulo,
    combina: combina, ordenar: ordenar,
    semelhantes: semelhantes, ocultarDoc: ocultarDoc, ocultarFone: ocultarFone, ocultarEmail: ocultarEmail,
    consultarCep: consultarCep, UFS: UFS, validar: validar,
    consultarCnpj: consultarCnpj, situacaoComProblema: situacaoComProblema, pendenciasAoInativar: pendenciasAoInativar, confirmarInativar: confirmarInativar, documentoValido: documentoValido, avisoDocumento: avisoDocumento, porDocumento: porDocumento,
    /* utilidades de arquivo ficam em arquivos.js (NJArquivos) */
  };
})();
