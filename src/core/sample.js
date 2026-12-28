/** Mapa modelo criado no primeiro uso. Não coloque aqui imagens nem dados pessoais. */
import { newMap } from './model.js';
import { uid } from './utils.js';

export function sampleMap() {
  const N = (text, ch = [], x = {}) => ({ id: uid(), text, children: ch, ...x });
  const branch = (text, items) => N(text, items, { side: 'right' });
  const root = N(
    'Bem-vindo ao n_mapa_mental',
    [
      branch('Atalhos de teclado', [
        N('Tab → novo subtópico'),
        N('Enter → novo tópico irmão'),
        N('Comece a digitar ou F2 → editar'),
        N('Delete → excluir'),
        N('Espaço → recolher / expandir'),
        N('Setas → navegar · Alt+↑↓ reordena'),
        N('Ctrl+Z / Ctrl+Y → desfazer / refazer'),
      ]),
      branch('Recursos', [
        N('Cores, ícones e estilos: clique em um tópico'),
        N('Notas e links', [], { link: 'https://pt.wikipedia.org/wiki/Mapa_mental' }),
        N('Tarefas: marque quando concluir', [], { task: { done: false, who: '', due: '', prio: '' } }),
        N('Conexões entre tópicos'),
        N('Modo apresentação'),
        N('Visão em lista'),
      ]),
      branch('Mouse', [
        N('Arraste o fundo para mover a tela'),
        N('Ctrl + roda do mouse → zoom'),
        N('Duplo clique → editar o texto'),
        N('Arraste um tópico sobre outro para reorganizar'),
      ]),
      branch('Seus dados', [
        N('Salvos automaticamente neste navegador'),
        N('Faça backup: menu ⋯ → Backup de todos os mapas'),
        N('Exporte PNG, PDF, Markdown, FreeMind…'),
      ]),
    ],
    { size: 's', lineW: '2' }, // a espessura da linha vale para o mapa inteiro
  );
  return { ...newMap(), layout: 'right', theme: 'vivoMono', root };
}
