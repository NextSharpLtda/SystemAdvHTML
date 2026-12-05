# NextJuri — Identidade visual

Extraído em 02/12/2026 do sistema atual (SystemAdv): tema MudBlazor em `MainLayout.razor`, variáveis em `wwwroot/horizon.css` e o guia `adv_jur_dico_design_system_guia_codex_light_dark.md`. Quando o guia e o código divergiam, **vale o que está implementado** (anotado nos pontos em que isso acontece).

Inspiração: **SAP Fiori / Horizon**: sistema corporativo, denso em informação, calmo, sem fundo branco ofuscante, com o laranja reservado ao que importa.

---

## 1. Marca

| Arquivo | Uso |
|---|---|
| `NextJuri_Logo_Transparent.png` | Logo completo (símbolo + "NextJuri"), fundo transparente. Cabeçalho da sidebar e telas de login. |
| `NextJuri_Logo_So_Texto.png` | Só o texto. Barra superior no celular (132 × 34 px no máximo). |
| `NextJuri_Icone_Nav.png` | Só o símbolo "N". Favicon, sidebar recolhida, avatares da marca. |

- **Símbolo:** um "N" formado por duas fitas dobradas, a da esquerda em **grafite** (degradê `#8A93A3` → `#4B5363`) e a da direita em **laranja** (degradê `#FFA733` → `#F97316`).
- **Logotipo:** "Next" em grafite `#5B6678` e "Juri" em laranja `#F97316`, sans-serif geométrica e pesada.
- **Área de respiro:** pelo menos a altura do "N" em volta do logo.
- **Não fazer:** trocar as cores, aplicar o logo laranja sobre fundo laranja ou colocar sombra/contorno.
- **Ajuste pendente:** o PNG atual tem pontinhos vermelhos soltos à direita do "Juri", restos do recorte do fundo. Vale limpar ou vetorizar (SVG) no projeto novo.
- **Assinatura:** o rodapé da sidebar mantém o crédito "NextSharp" (`NextSharp.png`).

---

## 2. Princípios

1. **Densidade sem poluição.** Muita informação por tela, com separadores sutis e hierarquia tipográfica clara.
2. **Laranja só para o que importa:** botão principal, item ativo do menu, foco e paginação. Ícones e estados neutros ficam em cinza.
3. **Azul só para links e foco de campos.**
4. **Cor de status só quando há status real** (ativo, atenção, erro). Cards de indicador não usam ícone colorido.
5. **Sem branco puro no tema claro.** O fundo é cinza-azulado frio, para não cansar a vista.
6. **Mesma linguagem nos dois temas.** Claro e escuro trocam só os tokens; layout e componentes são os mesmos.

---

## 3. Cores

### 3.1 Marca e semânticas

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `primary` | `#F97316` | `#F97316` | Botão principal, item ativo, foco de destaque |
| `primary-hover` | `#EA580C` | `#EA580C` | Hover do botão principal |
| `primary-light` | `#FB923C` | `#FB923C` | Texto ativo no escuro, variações |
| `on-primary` | `#FFFFFF` | `#FFFFFF` | Texto sobre o laranja |
| `link` / `focus` | `#2563EB` | `#3B82F6` | Links e borda de foco |
| `success` | `#15803D` (texto `#047857`, fundo `#DCFCE7`) | texto `#34D399` | Ativo, confirmado |
| `warning` | `#B45309` (texto `#92400E`, fundo `#FEF3C7`) | texto `#FDE68A` | Atenção, pendente |
| `danger` | `#DC2626` (texto `#B91C1C`, fundo `#FEE2E2`) | texto `#FCA5A5` | Erro, inativo, excluir, contadores |
| `info` | `#2563EB` (fundo `#E0F2FE`) | `#3B82F6` | Informação |

### 3.2 Superfícies e texto

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `canvas` | `#E9ECF1` | `#12151C` | Fundo da página |
| `sidebar` | `#F2F4F7` | `#0F1218` | Menu lateral |
| `surface` | `#F8F9FB` | `#1A1E27` | Cards, painéis, modais |
| `subtle` | `#F2F4F7` | `#1F2430` | Campos, filtros, blocos internos |
| `table-header` | `#EEF1F5` | `#1F2430` | Cabeçalho de tabela |
| `border` | `#D9DEE6` | `#262B36` | Divisores e bordas |
| `text` | `#1E293B` | `#E6E9EF` | Títulos, valores, conteúdo |
| `text-secondary` | `#5B6678` | `#9AA3B2` | Rótulos, subtítulos, ícones neutros |
| `active-bg` | `#FDEBDC` | `rgba(249,115,22,.12)` | Fundo do item de menu ativo |
| `active-text` | `#C2410C` | `#FB923C` | Texto/ícone do item ativo |
| `hover` | `rgba(15,23,42,.05)` | `rgba(255,255,255,.06)` | Hover de linhas e itens |
| `tooltip` | fundo `#2A3140`, texto `#F8FAFC` | igual | Dicas (tooltip), nos dois temas |
| `shadow` | `0 1px 2px rgba(15,23,42,.08)` | `0 1px 2px rgba(15,23,42,.06)` | Sombra de cards e modais |

