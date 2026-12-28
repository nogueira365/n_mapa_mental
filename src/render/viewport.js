/** Zoom, deslocamento (pan) e enquadramento da tela. */
import { S } from '../core/state.js';
import { $ } from '../core/utils.js';
import { bounds } from './layout.js';
import { L } from './render.js';
import { updateOverlay } from '../ui/popover.js';

export function applyTransform() {
  $('#world').style.transform = `translate(${S.panX}px,${S.panY}px) scale(${S.zoom})`;
  $('#bZr').textContent = $('#zZr').textContent = Math.round(S.zoom * 100) + '%';
  updateOverlay();
}
export function fit(ids, maxZ) {
  if (S.view !== 'map' || !L.size) return;
  const c = $('#canvas'),
    W = c.clientWidth,
    H = c.clientHeight;
  if (!W) return;
  const b = bounds(ids),
    // Espaço dos painéis flutuantes, para nenhum tópico ficar atrás deles
    zen = document.body.classList.contains('zen'),
    top = S.present ? 50 : zen ? 24 : 72,
    bottom = S.present ? 50 : 76,
    bw = b.x2 - b.x1 + 100,
    bh = b.y2 - b.y1;
  S.zoom = Math.max(0.15, Math.min(maxZ || 1.25, W / bw, (H - top - bottom) / bh));
  S.panX = W / 2 - ((b.x1 + b.x2) / 2) * S.zoom;
  S.panY = (top + H - bottom) / 2 - ((b.y1 + b.y2) / 2) * S.zoom;
  applyTransform();
}
export const fitSoon = () => requestAnimationFrame(() => fit());
export function zoomAt(f, cx, cy) {
  const c = $('#canvas');
  if (cx == null) {
    cx = c.clientWidth / 2;
    cy = c.clientHeight / 2;
  }
  const z = Math.max(0.15, Math.min(3, S.zoom * f)),
    wx = (cx - S.panX) / S.zoom,
    wy = (cy - S.panY) / S.zoom;
  S.zoom = z;
  S.panX = cx - wx * z;
  S.panY = cy - wy * z;
  applyTransform();
}
export function ensureVisible(id) {
  const b = L.get(id);
  if (!b) return;
  const c = $('#canvas'),
    W = c.clientWidth,
    H = c.clientHeight,
    m = 50;
  const sx = b.x * S.zoom + S.panX,
    sy = b.y * S.zoom + S.panY,
    sw = b.w * S.zoom,
    sh = b.h * S.zoom;
  if (sx < m) S.panX += m - sx;
  else if (sx + sw > W - m) S.panX -= Math.min(sx + sw - (W - m), sx - m);
  if (sy < m) S.panY += m - sy;
  else if (sy + sh > H - m) S.panY -= Math.min(sy + sh - (H - m), sy - m);
  applyTransform();
}
export function centerOn(id) {
  const b = L.get(id);
  if (!b) return;
  const c = $('#canvas');
  S.panX = c.clientWidth / 2 - (b.x + b.w / 2) * S.zoom;
  S.panY = c.clientHeight / 2 - (b.y + b.h / 2) * S.zoom;
  applyTransform();
}
