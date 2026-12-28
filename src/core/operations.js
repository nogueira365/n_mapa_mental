/** Operações de edição da árvore: criar, excluir, mover, copiar, conectar... */
import { commit } from './history.js';
import { balanceSide, contains, find, reid, walk } from './model.js';
import { scheduleSave } from './persistence.js';
import { S } from './state.js';
import { clone, uid } from './utils.js';
import { startEdit } from '../features/editing.js';
import { targets } from '../features/selection.js';
import { toText } from '../io/formats.js';
import { render } from '../render/render.js';
import { fitSoon } from '../render/viewport.js';
import { POP, renderPop, renderRelPop, updateOverlay } from '../ui/popover.js';
import { toast } from '../ui/toast.js';

export const viewRoot = () => (S.focusId && find(S.focusId)?.node) || S.map.root;
export const curLayout = () => (S.focusId ? (S.map.layout === 'org' ? 'org' : 'right') : S.map.layout);
export function addChild(pid, side) {
  const f = find(pid || S.sel || viewRoot().id);
  if (!f) return;
  const n = { id: uid(), text: '', children: [] };
  commit(() => {
    f.node.collapsed = false;
    if (f.node === S.map.root) n.side = side || balanceSide();
    f.node.children.push(n);
    S.sel = n.id;
    S.selLink = null;
  });
  startEdit(n.id, '', true);
}
export function addSibling() {
  const f = S.sel && find(S.sel);
  if (!f || !f.parent || f.node.id === viewRoot().id) return addChild();
  const n = { id: uid(), text: '', children: [] };
  commit(() => {
    if (f.node.side) n.side = f.node.side;
    const a = f.parent.children;
    a.splice(a.indexOf(f.node) + 1, 0, n);
    S.sel = n.id;
  });
  startEdit(n.id, '', true);
}
export function deleteSel() {
  if (S.selLink) {
    commit(() => {
      S.map.links = S.map.links.filter((l) => l.id !== S.selLink);
      S.selLink = null;
    });
    return;
  }
  if (S.multi.size > 1) {
    const vr = viewRoot(),
      ids = [...S.multi].filter((id) => id !== vr.id);
    if (!ids.length) return;
    commit(() => {
      const gone = new Set();
      ids.forEach((id) => {
        const f = find(id);
        if (f && f.parent) {
          f.parent.children.splice(f.parent.children.indexOf(f.node), 1);
          walk(f.node, (n) => gone.add(n.id));
        }
      });
      S.map.links = S.map.links.filter((l) => !gone.has(l.from) && !gone.has(l.to));
      S.multi.clear();
      S.sel = vr.id;
    });
    toast(`${ids.length} tópico(s) excluído(s) — Ctrl+Z desfaz`);
    return;
  }
  const f = S.sel && find(S.sel);
  if (!f || !f.parent || f.node.id === viewRoot().id) return;
  commit(() => {
    const a = f.parent.children,
      i = a.indexOf(f.node);
    a.splice(i, 1);
    const gone = new Set();
    walk(f.node, (n) => gone.add(n.id));
    S.map.links = S.map.links.filter((l) => !gone.has(l.from) && !gone.has(l.to));
    S.sel = (a[i] || a[i - 1] || f.parent).id;
  });
}
export function toggleCollapse(id) {
  const n = find(id)?.node;
  if (!n || !n.children.length || n.id === viewRoot().id) return;
  commit(() => {
    n.collapsed = !n.collapsed;
  });
}
export function moveNode(id, tid, mode) {
  const s = find(id),
    t = find(tid);
  if (!s || !t || !s.parent || contains(s.node, tid)) return false;
  const a = s.parent.children;
  a.splice(a.indexOf(s.node), 1);
  let np;
  if (mode === 'in' || !t.parent) {
    t.node.collapsed = false;
    t.node.children.push(s.node);
    np = t.node;
  } else {
    const b = t.parent.children;
    let i = b.indexOf(t.node);
    if (mode === 'after') i++;
    b.splice(i, 0, s.node);
    np = t.parent;
  }
  if (np === S.map.root) s.node.side = mode === 'in' ? balanceSide(s.node) : t.node.side || 'right';
  else delete s.node.side;
  return true;
}
export function reorder(delta) {
  const f = S.sel && find(S.sel);
  if (!f || !f.parent) return;
  const a = f.parent.children,
    i = a.indexOf(f.node),
    // No layout de dois lados, a ordem que se vê é a dos tópicos do mesmo lado.
    bySide = f.parent === S.map.root && curLayout() === 'map';
  let j = i + delta;
  while (bySide && a[j] && a[j].side !== f.node.side) j += delta;
  if (j < 0 || j >= a.length) return;
  commit(() => {
    a.splice(i, 1);
    a.splice(j, 0, f.node);
  });
}
/** Abre os ramos até o tópico. Devolve true se algum estava recolhido. */
export function expandPath(id) {
  let f = find(id),
    changed = false;
  while (f && f.parent) {
    if (f.parent.collapsed) {
      f.parent.collapsed = false;
      changed = true;
    }
    f = find(f.parent.id);
  }
  return changed;
}
export function expandLevel(lv) {
  commit(() =>
    walk(S.map.root, (n, p, d) => {
      if (n.children.length) {
        if (lv == null) n.collapsed = false;
        else n.collapsed = d >= lv;
      }
    }),
  );
  fitSoon();
}
export function copySel(cut) {
  if (!S.sel || !find(S.sel)) return;
  const all = topTargets(),
    // O tópico central não pode ser recortado; numa seleção múltipla, ele é ignorado.
    list = all.length > 1 ? all.filter((n) => n !== viewRoot()) : all;
  if (cut && list[0] === viewRoot()) {
    toast('O tópico central não pode ser recortado');
    return;
  }
  S.clip = list.map(clone);
  S.clipText = list.map(toText).join('\n');
  try {
    navigator.clipboard?.writeText(S.clipText).catch(() => {});
  } catch (e) {}
  if (cut) deleteSel();
  const n = list.length;
  toast(n > 1 ? `${n} ramos ${cut ? 'recortados' : 'copiados'}` : cut ? 'Ramo recortado' : 'Ramo copiado');
}
/** Tópicos selecionados, sem os que já estão dentro de outro selecionado. */
function topTargets() {
  const T = targets(),
    ids = new Set(T.map((n) => n.id));
  const inside = (n) => {
    for (let p = find(n.id).parent; p; p = find(p.id).parent)
      if (p !== viewRoot() && ids.has(p.id)) return true;
    return false;
  };
  return T.filter((n) => !inside(n));
}
export function pasteNodes(nodes, pid) {
  const f = find(pid || S.sel || viewRoot().id);
  if (!f || !nodes.length) return;
  const copies = nodes.map(reid);
  commit(() => {
    copies.forEach((c) => {
      delete c.side;
      if (f.node === S.map.root) c.side = balanceSide();
      f.node.children.push(c);
    });
    f.node.collapsed = false;
    S.sel = copies[0].id;
  });
}
export function duplicateSel() {
  const f = S.sel && find(S.sel);
  if (!f || !f.parent) return;
  const c = reid(f.node);
  commit(() => {
    const a = f.parent.children;
    a.splice(a.indexOf(f.node) + 1, 0, c);
    S.sel = c.id;
  });
}
export function setFocus(id) {
  S.focusId = !id || id === S.map.root.id ? null : id;
  if (S.focusId) {
    S.sel = S.focusId;
    // A raiz da visão não tem o círculo de expandir; recolhida, o ramo ficaria inacessível.
    const n = find(S.focusId).node;
    if (n.collapsed) {
      n.collapsed = false;
      scheduleSave();
    }
  }
  render();
  fitSoon();
}
export function startConnect(id) {
  if (!id) {
    toast('Selecione um tópico primeiro');
    return;
  }
  S.connectFrom = id;
  render({ keepInspector: true });
}
export function addLink(a, b) {
  S.connectFrom = null;
  if (a === b || S.map.links.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a))) {
    render();
    return;
  }
  const l = { id: uid(), from: a, to: b, label: '' };
  commit(() => {
    S.map.links.push(l);
    S.selLink = l.id;
    S.sel = null;
  });
  renderRelPop();
  toast('Conexão criada — dê um rótulo a ela, se quiser');
}
export function setNodeImage(id, file) {
  readImage(file)
    .then((r) => {
      const n = find(id)?.node;
      if (!n) return;
      commit(() => {
        n.image = r.src;
        n.imgW = r.w;
        n.imgH = r.h;
      });
      if (POP === 'image') {
        renderPop();
        updateOverlay();
      }
    })
    .catch(() => toast('Não foi possível ler a imagem'));
}
export function readImage(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const max = 440,
          s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * s));
        c.height = Math.max(1, Math.round(img.height * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const png = /png|gif|svg/.test(file.type);
        const dw = Math.min(220, c.width);
        res({
          src: c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.86),
          w: dw,
          h: Math.round((c.height * dw) / c.width),
        });
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