> O guia antigo citava, no tema claro, fundo `#F5F6F8` e cards brancos. **O sistema usa `#E9ECF1` e `#F8F9FB`**, que é o correto.

---

## 4. Tipografia

- **Fonte:** `IBM Plex Sans` (Google Fonts, pesos 400, 500, 600 e 700). Alternativas: `Inter`, `-apple-system`, `Segoe UI`, `Roboto`, `sans-serif`.
- **Escala:**

| Papel | Tamanho | Peso | Detalhe |
|---|---|---|---|
| Título da página | 28 px | 700 | `letter-spacing: -0.02em` |
| Subtítulo da página | 13–14 px | 400 | cor `text-secondary` |
| Título de seção/card | 16–18 px | 600 | |
| Rótulo de seção em formulário | 11 px | 600 | MAIÚSCULAS, `letter-spacing: .06em`, linha inferior |
| Rótulo de grupo da sidebar | 11 px | 700 | MAIÚSCULAS, `letter-spacing: .05em` |
| Cabeçalho de tabela | 12 px | 600 | MAIÚSCULAS, `letter-spacing: .04em`, cor `text-secondary` |
| Conteúdo / célula | 13–14 px | 400–500 | |
| Item da sidebar | 13 px | 400 | |
| Legenda / metadado | 11–12 px | 400 | |
| Valor de indicador (KPI) | 24 px | 700 | |

---

## 5. Forma, espaço e movimento

- **Cantos:** cards, painéis e modais com 12 px; botões, itens de menu e campos com 6 px; controle segmentado com 8 px (por fora) e 6 px (por dentro); chips e contadores arredondados por completo.
- **Espaçamento:** base de 4 px. Modais com 20–24 px de respiro; 16 px entre linhas de formulário; 12 px entre itens de lista.
- **Alturas:** campos de 40 px; linha de tabela de 44 px; cabeçalho de tabela de 40 px; item da sidebar de 40 px; botões do controle segmentado de 32 px.
- **Bordas:** cards sem borda forte; usar só a sombra sutil e a cor da superfície. Divisores com 1 px na cor `border`.
- **Movimento:** discreto. Só o sino de atenção (balanço) e o contador pendente (pulso) se animam, e as animações são desligadas para quem pede menos movimento (`prefers-reduced-motion`).

---

## 6. Layout e responsividade

| Largura | Comportamento |
|---|---|
| ≥ 1280 px | Sidebar fixa de **260 px**, recolhível (o estado fica salvo no navegador); tabelas em modo desktop |
| 960–1279 px | Sem espaço lateral reservado: menu em gaveta sobre o conteúdo; tabelas empilhadas (cada célula com rótulo) |
| < 960 px | Barra superior fixa de 52 px com menu, logo só texto e notificações |
| < 600 px | Modais em tela cheia, sem cantos arredondados |

- **Sidebar:** cabeçalho com o logo, grupos com rótulo em maiúsculas, itens com ícone neutro. Só o item ativo fica laranja (fundo `active-bg`, texto `active-text`). No rodapé, o perfil do usuário e o crédito NextSharp, sobre o fundo do canvas.
- O menu é montado pelas permissões do usuário; esconder um item não substitui a proteção da API.

### Área de trabalho com abas (definido em 03/12/2026)
- Barra superior no fundo `sidebar`, com as **abas abertas** entre o botão do menu e os botões da direita (perfil, tema, notificações).
- **Aba:** ícone do módulo (18 px), título com reticências (até ~220 px), "×" para fechar; cantos de 8 px só em cima.
  - inativa: sem fundo, texto `text-secondary`; hover `hover`;
  - **ativa:** fundo `canvas` (emenda com a tela abaixo), borda `border`, texto `text`, ícone `active-text` e **traço laranja de 2 px no topo**;
  - alterações não salvas: bolinha âmbar de 8 px antes do "×".
- < 960 px: a barra de abas desce para uma linha própria, abaixo da barra superior.
- No MudBlazor: `MudTabs` com abas fecháveis no `MainLayout`, mantendo o estado de cada tela.

---

## 7. Componentes

