/** Cálculo de tamanhos e posições (dois lados, lógico e organograma). */
import { kids } from '../core/model.js';
import { curLayout, viewRoot } from '../core/operations.js';
import { drawEdges } from './edges.js';
import { L } from './render.js';
import { applyTransform } from './viewport.js';

export const HG = 46,
  VG = 10,
  VG1 = 22,
  OHG = 18,
  OVG = 48;
export function sizeH(n) {
  const b = L.get(n.id),
    k = kids(n);
  if (!k.length) return (b.sh = b.h);
  let s = VG * (k.length - 1);
  k.forEach((c) => (s += sizeH(c)));
  return (b.sh = Math.max(b.h, s));
}
export function placeH(n, ax, cy, dir) {
  const b = L.get(n.id);
  b.x = dir > 0 ? ax : ax - b.w;
  b.y = cy - b.h / 2;
  b.dir = dir;
  const k = kids(n);
  if (!k.length) return;
  let tot = VG * (k.length - 1);
  k.forEach((c) => (tot += L.get(c.id).sh));
  let y = cy - tot / 2;
  const cax = dir > 0 ? b.x + b.w + HG : b.x - HG;
  k.forEach((c) => {
    const sh = L.get(c.id).sh;
    placeH(c, cax, y + sh / 2, dir);
    y += sh + VG;
  });
}
export function sizeV(n) {
  const b = L.get(n.id),
    k = kids(n);
  if (!k.length) return (b.sw = b.w);
  let s = OHG * (k.length - 1);
  k.forEach((c) => (s += sizeV(c)));
  return (b.sw = Math.max(b.w, s));
}
export function placeV(n, cx, y) {
  const b = L.get(n.id);
  b.x = cx - b.w / 2;
  b.y = y;
  b.dir = 2;
  const k = kids(n);
  if (!k.length) return;
  let tot = OHG * (k.length - 1);
  k.forEach((c) => (tot += L.get(c.id).sw));
  let x = cx - tot / 2;
  k.forEach((c) => {
    const w = L.get(c.id).sw;
    placeV(c, x + w / 2, b.y + b.h + OVG);
    x += w + OHG;
  });
}
export function doLayout() {
  const vr = viewRoot(),
    lay = curLayout();
  L.forEach((b) => {
    b.w = b.el.offsetWidth;
    b.h = b.el.offsetHeight;
    b.ul = b.el.classList.contains('sh-line');
    b.tp = b.el.classList.contains('tp');
  });
  if (lay === 'org') {
    sizeV(vr);
    placeV(vr, 0, -L.get(vr.id).h / 2);
  } else {
    const rb = L.get(vr.id);
    rb.x = -rb.w / 2;
    rb.y = -rb.h / 2;
    rb.dir = 0;
    const ks = kids(vr);
    const groups =
      lay === 'map' ? [ks.filter((c) => c.side !== 'left'), ks.filter((c) => c.side === 'left')] : [ks, []];
    groups.forEach((g, gi) => {
      if (!g.length) return;
      const dir = gi ? -1 : 1;
      let tot = VG1 * (g.length - 1);
      g.forEach((c) => (tot += sizeH(c)));
      let y = -tot / 2;
      const ax = dir > 0 ? rb.x + rb.w + HG * 1.5 : rb.x - HG * 1.5;
      g.forEach((c) => {
        const sh = L.get(c.id).sh;
        placeH(c, ax, y + sh / 2, dir);
        y += sh + VG1;
      });
    });
  }
  L.forEach((b) => {
    b.el.style.left = b.x + 'px';
    b.el.style.top = b.y + 'px';
    b.el.classList.remove('dl', 'dr', 'dd');
    b.el.classList.add(b.dir === 2 ? 'dd' : b.dir < 0 ? 'dl' : 'dr');
  });
  drawEdges();
  applyTransform();
}
export function bounds(ids) {
  let x1 = Infinity,
    y1 = Infinity,
    x2 = -Infinity,
    y2 = -Infinity;
  (ids || [...L.keys()]).forEach((id) => {
    const b = L.get(id);
    if (!b) return;
    x1 = Math.min(x1, b.x);
    y1 = Math.min(y1, b.y);
    x2 = Math.max(x2, b.x + b.w);
    y2 = Math.max(y2, b.y + b.h);
  });
  if (x1 === Infinity) return { x1: 0, y1: 0, x2: 1, y2: 1 };
  return { x1, y1, x2, y2 };
}
