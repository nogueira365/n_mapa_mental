/** Conversões puras para Markdown, texto em tópicos e FreeMind. */
import { esc } from '../core/utils.js';

export function toMarkdown(root) {
  const out = ['# ' + (root.text || '').replace(/\n/g, ' ')];
  (function rec(n, d) {
    n.children.forEach((c) => {
      let t = (c.text || '').replace(/\n/g, ' ');
      if (c.link) t = `[${t}](${c.link})`;
      if (c.task) t = `[${c.task.done ? 'x' : ' '}] ` + t;
      out.push('  '.repeat(d) + '- ' + t);
      rec(c, d + 1);
    });
  })(root, 0);
  return out.join('\n') + '\n';
}
export function toText(root) {
  const out = [];
  (function rec(n, d) {
    out.push('\t'.repeat(d) + (n.text || '').replace(/\n/g, ' '));
    n.children.forEach((c) => rec(c, d + 1));
  })(root, 0);
  return out.join('\n');
}
export function toMM(n, d = 0) {
  const x = (s) => esc(s).replace(/\n/g, '&#10;');
  const a = [`TEXT="${x(n.text)}"`, `ID="ID_${n.id}"`];
  if (d === 1 && n.side) a.push(`POSITION="${n.side}"`);
  if (n.collapsed && n.children.length) a.push('FOLDED="true"');
  if (n.link) a.push(`LINK="${x(n.link)}"`);
  if (n.color) a.push(`COLOR="${n.color}"`);
  let s = `<node ${a.join(' ')}>`;
  if (n.note)
    s += `<richcontent TYPE="NOTE"><html><head></head><body><p>${esc(n.note).replace(/\n/g, '<br/>')}</p></body></html></richcontent>`;
  s += n.children.map((c) => toMM(c, d + 1)).join('');
  return s + '</node>';
}
