/** Linhas entre tópicos, conexões livres e círculos de expandir/recolher. */
import { getTheme } from '../config/theme-store.js';
import { viewRoot } from '../core/operations.js';
import { S } from '../core/state.js';
import { $, cvVar, esc } from '../core/utils.js';
import { bounds } from './layout.js';
import { INFO, L } from './render.js';

export function edgePath(pb, cb, ls) {
  const J = pb.jx;
  if (cb.dir === 2) {
    const x1 = J ? J.x : pb.x + pb.w / 2,
      y1 = J ? J.y : pb.y + pb.h,
      x2 = cb.x + cb.w / 2,
      y2 = cb.y,
      my = (y1 + y2) / 2;
    if (ls === 'straight') return `M${x1},${y1}L${x2},${y2}`;
    if (ls === 'elbow') return J ? `M${x1},${y1}H${x2}V${y2}` : `M${x1},${y1}V${my}H${x2}V${y2}`;
    return `M${x1},${y1}C${x1},${my} ${x2},${my} ${x2},${y2}`;
  }
  const r = cb.dir > 0;
  const x1 = J ? J.x : pb.lvl === 0 && !pb.tp ? pb.x + pb.w / 2 : r ? pb.x + pb.w : pb.x,
    y1 = J ? J.y : pb.ul ? pb.y + pb.h - 1 : pb.y + pb.h / 2;
  const x2 = r ? cb.x : cb.x + cb.w,
    y2 = cb.ul ? cb.y + cb.h - 1 : cb.y + cb.h / 2,
    mx = (x1 + x2) / 2;
  if (ls === 'straight') return `M${x1},${y1}L${x2},${y2}`;
  if (ls === 'elbow') {
    if (J) return `M${x1},${y1}V${y2}H${x2}`;
    const ex = pb.lvl === 0 ? (r ? pb.x + pb.w + 14 : pb.x - 14) : x1 + (r ? 14 : -14);
    return `M${x1},${y1}H${ex}V${y2}H${x2}`;
  }
  return `M${x1},${y1}C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
}
export function edgePt(b, px, py) {
  const cx = b.x + b.w / 2,
    cy = b.y + b.h / 2,
    dx = px - cx,
    dy = py - cy;
  if (!dx && !dy) return [cx, cy];
  const tx = dx ? (b.w / 2 + 5) / Math.abs(dx) : Infinity,
    ty = dy ? (b.h / 2 + 5) / Math.abs(dy) : Infinity,
    t = Math.min(tx, ty);
  return [cx + dx * t, cy + dy * t];
}
export function drawEdges() {
  const svg = $('#edges');
  if (!L.size) {
    svg.innerHTML = '';
    return;
  }
  const bb = bounds(),
    pad = 400,
    vr = viewRoot();
  const x = bb.x1 - pad,
    y = bb.y1 - pad,
    w = bb.x2 - bb.x1 + pad * 2,
    h = bb.y2 - bb.y1 + pad * 2;
  svg.style.left = x + 'px';
  svg.style.top = y + 'px';
  svg.setAttribute('width', w);
  svg.setAttribute('height', h);
  svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  let out =
    '<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#8a94a8"/></marker></defs>';
  const th = getTheme(S.map.theme),
    lw = +th.lineW || 2,
    JG = 16;
  L.forEach((b) => {
    b.jx = null;
    if (b.lvl === 0 || !b.n || !b.n.children.length) return;
    if (b.dir === 2) b.jx = { x: b.x + b.w / 2, y: b.y + b.h + JG, sx: b.x + b.w / 2, sy: b.y + b.h };
    else {
      const r = b.dir > 0,
        yy = b.ul ? b.y + b.h - 1 : b.y + b.h / 2,
        ex = r ? b.x + b.w : b.x;
      b.jx = { x: ex + (r ? JG : -JG), y: yy, sx: ex, sy: yy };
    }
  });
  L.forEach((b, id) => {
    if (id === vr.id) return;
    const inf = INFO.get(id),
      pb = L.get(inf.parent.id);
    if (!pb) return;
    const w = inf.lw != null ? inf.lw : b.lvl === 1 ? lw + 1 : lw;
    if (w <= 0) return;
    const da =
      inf.ls === 'dashed'
        ? ` stroke-dasharray="${w * 3} ${w * 2.2}"`
        : inf.ls === 'dotted'
          ? ` stroke-dasharray="0.1 ${w * 2.2}"`
          : '';
    out += `<path class="conn" d="${edgePath(pb, b, th.line)}" stroke="${inf.color}" stroke-width="${w}"${da} fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  const bg = cvVar('--canvas') || '#fff';
  S.map.links.forEach((l) => {
    const a = L.get(l.from),
      c = L.get(l.to);
    if (!a || !c) return;
    const ac = [a.x + a.w / 2, a.y + a.h / 2],
      bc = [c.x + c.w / 2, c.y + c.h / 2],
      dx = bc[0] - ac[0],
      dy = bc[1] - ac[1],
      len = Math.hypot(dx, dy) || 1,
      off = Math.min(110, len * 0.28);
    const cx = (ac[0] + bc[0]) / 2 - (dy / len) * off,
      cy = (ac[1] + bc[1]) / 2 + (dx / len) * off,
      p1 = edgePt(a, cx, cy),
      p2 = edgePt(c, cx, cy);
    const d = `M${p1[0]},${p1[1]}Q${cx},${cy} ${p2[0]},${p2[1]}`,
      lx = 0.25 * p1[0] + 0.5 * cx + 0.25 * p2[0],
      ly = 0.25 * p1[1] + 0.5 * cy + 0.25 * p2[1];
    out += `<g class="rel${S.selLink === l.id ? ' sel' : ''}" data-id="${l.id}"><path class="relhit" data-id="${l.id}" d="${d}" stroke="transparent" stroke-width="14" fill="none"/><path class="relline" d="${d}" stroke="#8a94a8" stroke-width="2" stroke-dasharray="6 5" fill="none" marker-end="url(#arr)"/>${l.label ? `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" font-size="12" font-family="Segoe UI, sans-serif" fill="#6b7891" stroke="${bg}" stroke-width="5" paint-order="stroke">${esc(l.label)}</text>` : ''}</g>`;
  });
  L.forEach((b, id) => {
    if (!b.jx) return;
    const inf = INFO.get(id),
      col = inf.color,
      j = b.jx,
      coll = !!b.n.collapsed,
      k = b.n.children.length;
    const R = coll ? 6.5 : 5,
      sw = Math.max(2, inf.lw != null ? Math.min(inf.lw, 4) : b.lvl === 1 ? lw + 1 : lw);
    const ex = b.dir === 2 ? `${j.x},${j.y - R}` : `${j.x + (b.dir > 0 ? -R : R)},${j.y}`;
    out +=
      `<g class="jx${coll ? ' jc' : ''}" data-id="${id}"><title>${coll ? `Expandir (${k} tópico${k > 1 ? 's' : ''})` : 'Recolher'} · Espaço</title><path d="M${j.sx},${j.sy}L${ex}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>` +
      `<circle class="jr" cx="${j.x}" cy="${j.y}" r="${R}" fill="${bg}" stroke="${col}" stroke-width="2.4"/>${coll ? `<circle cx="${j.x}" cy="${j.y}" r="2.6" fill="${col}"/>` : ''}<circle cx="${j.x}" cy="${j.y}" r="11" fill="transparent"/></g>`;
  });
  svg.innerHTML = out;
}