### Cabeçalho da página
Título (28 px, negrito) e uma linha de resumo em `text-secondary` (ex.: "12 cliente(s) · 10 ativo(s) · 2 inativo(s)"). Ações à direita: o botão principal laranja e os secundários com contorno. Em páginas de detalhe, a trilha (breadcrumb) vem acima.

### Botões
- **Principal:** laranja preenchido, texto branco, um por área. Ex.: "Novo cliente", "Salvar alterações".
- **Secundário:** com contorno neutro. Ex.: "Voltar", "Cancelar", "Nova pasta".
- **Texto:** ações de baixa ênfase. Ex.: "Limpar", "Tentar novamente".
- **Destrutivo:** item de menu ou texto em `danger`, sempre com confirmação.
- Mostrar estado de carregando ("Salvando...") e desativar o botão durante a ação.

### Cards de indicador (KPI)
Grade de 4 colunas no desktop. Rótulo pequeno em `text-secondary`, valor de 24 px em negrito e uma legenda de 11 px. Ícone neutro, sem círculo colorido.

### Tabela
Fundo `surface`, cabeçalho `table-header` em maiúsculas, linhas de 44 px com divisor de 1 px, hover `hover` e linha clicável com cursor de mão. Ações no fim da linha: ver (olho) e menu "⋮". Abaixo de 1280 px, a tabela vira lista empilhada com o rótulo de cada célula. Paginação à direita.

### Filtros
Campo de busca com lupa ("Nome, CPF/CNPJ, telefone ou e-mail"), seletor de situação e "Limpar" quando há filtro ativo.

### Selo de status
Chip pequeno (11 px, peso 500), sem borda, em três tons:
- **neutro:** fundo `subtle`, texto `text-secondary`;
- **atenção:** `warning` com fundo a 12%;
- **perigo:** `danger` com fundo a 12%.

Regra: cor só para o que pede atenção (ex.: "Aguardando início") ou foge do normal (ex.: "Cancelado"); o resto fica neutro.

### Controle segmentado
Para alternar visualizações (ex.: "Pipeline | Follow-ups"). Fundo `subtle`; o segmento ativo fica `surface` com sombra, **em cor neutra** (o laranja fica para a ação principal). O segmento com pendência ganha texto em `danger`, sino animado e contador.

### Contador (badge)
Círculo de 18 px, fundo `danger`, número branco de 10 px em negrito. Usado em notificações e pendências. Pode pulsar quando exige ação.

### Modal (diálogo)
- Largura de até 720 px (800 px na versão larga), cantos de 12 px e altura máxima de 90% da tela.
- **Cabeçalho:** título, subtítulo e botão fechar, com linha inferior.
- **Conteúdo:** com rolagem e seções separadas por rótulos em maiúsculas de 11 px.
- **Rodapé:** fixo, com linha superior, "Cancelar" à esquerda e ação principal laranja à direita.
- Só fecha depois de salvar com sucesso; em caso de erro, mantém o que foi digitado.

### Página de cadastro (em vez de modal)
Para cadastros grandes (ex.: cliente):
- abre em modo leitura (rótulo pequeno + valor em texto) com botão "Editar";
- em edição, "Cancelar" e "Salvar";
- topo com foto/ícone, nome, status e tipo;
- conteúdo em abas;
- abas indisponíveis ficam cinza e explicam por quê numa dica (tooltip).

### Alertas (MessageStrip)
Faixa com ícone, título opcional em maiúsculas e texto: informação (azul), atenção (âmbar), erro (vermelho) e sucesso (verde). No tema claro, atenção = fundo `#FFFBEB`, borda `#FDE68A` e texto `#92400E`. Ex.: "PERFIL RESTRITO — Utilize o menu lateral para acessar somente as áreas disponibilizadas para o seu perfil de acesso."

### Área de envio de arquivo
Caixa com borda tracejada, fundo `subtle`, botão "Selecionar arquivos" e a legenda dos formatos e limites ("PDF, Word, Excel, PowerPoint, JPG ou PNG · até 10 MB").

### Estado vazio
Ícone neutro grande, frase curta centralizada em `text-secondary` e, se fizer sentido, a ação para começar.

### Notificações rápidas (snackbar)
Canto da tela. Verde para sucesso ("Cliente cadastrado com sucesso."), âmbar para aviso e vermelho para erro. Mensagem curta, em português.

---

## 8. Ícones

**Material Icons** (preenchidos), em cor neutra (`text-secondary`), com 20 px na interface e 24 px nos destaques. Exemplos em uso: pessoa/empresa (tipo de cliente), pasta (arquivos), martelo (processos), descrição (contratos), câmera (foto), lupa (busca), olho (ver), três pontos (mais ações), lixeira (excluir), cadeado (protegido).

---

## 9. Texto da interface

