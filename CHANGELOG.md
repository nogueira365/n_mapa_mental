# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versionamento [SemVer](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-11-25

### Adicionado

- Projeto organizado para desenvolvimento no VS Code:
  - Vite (dev e build em arquivo único);
  - ESLint, Prettier e EditorConfig;
  - testes com Vitest;
  - tarefas e depuração do VS Code.
- Código dividido em módulos por camada (`config`, `core`, `render`, `features`, `ui`, `events`, `io`) e CSS por área.
- Testes de importação/exportação (Markdown, texto, FreeMind), dados embutidos em PNG/SVG e normalização de mapas.
- Documentação: README, arquitetura e este changelog.

### Funcionalidades já existentes (versão em arquivo único, mantida em `legacy/`)

- **Edição do mapa:**
  - layouts em dois lados, lógico e organograma, além da visão em lista;
  - barra flutuante de formatação com preenchimento, borda, forma, texto, cores e linhas;
  - 189 ícones flat em 15 categorias, com busca.
- **Conteúdo dos tópicos:** notas, links, imagens, anexos, comentários e tarefas.
- **Organização do mapa:**
  - conexões entre tópicos;
  - seleção múltipla com Ctrl+A;
  - foco em ramo e modo foco;
  - apresentação.
- **Aparência:** temas personalizáveis com tema padrão, e modo claro ou escuro.
- **Arquivos:** exportação e importação em PNG, SVG, PDF, JSON, Markdown, TXT, FreeMind e OPML, além de backup.
