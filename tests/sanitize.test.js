import { describe, expect, it } from 'vitest';
import { cleanFields, cleanTask, cleanTheme, cleanThemes, isSafeId } from '../src/core/sanitize.js';
import { find, normalizeMap, reid } from '../src/core/model.js';
import { esc, normUrl } from '../src/core/utils.js';

const EVIL = 'x" onerror="alert(1)';

describe('limpeza de dados externos', () => {
  it('descarta valores que injetariam código no HTML', () => {
    expect(
      cleanFields({ image: EVIL, color: EVIL, fill: EVIL, shape: EVIL, size: EVIL, imgW: EVIL, lineW: EVIL }),
    ).toEqual({});
    expect(cleanTask({ due: EVIL, prio: EVIL, who: 'Ana' })).toEqual({
      done: false,
      who: 'Ana',
      due: '',
      prio: '',
    });
    expect(isSafeId(EVIL)).toBe(false);
    expect(isSafeId('__proto__')).toBe(false);
  });

  it('mantém todos os campos válidos, com o mesmo tipo', () => {
    const n = {
      color: '#2f6fdc',
      fill: 'transparent',
      border: '#fff',
      textColor: '#111827',
      bold: true,
      collapsed: true,
      size: 'l',
      side: 'left',
      shape: 'pill',
      borderStyle: 'dashed',
      lineStyle: 'dotted',
      borderW: '0',
      lineW: '3',
      icon: 'fi:star',
      note: 'linha 1\nlinha 2',
      link: 'https://exemplo.com',
      image: 'data:image/png;base64,iVBORw0KGgo=',
      imgW: 220,
      imgH: 100,
    };
    expect(cleanFields(n)).toEqual(n);
  });

  it('tema incompleto ou malicioso é recusado', () => {
    expect(cleanTheme({ root: '#123456' })).toBeNull();
    expect(cleanTheme({ root: EVIL, pal: ['#fff'] })).toBeNull();
    expect(cleanTheme({ root: '#123456', pal: [EVIL, '#fff'], bg: EVIL, line: EVIL })).toEqual({
      name: 'Tema importado',
      root: '#123456',
      pal: ['#fff'],
    });
    expect(Object.keys(cleanThemes(JSON.parse('{"__proto__":{"root":"#fff","pal":["#fff"]}}')))).toEqual([]);
  });

  it('links que executam código são bloqueados', () => {
    expect(normUrl('javascript:alert(1)')).toBe('about:blank');
    expect(normUrl(' java\tscript:alert(1)')).toBe('about:blank');
    expect(normUrl('data:text/html,x')).toBe('about:blank');
  });

  it('endereços comuns, portas, telefone e caminhos de arquivo funcionam', () => {
    expect(normUrl('exemplo.com/a')).toBe('https://exemplo.com/a');
    expect(normUrl('localhost:8080/x')).toBe('https://localhost:8080/x');
    expect(normUrl('mailto:a@b.com')).toBe('mailto:a@b.com');
    expect(normUrl('tel:190')).toBe('tel:190');
    expect(normUrl('C:\\Pasta\\a.txt')).toBe('file:///C:/Pasta/a.txt');
    expect(normUrl('\\\\srv\\pasta')).toBe('file://srv/pasta');
  });

  it('esc remove caracteres de controle e mantém quebras de linha', () => {
    expect(esc('a\u000bb\n<c>')).toBe('ab\n&lt;c&gt;');
  });
});

describe('normalizeMap com keepIds (sincronização)', () => {
  const src = {
    id: 'mapa1',
    updated: 50,
    created: 10,
    root: {
      id: 'r',
      text: 'R',
      children: [
        { id: 'a', text: 'A' },
        { id: 'a', text: 'repetido' },
      ],
    },
    links: [{ id: 'l1', from: 'r', to: 'a' }],
  };

  it('preserva identidade e datas, e corrige ids repetidos', () => {
    const m = normalizeMap(src, { keepIds: true });
    expect([m.id, m.updated, m.created, m.root.id]).toEqual(['mapa1', 50, 10, 'r']);
    const [a, b] = m.root.children;
    expect(a.id).toBe('a');
    expect(b.id).not.toBe('a');
    expect(find(m.links[0].to, m.root)).not.toBeNull();
  });
});

describe('reid', () => {
  it('não compartilha comentários nem anexos com o original', () => {
    const n = { id: 'x', text: 'X', children: [], comments: [{ text: '1' }], files: [{ name: 'f' }] };
    const c = reid(n);
    c.comments.push({ text: '2' });
    c.files[0].name = 'outro';
    expect(n.comments).toHaveLength(1);
    expect(n.files[0].name).toBe('f');
  });
});