- Português do Brasil, frases curtas e diretas, no tom de quem fala com o advogado e não com o técnico.
- Botões com verbo: "Salvar alterações", "Enviar arquivos", "Converter lead em cliente".
- Erros dizem o que fazer: "O CPF deve conter exatamente 11 dígitos." (nunca mensagens técnicas ou em inglês).
- Confirmações de exclusão dizem a consequência: "O arquivo será apagado definitivamente. O registro da exclusão fica no histórico."
- Campos opcionais com "(opcional)" no rótulo; obrigatórios com mensagem própria quando vazios.
- Máscaras só na exibição: CPF `000.000.000-00`, CNPJ `00.000.000/0000-00`, celular `(00) 0 0000-0000`, telefone `(00) 0000-0000`, CEP `00000-000`.
- Datas `dd/MM/yyyy` e data e hora "dd/MM/yyyy às HH:mm", no horário de Brasília; dinheiro em `R$ 1.234,56`.

---

## 10. Variáveis CSS prontas

```css
:root, .theme-light {
  --nj-primary: #F97316; --nj-primary-hover: #EA580C; --nj-primary-light: #FB923C; --nj-on-primary: #FFFFFF;
  --nj-canvas: #E9ECF1; --nj-sidebar: #F2F4F7; --nj-surface: #F8F9FB; --nj-subtle: #F2F4F7;
  --nj-table-header: #EEF1F5; --nj-border: #D9DEE6;
  --nj-text: #1E293B; --nj-text-secondary: #5B6678;
  --nj-active-bg: #FDEBDC; --nj-active-text: #C2410C; --nj-hover: rgba(15,23,42,.05);
  --nj-link: #2563EB; --nj-focus: #2563EB;
  --nj-success: #047857; --nj-warning: #92400E; --nj-danger: #B91C1C;
  --nj-tooltip-bg: #2A3140; --nj-tooltip-text: #F8FAFC;
  --nj-shadow: 0 1px 2px rgba(15,23,42,.08);
  --nj-radius-card: 12px; --nj-radius-control: 6px;
  --nj-font: 'IBM Plex Sans', 'Inter', -apple-system, 'Segoe UI', Roboto, sans-serif;
  color-scheme: light;
}
.theme-dark {
  --nj-canvas: #12151C; --nj-sidebar: #0F1218; --nj-surface: #1A1E27; --nj-subtle: #1F2430;
  --nj-table-header: #1F2430; --nj-border: #262B36;
  --nj-text: #E6E9EF; --nj-text-secondary: #9AA3B2;
  --nj-active-bg: rgba(249,115,22,.12); --nj-active-text: #FB923C; --nj-hover: rgba(255,255,255,.06);
  --nj-link: #3B82F6; --nj-focus: #3B82F6;
  --nj-success: #34D399; --nj-warning: #FDE68A; --nj-danger: #FCA5A5;
  --nj-shadow: 0 1px 2px rgba(15,23,42,.06);
  color-scheme: dark;
}
```

## 11. Tailwind (se o projeto novo usar)

```js
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#F97316', hover: '#EA580C', light: '#FB923C' },
        light: { canvas: '#E9ECF1', sidebar: '#F2F4F7', surface: '#F8F9FB', subtle: '#F2F4F7', header: '#EEF1F5',
                 border: '#D9DEE6', text: '#1E293B', secondary: '#5B6678', active: '#FDEBDC', 'active-text': '#C2410C' },
        dark:  { canvas: '#12151C', sidebar: '#0F1218', surface: '#1A1E27', subtle: '#1F2430', header: '#1F2430',
                 border: '#262B36', text: '#E6E9EF', secondary: '#9AA3B2', 'active-text': '#FB923C' },
      },
      fontFamily: { sans: ['IBM Plex Sans', 'Inter', 'sans-serif'] },
      borderRadius: { card: '12px', control: '6px' },
    },
  },
};
```

## 12. Tema MudBlazor (se o projeto novo continuar em Blazor)

Valores exatos do `MudTheme` atual. Tema claro: Primary `#F97316` (Darken `#EA580C`, Lighten `#FB923C`), Secondary `#5B6678`, Background `#E9ECF1`, Surface `#F8F9FB`, Drawer `#F2F4F7`, TextPrimary `#1E293B`, TextSecondary `#5B6678`, Divider/Lines `#D9DEE6`, TableHover `#EEF1F5`, Success `#15803D`, Warning `#B45309`, Error `#DC2626`, Info `#2563EB`. Tema escuro: Primary `#F97316`, Secondary `#9AA3B2`, Background `#12151C`, Surface `#1A1E27`, Drawer `#0F1218`, TextPrimary `#E6E9EF`, TextSecondary `#9AA3B2`, Divider `#262B36`. Gaveta lateral de 260 px.
