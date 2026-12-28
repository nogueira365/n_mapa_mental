/** Utilitários genéricos de DOM, texto, datas e cores. Sem estado. */
export const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
// Caracteres de controle são removidos porque tornam inválidos os arquivos SVG e .mm.
export const esc = (s) =>
  String(s ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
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
/** Endereço digitado → URL que pode ser aberta. Bloqueia esquemas que executam código. */
export function normUrl(u) {
  u = String(u || '').trim();
  if (/^\\\\/.test(u)) return 'file:' + u.replace(/\\/g, '/'); // \\servidor\pasta
  if (/^[a-z]:[\\/]/i.test(u)) return 'file:///' + u.replace(/\\/g, '/'); // C:\pasta
  // eslint-disable-next-line no-control-regex
  if (/^(javascript|data|vbscript|blob):/i.test(u.replace(/[\u0000-\u0020]/g, ''))) return 'about:blank';
  const hostPort = /^(?!(?:tel|sms|callto):)[\w.-]+:\d{1,5}(?:[/?#]|$)/i.test(u); // localhost:8080
  return /^[a-z][a-z0-9+.-]*:/i.test(u) && !hostPort ? u : 'https://' + u;
}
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
