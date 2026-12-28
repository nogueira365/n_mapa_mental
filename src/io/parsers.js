/** Leitura de Markdown/texto, FreeMind (.mm) e OPML. */
import { uid } from '../core/utils.js';

export function parseOutline(txt, title) {
  const items = [];
  let lastH = 0;
  txt
    .replace(/\r/g, '')
    .split('\n')
    .forEach((raw) => {
      if (!raw.trim()) return;
      const hm = raw.match(/^\s*(#{1,6})\s+(.*)$/);
      let lvl, text;
      if (hm) {
        lvl = hm[1].length * 1000;
        lastH = lvl;
        text = hm[2];
      } else {
        const ind = raw.match(/^[\t ]*/)[0].replace(/\t/g, '    ').length;
        text = raw.trim().replace(/^([-*+•]|\d+[.)])\s+/, '');
        lvl = lastH + 1 + ind;
      }
      const node = { id: uid(), text: '', children: [] };
      const tm = text.match(/^\[( |x|X)\]\s*(.*)$/);
      if (tm) {
        node.task = { done: tm[1] !== ' ', who: '', due: '', prio: '' };
        text = tm[2];
      }
      const lm = text.match(/^\[(.+)\]\((\S+)\)$/);
      if (lm) {
        text = lm[1];
        node.link = lm[2];
      }
      node.text = text.trim();
      items.push({ lvl, node });
    });
  if (!items.length) return null;
  const wrapN = { id: uid(), text: title || 'Importado', children: [] },
    st = [{ lvl: -1, node: wrapN }];
  items.forEach((it) => {
    while (st[st.length - 1].lvl >= it.lvl) st.pop();
    st[st.length - 1].node.children.push(it.node);
    st.push(it);
  });
  return wrapN.children.length === 1 ? wrapN.children[0] : wrapN;
}
/** Texto de um bloco HTML do FreeMind, preservando as quebras de linha. */
function richText(el) {
  let out = '';
  (function rec(n) {
    if (n.nodeType === 3) out += n.data.replace(/\s+/g, ' ');
    else if (n.tagName?.toLowerCase() === 'br') out += '\n';
    else {
      n.childNodes.forEach(rec);
      if (/^(p|div|li)$/i.test(n.tagName || '')) out += '\n';
    }
  })(el);
  return out.replace(/ *\n */g, '\n').trim();
}
export function parseMM(xml) {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const top = doc.querySelector('map > node');
  if (!top) throw new Error('arquivo .mm sem tópico central');
  const rec = (el) => {
    const kidsEl = [...el.children];
    const rich = (t) =>
      kidsEl.find((c) => c.tagName === 'richcontent' && (c.getAttribute('TYPE') || '').toUpperCase() === t);
    const n = { text: el.getAttribute('TEXT') || rich('NODE')?.textContent.trim() || '', children: [] };
    const pos = el.getAttribute('POSITION');
    if (pos === 'left' || pos === 'right') n.side = pos;
    if (el.getAttribute('FOLDED') === 'true') n.collapsed = true;
    const lk = el.getAttribute('LINK');
    if (lk) n.link = lk;
    const nt = rich('NOTE');
    if (nt) n.note = richText(nt);
    const col = el.getAttribute('COLOR');
    if (col && /^#[0-9a-f]{6}$/i.test(col)) n.color = col;
    n.children = kidsEl.filter((c) => c.tagName === 'node').map(rec);
    return n;
  };
  return rec(top);
}
export function parseOPML(xml) {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const body = doc.querySelector('body');
  if (!body) throw new Error('OPML inválido');
  const rec = (el) => ({
    text: el.getAttribute('text') || el.getAttribute('title') || '',
    note: el.getAttribute('_note') || undefined,
    children: [...el.children].filter((c) => c.tagName === 'outline').map(rec),
  });
  const tops = [...body.children].filter((c) => c.tagName === 'outline').map(rec);
  return tops.length === 1
    ? tops[0]
    : { text: doc.querySelector('head > title')?.textContent || 'Importado', children: tops };
}
