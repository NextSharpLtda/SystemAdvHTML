/* COMO USAR: abra o protótipo com os dados zerados (Zerar todos os dados), abra um caso novo e rode este arquivo no console da aba
   do caso (ou num teste automatizado). Ele cadastra tudo pelas funções do sistema; depois exporte as chaves nextjuri.* do localStorage. */
/* Gera dados de exemplo usando as funções do próprio protótipo. Roda dentro de paginas/contrato.html (já zerado). */
(function () {
  var C = NJClientes, K = NJContratos, P = NJProcessos, F = FinanceiroAPI, A = NJArquivos;
  var HOJE = F.hoje();
  var log = [];
  function ok(r, onde) { if (!r || r.ok === false) throw new Error(onde + ': ' + (r && r.erro)); return r; }
  function dias(n) { return F.consulta.somarDias(HOJE, n); }
  function meses(n, dia) { var d = F.consulta.somarMeses(HOJE.slice(0, 7) + '-01', n); return d.slice(0, 8) + String(dia || 10).padStart(2, '0'); }
  function iso(d, h) { return d + 'T' + (h || '10:00') + ':00'; }

  /* ---------- CPF/CNPJ válidos ---------- */
  var semente = 7;
  function rnd() { semente = (semente * 9301 + 49297) % 233280; return semente / 233280; }
  function digitos(n) { var s = ''; for (var i = 0; i < n; i++) s += Math.floor(rnd() * 10); return s; }
  function cpf() {
    var b = digitos(9), n = b.split('').map(Number);
    var d1 = (n.reduce(function (a, x, i) { return a + x * (10 - i); }, 0) * 10) % 11 % 10; n.push(d1);
    var d2 = (n.reduce(function (a, x, i) { return a + x * (11 - i); }, 0) * 10) % 11 % 10;
    return b + d1 + d2;
  }
  function cnpj() {
    var b = digitos(8) + '0001', n = b.split('').map(Number), w = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    var r = n.reduce(function (a, x, i) { return a + x * w[i]; }, 0) % 11, d1 = r < 2 ? 0 : 11 - r; n.push(d1);
    r = n.reduce(function (a, x, i) { return a + x * [6].concat(w)[i]; }, 0) % 11; var d2 = r < 2 ? 0 : 11 - r;
    return b + d1 + d2;
  }

  /* ---------- 1) CLIENTES ---------- */
  var END = [
    ['01310100', 'Avenida Paulista', 'Bela Vista', 'São Paulo', 'SP'], ['30130010', 'Praça Sete de Setembro', 'Centro', 'Belo Horizonte', 'MG'],
    ['80020310', 'Rua XV de Novembro', 'Centro', 'Curitiba', 'PR'], ['13010111', 'Rua Barão de Jaguara', 'Centro', 'Campinas', 'SP'],
    ['20040002', 'Avenida Rio Branco', 'Centro', 'Rio de Janeiro', 'RJ'], ['90010150', 'Rua dos Andradas', 'Centro Histórico', 'Porto Alegre', 'RS'],
    ['40020000', 'Avenida Sete de Setembro', 'Dois de Julho', 'Salvador', 'BA'], ['88010400', 'Rua Felipe Schmidt', 'Centro', 'Florianópolis', 'SC'],
    ['74003010', 'Avenida Goiás', 'Setor Central', 'Goiânia', 'GO'], ['60060440', 'Avenida Santos Dumont', 'Aldeota', 'Fortaleza', 'CE']
  ];
  var PF = [
    ['Ana Paula Ribeiro Costa', '1984-03-12', 'Autônoma'], ['Bruno Henrique Almeida', '1979-11-02', ''], ['Carla Souza Martins', '1991-06-25', ''],
    ['Diego Fernandes Rocha', '1968-01-30', 'Aposentado por invalidez em análise'], ['Elaine Cristina Duarte', '1975-09-14', ''],
    ['Fábio Augusto Moreira', '1988-12-03', ''], ['Gabriela Nunes Teixeira', '1995-04-19', 'Prefere contato por WhatsApp'],
    ['Heitor Campos Vieira', '1959-07-08', ''], ['Isabela Rodrigues Lima', '1983-02-27', ''], ['João Victor Pacheco', '1990-10-11', ''],
    ['Lúcia Helena Barros', '1962-05-05', 'Cliente antiga, indicada pela família Pacheco'], ['Marcelo Tavares Prado', '1977-08-21', '']
  ];
  var PJ = [
    ['Construtora Horizonte Ltda', 'Horizonte Obras', false], ['Padaria Bom Dia Ltda', 'Padaria Bom Dia', true], ['Clínica Vida Plena Ltda', 'Vida Plena', false],
    ['Transportadora Rota Sul Ltda', 'Rota Sul', false], ['Mercado Família Feliz ME', 'Mercado Família Feliz', true], ['Tech Soluções Digitais Ltda', 'TechSol', true]
  ];
  var clientes = [];
  PF.forEach(function (x, i) {
    var c = C.vazio(), e = END[i % END.length];
    c.tipo = 'PF'; c.nome = x[0]; c.documento = cpf(); c.dataNascimento = x[1]; c.observacoes = x[2];
    c.celular = '119' + digitos(8); c.email = x[0].split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '.' + x[0].split(' ').slice(-1)[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@email.com.br';
    c.cep = e[0]; c.logradouro = e[1]; c.numero = String(100 + i * 37); c.bairro = e[2]; c.cidade = e[3]; c.uf = e[4];
    if (i % 3 === 0) { c.rg = digitos(9); c.pis = digitos(11); }
    if (i === 10) c.status = 'inativo';
    clientes.push(ok(C.salvar(c) ? { ok: true } : null, 'cliente') && C.carregar().slice(-1)[0]);
  });
  PJ.forEach(function (x, i) {
    var c = C.vazio(), e = END[(i + 4) % END.length];
    c.tipo = 'PJ'; c.nome = x[0]; c.fantasia = x[1]; c.simples = x[2]; c.documento = cnpj();
    c.telefone = '11' + '3' + digitos(7); c.email = 'contato@' + x[1].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '') + '.com.br';
    c.cep = e[0]; c.logradouro = e[1]; c.numero = String(1000 + i * 120); c.complemento = i % 2 ? 'Sala ' + (100 + i) : ''; c.bairro = e[2]; c.cidade = e[3]; c.uf = e[4];
    if (i === 4) c.status = 'inativo';
    C.salvar(c); clientes.push(C.carregar().slice(-1)[0]);
  });
  var soClientes = { clientes: C.carregar() };
  var cli = function (nome) { return C.carregar().filter(function (c) { return c.nome.indexOf(nome) === 0; })[0]; };

  /* ---------- 2) CASOS, HONORÁRIOS E PROCESSOS ---------- */
  var RESP = K.responsaveis();
  function caso(o) {
    var k = K.vazio(cli(o.cliente).id);
    k.titulo = o.titulo; k.area = o.area || ''; k.responsaveis = o.resp || [RESP[1]]; k.prioridade = o.prioridade || 'normal';
    k.descricao = o.descricao || ''; k.etiquetas = o.etiquetas || []; k.envolvidos = o.envolvidos || [];
    K.registrar(k, 'Caso criado.');
    k = K.salvar(k);
    k.criadoEm = iso(o.criado || dias(-120), '09:30');
    if (o.contrato) {
      k.assinado = o.contrato === 'aceite' ? { semDocumento: true, forma: 'whatsapp', obs: 'Aprovou a proposta por WhatsApp.', dataAssinatura: o.assinadoEm || k.criadoEm.slice(0, 10), em: iso(o.assinadoEm || k.criadoEm.slice(0, 10), '15:00'), por: RESP[0] }
        : { arquivoId: null, dataAssinatura: o.assinadoEm || k.criadoEm.slice(0, 10), em: iso(o.assinadoEm || k.criadoEm.slice(0, 10), '15:00'), por: RESP[0] };
      k.situacao = 'aguardando_inicio';
      K.registrar(k, o.contrato === 'aceite' ? 'Contratação confirmada sem documento (WhatsApp).' : 'Contrato assinado registrado.');
    }
    if (o.andamento) { k.situacao = 'em_andamento'; k.iniciadoEm = iso(o.assinadoEm || k.criadoEm.slice(0, 10), '16:00'); K.registrar(k, 'Atendimento iniciado.'); }
    (o.evolucoes || []).forEach(function (t, i) { k.evolucoes.push({ id: A.novoId() + i, texto: t[1], autor: k.responsaveis[0], em: iso(t[0], '11:' + (10 + i)) }); });
    return K.salvar(k);
  }
  /* 11/12/2026 (FIN-46): honorários e valor do cliente são lançados direto no financeiro, como o botão "Nova conta a receber" do caso */
  var NATUREZA = { contratual: 'Honorário contratual', exito: 'Honorário de êxito', sucumbencia: 'Honorário sucumbencial', cliente: 'Valor destinado ao cliente' };
  function honorario(k, gid, o) {
    if (!o || o.enviar === false) return K.obter(k.id);           /* "não se aplica" e "planejado sem enviar" não existem mais */
    k = K.obter(k.id);
    var cli = C.obter(k.clienteId), nome = cli ? C.nomeProprio(cli.nome) : '';
    var base = { fluxo: 'receber', pessoa: nome, pessoaClienteId: k.clienteId, clienteId: k.clienteId, origem: K.origem(k), natureza: NATUREZA[gid], area: k.area || '' };
    if (o.forma === 'recorrente') {
      var dia = String(o.dia || 10).padStart(2, '0'), primeiro = o.inicio.slice(0, 8) + dia;
      if (primeiro < o.inicio) primeiro = F.consulta.somarMeses(primeiro, 1);
      var rasc = { fluxo: 'receber', primeiroVencimento: primeiro, periodicidade: 'Mensal', terminoVigencia: o.fim || '' };
      ok(F.criarRecorrencia(Object.assign({}, base, { descricao: 'Honorário contratual mensal', valor: o.valor, primeiroVencimento: primeiro, periodicidade: 'Mensal',
        terminoVigencia: o.fim || '', modalidade: 'Assessoria mensal', retroativas: F.consulta.retroativas(rasc).map(function (x) { return { venc: x.venc }; }) })), 'recorrência ' + k.titulo);
    } else {
      var parcelas = K.gerarParcelas(o.total, o.forma === 'avista' ? 1 : (o.qtd || 1), o.venc).map(function (x) { return { valor: x.valor, vencimento: x.vencimento }; });
      ok(F.criarConta(Object.assign({}, base, { descricao: NATUREZA[gid], recebedor: o.recebedor || (gid === 'cliente' ? 'cliente' : 'escritorio'), parcelas: parcelas })), 'conta ' + gid + ' ' + k.titulo);
    }
    return K.obter(k.id);
  }
  function pagar(k, gid, ate, quantas) {   /* registra recebimento das parcelas vencidas até "ate" */
    var o = K.origem(k); o.grupo = gid;
    var n = 0;
    F.consultarPorOrigem(o).sort(function (a, b) { return a.vencimento < b.vencimento ? -1 : 1; }).forEach(function (t) {
      if (t.cancelado || t.saldo <= 0 || t.vencimento > ate || (quantas != null && n >= quantas)) return;
      var data = t.vencimento <= HOJE ? t.vencimento : HOJE;
      ok(F.registrarRecebimento(t.id, { valor: t.saldo, data: data, forma: ['Pix', 'Boleto', 'Transferência bancária'][n % 3] }), 'receb'); n++;
    });
  }
  function processo(k, o) {
    var p = P.vazio(k.id);
    Object.assign(p, { titulo: o.titulo, tipo: o.tipo || 'judicial', clienteQualificacao: o.qual || 'Autor', numeroProcesso: o.numero || '', vara: o.vara || '',
      foro: o.foro || '', juizoNumero: o.juizo || '', orgao: o.orgao || '', acao: o.acao || '', distribuidoEm: o.distribuido || '', valorCausa: o.valorCausa || null,
      objeto: o.objeto || '', instancia: o.tipo === 'extrajudicial' ? '' : (o.instancia || '1º grau') });
    P.registrar(p, 'Processo cadastrado.');
    if (o.situacao && o.situacao !== 'ativo') { p.situacao = o.situacao; P.registrar(p, 'Situação: Ativo → ' + P.SITUACOES[o.situacao].rotulo + '.' + (o.motivo ? ' Motivo: ' + o.motivo + '.' : '')); }
    return P.salvar(p);
  }
  function despesa(k, desc, valor, data) {          /* FIN-46: só no financeiro */
    k = K.obter(k.id);
    ok(F.lancarDespesaDoCaso({ origem: K.origem(k), clienteId: k.clienteId, descricao: desc, pessoa: 'Despesa do caso', valor: valor, data: data, area: k.area }), 'despesa ' + desc);
    K.registrar(k, 'Despesa lançada: ' + desc + '.'); return K.salvar(k);
  }

  function cnj(seq) { var s = String(seq).padStart(7, '0'); return s + '12' + '2026' + '5' + '02' + '0045'; }

  /* Caso 1 — trabalhista em andamento, honorários parcelados + êxito, processo ativo */
  var k1 = caso({ cliente: 'Ana Paula', titulo: 'Reclamação trabalhista: horas extras e verbas rescisórias', area: 'Trabalhista', resp: [RESP[1], RESP[2]], prioridade: 'alta',
    contrato: 'assinado', assinadoEm: meses(-6, 5), andamento: true, criado: meses(-6, 2), valorAcao: 48000, etiquetas: ['horas extras'],
    envolvidos: [{ nome: 'Comercial Atlas Ltda', qualificacao: 'Parte contrária' }],
    evolucoes: [[meses(-5, 12), 'Petição inicial protocolada.'], [meses(-3, 20), 'Audiência de conciliação sem acordo.'], [dias(-10), 'Aguardando perícia contábil.']] });
  k1 = honorario(k1, 'contratual', { forma: 'parcelado', total: 6000, qtd: 6, venc: meses(-5, 10) });
  k1 = honorario(k1, 'exito', { forma: 'avista', total: 14400, percentual: 30, venc: meses(4, 15), enviar: false });
  k1 = honorario(k1, 'sucumbencia', false); k1 = honorario(k1, 'cliente', false);
  pagar(k1, 'contratual', dias(-35));
  processo(k1, { titulo: 'Reclamação trabalhista: horas extras e verbas rescisórias', numero: cnj(1002345), vara: 'Vara do Trabalho', juizo: '45ª', foro: 'Fórum Trabalhista de São Paulo', qual: 'Reclamante', acao: 'Reclamação trabalhista', distribuido: meses(-5, 12), valorCausa: 48000 });
  despesa(k1, 'Autenticação de procuração', 150, dias(-150)); despesa(k1, 'Cópias do processo', 45.5, dias(-40));

  /* Caso 2 — previdenciário, mensalista (recorrente), processo em recurso */
  var k2 = caso({ cliente: 'Diego', titulo: 'Aposentadoria por invalidez negada pelo INSS', area: 'Previdenciário', resp: [RESP[2]], contrato: 'assinado', assinadoEm: meses(-8, 3), andamento: true, criado: meses(-8, 1),
    evolucoes: [[meses(-7, 15), 'Requerimento administrativo negado.'], [meses(-4, 2), 'Sentença improcedente; recurso interposto.']] });
  k2 = honorario(k2, 'contratual', { forma: 'recorrente', valor: 450, inicio: meses(0, 1), dia: 5 });
  k2 = honorario(k2, 'exito', false); k2 = honorario(k2, 'sucumbencia', false); k2 = honorario(k2, 'cliente', false);
  processo(k2, { titulo: 'Concessão de aposentadoria por invalidez', numero: cnj(5004521), vara: 'Vara Federal Previdenciária', foro: 'Justiça Federal de Campinas', qual: 'Autor', acao: 'Procedimento comum', distribuido: meses(-7, 20), situacao: 'em_recurso', instancia: '2º grau', motivo: 'Apelação do autor' });
  processo(k2, { titulo: 'Requerimento administrativo no INSS', tipo: 'extrajudicial', numero: 'NB 123.456.789-0', orgao: 'INSS · Agência Campinas Centro', situacao: 'arquivado', motivo: 'Benefício negado; seguiu na Justiça' });

  /* Caso 3 — cível com acordo, valor do cliente pelo escritório (entrada e repasse parcial) */
  var k3 = caso({ cliente: 'Carla', titulo: 'Indenização por danos materiais e morais (acidente de trânsito)', area: 'Cível', resp: [RESP[1]], contrato: 'assinado', assinadoEm: meses(-10, 8), andamento: true, criado: meses(-10, 5), valorAcao: 35000,
    envolvidos: [{ nome: 'Seguradora Proteção S.A.', qualificacao: 'Parte contrária' }],
    evolucoes: [[meses(-2, 10), 'Acordo homologado: R$ 35.000,00.'], [dias(-6), 'Alvará expedido.']] });
  k3 = honorario(k3, 'contratual', { forma: 'avista', total: 2500, venc: meses(-9, 10) });
  k3 = honorario(k3, 'exito', { forma: 'avista', total: 10500, percentual: 30, venc: dias(-5) });
  k3 = honorario(k3, 'sucumbencia', false);
  k3 = honorario(k3, 'cliente', { forma: 'avista', total: 24500, venc: dias(-5), recebedor: 'escritorio' });
  pagar(k3, 'contratual', HOJE); pagar(k3, 'exito', HOJE); pagar(k3, 'cliente', HOJE);
  (function () { var o = K.origem(k3); o.grupo = 'cliente'; var t = F.consultarPorOrigem(o)[0]; ok(F.registrarRepasse(t.id, { valor: 20000, data: dias(-3), forma: 'Pix', obs: 'Primeira parte, Pix para a conta da cliente' }), 'repasse'); })();
  processo(k3, { titulo: 'Ação de indenização — acidente de trânsito', numero: cnj(1045678), vara: 'Vara Cível', juizo: '3ª', foro: 'Foro Central do Rio de Janeiro', acao: 'Indenização', distribuido: meses(-9, 2), valorCausa: 60000 });
  despesa(k3, 'Custas iniciais', 380, meses(-9, 2)); despesa(k3, 'Perícia do veículo', 900, meses(-6, 14));

  /* Caso 4 — família, valor do cliente direto ao cliente (parcelado), processo suspenso */
  var k4 = caso({ cliente: 'Elaine', titulo: 'Divórcio com partilha de bens', area: 'Família', resp: [RESP[2]], contrato: 'aceite', assinadoEm: meses(-4, 12), andamento: true, criado: meses(-4, 10), valorAcao: 90000 });
  k4 = honorario(k4, 'contratual', { forma: 'parcelado', total: 8000, qtd: 4, venc: meses(-3, 15) });
  k4 = honorario(k4, 'exito', false); k4 = honorario(k4, 'sucumbencia', false);
  k4 = honorario(k4, 'cliente', { forma: 'parcelado', total: 90000, qtd: 3, venc: meses(-1, 20), recebedor: 'cliente' });
  pagar(k4, 'contratual', dias(-60)); pagar(k4, 'cliente', dias(-15));
  processo(k4, { titulo: 'Divórcio litigioso', numero: cnj(3007890), vara: 'Vara de Família', juizo: '2ª', foro: 'Foro Regional de Pinheiros', acao: 'Divórcio', distribuido: meses(-3, 20), situacao: 'suspenso', motivo: 'Tentativa de acordo entre as partes' });

  /* Caso 5 — empresarial (PJ), assessoria mensal */
  var k5 = caso({ cliente: 'Construtora', titulo: 'Assessoria jurídica mensal', area: 'Empresarial', resp: [RESP[0], RESP[1]], contrato: 'assinado', assinadoEm: meses(-11, 1), andamento: true, criado: meses(-11, 1), etiquetas: ['mensalista'] });
  k5 = honorario(k5, 'contratual', { forma: 'recorrente', valor: 3500, inicio: meses(0, 1), dia: 10 });
  k5 = honorario(k5, 'exito', false); k5 = honorario(k5, 'sucumbencia', false); k5 = honorario(k5, 'cliente', false);
  processo(k5, { titulo: 'Execução de título contra fornecedor', numero: cnj(1098765), vara: 'Vara Cível', juizo: '12ª', foro: 'Foro Central de São Paulo', qual: 'Exequente', acao: 'Execução de título extrajudicial', distribuido: meses(-2, 8), valorCausa: 125000 });

  /* Caso 6 — consumidor, parcelas vencidas em aberto */
  var k6 = caso({ cliente: 'Fábio', titulo: 'Cobrança indevida de operadora de telefonia', area: 'Consumidor', resp: [RESP[1]], contrato: 'assinado', assinadoEm: meses(-3, 2), andamento: true, criado: meses(-3, 1) });
  k6 = honorario(k6, 'contratual', { forma: 'parcelado', total: 1800, qtd: 3, venc: meses(-2, 10) });
  k6 = honorario(k6, 'exito', false); k6 = honorario(k6, 'sucumbencia', false); k6 = honorario(k6, 'cliente', false);
  pagar(k6, 'contratual', HOJE, 1);
  processo(k6, { titulo: 'Ação declaratória de inexistência de débito', numero: cnj(4001122), vara: 'Juizado Especial Cível', foro: 'Foro de Curitiba', acao: 'Declaratória', distribuido: meses(-2, 20), valorCausa: 10000 });

  /* Caso 7 — tributário (PJ), honorários configurados e ainda não enviados */
  var k7 = caso({ cliente: 'Tech Soluções', titulo: 'Recuperação de créditos de PIS/COFINS', area: 'Tributário', resp: [RESP[0]], contrato: 'assinado', assinadoEm: dias(-12), criado: dias(-20), valorAcao: 220000 });
  k7 = honorario(k7, 'contratual', { forma: 'avista', total: 5000, venc: dias(20), enviar: false });
  k7 = honorario(k7, 'exito', { forma: 'avista', total: 44000, percentual: 20, venc: meses(8, 10), enviar: false });

  /* Caso 8 — criminal, aguardando contrato */
  caso({ cliente: 'Bruno', titulo: 'Defesa em inquérito policial', area: 'Criminal', resp: [RESP[2]], prioridade: 'urgente', criado: dias(-3), descricao: 'Primeiro atendimento feito; aguardando decisão do cliente sobre a proposta.' });

  /* Caso 9 — imobiliário concluído com êxito */
  var k9 = caso({ cliente: 'Heitor', titulo: 'Usucapião de imóvel urbano', area: 'Imobiliário', resp: [RESP[2]], contrato: 'assinado', assinadoEm: meses(-14, 3), andamento: true, criado: meses(-14, 1) });
  k9 = honorario(k9, 'contratual', { forma: 'parcelado', total: 7000, qtd: 5, venc: meses(-13, 10) });
  k9 = honorario(k9, 'exito', false); k9 = honorario(k9, 'sucumbencia', false); k9 = honorario(k9, 'cliente', false);
  pagar(k9, 'contratual', HOJE);
  var p9 = processo(k9, { titulo: 'Ação de usucapião', numero: cnj(1011223), vara: 'Vara de Registros Públicos', foro: 'Foro de Porto Alegre', acao: 'Usucapião', distribuido: meses(-13, 1), situacao: 'arquivado', motivo: 'Trânsito em julgado' });
  k9 = K.obter(k9.id); k9.situacao = 'concluido'; k9.concluidoEm = iso(meses(-1, 18), '14:00'); k9.concluidoPor = RESP[2]; k9.resultado = 'exito'; k9.obsConclusao = 'Sentença procedente, matrícula registrada';
  K.registrar(k9, 'Caso concluído (Êxito).'); K.salvar(k9);

  /* Caso 10 — trabalhista (PJ réu), não fechado */
  var k10 = caso({ cliente: 'Transportadora', titulo: 'Defesa em reclamação trabalhista de ex-motorista', area: 'Trabalhista', resp: [RESP[1]], criado: meses(-2, 6) });
  k10 = K.obter(k10.id); k10.situacao = 'nao_fechado'; K.registrar(k10, 'Cliente não fechou: optou por outro escritório.'); K.salvar(k10);

  /* Caso 11 — previdenciário, contrato assinado, sucumbência enviada */
  var k11 = caso({ cliente: 'Isabela', titulo: 'Revisão de benefício previdenciário', area: 'Previdenciário', resp: [RESP[2], RESP[1]], contrato: 'assinado', assinadoEm: meses(-6, 20), andamento: true, criado: meses(-6, 18), valorAcao: 18000 });
  k11 = honorario(k11, 'contratual', { forma: 'avista', total: 1500, venc: meses(-6, 28) });
  k11 = honorario(k11, 'exito', { forma: 'avista', total: 5400, percentual: 30, venc: meses(1, 20) });
  k11 = honorario(k11, 'sucumbencia', { forma: 'avista', total: 1800, venc: meses(2, 5) });
  k11 = honorario(k11, 'cliente', { forma: 'avista', total: 12600, venc: meses(1, 20), recebedor: 'escritorio' });
  pagar(k11, 'contratual', HOJE);
  processo(k11, { titulo: 'Revisão da vida toda', numero: cnj(5009988), vara: 'Juizado Especial Federal', foro: 'Justiça Federal de Belo Horizonte', acao: 'Revisão de benefício', distribuido: meses(-5, 3), valorCausa: 18000 });

  /* Caso 12 — empresarial (PJ), consultoria pontual entregue */
  var k12 = caso({ cliente: 'Clínica Vida', titulo: 'Revisão de contratos com planos de saúde', area: 'Empresarial', resp: [RESP[0]], contrato: 'aceite', assinadoEm: meses(-2, 1), andamento: true, criado: meses(-2, 1) });
  k12 = honorario(k12, 'contratual', { forma: 'parcelado', total: 4500, qtd: 2, venc: meses(-1, 10) });
  k12 = honorario(k12, 'exito', false); k12 = honorario(k12, 'sucumbencia', false); k12 = honorario(k12, 'cliente', false);
  pagar(k12, 'contratual', HOJE);

  /* Caso 13 — família, aguardando contrato com honorários pendentes */
  caso({ cliente: 'Gabriela', titulo: 'Guarda compartilhada e pensão alimentícia', area: 'Família', resp: [RESP[2]], prioridade: 'alta', criado: dias(-8) });

  /* Caso 14 — consumidor, contratado sem processo ainda */
  var k14 = caso({ cliente: 'Padaria', titulo: 'Notificação extrajudicial a fornecedor de equipamentos', area: 'Consumidor', resp: [RESP[1]], contrato: 'aceite', assinadoEm: dias(-25), criado: dias(-28) });
  k14 = honorario(k14, 'contratual', { forma: 'avista', total: 900, venc: dias(-10) });
  k14 = honorario(k14, 'exito', false); k14 = honorario(k14, 'sucumbencia', false); k14 = honorario(k14, 'cliente', false);
  processo(k14, { titulo: 'Notificação extrajudicial', tipo: 'extrajudicial', numero: 'Protocolo 2026/7781', orgao: '1º Cartório de Títulos e Documentos', objeto: 'Troca do forno industrial com defeito' });


  /* ---------- 2b) MAIS VALORES DE CLIENTES (FIN-43): vários meses e situações ---------- */
  function valorCliente(k, o) {
    return honorario(k, 'cliente', { forma: (o.qtd || 1) > 1 ? 'parcelado' : 'avista', total: o.total, qtd: o.qtd || 1, venc: o.venc, recebedor: o.recebedor || 'escritorio' });
  }
  function titulosCliente(k) { var o = K.origem(k); o.grupo = 'cliente'; return F.consultarPorOrigem(o).sort(function (a, b) { return a.vencimento < b.vencimento ? -1 : 1; }); }
  function entrada(t, data, valor) { ok(F.registrarRecebimento(t.id, { valor: valor || t.saldo, data: data, forma: 'Depósito judicial / alvará' }), 'entrada'); }
  function repassar(t, data, valor, obs) { ok(F.registrarRepasse(t.id, { valor: valor, data: data, forma: 'Pix', obs: obs || '' }), 'repasse ' + t.id); }

  /* 15 — acordo trabalhista pago em 3 parcelas pelo escritório: 2 repassadas, 1 prevista */
  var k15 = caso({ cliente: 'João Victor', titulo: 'Acordo trabalhista com ex-empregador', area: 'Trabalhista', resp: [RESP[1]], contrato: 'assinado', assinadoEm: meses(-5, 3), andamento: true, criado: meses(-5, 1), valorAcao: 27000 });
  k15 = valorCliente(k15, { total: 18900, qtd: 3, venc: meses(-2, 15) });
  var t15 = titulosCliente(k15);
  entrada(t15[0], meses(-2, 15)); repassar(t15[0], meses(-2, 17), 6300, 'Pix para a conta do cliente');
  entrada(t15[1], meses(-1, 16)); repassar(t15[1], meses(-1, 18), 6300, 'Pix para a conta do cliente');

  /* 16 — indenização à vista: entrou e foi repassada inteira */
  var k16 = caso({ cliente: 'Marcelo', titulo: 'Indenização por negativação indevida', area: 'Consumidor', resp: [RESP[1]], contrato: 'aceite', assinadoEm: meses(-7, 9), andamento: true, criado: meses(-7, 8), valorAcao: 12000 });
  k16 = valorCliente(k16, { total: 8400, venc: meses(-1, 8) });
  var t16 = titulosCliente(k16); entrada(t16[0], meses(-1, 9)); repassar(t16[0], meses(-1, 11), 8400, 'TED para a conta do cliente');

  /* 17 — RPV previdenciária: data prevista passou e a entrada ainda não foi registrada (Atrasado) */
  var k17 = caso({ cliente: 'Heitor', titulo: 'Atrasados de benefício previdenciário (RPV)', area: 'Previdenciário', resp: [RESP[2]], contrato: 'assinado', assinadoEm: meses(-9, 2), andamento: true, criado: meses(-9, 1), valorAcao: 21000 });
  k17 = valorCliente(k17, { total: 14700, venc: dias(-18) });

  /* 18 — pensão de acordo paga direto à cliente, 4 parcelas: 2 já recebidas por ela */
  var k18 = caso({ cliente: 'Fábio', titulo: 'Acordo de indenização por acidente de trabalho', area: 'Trabalhista', resp: [RESP[2]], contrato: 'assinado', assinadoEm: meses(-6, 10), andamento: true, criado: meses(-6, 9), valorAcao: 32000 });
  k18 = valorCliente(k18, { total: 22400, qtd: 4, venc: meses(-1, 5), recebedor: 'cliente' });
  var t18 = titulosCliente(k18); entrada(t18[0], meses(-1, 5)); if (t18[1].vencimento <= HOJE) entrada(t18[1], t18[1].vencimento);

  /* 19 — acordo empresarial: entrou há poucos dias, ainda nada repassado (A repassar) */
  var k19 = caso({ cliente: 'Padaria', titulo: 'Cobrança judicial de cliente inadimplente', area: 'Empresarial', resp: [RESP[0]], contrato: 'assinado', assinadoEm: meses(-8, 14), andamento: true, criado: meses(-8, 12), valorAcao: 16500 });
  k19 = valorCliente(k19, { total: 13200, venc: dias(-7) });
  entrada(titulosCliente(k19)[0], dias(-6));

  /* 20 — alvará parcial: entrou parte, repasse de parte do que entrou */
  var k20 = caso({ cliente: 'Construtora', titulo: 'Rescisão contratual com subempreiteira', area: 'Cível', resp: [RESP[0], RESP[1]], contrato: 'assinado', assinadoEm: meses(-10, 20), andamento: true, criado: meses(-10, 18), valorAcao: 75000 });
  k20 = valorCliente(k20, { total: 52500, venc: dias(-20) });
  var t20 = titulosCliente(k20)[0]; entrada(t20, dias(-19), 30000); repassar(t20, dias(-15), 25000, 'Primeiro repasse; aguardando o restante do alvará');

  /* 21 — previstos nos próximos meses (pelo escritório e direto) */
  var k21 = caso({ cliente: 'Gabriela', titulo: 'Partilha de bens com venda de imóvel', area: 'Família', resp: [RESP[2]], contrato: 'aceite', assinadoEm: dias(-30), andamento: true, criado: dias(-35), valorAcao: 140000 });
  k21 = valorCliente(k21, { total: 98000, qtd: 2, venc: meses(1, 12) });
  var k22 = caso({ cliente: 'Ana Paula', titulo: 'Restituição de valores pagos a construtora', area: 'Imobiliário', resp: [RESP[2]], contrato: 'assinado', assinadoEm: meses(-4, 4), andamento: true, criado: meses(-4, 2), valorAcao: 41000 });
  k22 = valorCliente(k22, { total: 28700, qtd: 5, venc: meses(0, 28), recebedor: 'cliente' });
  /* valor do cliente também no caso 11 (já previsto) e no caso 1 (futuro, depois da sentença) */
  k1 = honorario(k1, 'cliente', { forma: 'avista', total: 33600, venc: meses(4, 15), recebedor: 'escritorio' });

  /* ---------- 3) FINANCEIRO DO ESCRITÓRIO (fora dos casos) ---------- */
  function recorrenciaPagar(desc, pessoa, valor, primeiro, modalidade) {
    var rascunho = { fluxo: 'pagar', primeiroVencimento: primeiro, periodicidade: 'Mensal', terminoVigencia: '' };
    var r = ok(F.criarRecorrencia({ fluxo: 'pagar', descricao: desc, pessoa: pessoa, valor: valor, primeiroVencimento: primeiro, periodicidade: 'Mensal', modalidade: modalidade,
      retroativas: F.consulta.retroativas(rascunho).map(function (x) { return { venc: x.venc }; }) }), 'rec pagar ' + desc);
    F.consulta.contasDaRecorrencia(r.recorrencia).forEach(function (c) {
      F.consulta.titulosDa(c).forEach(function (t) { if (t.vencimento < HOJE) ok(F.registrarRecebimento(t.id, { valor: t.valor, data: t.vencimento, forma: 'Boleto' }), 'pag rec'); });
    });
  }
  recorrenciaPagar('Aluguel da sala', 'Imobiliária Central', 3800, meses(-5, 5), 'Aluguel');
  recorrenciaPagar('Sistema jurídico e e-mail', 'NextSharp', 289.9, meses(-5, 15), 'Software');
  recorrenciaPagar('Contabilidade', 'Escritório Contábil Prisma', 950, meses(-5, 20), 'Serviços');
  function contaPagar(desc, pessoa, total, qtd, venc, modalidade, pagas) {
    var c = ok(F.criarConta({ fluxo: 'pagar', descricao: desc, pessoa: pessoa, modalidade: modalidade, parcelas: F.consulta.gerarParcelas(total, qtd, venc) }), 'pagar ' + desc).conta;
    F.consulta.titulosDa(c).forEach(function (t, i) { if (i < pagas && t.vencimento <= HOJE) ok(F.registrarRecebimento(t.id, { valor: t.valor, data: t.vencimento, forma: 'Pix' }), 'pag'); });
  }
  contaPagar('Notebooks para a equipe', 'Loja Info Center', 9600, 6, meses(-3, 12), 'Serviços', 3);
  contaPagar('Anuidade OAB', '', 1100, 1, dias(-200), '', 1);
  contaPagar('Material de escritório', '', 420.75, 1, dias(-4), '', 0);
  contaPagar('Curso de atualização em Previdenciário', 'Escola Superior de Advocacia', 1200, 3, meses(-1, 10), 'Serviços', 1);
  function contaReceber(desc, cliNome, total, qtd, venc, pagas, area) {
    var c0 = cli(cliNome);
    var c = ok(F.criarConta({ fluxo: 'receber', descricao: desc, pessoa: C.nomeProprio(c0.nome), clienteId: c0.id, modalidade: 'Honorários', area: area || '', parcelas: F.consulta.gerarParcelas(total, qtd, venc) }), 'receber ' + desc).conta;
    F.consulta.titulosDa(c).forEach(function (t, i) { if (i < pagas && t.vencimento <= HOJE) ok(F.registrarRecebimento(t.id, { valor: t.valor, data: t.vencimento, forma: 'Pix' }), 'rec'); });
  }
  contaReceber('Parecer sobre contrato de locação', 'João Victor', 1200, 1, dias(-18), 1, 'Imobiliário');
  contaReceber('Consulta e análise de documentos', 'Marcelo', 600, 2, dias(-40), 1, 'Cível');
  contaReceber('Reembolso de despesas — Caso 0003', 'Carla', 1280, 1, dias(12), 0, 'Cível');

  return { soClientes: soClientes, resumo: { clientes: C.carregar().length, casos: K.carregar().length, processos: P.carregar().length } };
})();
