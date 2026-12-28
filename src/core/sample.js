/** Mapa de exemplo criado no primeiro uso. */
import { newMap } from './model.js';
import { today, uid } from './utils.js';

export function sampleMap() {
  const N = (text, ch = [], x = {}) => ({ id: uid(), text, children: ch, ...x });
  const root = N('Bem-vindo ao n_mapa_mental', [
    N(
      'Atalhos de teclado',
      [
        N('Tab → novo subtópico'),
        N('Enter → novo tópico irmão'),
        N('Comece a digitar ou F2 → editar'),
        N('Delete → excluir'),
        N('Espaço → recolher / expandir'),
        N('Setas → navegar · Alt+↑↓ reordena'),
        N('Ctrl+Z / Ctrl+Y → desfazer / refazer'),
      ],
      { side: 'right', icon: 'fi:keyboard' },
    ),
    N(
      'Mouse',
      [
        N('Arraste o fundo para mover a tela'),
        N('Ctrl + roda do mouse → zoom'),
        N('Duplo clique → editar o texto'),
        N('Arraste um tópico sobre outro para reorganizar'),
      ],
      { side: 'right', icon: 'fi:target' },
    ),
    N(
      'Recursos',
      [
        N('Cores, ícones e estilos: clique em um tópico'),
        N('Notas e links', [], {
          note: 'As notas aceitam textos longos.\nO ícone 📝 indica que o tópico tem nota.',
          link: 'https://pt.wikipedia.org/wiki/Mapa_mental',
        }),
        N('Revisar orçamento do projeto', [], {
          task: { done: false, who: 'Equipe', due: today(), prio: 1 },
        }),
        N('Conexões entre tópicos (botão ↗)'),
        N('Modo apresentação (▶)'),
        N('Visão em lista'),
      ],
      { side: 'left', icon: 'fi:star' },
    ),
    N(
      'Seus dados',
      [
        N('Salvos automaticamente neste navegador'),
        N('Faça backup: Exportar → Backup de todos os mapas'),
        N('Exporte PNG, PDF, Markdown, FreeMind…'),
      ],
      { side: 'left', icon: 'fi:save' },
    ),
  ]);
  const m = newMap();
  m.root = root;
  m.links = [
    {
      id: uid(),
      from: root.children[1].children[3].id,
      to: root.children[2].children[3].id,
      label: 'exemplo',
    },
  ];
  return m;
}
