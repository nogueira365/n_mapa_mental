/** Utilitários genéricos de DOM, texto, datas e cores. Sem estado. */
export const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
export const today = () => {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
};
export const fmtDate = (d) => {
  if (!d) return '';
  const p = d.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}` : d;
};
export const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export const normUrl = (u) => (/^[a-z]+:/i.test(u) ? u : 'https://' + u);
export const cvVar = (n) => getComputedStyle($('#canvas')).getPropertyValue(n).trim();
export function lum(hex) {
  let v = String(hex || '').replace('#', '');
  if (v.length === 3)
    v = v
      .split('')
      .map((x) => x + x)
      .join('');
  if (v.length !== 6) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.substr(i, 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
