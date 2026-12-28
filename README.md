# n_mapa_mental

Aplicativo de mapas mentais que roda **localmente no navegador**: não tem servidor, não exige instalação nem internet. Os mapas são salvos no próprio navegador e podem ser exportados ou importados como arquivo.

## Para quem só vai usar

1. Gere o arquivo único com `npm run build`, ou pegue um `n_mapa_mental.html` já gerado.
2. Abra `dist/n_mapa_mental.html` com dois cliques (Edge ou Chrome).
3. Faça **⋯ → Backup de todos os mapas** com frequência e guarde o `.json` no OneDrive.

> Os mapas ficam no armazenamento do navegador **por endereço**. O mesmo app aberto por outro caminho
> (outra pasta ou `localhost`) começa vazio. Para levar os mapas de um lugar para outro, use
> **Backup** de um lado e **Importar → Restaurar backup** do outro.

## Desenvolvimento

Pré-requisitos: Node.js 20+ e VS Code (aceite as extensões recomendadas ao abrir a pasta).

```powershell
npm install        # uma vez
npm run dev        # http://localhost:5173 com recarga automática
```

| Script            | O que faz                                                               |
| ----------------- | ----------------------------------------------------------------------- |
| `npm run dev`     | Servidor de desenvolvimento (Vite)                                      |
| `npm run build`   | Gera `dist/n_mapa_mental.html`, um arquivo único com JS e CSS embutidos |
| `npm run preview` | Serve o build para conferência                                          |
| `npm test`        | Testes unitários (Vitest)                                               |
| `npm run lint`    | ESLint (`lint:fix` corrige o que for automático)                        |
| `npm run format`  | Prettier em todo o projeto                                              |
| `npm run check`   | Lint + formatação + testes + build: rode antes de entregar              |

No VS Code:

- **F5 → "Depurar no Edge (Vite)"** sobe o servidor e abre o app com breakpoints no código-fonte.
- **Ctrl+Shift+B** gera o build.
- Os testes aparecem na aba _Testing_ (extensão Vitest).

## Estrutura

```
index.html            marcação da página (sem lógica)
src/
  main.js             ponto de entrada: estilos, módulos e inicialização
  config/             dados estáticos: temas, ícones, paletas
  core/               estado, modelo do mapa, persistência, desfazer, operações
  render/             desenho do mapa: nós, layout, conexões, zoom/pan
  features/           edição, seleção, navegação, lista, apresentação
  ui/                 barra flutuante, menus, gaveta, temas, avisos
  events/             teclado, mouse/canvas, área de transferência
  io/                 exportação, importação, formatos e dados embutidos em PNG/SVG
  styles/             CSS por área da interface
tests/                testes unitários das partes puras
scripts/              utilitários de build
docs/                 documentação técnica
legacy/               versão original em arquivo único (referência, não editar)
```

Detalhes de arquitetura, modelo de dados e convenções: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Fluxo sugerido

1. Crie um branch por mudança (`feat/...`, `fix/...`).
2. Desenvolva com `npm run dev`.
3. Adicione ou ajuste testes quando mexer em `io/`, `core/model.js` ou outras funções puras.
4. Rode `npm run check` e registre a mudança no [CHANGELOG.md](CHANGELOG.md).
5. Entregue o `dist/n_mapa_mental.html` gerado.

## Licença

[MIT](LICENSE): você pode usar, modificar e distribuir, inclusive comercialmente, mantendo o aviso de direitos autorais.
