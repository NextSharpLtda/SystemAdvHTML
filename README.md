# SystemAdvHTML — protótipo NextJuri

Protótipo navegável do sistema de gestão para escritórios de advocacia NextJuri, feito em HTML, CSS e JavaScript puros
(sem framework, sem build). Serve para definir visual, navegação e regras antes da implementação em C# .NET Blazor / MudBlazor.

## Como abrir
- **No computador:** dê dois cliques em `index.html`.
- **No GitHub Pages:** abra o endereço do Pages deste repositório.

Os dados são fictícios e ficam só no navegador (localStorage). No menu **Perfil** há "Restaurar dados de exemplo" e "Zerar todos os dados".

## Pastas
- `index.html` — casca do sistema (menu, abas)
- `paginas/` — telas (clientes, casos e processos, contas a receber, contas a pagar e recorrências)
- `documentacao/` — diagrama de arquitetura e fluxos (drawio e svg)
- `assets/css`, `assets/js` — estilos e lógica compartilhada
- `regras-de-negocio/` — regras com códigos (CLI, CON, PRO, GER, ACE, FIN); comece por `00-indice-e-mapa.md`
- `identidade-visual-nextjuri.md` — guia visual
