import { describe, expect, it } from 'vitest';
import { parseOutline } from '../src/io/parsers.js';
import { toMarkdown, toText, toMM } from '../src/io/formats.js';

const strip = (n) => ({
  text: n.text,
  ...(n.task ? { task: { done: n.task.done } } : {}),
  ...(n.link ? { link: n.link } : {}),
  children: n.children.map(strip),
});

describe('parseOutline', () => {
  it('converte títulos e listas Markdown em árvore', () => {
    const md = '# Projeto\n## Fase 1\n- item a\n  - sub\n- [x] feito\n## Fase 2\n\tx';
    expect(strip(parseOutline(md, 'T'))).toEqual({
      text: 'Projeto',
      children: [
        {
          text: 'Fase 1',
          children: [
            { text: 'item a', children: [{ text: 'sub', children: [] }] },
            { text: 'feito', task: { done: true }, children: [] },
          ],
        },
        { text: 'Fase 2', children: [{ text: 'x', children: [] }] },
      ],
    });
  });

  it('agrupa vários tópicos raiz sob um tópico com o título informado', () => {
    const r = parseOutline('A\nB\nC', 'Importado');
    expect(r.text).toBe('Importado');
    expect(r.children.map((c) => c.text)).toEqual(['A', 'B', 'C']);
  });

  it('reconhece links no formato [texto](url)', () => {
    const r = parseOutline('- [Site](https://exemplo.com)', 'X');
    expect(r).toMatchObject({ text: 'Site', link: 'https://exemplo.com' });
  });

  it('retorna null para texto vazio', () => {
    expect(parseOutline('   \n\n', 'X')).toBeNull();
  });
});

describe('formatos de exportação', () => {
  const root = {
    id: 'r',
    text: 'Raiz',
    children: [
      { id: 'a', text: 'A', side: 'right', children: [{ id: 'a1', text: 'A1', children: [] }] },
      { id: 'b', text: 'B', task: { done: true }, children: [] },
    ],
  };

  it('Markdown ida e volta preserva a estrutura', () => {
    const md = toMarkdown(root);
    expect(md).toBe('# Raiz\n- A\n  - A1\n- [x] B\n');
    expect(strip(parseOutline(md, 'X'))).toEqual({
      text: 'Raiz',
      children: [
        { text: 'A', children: [{ text: 'A1', children: [] }] },
        { text: 'B', task: { done: true }, children: [] },
      ],
    });
  });

  it('texto em tópicos usa tabulação por nível', () => {
    expect(toText(root)).toBe('Raiz\n\tA\n\t\tA1\n\tB');
  });

  it('FreeMind escapa caracteres especiais', () => {
    const xml = toMM({ id: 'x', text: 'A & <B>', children: [] });
    expect(xml).toContain('TEXT="A &amp; &lt;B&gt;"');
  });
});
