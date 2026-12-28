# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versionamento [SemVer](https://semver.org/lang/pt-BR/).

## [1.3.1] - 2026-12-28

### Alterado

- O tema padrão de novos mapas passou de Mono Roxo para Vivo Monocromático, para quem não escolheu outro.
- Mapas novos começam no layout Lógico, com os ramos à direita.

## [1.3.0] - 2026-12-28

### Adicionado

- Tema pronto Vivo Monocromático.
- Licença MIT.

### Alterado

- Novo mapa de boas-vindas, no tema Vivo Monocromático.
- Ao ajustar à tela, o mapa não fica mais atrás dos painéis.

## [1.2.1] - 2026-12-28

### Segurança

- Arquivos importados e mapas da pasta sincronizada são validados antes de aparecer na tela. Antes, um arquivo mal-intencionado podia executar código.
- Links do tipo `javascript:` e `data:` não são mais abertos.
- Dependências de desenvolvimento atualizadas, sem vulnerabilidades conhecidas.

### Corrigido

- Recortar (Ctrl+X) com vários tópicos selecionados excluía todos e guardava só um. Copiar e recortar agora levam todos.
- A cópia de um tópico compartilhava comentários e anexos com o original.
- Com duas abas abertas, um mapa podia sumir da lista. As abas agora se atualizam, e mapas fora da lista são recuperados.
- Um tema importado incompleto podia impedir o app de abrir.
- Focar em um ramo recolhido escondia os subtópicos sem opção de abrir.
- Alt+↑/↓ no 1º nível trocava com tópicos do outro lado e parecia não funcionar.
- A barra de formatação ficava atrás dos painéis do topo.
- Temas personalizados não acompanhavam o mapa na sincronização.
- A pasta conectada durante o uso só era relida depois de recarregar a página.
- Abrir e fechar a janela de temas, ou usar a busca, marcava o mapa como alterado.
- Notas do FreeMind perdiam as quebras de linha, e caracteres de controle invalidavam SVG e `.mm`.
- Links para pastas de rede (`\\servidor\pasta`) e do computador não abriam.
- Importar sem espaço no navegador mostrava sucesso; agora há um aviso.
- Esc fecha menus e a gaveta, e os atalhos não alteram o mapa com a gaveta aberta.
- Na visão em lista, o texto digitado antes de Enter ou Tab agora pode ser desfeito.

## [1.2.0] - 2026-12-28

### Alterado

- O app passa a se chamar **n_mapa_mental**, e o build gera `dist/n_mapa_mental.html`.
- Os formatos de arquivo e os dados salvos continuam os mesmos: mapas, backups, PNG/SVG e a pasta sincronizada das versões anteriores seguem funcionando.

## [1.1.1] - 2026-12-28

### Corrigido

- Sincronização com pasta: um mapa excluído não volta mais quando outro computador sincroniza. Se ele foi editado em outro lugar depois da exclusão, a edição é preservada.
- Excluir um mapa sem acesso à pasta passa a valer na próxima sincronização.

## [1.1.0] - 2026-11-26

### Adicionado

- Sincronização com uma pasta do computador (Google Drive, OneDrive), pelo ícone de nuvem, no Chrome e no Edge. Cada mapa vira um arquivo `.mindmap.json`; em conflito, vence a versão mais recente.
- Oito temas monocromáticos: Azul, Grafite, Verde, Vinho, Roxo, Rosa, Petróleo e Laranja.
- Tópicos só com imagem ou anexo, sem texto.
- Testes das funções puras da sincronização.

### Alterado

- O tema padrão de novos mapas passou de Navy para Mono Roxo, para quem não escolheu outro.
- Por padrão, os tópicos a partir do 2º nível não têm mais sublinhado.
- O menu de níveis segue a profundidade real do mapa e marca o nível visível.
- Os botões "+" acompanham o zoom e não cobrem mais o tópico.
- Enter ou clicar fora mantém um tópico novo mesmo vazio; Esc descarta.

### Corrigido

- O duplo clique volta a abrir a edição do tópico.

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
