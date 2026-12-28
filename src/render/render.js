/** Renderização: cores herdadas por ramo, criação dos elementos de tópico. */
import { PRIO, fi, renderIcon } from '../config/icons.js';
import { getTheme } from '../config/theme-store.js';
import { find, kids } from '../core/model.js';
import { curLayout, viewRoot } from '../core/operations.js';
import { S } from '../core/state.js';
import { $, esc, fmtDate, lum, today } from '../core/utils.js';
import { renderList } from '../features/outline.js';
import { doLayout } from './layout.js';
import { updateOverlay } from '../ui/popover.js';
import { renderTasks } from '../ui/sidebar.js';
import { renderTop } from '../ui/topbar.js';

export let L = new Map(),
  INFO = new Map();
export function computeInfo() {
  INFO = new Map();
  const th = getTheme(S.map.theme);
  (function rec(n, d, color, p, lw, ls) {
    lw = n.lineW != null && n.lineW !== '' ? +n.lineW : lw;
    ls = n.lineStyle || ls;
    INFO.set(n.id, { d, color, parent: p, lw, ls });
    n.children.forEach((c, i) =>
      rec(c, d + 1, c.color || (d === 0 ? th.pal[i % th.pal.length] : color), n, lw, ls),
    );
  })(S.map.root, 0, th.root, null, null, '');
}
export function render(opt = {}) {
  if (!S.map) return;
  computeInfo();
  applyThemeCanvas(getTheme(S.map.theme));
  if (S.view === 'list') {
    $('#canvas').hidden = true;
    $('#outline').hidden = false;
    renderList(opt);
  } else {
    $('#canvas').hidden = false;
    $('#outline').hidden = true;
    renderMap();
  }
  if (!opt.keepInspector) renderTop();
  if (S.sideTab === 'tasks') renderTasks();
  updateOverlay();
}
export function applyThemeCanvas(th) {
  const st = $('#canvas').style;
  st.setProperty('--root', th.root);
  st.setProperty('--rootText', th.rootText || '#fff');
  if (th.bg) {
    const dark = lum(th.bg) < 0.45;
    st.setProperty('--canvas', th.bg);
    st.setProperty('--nodebg', dark ? th.bg : '#ffffff');
    st.setProperty('--text', dark ? '#e6ebf4' : '#1b2433');
    st.setProperty('--muted', dark ? '#a3adc2' : '#667085');
    st.setProperty('--dot', dark ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.09)');
  } else ['--canvas', '--nodebg', '--text', '--muted', '--dot'].forEach((p) => st.removeProperty(p));
  $('#nodes').style.fontFamily = th.font ? `"${th.font}","Segoe UI",sans-serif` : '';
}
export function makeNode(n, lvl, color, th) {
  const el = document.createElement('div');
  th = th || getTheme(S.map.theme);
  const shape = lvl === 0 ? null : n.shape || (lvl === 1 ? th.shape1 : th.shape2);
  const rs = lvl === 0 ? (['rect', 'round', 'pill'].includes(n.shape) ? n.shape : th.shape0) : null;
  el.className =
    'node l' +
    Math.min(lvl, 2) +
    (shape ? ' sh-' + shape : ' rs-' + rs) +
    (n.size ? ' fs-' + n.size : '') +
    (n.bold ? ' b' : '') +
    (n.italic ? ' i' : '') +
    (n.underline ? ' u' : '') +
    (n.strike ? ' s' : '') +
    (n.task?.done ? ' done' : '') +
    (!n.text && (n.image || n.files?.length) ? ' notext' : '') +
    (n.collapsed && n.children.length ? ' collapsed' : '');
  el.dataset.id = n.id;
  el.style.setProperty('--c', color);
  if (lvl === 0 && n.color) el.style.setProperty('--rootbg', n.color);
  const fill = n.fill || (lvl === 0 && th.rootTransparent ? 'transparent' : '');
  if (fill) el.style.background = fill;
  if (fill === 'transparent') el.classList.add('tp');
  if (lvl === 0 && th.rootTransparent && !n.fill)
    el.style.border = `2px solid ${n.border || n.color || th.root}`;
  const bwRaw =
    n.borderW != null && n.borderW !== ''
      ? n.borderW
      : lvl > 0 && th.borderW !== '' && th.borderW != null
        ? th.borderW
        : null;
  if (bwRaw != null || n.borderStyle) {
    const bw = bwRaw != null ? +bwRaw : 2,
      bs = bw === 0 ? 'none' : n.borderStyle || 'solid';
    if (shape === 'line') {
      el.style.borderBottomWidth = bw + 'px';
      el.style.borderBottomStyle = bs;
    } else {
      el.style.borderWidth = bw + 'px';
      el.style.borderStyle = bs;
      if (!n.border) el.style.borderColor = lvl === 0 ? 'var(--rootText)' : 'var(--c)';
    }
  }
  if (n.border) el.style.borderColor = n.border;
  if (n.textColor) el.style.color = n.textColor;
  let h = '';
  if (n.image)
    h += `<img class="nimg" src="${n.image}" ${n.imgW ? `width="${n.imgW}" height="${n.imgH}"` : ''} draggable="false" alt="">`;
  h += '<div class="nrow">';
  if (n.task)
    h += `<span class="chk" data-act="task" title="Marcar como concluída">${n.task.done ? fi('sqcheck') : fi('sq')}</span>`;
  if (n.icon) h += `<span class="nicon">${renderIcon(n.icon)}</span>`;
  h += `<span class="ntext">${esc(n.text)}</span>`;
  if (n.note)
    h += `<span class="nbadge" data-act="note" title="${esc(n.note.slice(0, 400))}">${fi('note')}</span>`;
  if (n.link) h += `<span class="nbadge" data-act="link" title="Abrir: ${esc(n.link)}">${fi('link')}</span>`;
  if (n.files?.length)
    h += `<span class="nbadge" data-act="files" title="${n.files.length} anexo(s)">${fi('attach')}${n.files.length > 1 ? n.files.length : ''}</span>`;
  if (n.comments?.length)
    h += `<span class="nbadge" data-act="comment" title="${n.comments.length} comentário(s)">${fi('comment')}${n.comments.length}</span>`;
  h += '</div>';
  if (n.task && (n.task.who || n.task.due || n.task.prio)) {
    const late = n.task.due && !n.task.done && n.task.due < today();
    const p = [];
    if (n.task.prio && PRIO[n.task.prio]) p.push(PRIO[n.task.prio].dot + ' ' + PRIO[n.task.prio].t);
    if (n.task.who) p.push(fi('user') + esc(n.task.who));
    if (n.task.due) p.push(fi('calendar') + fmtDate(n.task.due));
    h += `<div class="nmeta${late ? ' late' : ''}">${p.join(' · ')}</div>`;
  }
  el.innerHTML = h;
  return el;
}
export function renderMap() {
  const layer = $('#nodes');
  layer.innerHTML = '';
  L = new Map();
  const vr = viewRoot(),
    base = INFO.get(vr.id).d,
    hits = new Set(S.hits);
  const presCtx = S.present ? new Set((find(S.sel)?.node.children || []).map((c) => c.id)) : null,
    th = getTheme(S.map.theme);
  (function rec(n) {
    const inf = INFO.get(n.id),
      lvl = inf.d - base,
      el = makeNode(n, lvl, inf.color, th);
    if (n.id === S.sel) el.classList.add('sel');
    if (S.multi.has(n.id)) el.classList.add('msel');
    if (hits.has(n.id)) el.classList.add('hit');
    if (S.connectFrom === n.id) el.classList.add('connsrc');
    if (presCtx && presCtx.has(n.id)) el.classList.add('pctx');
    layer.appendChild(el);
    L.set(n.id, { el, n, lvl, w: 0, h: 0, x: 0, y: 0, dir: 1, sh: 0, sw: 0 });
    kids(n).forEach(rec);
  })(vr);
  $('#canvas').classList.toggle('lay-org', curLayout() === 'org');
  $('#canvas').classList.toggle('connecting', !!S.connectFrom);
  doLayout();
}
