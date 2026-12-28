# Arquitetura

JavaScript puro (ES modules), sem framework. O Vite serve o código em desenvolvimento e, no build, junta tudo em **um único HTML** (`vite-plugin-singlefile`), para que o app abra por duplo clique.

## Camadas

| Pasta       | Responsabilidade                                                                                                         | Pode depender de             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `config/`   | Dados estáticos: temas (`themes.js`), ícones (`icons.js`), temas do usuário (`theme-store.js`)                           | `core/utils`, `core/storage` |
| `core/`     | Estado global (`state.js`), preferências, modelo, persistência, histórico, operações                                     | `config/`, `ui/toast`        |
| `render/`   | Desenho: `render.js` (nós), `layout.js` (posições), `edges.js` (linhas e círculos de expandir), `viewport.js` (zoom/pan) | `core/`, `config/`           |
| `features/` | Comportamentos: edição inline, seleção (inclusive múltipla), navegação por setas, lista, apresentação                    | todas as anteriores          |
| `ui/`       | Interface: barra flutuante e popovers, menus e cartões (`shell.js`), gaveta de mapas, diálogo de temas, avisos           | todas as anteriores          |
| `events/`   | Ligação de eventos globais: mouse no canvas, teclado, colar                                                              | todas as anteriores          |
| `io/`       | Formatos e arquivos: `formats.js` e `parsers.js` (puros), `embed.js` (dados no PNG/SVG), `export.js`, `import.js`        | todas as anteriores          |

Módulos de `config/`, `io/formats.js`, `io/parsers.js`, `io/embed.js` e `core/model.js` **não acessam o DOM ao serem carregados**. Por isso são testáveis em Node. Mantenha assim.

Existem importações circulares entre `render/`, `features/` e `ui/` (por exemplo: `render` chama `updateOverlay` da barra flutuante, que lê o layout). Elas funcionam porque **nenhum módulo chama função de outro durante o carregamento**: só dentro de eventos ou funções. Regra: código no nível do módulo só declara coisas e registra eventos.

## Estado

- `S` (`core/state.js`) guarda o mapa aberto (`S.map`), a seleção (`sel`, `multi`, `selLink`), zoom/pan, visão (`map` ou `list`), edição em curso, pilhas de desfazer/refazer, apresentação e busca.
- `L` e `INFO` (`render/render.js`) são caches recalculados a cada render. `L` guarda caixa, posição e elemento de cada tópico visível; `INFO` guarda profundidade, cor do ramo e pai.
- `prefs` (`core/prefs.js`) guarda as preferências do usuário: aparência, tema padrão, autor de comentários e ícones recentes.

## Modelo de dados

```js
Map  = { id, title?, layout: 'map'|'right'|'org', theme, root: Node, links: Link[], created, updated }
Node = { id, text, children: Node[],
         side?: 'left'|'right',            // só no 1º nível
         collapsed?, color?, fill?, border?, borderW?, borderStyle?, lineW?, lineStyle?,
         shape?: 'round'|'rect'|'pill'|'fill'|'line'|'none',
         textColor?, bold?, italic?, underline?, strike?, size?: 's'|'l',
         icon?: string,                    // emoji ou 'fi:<nome>' (ícone flat)
         note?, link?, image?, imgW?, imgH?,
         task?: { done, who, due: 'AAAA-MM-DD', prio: 1|2|3|'' },
         comments?: [{ id, who, text, at }],
         files?: [{ id, name, type, size, data /* dataURL */ }] }
Link = { id, from, to, label }
```

Estilos de linha (`lineW`, `lineStyle`) e a cor do ramo (`color`) **são herdados** pelos descendentes (veja `computeInfo`).

## Ciclo de alteração

1. Toda mudança no modelo passa por `commit(fn)` (`core/history.js`), que:
   - guarda um snapshot JSON na pilha de desfazer;
   - executa `fn`;
   - agenda o salvamento;
   - chama `render()`.
2. `render()` recalcula `INFO`, desenha os nós (`renderMap`), mede e posiciona (`doLayout`), desenha as linhas (`drawEdges`), aplica zoom/pan e reposiciona a barra flutuante (`updateOverlay`).
3. Alterações só visuais (selecionar, mover a tela) **não** passam por `commit`.

## Persistência (localStorage)

| Chave         | Conteúdo                                 |
| ------------- | ---------------------------------------- |
| `mm.index`    | Lista `{ id, title, updated }` dos mapas |
| `mm.map.<id>` | Mapa completo                            |
| `mm.last`     | Último mapa aberto                       |
| `mm.prefs`    | Preferências                             |
| `mm.themes`   | Temas criados pelo usuário               |

A sincronização com pasta (`io/folder-sync.js`) usa também a chave `mm.sync.files` (nome do arquivo de cada mapa) e o banco IndexedDB `mm-sync`, que guarda a permissão da pasta entre sessões.

Todo dado vindo de fora (importação ou pasta) passa por `normalizeMap`, que usa `core/sanitize.js` para aceitar só campos e formatos conhecidos. Ao criar um campo novo em `Node`, inclua-o em `FIELDS`; sem isso ele se perde ao importar ou sincronizar.

Os identificadores internos `mm.*`, `mindmap` (chunk do PNG), `mmdata` (SVG) e `.mindmap.json` não acompanham o nome do app. Não os renomeie: isso deixaria os mapas já salvos inacessíveis.

Cada exclusão grava `_excluidos/<id>.json` na pasta com o horário, e `planSync` (`io/sync-utils.js`) compara esse horário com o `updated` do mapa: a ação mais recente vence. Exclusões feitas sem acesso à pasta esperam em `mm.sync.deleted`.

O backup (`⋯ → Backup`) gera um `.json` com `{ maps, themes, defaultTheme }`. As exportações PNG e SVG levam o mapa embutido (chunk `tEXt` "mindmap" no PNG e `<metadata><mmdata>` no SVG). Assim, elas podem ser reimportadas.

## Como estender

- **Novo ícone:** adicione o desenho SVG (grade 24×24, traço) em `FI` e a entrada `[nome, 'palavras de busca']` na categoria certa de `FI_CATS` (`config/icons.js`).
- **Novo tema pronto:** adicione em `THEMES` (`config/themes.js`). Campos omitidos herdam de `TDEF`.
- **Novo formato de exportação:** crie a conversão pura em `io/formats.js` com teste e acrescente o `case` em `doExport` (`io/export.js`) e o item no menu `#mExport` (`index.html`).
- **Novo botão da barra flutuante:** registre-o em `buildToolbar` e crie o `case` em `renderPop` e no tratador de cliques do popover (`ui/popover.js`).
