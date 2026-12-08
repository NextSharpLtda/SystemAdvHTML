/* =========================================================================
   NextJuri — dados fictícios do protótipo
   Tudo aqui é inventado. Estes são os dados ORIGINAIS: o que o usuário altera
   no protótipo fica salvo no localStorage (ver clientes.js) e pode ser
   descartado em "Perfil > Restaurar dados de exemplo".
   Documentos, telefones e CEPs guardados só com dígitos; datas em ISO,
   horário de Brasília.
   ========================================================================= */
(function () {
  /* Foto fictícia (ilustração em SVG, não é pessoa real) */
  var FOTO_MARIANA = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FDE7D3"/><stop offset="1" stop-color="#F9C9A0"/></linearGradient></defs>' +
    '<rect width="160" height="160" fill="url(#g)"/>' +
    '<path d="M38 70c0-30 18-46 42-46s42 16 42 46c0 22-6 40-10 52H48c-4-12-10-30-10-52z" fill="#5B3A29"/>' +
    '<path d="M24 160c4-30 26-44 56-44s52 14 56 44z" fill="#334155"/>' +
    '<path d="M66 104h28v18c0 8-28 8-28 0z" fill="#E8B48F"/>' +
    '<ellipse cx="80" cy="76" rx="26" ry="31" fill="#F2C29B"/>' +
    '<path d="M52 70c4-20 16-30 30-30 14 0 26 8 28 26-10-8-26-12-40-10-8 1-14 6-18 14z" fill="#5B3A29"/>' +
    '<circle cx="70" cy="78" r="3" fill="#3F2A1E"/><circle cx="90" cy="78" r="3" fill="#3F2A1E"/>' +
    '<path d="M72 92c5 4 11 4 16 0" stroke="#B7704F" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '</svg>');

  function c(o) {
    var base = {
      tipo: 'PF', nome: '', documento: '', fantasia: '', simples: false, status: 'ativo',
      celular: '', telefone: '', email: '',
      cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', pais: 'Brasil',
      observacoes: '', foto: null, arquivos: [],
      rg: '', ctps: '', pis: '', tituloEleitor: '', cnh: '', passaporte: '', reservista: '',
      dataNascimento: '', receita: null
    };
    Object.keys(o).forEach(function (k) { base[k] = o[k]; });
    return base;
  }

  window.NJ_MOCK = {
    /* Um usuário de exemplo para cada perfil (ACE-01).
       O seletor "Perfil" no topo escolhe qual deles está "logado". */
    usuarios: {
      administrador: { nome: 'Dra. Camila Ferreira',  iniciais: 'CF', cargo: 'Sócia · OAB/SP 284.517' },
      advogado:      { nome: 'Dr. Rafael Monteiro',   iniciais: 'RM', cargo: 'Advogado · OAB/SP 412.906' },
      estagiario:    { nome: 'Lucas Pereira Antunes', iniciais: 'LP', cargo: 'Estagiário de Direito' }
    },
    /* CON-40: advogados do escritório (quem pode ser responsável por caso e processo) */
    equipe: [
      { nome: 'Dra. Camila Ferreira', cargo: 'Sócia' },
      { nome: 'Dr. Rafael Monteiro', cargo: 'Advogado' },
      { nome: 'Dra. Beatriz Santos', cargo: 'Advogada' },
      { nome: 'Dr. Henrique Lima', cargo: 'Advogado' },
      { nome: 'Dra. Juliana Prado', cargo: 'Advogada' }
    ],

    notificacoes: [
      { id: 1, texto: 'Prazo de contestação vence amanhã — Proc. 1004821-37.2026.8.26.0100', quando: '2026-12-02T16:40:00', lida: false },
      { id: 2, texto: 'Novo lead recebido pelo site: Ricardo Almeida Souza', quando: '2026-12-02T11:05:00', lida: false },
      { id: 3, texto: 'Contrato de honorários assinado por Transportes Vale Verde Ltda.', quando: '2026-12-01T18:22:00', lida: true }
    ],

    /* Consulta de CPF ligada neste escritório? (CLI-27 — no sistema real fica em Configurações, porque tem custo) */
    config: { consultaCpf: true },

    /* Respostas FICTÍCIAS da Receita para a consulta de CNPJ e de CPF (CLI-25 a CLI-27).
       CPF só responde se a data de nascimento bater. Nenhum dado aqui é real. */
    receita: {
      cnpj: {
        '45123987000166': { situacao: 'Ativa', razaoSocial: 'ESCRITORIO CONTABIL PRISMA LTDA', fantasia: 'Prisma Contabilidade', simples: true,
          cep: '01310100', logradouro: 'Avenida Paulista', numero: '900', complemento: 'Conj. 81', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP',
          email: 'contato@prismacontabil.com.br', telefone: '1132845500' },
        '12456789000134': { situacao: 'Ativa', razaoSocial: 'TRANSPORTES VALE VERDE LTDA', fantasia: 'Vale Verde Log', simples: false,
          cep: '30130010', logradouro: 'Praça Sete de Setembro', numero: '45', complemento: 'Sala 1203', bairro: 'Centro', cidade: 'Belo Horizonte', uf: 'MG',
          email: 'financeiro@valeverdelog.com.br', telefone: '3132011800' },
        '18900345000121': { situacao: 'Baixada', razaoSocial: 'MERCADO BOM PRECO LTDA', fantasia: 'Bom Preço', simples: true,
          cep: '80020310', logradouro: 'Rua XV de Novembro', numero: '1200', complemento: '', bairro: 'Centro', cidade: 'Curitiba', uf: 'PR', email: '', telefone: '' }
      },
      cpf: {
        '52637481920': { nascimento: '1979-03-22', nome: 'RICARDO ALMEIDA SOUZA', situacao: 'Regular', nomeSocial: '' },
        '38291047650': { nascimento: '1988-07-14', nome: 'MARIANA DUARTE LOPES', situacao: 'Regular', nomeSocial: '' },
        '61724839015': { nascimento: '1990-11-05', nome: 'PATRICIA GOMES RIBEIRO', situacao: 'Suspensa', nomeSocial: '' },
        '73019284650': { nascimento: '1996-04-30', nome: 'LUCAS HENRIQUE MORAES', situacao: 'Regular', nomeSocial: 'Luna Moraes' },
        '47382910566': { nascimento: '1955-02-10', nome: 'ANTONIO CARLOS PEREIRA', situacao: 'Titular falecido', nomeSocial: '' }
      }
    },

    /* CEPs fictícios que a consulta de CEP reconhece (CLI-15) */
    ceps: {
      '01310100': { logradouro: 'Avenida Paulista', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP' },
      '80020310': { logradouro: 'Rua XV de Novembro', bairro: 'Centro', cidade: 'Curitiba', uf: 'PR' },
      '30130010': { logradouro: 'Praça Sete de Setembro', bairro: 'Centro', cidade: 'Belo Horizonte', uf: 'MG' }
    },

    /* 15 clientes. Alguns nomes estão gravados em MAIÚSCULAS ou minúsculas de
       propósito, para mostrar a exibição em "Título Próprio" (CLI-04). */
    clientes: [
      c({ id: 1, nome: 'Felipe Willian Fabrim Andrade', criadoEm: '2026-12-02T10:28:00' }),
      c({ id: 2, nome: 'Mariana Duarte Lopes', documento: '38291047650', dataNascimento: '1988-07-14',
          receita: { tipo: 'cpf', situacao: 'Regular', consultadoEm: '2026-03-10T14:31:00' }, celular: '11987452310', email: 'mariana.lopes@email.com.br',
          cep: '01310100', logradouro: 'Avenida Paulista', numero: '1578', complemento: 'Apto 52', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP',
          observacoes: 'Prefere contato por WhatsApp no fim da tarde.',
          rg: '45.218.903-7 SSP/SP', ctps: '1234567 série 0010-SP', pis: '12054987321', tituloEleitor: '402813970145', cnh: '04827361905', foto: FOTO_MARIANA, criadoEm: '2026-03-10T14:32:00',
          arquivos: [
            { id: 'p1', tipo: 'pasta', nome: 'Pessoais', paiId: null, criadoEm: '2026-03-10T14:40:00' },
            { id: 'p2', tipo: 'pasta', nome: 'Processo trabalhista', paiId: null, criadoEm: '2026-04-02T09:15:00' },
            { id: 'p3', tipo: 'pasta', nome: 'Comprovantes', paiId: 'p1', criadoEm: '2026-03-10T14:42:00' },
            { id: 'a1', tipo: 'arquivo', nome: 'RG frente.png', paiId: 'p1', tamanho: 535654, enviadoEm: '2026-03-10T14:45:00', enviadoPor: 'Dra. Camila Ferreira' },
            { id: 'a2', tipo: 'arquivo', nome: 'RG verso.png', paiId: 'p1', tamanho: 594125, enviadoEm: '2026-03-10T14:45:00', enviadoPor: 'Dra. Camila Ferreira' },
            { id: 'a3', tipo: 'arquivo', nome: 'CPF.pdf', paiId: 'p1', tamanho: 182300, enviadoEm: '2026-03-10T14:46:00', enviadoPor: 'Dra. Camila Ferreira' },
            { id: 'a4', tipo: 'arquivo', nome: 'Comprovante de residência nov-2026.pdf', paiId: 'p3', tamanho: 248911, enviadoEm: '2026-11-18T10:02:00', enviadoPor: 'Lucas Pereira Antunes' },
            { id: 'a5', tipo: 'arquivo', nome: 'Procuração assinada.pdf', paiId: null, tamanho: 412778, enviadoEm: '2026-03-12T16:20:00', enviadoPor: 'Dr. Rafael Monteiro' },
            { id: 'a6', tipo: 'arquivo', nome: 'Contrato de honorários.pdf', paiId: null, tamanho: 301455, enviadoEm: '2026-03-12T16:21:00', enviadoPor: 'Dr. Rafael Monteiro' },
            { id: 'a7', tipo: 'arquivo', nome: 'Holerites 2025.xlsx', paiId: 'p2', tamanho: 88420, enviadoEm: '2026-04-02T09:20:00', enviadoPor: 'Dr. Rafael Monteiro' },
            { id: 'a8', tipo: 'arquivo', nome: 'Petição inicial - rascunho.docx', paiId: 'p2', tamanho: 64210, enviadoEm: '2026-04-09T18:05:00', enviadoPor: 'Dr. Rafael Monteiro' }
          ] }),
      c({ id: 3, tipo: 'PJ', nome: 'Transportes Vale Verde Ltda.', fantasia: 'Vale Verde Log', documento: '12456789000134', telefone: '1133458821', email: 'financeiro@valeverde.com.br',
          cep: '01310100', logradouro: 'Avenida Paulista', numero: '900', complemento: 'Conj. 112', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP', criadoEm: '2026-01-22T09:10:00' }),
      c({ id: 4, nome: 'José Roberto Nogueira', documento: '04718293566', celular: '21998127744', criadoEm: '2026-05-14T15:47:00' }),
      c({ id: 5, tipo: 'PJ', nome: 'Padaria Estrela do Bairro ME', documento: '30872115000190', simples: true, telefone: '1932564400', status: 'inativo',
          observacoes: 'Encerrou as atividades em agosto/2026.', criadoEm: '2025-11-03T11:00:00' }),
      c({ id: 6, nome: 'ana beatriz cavalcanti', celular: '81991230087', email: 'ana.cavalcanti@gmail.com', criadoEm: '2026-06-01T08:55:00' }),
      c({ id: 7, nome: 'GUILHERME IMMICH', documento: '10233345278', celular: '11978652213', status: 'inativo', criadoEm: '2025-09-19T17:30:00' }),
      c({ id: 8, nome: 'Carla Regina Menezes', documento: '61530288409', celular: '41997215668', email: 'carla.menezes@outlook.com',
          cep: '80020310', logradouro: 'Rua XV de Novembro', numero: '320', bairro: 'Centro', cidade: 'Curitiba', uf: 'PR', criadoEm: '2026-07-08T13:12:00' }),
      c({ id: 9, tipo: 'PJ', nome: 'Construtora Horizonte Sul S/A', fantasia: 'Horizonte Sul', documento: '07335918000172', telefone: '5132271900', email: 'juridico@horizontesul.com.br', criadoEm: '2026-02-17T10:40:00' }),
      c({ id: 10, nome: 'JOÃO PEDRO DE ALMEIDA', documento: '29384756102', celular: '31988112045', rg: 'MG-18.402.775', reservista: '310004875921', passaporte: 'FX482915',
          cep: '30130010', logradouro: 'Praça Sete de Setembro', numero: 'S/N', complemento: 'Sala 4', bairro: 'Centro', cidade: 'Belo Horizonte', uf: 'MG', criadoEm: '2026-08-25T16:03:00' }),
      c({ id: 11, tipo: 'PJ', nome: 'Clínica Odontológica Sorriso Pleno Ltda', fantasia: 'Sorriso Pleno', documento: '21477380000155', simples: true, celular: '11954003322', email: 'contato@sorrisopleno.com.br', criadoEm: '2026-09-30T09:25:00' }),
      c({ id: 12, nome: 'Fernanda Oliveira de Souza', celular: '11991827364', email: 'fe.souza@yahoo.com.br', criadoEm: '2026-10-12T14:18:00' }),
      c({ id: 13, nome: 'Marcos Vinícius Teixeira', documento: '72819364055', telefone: '1145871230', criadoEm: '2026-10-28T11:44:00' }),
      c({ id: 14, nome: 'Rosângela Aparecida dos Santos', documento: '84720193366', celular: '19996541122', email: 'rosangela.santos@email.com', criadoEm: '2026-11-06T15:50:00' }),
      c({ id: 15, tipo: 'PJ', nome: 'Tech Nova Soluções em Software Eireli', documento: '33918274000108', email: 'adm@technova.com.br', criadoEm: '2026-11-29T10:05:00' })
    ]
  };

  /* ======================================================================
     CONTRATOS (9) e CONTAS A RECEBER já lançadas para eles.
     As contas nascem aqui só para o protótipo ter histórico; depois disso,
     contratos só criam/consultam/cancelam contas pela financeiro-api.js.
     ====================================================================== */
  var CAMILA = 'Dra. Camila Ferreira', RAFAEL = 'Dr. Rafael Monteiro', LUCAS = 'Lucas Pereira Antunes';

  function somaMeses(iso, n, dia) {
    var p = iso.split('-').map(Number), y = p[0], m = p[1] - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var ultimo = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var d = Math.min(dia || p[2], ultimo);
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function parcelado(total, qtd, primeiro) {
    var base = Math.floor(total * 100 / qtd), resto = Math.round(total * 100) - base * qtd, out = [];
    for (var i = 0; i < qtd; i++) out.push({ numero: i + 1, valor: (base + (i === qtd - 1 ? resto : 0)) / 100, vencimento: somaMeses(primeiro, i) });
    return out;
  }
  function recorrente(valor, inicio, qtd, dia) {
    var out = [];
    for (var i = 0; i < qtd; i++) out.push({ numero: i + 1, valor: valor, vencimento: somaMeses(inicio, i, dia) });
    return out;
  }
  var contas = [];
  /* baixas: { numeroParcela: valorRecebido }  (recebido no dia do vencimento) */
  function lancar(contrato, parcelas, lote, em, baixas, cancelamento) {
    parcelas.forEach(function (x) {
      var recebido = (baixas || {})[x.numero];
      var conta = {
        id: 'cr-' + contrato.id + '-' + lote + '-' + x.numero, lote: lote,
        origem: { tipo: 'Caso', id: contrato.id, descricao: 'Caso ' + contrato.numero + ' · ' + contrato.clienteNome },
        clienteId: contrato.clienteId, modalidade: contrato.area,
        numero: x.numero, totalParcelas: parcelas.length, valor: x.valor, vencimento: x.vencimento,
        baixas: recebido ? [{ data: x.vencimento, valor: recebido }] : [], cancelada: false, criadaEm: em
      };
      if (cancelamento && !recebido && x.vencimento >= cancelamento.aPartirDe) {
        conta.cancelada = true; conta.canceladaEm = cancelamento.em; conta.motivoCancelamento = cancelamento.motivo;
      }
      contas.push(conta);
    });
    contrato.lancamentos.push({ lote: lote, em: em, por: contrato.responsavel, rotulo: 'Plano original', total: parcelas.reduce(function (s, x) { return s + x.valor; }, 0) });
  }
  function arquivoAssinado(numero, em, por) {
    return { id: 'ass-' + numero, tipo: 'arquivo', nome: 'Contrato assinado - caso ' + numero + '.pdf', paiId: null, tamanho: 284500 + Number(numero) * 731,
      enviadoEm: em, enviadoPor: por, etiqueta: 'Contrato assinado', protegido: true };
  }
  function k(o) {
    var base = { valorFixo: null, exito: null, plano: null, assinado: null, lancamentos: [], renegociacao: null,
      motivoCancelamento: '', iniciadoEm: null, concluidoEm: null, evolucoes: [], historico: [], arquivos: [] };
    Object.keys(o).forEach(function (x) { base[x] = o[x]; });
    return base;
  }

  var K = [];
  /* 0005 — parcelado já lançado, com parcela parcialmente recebida e uma vencida; com êxito */
  var c5 = k({ id: 5, numero: '0005', clienteId: 2, clienteNome: 'Mariana Duarte Lopes', responsavel: RAFAEL,
    titulo: 'Reclamação trabalhista por horas extras e verbas rescisórias', area: 'Trabalhista', tipo: 'Judicial',
    dataContrato: '2026-04-02', valorFixo: 6000, exito: 30,
    plano: { modo: 'parcelado', total: 6000, qtd: 6, primeiroVencimento: '2026-05-10', parcelas: parcelado(6000, 6, '2026-05-10') },
    assinado: { arquivoId: 'ass-0005', em: '2026-04-03T11:20:00', por: RAFAEL },
    situacao: 'em_andamento', iniciadoEm: '2026-04-06T09:00:00', criadoEm: '2026-04-02T15:10:00',
    evolucoes: [
      { id: 'e1', texto: 'Petição inicial protocolada na 45ª Vara do Trabalho de São Paulo.', autor: RAFAEL, em: '2026-04-15T17:42:00' },
      { id: 'e2', texto: 'Audiência inicial realizada. Sem acordo. Instrução marcada para 20/01/2027.', autor: RAFAEL, em: '2026-09-22T16:05:00' },
      { id: 'e3', texto: 'Cliente enviou os holerites de 2025 que faltavam. Arquivados na pasta do processo.', autor: LUCAS, em: '2026-11-18T10:10:00' }
    ],
    historico: [
      { em: '2026-04-02T15:10:00', por: RAFAEL, texto: 'Caso criado.' },
      { em: '2026-04-03T11:20:00', por: RAFAEL, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' },
      { em: '2026-04-03T11:20:00', por: RAFAEL, texto: 'Cobrança lançada no financeiro: 6 parcelas, total R$ 6.000,00.' },
      { em: '2026-04-06T09:00:00', por: RAFAEL, texto: 'Atendimento iniciado. Situação: Contratado → Em andamento.' }
    ] });
  c5.arquivos = [arquivoAssinado('0005', '2026-04-03T11:20:00', RAFAEL)];
  lancar(c5, c5.plano.parcelas, 'L5a', '2026-04-03T11:20:00', { 1: 1000, 2: 1000, 3: 1000, 4: 1000, 5: 500 });
  K.push(c5);

  /* 0006 — recorrente/mensalista, 12 mensalidades lançadas */
  var c6 = k({ id: 6, numero: '0006', clienteId: 3, clienteNome: 'Transportes Vale Verde Ltda.', responsavel: CAMILA,
    titulo: 'Assessoria jurídica empresarial contínua (contratos e trabalhista preventivo)', area: 'Empresarial', tipo: 'Recorrente/mensalista',
    dataContrato: '2026-01-25',
    plano: { modo: 'recorrente', valor: 2500, periodicidade: 'mensal', dia: 5, inicio: '2026-02-05', fim: '' },
    assinado: { arquivoId: 'ass-0006', em: '2026-01-28T14:00:00', por: CAMILA },
    situacao: 'em_andamento', iniciadoEm: '2026-02-01T09:00:00', criadoEm: '2026-01-25T10:30:00',
    evolucoes: [
      { id: 'e1', texto: 'Revisados os contratos de frete com as 3 transportadoras parceiras.', autor: CAMILA, em: '2026-03-12T18:20:00' },
      { id: 'e2', texto: 'Reunião mensal: orientação sobre banco de horas dos motoristas.', autor: CAMILA, em: '2026-11-07T11:00:00' }
    ],
    historico: [
      { em: '2026-01-25T10:30:00', por: CAMILA, texto: 'Caso criado.' },
      { em: '2026-01-28T14:00:00', por: CAMILA, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' },
      { em: '2026-01-28T14:00:00', por: CAMILA, texto: 'Cobrança lançada no financeiro: 12 mensalidades de R$ 2.500,00.' },
      { em: '2026-02-01T09:00:00', por: CAMILA, texto: 'Atendimento iniciado. Situação: Contratado → Em andamento.' }
    ] });
  c6.arquivos = [arquivoAssinado('0006', '2026-01-28T14:00:00', CAMILA)];
  lancar(c6, recorrente(2500, '2026-02-05', 12, 5), 'L6a', '2026-01-28T14:00:00', { 1: 2500, 2: 2500, 3: 2500, 4: 2500, 5: 2500, 6: 2500, 7: 2500, 8: 2500, 9: 2500 });
  K.push(c6);

  /* 0007 — aguardando assinatura (plano completo, falta o contrato assinado) */
  K.push(k({ id: 7, numero: '0007', clienteId: 4, clienteNome: 'José Roberto Nogueira', responsavel: CAMILA,
    titulo: 'Aposentadoria especial por exposição a ruído', area: 'Previdenciário', tipo: 'Judicial',
    dataContrato: '2026-11-30', valorFixo: 3000, exito: 30,
    plano: { modo: 'parcelado', total: 3000, qtd: 3, primeiroVencimento: '2027-01-15', parcelas: parcelado(3000, 3, '2027-01-15') },
    situacao: 'aguardando_assinatura', criadoEm: '2026-11-30T16:45:00',
    historico: [{ em: '2026-11-30T16:45:00', por: CAMILA, texto: 'Caso criado.' }] }));

  /* 0008 — assinado, aguardando início, lançado, SEM êxito */
  var c8 = k({ id: 8, numero: '0008', clienteId: 8, clienteNome: 'Carla Regina Menezes', responsavel: RAFAEL,
    titulo: 'Divórcio consensual em cartório com partilha de bens', area: 'Família', tipo: 'Extrajudicial',
    dataContrato: '2026-11-18', valorFixo: 4500,
    plano: { modo: 'parcelado', total: 4500, qtd: 3, primeiroVencimento: '2026-12-20', parcelas: parcelado(4500, 3, '2026-12-20') },
    assinado: { arquivoId: 'ass-0008', em: '2026-11-20T10:15:00', por: RAFAEL },
    situacao: 'aguardando_inicio', criadoEm: '2026-11-18T09:40:00',
    historico: [
      { em: '2026-11-18T09:40:00', por: RAFAEL, texto: 'Caso criado.' },
      { em: '2026-11-20T10:15:00', por: RAFAEL, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' },
      { em: '2026-11-20T10:15:00', por: RAFAEL, texto: 'Cobrança lançada no financeiro: 3 parcelas, total R$ 4.500,00.' }
    ] });
  c8.arquivos = [arquivoAssinado('0008', '2026-11-20T10:15:00', RAFAEL)];
  lancar(c8, c8.plano.parcelas, 'L8a', '2026-11-20T10:15:00', {});
  K.push(c8);

  /* 0009 — parcelado em 12x, em dia até novembro, dezembro vencida */
  var c9 = k({ id: 9, numero: '0009', clienteId: 9, clienteNome: 'Construtora Horizonte Sul S/A', responsavel: CAMILA,
    titulo: 'Ação anulatória de débito fiscal (ICMS)', area: 'Tributário', tipo: 'Judicial',
    dataContrato: '2026-05-28', valorFixo: 18000, exito: 15,
    plano: { modo: 'parcelado', total: 18000, qtd: 12, primeiroVencimento: '2026-07-01', parcelas: parcelado(18000, 12, '2026-07-01') },
    assinado: { arquivoId: 'ass-0009', em: '2026-06-01T15:30:00', por: CAMILA },
    situacao: 'em_andamento', iniciadoEm: '2026-06-03T09:00:00', criadoEm: '2026-05-28T11:00:00',
    evolucoes: [{ id: 'e1', texto: 'Ação distribuída. Pedido de tutela para suspender a exigibilidade do crédito.', autor: CAMILA, em: '2026-06-20T19:00:00' }],
    historico: [
      { em: '2026-05-28T11:00:00', por: CAMILA, texto: 'Caso criado.' },
      { em: '2026-06-01T15:30:00', por: CAMILA, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' },
      { em: '2026-06-01T15:30:00', por: CAMILA, texto: 'Cobrança lançada no financeiro: 12 parcelas, total R$ 18.000,00.' },
      { em: '2026-06-03T09:00:00', por: CAMILA, texto: 'Atendimento iniciado. Situação: Contratado → Em andamento.' }
    ] });
  c9.arquivos = [arquivoAssinado('0009', '2026-06-01T15:30:00', CAMILA)];
  lancar(c9, c9.plano.parcelas, 'L9a', '2026-06-01T15:30:00', { 1: 1500, 2: 1500, 3: 1500, 4: 1500, 5: 1500 });
  K.push(c9);

  /* 0010 — assinado, mas plano incompleto (falta o 1º vencimento) */
  var c10 = k({ id: 10, numero: '0010', clienteId: 10, clienteNome: 'João Pedro de Almeida', responsavel: RAFAEL,
    titulo: 'Indenização por danos morais (negativação indevida)', area: 'Cível', tipo: 'Judicial',
    dataContrato: '2026-11-26', valorFixo: 2000, exito: 20,
    plano: { modo: 'parcelado', total: 2000, qtd: 2, primeiroVencimento: '', parcelas: [] },
    assinado: { arquivoId: 'ass-0010', em: '2026-11-28T17:05:00', por: RAFAEL },
    situacao: 'aguardando_inicio', criadoEm: '2026-11-26T14:20:00',
    historico: [
      { em: '2026-11-26T14:20:00', por: RAFAEL, texto: 'Caso criado.' },
      { em: '2026-11-28T17:05:00', por: RAFAEL, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' }
    ] });
  c10.arquivos = [arquivoAssinado('0010', '2026-11-28T17:05:00', RAFAEL)];
  K.push(c10);

  /* 0011 — cancelado: mensalidades abertas canceladas; a parcialmente recebida ficou */
  var c11 = k({ id: 11, numero: '0011', clienteId: 11, clienteNome: 'Clínica Odontológica Sorriso Pleno Ltda', responsavel: CAMILA,
    titulo: 'Assessoria jurídica para clínica (consumidor e contratos com convênios)', area: 'Empresarial', tipo: 'Recorrente/mensalista',
    dataContrato: '2026-07-30',
    plano: { modo: 'recorrente', valor: 1200, periodicidade: 'mensal', dia: 10, inicio: '2026-08-10', fim: '' },
    assinado: { arquivoId: 'ass-0011', em: '2026-08-01T10:00:00', por: CAMILA },
    situacao: 'cancelado', iniciadoEm: '2026-08-03T09:00:00', criadoEm: '2026-07-30T16:00:00',
    motivoCancelamento: 'Cliente encerrou a parceria em novembro/2026.',
    historico: [
      { em: '2026-07-30T16:00:00', por: CAMILA, texto: 'Caso criado.' },
      { em: '2026-08-01T10:00:00', por: CAMILA, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' },
      { em: '2026-08-01T10:00:00', por: CAMILA, texto: 'Cobrança lançada no financeiro: 12 mensalidades de R$ 1.200,00.' },
      { em: '2026-08-03T09:00:00', por: CAMILA, texto: 'Atendimento iniciado. Situação: Contratado → Em andamento.' },
      { em: '2026-11-12T14:30:00', por: CAMILA, texto: 'Caso cancelado. Motivo: Cliente encerrou a parceria em novembro/2026. Situação: Em andamento → Cancelado.' },
      { em: '2026-11-12T14:30:00', por: CAMILA, texto: 'Financeiro: 9 conta(s) cancelada(s). 1 não pôde ser cancelada (parcela 3: já tem recebimento de R$ 400,00).' }
    ] });
  c11.arquivos = [arquivoAssinado('0011', '2026-08-01T10:00:00', CAMILA)];
  lancar(c11, recorrente(1200, '2026-08-10', 12, 10), 'L11a', '2026-08-01T10:00:00', { 1: 1200, 2: 1200, 3: 400 },
    { aPartirDe: '2026-11-01', em: '2026-11-12T14:30:00', motivo: 'Cliente encerrou a parceria em novembro/2026.' });
  K.push(c11);

  /* 0012 — concluído e quitado, sem êxito */
  var c12 = k({ id: 12, numero: '0012', clienteId: 6, clienteNome: 'Ana Beatriz Cavalcanti', responsavel: RAFAEL,
    titulo: 'Consulta e parecer sobre guarda compartilhada', area: 'Família', tipo: 'Consultivo',
    dataContrato: '2026-09-01', valorFixo: 1500,
    plano: { modo: 'parcelado', total: 1500, qtd: 1, primeiroVencimento: '2026-09-15', parcelas: parcelado(1500, 1, '2026-09-15') },
    assinado: { arquivoId: 'ass-0012', em: '2026-09-02T09:30:00', por: RAFAEL },
    situacao: 'concluido', iniciadoEm: '2026-09-03T09:00:00', concluidoEm: '2026-10-30T18:00:00', criadoEm: '2026-09-01T13:00:00',
    evolucoes: [{ id: 'e1', texto: 'Parecer entregue à cliente e explicado em reunião.', autor: RAFAEL, em: '2026-10-30T17:40:00' }],
    historico: [
      { em: '2026-09-01T13:00:00', por: RAFAEL, texto: 'Caso criado.' },
      { em: '2026-09-02T09:30:00', por: RAFAEL, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' },
      { em: '2026-09-02T09:30:00', por: RAFAEL, texto: 'Cobrança lançada no financeiro: 1 parcela, total R$ 1.500,00.' },
      { em: '2026-09-03T09:00:00', por: RAFAEL, texto: 'Atendimento iniciado. Situação: Contratado → Em andamento.' },
      { em: '2026-10-30T18:00:00', por: RAFAEL, texto: 'Caso concluído. Situação: Em andamento → Concluído.' }
    ] });
  c12.arquivos = [arquivoAssinado('0012', '2026-09-02T09:30:00', RAFAEL)];
  lancar(c12, c12.plano.parcelas, 'L12a', '2026-09-02T09:30:00', { 1: 1500 });
  K.push(c12);

  /* ---------- Cobrança em 4 lançamentos (contratual, êxito, sucumbência, cliente) ---------- */
  function grp(pagador, o) {
    var b = { aplica: true, forma: 'parcelado', total: null, qtd: 1, primeiroVencimento: '', parcelas: [], pagador: pagador, formaPagamento: '',
      percentual: null, base: null, sucTipo: 'percentual', rec: { valor: null, periodicidade: 'mensal', dia: 10, inicio: '', fim: '' }, envio: null, cancelados: [] };
    Object.keys(o || {}).forEach(function (x) { b[x] = o[x]; });
    return b;
  }
  function comRecebedor(lista, r) { return lista.map(function (x) { x.recebedor = r; return x; }); }
  var NATUREZAS = { contratual: 'Honorário contratual', exito: 'Honorário contratual de êxito', sucumbencia: 'Honorário sucumbencial', cliente: 'Valor destinado ao cliente' };
  var CURTOS = { contratual: 'Contratual', exito: 'Êxito', sucumbencia: 'Sucumbência', cliente: 'Valor do cliente' };
  /* baixas: { numeroParcela: [valor, data, forma] } */
  function lancarGrupo(contrato, gid, lote, em, por, baixas) {
    var g = contrato.cobranca.grupos[gid];
    g.parcelas.forEach(function (x) {
      var b = (baixas || {})[x.numero];
      var conta = {
        id: 'cr-' + contrato.id + '-' + lote + '-' + x.numero, lote: lote, grupo: gid, natureza: NATUREZAS[gid],
        origem: { tipo: 'Caso', id: contrato.id, grupo: gid, descricao: 'Caso ' + contrato.numero + ' · ' + contrato.clienteNome + ' · ' + CURTOS[gid] },
        tipoValor: gid === 'cliente' ? 'terceiros' : 'receita', recebedor: x.recebedor, clienteId: contrato.clienteId, modalidade: contrato.area,
        numero: x.numero, totalParcelas: g.parcelas.length, valor: x.valor, vencimento: x.vencimento, cancelada: false, criadaEm: em,
        baixas: b ? [{ id: 'b-' + lote + '-' + x.numero, data: b[1], valor: b[0], forma: b[2], obs: '', em: b[1] + 'T16:00:00', por: por, estorno: null }] : [],
        eventos: [{ em: em, por: por, tipo: 'criacao', texto: 'Lançada pelo Contrato ' + contrato.numero + ': R$ ' + x.valor.toFixed(2).replace('.', ',') + '.' }]
          .concat(b ? [{ em: b[1] + 'T16:00:00', por: por, tipo: 'baixa', texto: 'Recebimento de R$ ' + b[0].toFixed(2).replace('.', ',') + ' (' + b[2] + ').' }] : [])
      };
      contas.push(conta);
    });
    g.envio = { lote: lote, em: em, por: por, total: g.parcelas.reduce(function (s, x) { return s + x.valor; }, 0), quantidade: g.parcelas.length };
  }

  /* 0005 — êxito já planejado (rascunho, ainda não enviado) */
  c5.cobrancaExtras = { exito: { aplica: true, percentual: 30, base: 40000, total: 12000, forma: 'parcelado', qtd: 4, primeiroVencimento: '2027-03-10',
    parcelas: comRecebedor(parcelado(12000, 4, '2027-03-10'), 'escritorio'), pagador: 'Cliente', formaPagamento: 'Pix' } };

  /* 0013 — sentença favorável: os 4 lançamentos enviados ao financeiro (exemplo do calendário da conclusão) */
  var c13 = k({ id: 13, numero: '0013', clienteId: 13, clienteNome: 'Marcos Vinícius Teixeira', responsavel: RAFAEL,
    titulo: 'Reclamação trabalhista: adicional de insalubridade e horas extras', area: 'Trabalhista', tipo: 'Judicial',
    dataContrato: '2025-08-12', valorFixo: 2000, exito: 30,
    assinado: { arquivoId: 'ass-0013', em: '2025-08-13T10:00:00', por: RAFAEL },
    situacao: 'em_andamento', iniciadoEm: '2025-08-15T09:00:00', criadoEm: '2025-08-12T15:00:00',
    evolucoes: [{ id: 'e1', texto: 'Sentença de procedência transitada em julgado. Valor líquido do cliente: R$ 10.000,00. Sucumbência de R$ 1.000,00.', autor: RAFAEL, em: '2026-10-20T15:30:00' }],
    historico: [
      { em: '2025-08-12T15:00:00', por: RAFAEL, texto: 'Caso criado.' },
      { em: '2025-08-13T10:00:00', por: RAFAEL, texto: 'Contrato assinado anexado. Situação: Aguardando contrato → Contratado.' },
      { em: '2025-08-13T10:05:00', por: RAFAEL, texto: 'Honorário contratual enviado ao financeiro: 1 parcela(s), total R$ 2.000,00.' },
      { em: '2025-08-15T09:00:00', por: RAFAEL, texto: 'Atendimento iniciado. Situação: Contratado → Em andamento.' },
      { em: '2026-10-21T11:00:00', por: RAFAEL, texto: 'Honorário contratual de êxito enviado ao financeiro: 3 parcela(s), total R$ 3.000,00.' },
      { em: '2026-10-21T11:01:00', por: RAFAEL, texto: 'Honorário sucumbencial enviado ao financeiro: 1 parcela(s), total R$ 1.000,00.' },
      { em: '2026-10-21T11:02:00', por: RAFAEL, texto: 'Valor destinado ao cliente enviado ao financeiro: 5 parcela(s), total R$ 7.000,00.' }
    ] });
  c13.arquivos = [arquivoAssinado('0013', '2025-08-13T10:00:00', RAFAEL)];
  c13.cobranca = { grupos: {
    contratual: grp('Cliente', { forma: 'avista', total: 2000, qtd: 1, primeiroVencimento: '2025-08-20', formaPagamento: 'Pix',
      parcelas: comRecebedor(parcelado(2000, 1, '2025-08-20'), 'escritorio') }),
    exito: grp('Cliente', { percentual: 30, base: 10000, total: 3000, qtd: 3, primeiroVencimento: '2026-11-03', formaPagamento: 'Pix',
      parcelas: comRecebedor(parcelado(3000, 3, '2026-11-03'), 'escritorio') }),
    sucumbencia: grp('Parte contrária', { sucTipo: 'valor', total: 1000, forma: 'avista', qtd: 1, primeiroVencimento: '2026-11-20', formaPagamento: 'Depósito judicial / alvará',
      parcelas: comRecebedor(parcelado(1000, 1, '2026-11-20'), 'escritorio') }),
    cliente: grp('Parte contrária', { total: 7000, qtd: 5, primeiroVencimento: '2026-11-03', formaPagamento: 'Depósito judicial / alvará',
      parcelas: comRecebedor(parcelado(7000, 5, '2026-11-03'), 'cliente') })
  } };
  lancarGrupo(c13, 'contratual', 'L13c', '2025-08-13T10:05:00', RAFAEL, { 1: [2000, '2025-08-20', 'Pix'] });
  lancarGrupo(c13, 'exito', 'L13e', '2026-10-21T11:00:00', RAFAEL, { 1: [1000, '2026-11-03', 'Pix'] });
  lancarGrupo(c13, 'sucumbencia', 'L13s', '2026-10-21T11:01:00', RAFAEL, { 1: [1000, '2026-11-24', 'Depósito judicial / alvará'] });
  lancarGrupo(c13, 'cliente', 'L13k', '2026-10-21T11:02:00', RAFAEL, { 1: [1400, '2026-11-03', 'Depósito judicial / alvará'] });
  K.push(c13);

  /* 0014 — consulta que NÃO FECHOU (o cliente não contratou) — CON-34 */
  K.push(k({ id: 14, numero: '0014', clienteId: 12, clienteNome: 'Fernanda Oliveira de Souza', responsavel: RAFAEL,
    titulo: 'Consulta sobre divórcio e guarda dos filhos', area: 'Família', tipo: 'Consultivo',
    dataContrato: '2026-11-25', situacao: 'nao_fechado', motivoNaoFechado: 'Achou o valor alto; vai procurar a Defensoria.',
    criadoEm: '2026-11-25T15:00:00',
    evolucoes: [{ id: 'e1', texto: 'Reunião inicial: explicadas as opções (consensual em cartório ou judicial). Proposta enviada por e-mail.', autor: RAFAEL, em: '2026-11-25T16:10:00' }],
    historico: [
      { em: '2026-11-25T15:00:00', por: RAFAEL, texto: 'Caso criado.' },
      { em: '2026-12-01T10:20:00', por: RAFAEL, texto: 'Caso marcado como não fechado. Motivo: Achou o valor alto; vai procurar a Defensoria. Situação: Aguardando contrato → Não fechado.' }
    ] }));

  /* 0015 — demanda pequena CONTRATADA SEM DOCUMENTO (aceite por WhatsApp) — CON-33 */
  K.push(k({ id: 15, numero: '0015', clienteId: 15, clienteNome: 'Tech Nova Soluções em Software Eireli', responsavel: CAMILA,
    titulo: 'Notificação extrajudicial a ex-fornecedor por serviço não entregue', area: 'Empresarial', tipo: 'Extrajudicial',
    dataContrato: '2026-12-02', valorFixo: 800,
    assinado: { semDocumento: true, forma: 'whatsapp', obs: 'Cliente aprovou a proposta de R$ 800,00 por WhatsApp em 02/12.', em: '2026-12-02T14:30:00', por: CAMILA },
    situacao: 'aguardando_inicio', criadoEm: '2026-12-02T11:00:00',
    historico: [
      { em: '2026-12-02T11:00:00', por: CAMILA, texto: 'Caso criado.' },
      { em: '2026-12-02T14:30:00', por: CAMILA, texto: 'Contratação confirmada sem documento (aceite por WhatsApp): Cliente aprovou a proposta de R$ 800,00 por WhatsApp em 02/12. Situação: Aguardando contrato → Contratado.' }
    ] }));


  /* CON-36 a CON-38: descrição, outros envolvidos e etiquetas de alguns casos */
  function extras(id, o) { var x = K.filter(function (c) { return c.id === id; })[0]; if (x) Object.keys(o).forEach(function (k2) { x[k2] = o[k2]; }); }
  extras(5, { responsaveis: [RAFAEL, 'Dra. Beatriz Santos'], prioridade: 'alta', descricao: 'Trabalhou 4 anos como operadora de produção, com horas extras habituais sem pagamento. Demitida sem justa causa em jan/2026; verbas rescisórias pagas a menor.',
    envolvidos: [{ nome: 'Metalúrgica Paulista S/A', qualificacao: 'Parte contrária' }, { nome: 'Roberta Alves (ex-colega)', qualificacao: 'Testemunha' }], etiquetas: ['Audiência jan/2027'] });
  extras(7, { descricao: '25 anos como operador de prensa, exposto a ruído acima do limite. Primeiro o pedido no INSS; se negar, ação na Justiça Federal.',
    observacoes: 'Cliente tem os PPPs de duas das três empresas. Falta o da Metalúrgica Campinas.', envolvidos: [{ nome: 'INSS', qualificacao: 'Parte contrária' }], etiquetas: ['INSS', 'Indicação do Sindicato'], responsaveis: [CAMILA, 'Dr. Henrique Lima'], prioridade: 'urgente' });
  extras(8, { envolvidos: [{ nome: 'Paulo Henrique Menezes', qualificacao: 'Cônjuge' }] });
  extras(9, { responsaveis: [CAMILA, 'Dra. Juliana Prado'], envolvidos: [{ nome: 'Estado do Rio Grande do Sul', qualificacao: 'Parte contrária' }] });

  /* ---------- Processos (PRO-xx): sempre dentro de um caso ---------- */
  function proc(o) {
    var base = { tipo: 'judicial', clienteQualificacao: '', envolvidos: [], etiquetas: [], instancia: '1º grau', numeroProcesso: '', juizoNumero: '', vara: '', foro: '',
      orgao: '', acao: '', link: '', objeto: '', valorCausa: null, valorCondenacao: null, distribuidoEm: '', observacoes: '', situacao: 'ativo', historico: [] };
    Object.keys(o).forEach(function (x) { base[x] = o[x]; });
    if (!base.historico.length) base.historico = [{ em: base.criadoEm, por: base.responsavel, texto: 'Processo cadastrado.' }];
    return base;
  }
  window.NJ_MOCK.processos = [
    proc({ id: 1, casoId: 5, titulo: 'Reclamação trabalhista: horas extras e verbas rescisórias', clienteQualificacao: 'Reclamante', responsavel: RAFAEL,
      envolvidos: [{ nome: 'Metalúrgica Paulista S/A', qualificacao: 'Reclamado' }],
      numeroProcesso: '10023451220265020045', juizoNumero: '45ª', vara: 'Vara do Trabalho', foro: 'Fórum Trabalhista Ruy Barbosa (São Paulo)',
      acao: 'Reclamação trabalhista', link: 'https://pje.trt2.jus.br/consultaprocessual/', objeto: 'Horas extras habituais, reflexos e diferenças de verbas rescisórias.',
      valorCausa: 40000, distribuidoEm: '2026-04-15', criadoEm: '2026-04-15T17:40:00' }),
    proc({ id: 2, casoId: 7, tipo: 'extrajudicial', titulo: 'Pedido de aposentadoria especial no INSS', clienteQualificacao: 'Requerente', responsavel: CAMILA,
      orgao: 'INSS · Agência Campinas Centro', acao: 'Requerimento administrativo', objeto: 'Aposentadoria especial (25 anos de exposição a ruído).',
      distribuidoEm: '2026-12-01', criadoEm: '2026-12-01T10:00:00', etiquetas: ['INSS'] }),
    proc({ id: 3, casoId: 7, titulo: 'Ação de aposentadoria especial (se o INSS negar)', clienteQualificacao: 'Autor', responsaveis: [CAMILA, 'Dr. Henrique Lima'], responsavel: CAMILA,
      envolvidos: [{ nome: 'INSS', qualificacao: 'Réu' }], vara: 'Vara Federal', foro: 'Justiça Federal · Subseção de Campinas', acao: 'Procedimento comum',
      observacoes: 'Ainda não distribuída: aguarda a resposta do pedido administrativo.', criadoEm: '2026-12-01T10:05:00' }),
    proc({ id: 4, casoId: 8, tipo: 'extrajudicial', titulo: 'Escritura de divórcio consensual com partilha', clienteQualificacao: 'Requerente', responsavel: RAFAEL,
      envolvidos: [{ nome: 'Paulo Henrique Menezes', qualificacao: 'Cônjuge' }], orgao: '2º Tabelionato de Notas de Curitiba', acao: 'Divórcio extrajudicial',
      criadoEm: '2026-10-08T09:30:00' }),
    proc({ id: 5, casoId: 9, titulo: 'Ação anulatória de débito fiscal (ICMS)', clienteQualificacao: 'Autor', responsavel: CAMILA,
      envolvidos: [{ nome: 'Estado do Rio Grande do Sul', qualificacao: 'Réu' }],
      numeroProcesso: '50123456720268210001', juizoNumero: '3ª', vara: 'Vara da Fazenda Pública', foro: 'Foro Central de Porto Alegre', acao: 'Ação anulatória',
      valorCausa: 185000, distribuidoEm: '2026-03-02', criadoEm: '2026-03-02T16:00:00' }),
    proc({ id: 6, casoId: 13, titulo: 'Reclamação trabalhista: insalubridade e horas extras', clienteQualificacao: 'Reclamante', responsavel: RAFAEL,
      envolvidos: [{ nome: 'Frigorífico Boa Mesa Ltda.', qualificacao: 'Reclamado' }],
      numeroProcesso: '00109874420255020011', juizoNumero: '11ª', vara: 'Vara do Trabalho', foro: 'Fórum Trabalhista Ruy Barbosa (São Paulo)', acao: 'Reclamação trabalhista',
      valorCausa: 32000, valorCondenacao: 11000, distribuidoEm: '2025-08-20', criadoEm: '2025-08-20T14:00:00',
      observacoes: 'Sentença transitada em julgado em out/2026. Valor líquido do cliente: R$ 10.000,00; sucumbência: R$ 1.000,00.' })
  ];

  K.forEach(function (x) { delete x.clienteNome; });
  window.NJ_MOCK.contratos = K;
  window.NJ_MOCK.contasReceber = contas;
  window.NJ_MOCK.proximoNumeroContrato = 16;

  /* ---------- Financeiro: exemplos do laboratório (FinancialModule), relativos à data de hoje ----------
     Recorrência ativa com retroativos e antecipação, conta parcelada (quitada/vencida/parcial/aberta),
     conta à vista, recorrência encerrada e contas a pagar. Chamado por financeiro-api.js na primeira
     abertura (e depois de "Restaurar dados de exemplo"). As contas dos casos vêm de "contasReceber" acima. */
  window.NJ_MOCK.financeiroExemplo = function (h) {
    var hoje = h.hoje, ev = [], contas = [], titulos = [], recebimentos = [], recorrencias = [];
    var CAMILA_ = 'Dra. Camila Ferreira';
    function venc(mes, dia) { return h.diaNoMes(h.somarMeses(h.primeiroDoMes(hoje), mes), dia || 10); }
    function em(data, hora) { return (data > hoje ? hoje : data) + 'T' + (hora || '10:00:00'); }
    function evt(acao, detalhe, escopo, quando) { var e = { id: 'EV-EX' + (ev.length + 1), em: quando, acao: acao, detalhe: detalhe, por: CAMILA_ }; Object.keys(escopo).forEach(function (k) { e[k] = escopo[k]; }); ev.push(e); }
    function brl(v) { return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    function br(d) { return d.split('-').reverse().join('/'); }
    function conta(o, parcelas) {
      var c = { id: o.id, fluxo: o.fluxo || 'receber', descricao: o.descricao, pessoa: o.pessoa, clienteId: o.clienteId || null, criadaEm: o.criadaEm,
        origemCadastro: o.origemCadastro || (parcelas.length > 1 ? 'Gerador de parcelas' : 'Cadastro direto'), recorrenciaId: o.recorrenciaId || null,
        ocorrenciaChave: o.ocorrenciaChave || null, modalidadePadrao: o.modalidade };
      if (o.ocorrenciaVencimento) c.ocorrenciaVencimento = o.ocorrenciaVencimento;
      contas.push(c);
      evt(o.recorrenciaId ? 'Conta gerada por recorrência' : 'Conta criada', o.recorrenciaId ? c.origemCadastro : o.descricao + ' · ' + parcelas.length + ' título(s)', { contaId: c.id }, em(o.criadaEm, '09:00:00'));
      parcelas.forEach(function (p, i) {
        var t = { id: c.id.replace('CT-', 'T-') + '-' + (i + 1), contaId: c.id, numero: i + 1, valor: p.valor, vencimento: p.venc, modalidade: o.modalidade, cancelado: false };
        titulos.push(t);
        evt('Título criado', brl(t.valor) + ' · Vencimento ' + br(t.vencimento), { contaId: c.id, tituloId: t.id }, em(o.criadaEm, '09:01:00'));
        if (p.pago) {
          var pg = { id: t.id.replace('T-', 'PG-'), tituloId: t.id, valor: p.pago, data: p.data, forma: p.forma || '', em: em(p.data, '15:30:00'), por: CAMILA_ };
          recebimentos.push(pg);
          evt((c.fluxo === 'pagar' ? 'Pagamento' : 'Recebimento') + ' registrado', pg.id + ' · ' + brl(pg.valor) + ' · Data efetiva ' + br(pg.data) + (pg.forma ? ' · ' + pg.forma : ''), { contaId: c.id, tituloId: t.id }, pg.em);
        }
      });
      return c;
    }
    function recorrencia(r, criadaEm) {
      r.inicioAutomatico = hoje; r.encerradaEm = r.encerradaEm || ''; r.motivoEncerramento = r.motivoEncerramento || ''; r.encerramentoProgramado = ''; r.criadaEm = criadaEm;
      r.terminoVigencia = r.terminoVigencia || ''; r.proximaRevisao = r.proximaRevisao || '';
      recorrencias.push(r);
      evt('Recorrência criada', r.periodicidade + ' · ' + brl(r.valor) + ' · Primeiro vencimento ' + br(r.primeiroVencimento), { recorrenciaId: r.id }, em(criadaEm, '08:30:00'));
      return r;
    }
    function gerada(r, n, vencimento, origemCadastro, pago) {
      var id = 'CT-' + r.id.replace('REC-', '') + '-' + n;
      conta({ id: id, fluxo: r.fluxo, descricao: r.descricao, pessoa: r.pessoa, clienteId: r.clienteId, criadaEm: vencimento < hoje ? vencimento : hoje, origemCadastro: origemCadastro,
        recorrenciaId: r.id, ocorrenciaChave: r.id + '#' + n, ocorrenciaVencimento: vencimento, modalidade: r.modalidade }, [{ valor: r.valor, venc: vencimento, pago: pago && pago.valor, data: pago && pago.data, forma: pago && pago.forma }]);
      evt('Ocorrência gerada', id + ' · ' + origemCadastro + ' · Vencimento ' + br(vencimento), { recorrenciaId: r.id }, em(vencimento < hoje ? vencimento : hoje, '09:02:00'));
    }

    /* A receber — assessoria mensal: duas retroativas pagas e uma antecipada */
    var r1 = recorrencia({ id: 'REC-EXASSES', fluxo: 'receber', pessoa: 'Transportes Vale Verde Ltda.', clienteId: 3, descricao: 'Assessoria jurídica mensal', valor: 4500,
      primeiroVencimento: venc(-2), periodicidade: 'Mensal', modalidade: 'Assessoria mensal', proximaRevisao: venc(6, 1) }, venc(-2, 1));
    gerada(r1, 0, venc(-2), 'Retroativo no cadastro', { valor: 4500, data: venc(-2, 12), forma: 'Pix' });
    gerada(r1, 1, venc(-1), 'Retroativo no cadastro', { valor: 4500, data: venc(-1, 11), forma: 'Transferência bancária' });
    var mesAntecipado = venc(0) > hoje ? 0 : 1;
    gerada(r1, 2 + mesAntecipado, venc(mesAntecipado), 'Antecipação', { valor: 4500, data: hoje, forma: 'Pix' });

    /* A receber — conta parcelada em 4 títulos: quitado, vencido, parcial e a vencer */
    conta({ id: 'CT-EXPARC', descricao: 'Honorários — consultoria trabalhista preventiva', pessoa: 'Padaria Estrela do Bairro ME', clienteId: 5, criadaEm: venc(-3, 3), modalidade: 'Honorários' }, [
      { valor: 3000, venc: venc(-2), pago: 3000, data: venc(-2, 15), forma: 'Boleto' },
      { valor: 3000, venc: venc(-1) },
      { valor: 3000, venc: venc(0), pago: 1200, data: hoje, forma: 'Pix' },
      { valor: 3000, venc: venc(1) }
    ]);
    /* A receber — reembolso à vista, já recebido */
    conta({ id: 'CT-EXREEMB', descricao: 'Reembolso de custas e diligências', pessoa: 'Construtora Horizonte Sul S/A', clienteId: 9, criadaEm: venc(0, 2) > hoje ? hoje : venc(0, 2), modalidade: 'Reembolso de despesas' }, [
      { valor: 850, venc: venc(0, 5), pago: 850, data: hoje, forma: 'Pix' }
    ]);
    /* A receber — recorrência trimestral encerrada manualmente */
    var r2 = recorrencia({ id: 'REC-EXTRIM', fluxo: 'receber', pessoa: 'Tech Nova Soluções em Software Eireli', clienteId: 15, descricao: 'Consultoria societária trimestral', valor: 9000,
      primeiroVencimento: venc(-6), periodicidade: 'Trimestral', modalidade: 'Honorários', encerradaEm: venc(-1, 20), motivoEncerramento: 'Manual' }, venc(-6, 1));
    gerada(r2, 0, venc(-6), 'Retroativo no cadastro', { valor: 9000, data: h.somarDias(venc(-6), 5), forma: 'Transferência bancária' });
    gerada(r2, 1, venc(-3), 'Retroativo no cadastro', { valor: 9000, data: h.somarDias(venc(-3), 5), forma: 'Transferência bancária' });
    evt('Recorrência encerrada', 'Data de encerramento · ' + br(venc(-1, 20)), { recorrenciaId: r2.id }, em(venc(-1, 20), '17:00:00'));

    /* A pagar — aluguel mensal, custas vencidas e software pago */
    var r3 = recorrencia({ id: 'REC-EXALUG', fluxo: 'pagar', pessoa: 'Imobiliária Horizonte', descricao: 'Aluguel da sala', valor: 3200,
      primeiroVencimento: venc(-2, 20), periodicidade: 'Mensal', modalidade: 'Aluguel' }, venc(-2, 1));
    gerada(r3, 0, venc(-2, 20), 'Retroativo no cadastro', { valor: 3200, data: venc(-2, 20), forma: 'Transferência bancária' });
    gerada(r3, 1, venc(-1, 20), 'Retroativo no cadastro');
    gerada(r3, 2, venc(0, 20), 'Retroativo no cadastro');
    conta({ id: 'CT-EXCUSTAS', fluxo: 'pagar', descricao: 'Custas de distribuição', pessoa: 'Cartório do 2º Ofício', criadaEm: venc(-1, 2), modalidade: 'Custas' }, [{ valor: 640, venc: venc(-1, 8) }]);
    conta({ id: 'CT-EXSOFT', fluxo: 'pagar', descricao: 'Assinatura do sistema jurídico', pessoa: 'Nuvem Jurídica Ltda', criadaEm: venc(0, 1) > hoje ? hoje : venc(0, 1), modalidade: 'Software' },
      [{ valor: 890, venc: venc(0, 3), pago: 890, data: venc(0, 3) > hoje ? hoje : venc(0, 3), forma: 'Cartão de crédito' }]);

    ev.sort(function (a, b) { return String(b.em).localeCompare(String(a.em)); });
    return { contas: contas, titulos: titulos, recebimentos: recebimentos, recorrencias: recorrencias, eventos: ev };
  };
})();
