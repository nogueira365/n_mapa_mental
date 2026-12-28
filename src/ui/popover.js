/** Barra flutuante do tópico, botões "+" e popovers de formatação. */
import { FI, FI_CATS, ICONS, PRIO, fi } from '../config/icons.js';
import { FILLS, SHAPES, SWATCHES } from '../config/themes.js';
import { commit } from '../core/history.js';
import { find } from '../core/model.js';
import {
  addChild,
  addSibling,
  copySel,
  curLayout,
  deleteSel,
  duplicateSel,
  setFocus,
  startConnect,
  toggleCollapse,
  viewRoot,
} from '../core/operations.js';
import { prefs, savePrefs } from '../core/prefs.js';
import { S } from '../core/state.js';
import { $, $$, clone, esc, norm, normUrl, uid } from '../core/utils.js';
import { drag } from '../events/canvas.js';
import { finishEdit } from '../features/editing.js';
import { targets } from '../features/selection.js';
import { L } from '../render/render.js';
import { toast } from './toast.js';

export function renderRelPop() {
  const l = S.map.links.find((x) => x.id === S.selLink);
  if (!l) {
    closePop();
    return;
  }
  const a = find(l.from)?.node,
    b = find(l.to)?.node;
  POP = 'rel';
  const p = $('#pop');
  p.innerHTML = `<h5>Conexão</h5><div class="hint" style="margin:0 0 8px">${esc(a?.text || '?')} → ${esc(b?.text || '?')}</div>
    <input id="pRel" data-autofocus value="${esc(l.label)}" placeholder="Rótulo (ex.: depende de)">
    <div class="prow" style="margin-top:8px"><button class="pbtn" data-pa="relflip">⇄ Inverter sentido</button><button class="pbtn danger" data-pa="reldel">Excluir conexão</button></div>`;
  p.hidden = false;
  positionRelPop();
}
export function positionRelPop() {
  const p = $('#pop'),
    l = S.map.links.find((x) => x.id === S.selLink),
    a = l && L.get(l.from),
    b = l && L.get(l.to);
  if (!a || !b) {
    closePop();
    return;
  }
  const mx = ((a.x + a.w / 2 + b.x + b.w / 2) / 2) * S.zoom + S.panX,
    my = ((a.y + a.h / 2 + b.y + b.h / 2) / 2) * S.zoom + S.panY,
    W = $('#main').clientWidth,
    H = $('#main').clientHeight;
  p.style.left = Math.max(8, Math.min(W - p.offsetWidth - 8, mx - p.offsetWidth / 2)) + 'px';
  p.style.top = Math.max(8, Math.min(H - p.offsetHeight - 8, my + 20)) + 'px';
}
export const ICP = {
  style:
    '<path d="M4.5 11.5L11 5l7 7-6.5 6.5a1.5 1.5 0 0 1-2 0l-5-5a1.4 1.4 0 0 1 0-2z"/><path d="M4 12h14"/><path d="M8 2.5L11 5"/><path d="M20 15.5s1.8 2 1.8 3.2a1.8 1.8 0 0 1-3.6 0c0-1.2 1.8-3.2 1.8-3.2z"/>',
  text: '<path d="M6 16L12 4l6 12"/><path d="M8.3 11.5h7.4"/><path d="M4 20.5h16"/>',
  icon: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.2 4.2 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  image:
    '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  files:
    '<path d="M20.5 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  connect: '<circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="6" r="2.4"/><path d="M7.8 16.2l8.4-8.4"/>',
  comment: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8 12.2l2.8 2.8L16 9.5"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 16.5h5"/>',
  trash:
    '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/>',
  more: '<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>',
};
export const svgI = (k) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICP[k]}</svg>`;
export function buildToolbar() {
  const B = (k, t, ic) => `<button data-p="${k}" title="${t}">${svgI(ic || k)}</button>`;
  $('#ftb').innerHTML =
    '<span class="mcount" hidden></span>' +
    B('style', 'Estilo: preenchimento, borda, forma e cor do ramo') +
    B('text', 'Texto: negrito, itálico, tamanho e cor') +
    B('icon', 'Ícone') +
    '<span class="fsep"></span>' +
    B('image', 'Imagem') +
    B('files', 'Anexos') +
    B('link', 'Link') +
    B('connect', 'Conectar a outro tópico') +
    '<span class="fsep"></span>' +
    B('note', 'Nota') +
    B('comment', 'Comentários') +
    B('task', 'Tarefa') +
    '<span class="fsep"></span>' +
    B('more', 'Mais opções') +
    B('mdel', 'Excluir os tópicos selecionados (Delete)', 'trash');
}
export let POP = null;
export function updateOverlay() {
  const ftb = $('#ftb'),
    pc = $('#plusC'),
    pc2 = $('#plusC2'),
    ps = $('#plusS');
  if (!ftb) return;
  const b = S.sel && L.get(S.sel),
    n = b && find(S.sel)?.node;
  const show =
    b &&
    n &&
    S.map &&
    S.view === 'map' &&
    !S.present &&
    !S.connectFrom &&
    !(drag && drag.moved) &&
    !$('#canvas').hidden;
  if (!show) {
    ftb.hidden = pc.hidden = pc2.hidden = ps.hidden = true;
    if (POP === 'rel') positionRelPop();
    else if (POP) closePop();
    return;
  }
  const z = S.zoom,
    c = $('#canvas'),
    W = c.clientWidth,
    sx = b.x * z + S.panX,
    sy = b.y * z + S.panY,
    sw = b.w * z,
    sh = b.h * z;
  ftb.hidden = false;
  const has = {
    files: n.files?.length,
    link: n.link,
    comment: n.comments?.length,
    task: n.task,
    icon: n.icon,
    image: n.image,
    note: n.note,
    style:
      n.fill ||
      n.border ||
      n.shape ||
      n.color ||
      (n.borderW != null && n.borderW !== '') ||
      n.borderStyle ||
      (n.lineW != null && n.lineW !== '') ||
      n.lineStyle,
    text: n.bold || n.italic || n.underline || n.strike || n.size || n.textColor,
  };
  const multi = S.multi.size > 1,
    MOK = ['style', 'text', 'icon', 'mdel'];
  ftb.querySelectorAll('button').forEach((bt) => {
    const p = bt.dataset.p;
    bt.hidden = multi ? !MOK.includes(p) : p === 'mdel';
    bt.classList.toggle('has', !multi && !!has[p]);
    bt.classList.toggle('on', p === POP);
  });
  ftb.querySelectorAll('.fsep').forEach((s) => (s.hidden = multi));
  const mc = ftb.querySelector('.mcount');
  mc.hidden = !multi;
  mc.textContent = `${S.multi.size} selecionados`;
  const fw = ftb.offsetWidth,
    fh = ftb.offsetHeight;
  let ty = sy - fh - 16;
  // Embaixo do tópico se, em cima, ficaria atrás dos painéis do topo
  const topLimit = document.body.classList.contains('zen') ? 6 : 66;
  if (ty < topLimit) ty = Math.max(topLimit, sy + sh + 36);
  ftb.style.left = Math.max(6, Math.min(W - fw - 6, sx + sw / 2 - fw / 2)) + 'px';
  ftb.style.top = ty + 'px';
  if (multi) {
    pc.hidden = pc2.hidden = ps.hidden = true;
    if (POP) positionPop();
    return;
  }
  // Tamanho do botão acompanha o zoom (com limites), para não cobrir o tópico.
  const d = Math.round(Math.max(16, Math.min(26, 24 * z))),
    r = d / 2;
  const P = (el, x, y) => {
    el.hidden = false;
    el.style.width = el.style.height = d + 'px';
    el.style.left = x - r + 'px';
    el.style.top = y - r + 'px';
  };
  const vr = viewRoot(),
    lay = curLayout(),
    isRoot = S.sel === vr.id,
    // O contorno de seleção (2,5px + 3px de afastamento) cresce com o zoom;
    // os botões ficam sempre fora dele.
    o = 5.5 * z,
    base = o + r + 4,
    // Com filhos, pula a bolinha de junção dos ramos (16 de distância + ~6 de raio).
    gap = n.children.length && !isRoot ? Math.max(base, 22 * z + r + 4) : base;
  pc2.hidden = true;
  if (lay === 'org') {
    P(pc, sx + sw / 2, sy + sh + gap);
    if (isRoot) ps.hidden = true;
    else P(ps, sx + sw + base, sy + sh / 2);
  } else if (isRoot) {
    P(pc, sx + sw + base, sy + sh / 2);
    ps.hidden = true;
    if (lay === 'map') P(pc2, sx - base, sy + sh / 2);
  } else {
    P(pc, b.dir < 0 ? sx - gap : sx + sw + gap, sy + sh / 2);
    P(ps, sx + sw / 2, sy + sh + base);
  }
  if (POP) positionPop();
}
export function closePop() {
  POP = null;
  const p = $('#pop');
  if (p) {
    p.hidden = true;
    p.innerHTML = '';
  }
  $$('#ftb button.on').forEach((b) => b.classList.remove('on'));
}
export function positionPop() {
  const p = $('#pop'),
    ftb = $('#ftb');
  if (p.hidden || ftb.hidden) return;
  const H = $('#main').clientHeight,
    W = $('#main').clientWidth;
  const ft = parseFloat(ftb.style.top),
    fl = parseFloat(ftb.style.left),
    bt = ftb.querySelector(`[data-p="${POP}"]`);
  const ax = bt ? fl + bt.offsetLeft + bt.offsetWidth / 2 : fl + ftb.offsetWidth / 2;
  p.style.maxHeight = '';
  let top = ft + ftb.offsetHeight + 8;
  const ph = p.offsetHeight;
  if (top + ph > H - 8) {
    const up = ft - ph - 8;
    if (up >= 8) top = up;
    else {
      top = Math.max(8, top);
      p.style.maxHeight = H - top - 12 + 'px';
    }
  }
  p.style.top = top + 'px';
  p.style.left = Math.max(8, Math.min(W - p.offsetWidth - 8, ax - p.offsetWidth / 2)) + 'px';
}
export function openPop(kind) {
  if (kind === 'mdel') {
    closePop();
    deleteSel();
    return;
  }
  if (!S.sel) return;
  const n = find(S.sel)?.node;
  if (!n) return;
  if (POP === kind) {
    closePop();
    updateOverlay();
    return;
  }
  if (S.editing) finishEdit(true);
  if (kind === 'image' && !n.image) {
    $('#fImg').dataset.id = S.sel;
    $('#fImg').click();
    return;
  }
  if (kind === 'connect') {
    closePop();
    startConnect(S.sel);
    toast('Clique no tópico de destino');
    return;
  }
  POP = kind;
  if (kind === 'task' && !n.task) {
    commit(() => {
      n.task = { done: false, who: '', due: '', prio: '' };
    });
  }
  renderPop();
  updateOverlay();
  setTimeout(() => {
    const f = $('#pop').querySelector('[data-autofocus]');
    if (f) {
      f.focus();
      if (f.select && f.tagName === 'INPUT') f.select();
    }
  }, 20);
}
export function swRow(k, cur, list, transp) {
  return (
    '<div class="psw">' +
    (transp
      ? `<button class="swc tsw ${cur === 'transparent' ? 'on' : ''}" data-pa="set" data-k="${k}" data-v="transparent" title="Transparente"></button>`
      : '') +
    (list || SWATCHES)
      .map(
        (c) =>
          `<button class="swc ${(cur || '') === c ? 'on' : ''}" data-pa="set" data-k="${k}" data-v="${c}" ${c ? `style="background:${c};border-color:${c === '#ffffff' ? 'var(--line)' : c}"` : ''} title="${c || 'Automático'}">${c ? '' : 'A'}</button>`,
      )
      .join('') +
    `<label class="swc swcustom" title="Escolher outra cor"><input type="color" data-k="${k}" value="${/^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#888888'}">＋</label></div>`
  );
}
export function renderPop() {
  const p = $('#pop'),
    f = S.sel && find(S.sel),
    n = f?.node;
  if (!n || !POP) {
    closePop();
    return;
  }
  const isRoot = !f.parent;
  let h = '';
  switch (POP) {
    case 'style':
      h = `<h5>Preenchimento</h5>${swRow('fill', n.fill, FILLS, true)}<h5>Borda</h5>${swRow('border', n.border, null, true)}
      <h5>Espessura da borda</h5><div class="prow">${[
        ['', 'Tema'],
        ['0', 'Sem'],
        ['1', ''],
        ['2', ''],
        ['3', ''],
        ['4', ''],
        ['6', ''],
      ]
        .map(
          ([v, t]) =>
            `<button class="pbtn bwb ${String(n.borderW ?? '') === v ? 'on' : ''}" data-pa="set" data-k="borderW" data-v="${v}" title="${v === '' ? 'Espessura do tema' : v === '0' ? 'Sem borda' : v + ' px'}">${t || `<i style="height:${v}px"></i>`}</button>`,
        )
        .join('')}</div>
      <h5>Estilo da borda</h5><div class="prow">${[
        ['', 'solid', 'Contínua'],
        ['dashed', 'dashed', 'Tracejada'],
        ['dotted', 'dotted', 'Pontilhada'],
      ]
        .map(
          ([v, css, t]) =>
            `<button class="pbtn bsb ${(n.borderStyle || '') === v ? 'on' : ''}" data-pa="set" data-k="borderStyle" data-v="${v}" title="${t}"><i style="border-top-style:${css}"></i>${t}</button>`,
        )
        .join('')}</div>
      <h5>Forma</h5><div class="shp">${SHAPES.filter(
        (s) => !isRoot || S.multi.size > 1 || ['round', 'rect', 'pill'].includes(s[0]),
      )
        .map(
          ([v, t]) =>
            `<button class="${(n.shape || '') === v ? 'on' : ''}" data-pa="set" data-k="shape" data-v="${v}"><i class="p-${v}"></i>${t}</button>`,
        )
        .join('')}</div>
      <div class="prow" style="margin-top:6px"><button class="pbtn ${!n.shape ? 'on' : ''}" data-pa="set" data-k="shape" data-v="">Forma do tema</button></div>
      <h5>${isRoot && !S.multi.size ? 'Cor do tópico central' : 'Cor do ramo (linhas e subtópicos)'}</h5>${swRow('color', n.color)}
      <h5>Espessura da linha de conexão</h5><div class="prow">${[
        ['', 'Tema'],
        ['1', ''],
        ['2', ''],
        ['3', ''],
        ['4', ''],
        ['6', ''],
        ['8', ''],
      ]
        .map(
          ([v, t]) =>
            `<button class="pbtn bwb ${String(n.lineW ?? '') === v ? 'on' : ''}" data-pa="set" data-k="lineW" data-v="${v}" title="${v ? v + ' px' : 'Espessura do tema'}">${t || `<i style="height:${v}px"></i>`}</button>`,
        )
        .join('')}</div>
      <h5>Estilo da linha de conexão</h5><div class="prow">${[
        ['', 'solid', 'Contínua'],
        ['dashed', 'dashed', 'Tracejada'],
        ['dotted', 'dotted', 'Pontilhada'],
      ]
        .map(
          ([v, css, t]) =>
            `<button class="pbtn bsb ${(n.lineStyle || '') === v ? 'on' : ''}" data-pa="set" data-k="lineStyle" data-v="${v}"><i style="border-top-style:${css}"></i>${t}</button>`,
        )
        .join('')}</div>
      <div class="hint">Vale para a linha que chega a este tópico e para todo o ramo abaixo dele.${isRoot ? ' No tópico central, vale para o mapa inteiro.' : ''}</div>
      <div class="prow" style="margin-top:12px"><button class="pbtn" data-pa="clearstyle">↺ Limpar estilo</button><button class="pbtn" data-pa="copystyle" title="Copiar o estilo deste tópico">Copiar estilo</button>${S.styleClip ? '<button class="pbtn" data-pa="pastestyle">Colar estilo</button>' : ''}</div>`;
      break;
    case 'text':
      h = `<h5>Formato</h5><div class="prow"><button class="pbtn ${n.bold ? 'on' : ''}" data-pa="toggle" data-k="bold"><b>B</b></button><button class="pbtn ${n.italic ? 'on' : ''}" data-pa="toggle" data-k="italic"><i>I</i></button>
      <button class="pbtn ${n.underline ? 'on' : ''}" data-pa="toggle" data-k="underline"><u>U</u></button><button class="pbtn ${n.strike ? 'on' : ''}" data-pa="toggle" data-k="strike"><s>S</s></button></div>
      <h5>Tamanho</h5><div class="prow">${[
        ['s', 'Pequeno'],
        ['', 'Normal'],
        ['l', 'Grande'],
      ]
        .map(
          ([v, t]) =>
            `<button class="pbtn ${(n.size || '') === v ? 'on' : ''}" data-pa="set" data-k="size" data-v="${v}">${t}</button>`,
        )
        .join('')}</div>
      <h5>Cor do texto</h5>${swRow('textColor', n.textColor)}`;
      break;
    case 'icon': {
      const IB = (v, l, inner) =>
        `<button class="ic ${n.icon === v ? 'on' : ''}" data-pa="set" data-k="icon" data-v="${v}" data-q="${esc(norm(l))}" title="${esc(l)}">${inner}</button>`;
      const rec = (prefs.recentIcons || []).filter((v) => (v.startsWith('fi:') ? FI[v.slice(3)] : true));
      h = `<input id="pIconQ" data-autofocus placeholder="Buscar ícone… (ex.: prazo, aço, equipe)" autocomplete="off" style="margin-bottom:4px">
      ${n.icon ? `<div class="prow" style="margin:6px 0 2px"><button class="pbtn" data-pa="set" data-k="icon" data-v="">${fi('x-plain')} Remover ícone</button></div>` : ''}
      ${rec.length ? `<h5 class="icat">Recentes</h5><div class="icons ficons">${rec.map((v) => IB(v, 'recente', v.startsWith('fi:') ? fi(v.slice(3)) : esc(v))).join('')}</div>` : ''}
      ${FI_CATS.map((c) => `<h5 class="icat">${c.n}</h5><div class="icons ficons">${c.i.map(([k, l]) => IB('fi:' + k, l + ' ' + c.n, fi(k))).join('')}</div>`).join('')}
      <h5 class="icat">Emojis</h5><div class="icons">${ICONS.map((i) => `<button class="ic ${n.icon === i ? 'on' : ''}" data-pa="set" data-k="icon" data-v="${i}" data-q="emoji">${i}</button>`).join('')}</div><div class="hint icnone" hidden>Nenhum ícone encontrado.</div>`;
      break;
    }
    case 'link':
      h = `<h5>Link</h5><input id="pLink" data-autofocus placeholder="https://… ou \\\\servidor\\pasta\\arquivo" value="${esc(n.link || '')}">
      <div class="prow" style="margin-top:8px"><button class="pbtn pri" data-pa="linksave">Salvar</button>${n.link ? '<button class="pbtn" data-pa="linkopen">Abrir ↗</button><button class="pbtn danger" data-pa="linkdel">Remover</button>' : ''}</div>`;
      break;
    case 'note':
      h = `<h5>Nota</h5><textarea id="pNote" data-autofocus rows="7" placeholder="Detalhes, decisões, contexto…">${esc(n.note || '')}</textarea><div class="hint">Salva ao clicar fora do campo.</div>`;
      break;
    case 'files':
      h = `<h5>Anexos</h5>${(n.files || []).map((x) => `<div class="fl"><span title="${esc(x.name)}">${fi('document')} ${esc(x.name)}</span><small>${fmtSize(x.size)}</small><button data-pa="dlfile" data-v="${x.id}" title="Baixar">⬇</button><button data-pa="rmfile" data-v="${x.id}" title="Remover">✕</button></div>`).join('') || '<div class="hint" style="margin:0 0 6px">Nenhum anexo.</div>'}
      <div class="prow" style="margin-top:8px"><button class="pbtn pri" data-pa="addfile">＋ Anexar arquivo</button></div><div class="hint">Até 1,5 MB por arquivo (fica salvo dentro do mapa). Para arquivos maiores, use um link do OneDrive/SharePoint.</div>`;
      break;
    case 'comment':
      h = `<h5>Comentários</h5>${(n.comments || []).map((c) => `<div class="cm"><div class="cmh"><b>${esc(c.who || 'Anônimo')}</b><span>${new Date(c.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><button data-pa="rmcomment" data-v="${c.id}" title="Excluir">✕</button></div>${esc(c.text)}</div>`).join('') || '<div class="hint" style="margin:0 0 6px">Nenhum comentário ainda.</div>'}
      <input id="pWho" placeholder="Seu nome" value="${esc(prefs.author || '')}" style="margin-top:8px"><textarea id="pCm" data-autofocus rows="2" placeholder="Escreva um comentário… (Ctrl+Enter envia)" style="margin-top:6px"></textarea>
      <div class="prow" style="margin-top:6px"><button class="pbtn pri" data-pa="addcomment">Comentar</button></div>`;
      break;
    case 'task': {
      const t = n.task || {};
      h = `<h5>Tarefa</h5><label class="chkl"><input type="checkbox" id="pDone" ${t.done ? 'checked' : ''}> Concluída</label>
      <div class="grid2"><label class="f">Responsável<input id="pWhoT" value="${esc(t.who || '')}" placeholder="Nome"></label><label class="f">Prazo<input type="date" id="pDue" value="${esc(t.due || '')}"></label></div>
      <h5>Prioridade</h5><div class="prow">${['', 1, 2, 3].map((p) => `<button class="pbtn ${String(t.prio || '') === String(p) ? 'on' : ''}" data-pa="prio" data-v="${p}">${p ? PRIO[p].dot + ' ' + PRIO[p].t : 'Nenhuma'}</button>`).join('')}</div>
      <div class="prow" style="margin-top:12px"><button class="pbtn danger" data-pa="rmtask">Deixar de ser tarefa</button></div>`;
      break;
    }
    case 'image':
      h = `<h5>Imagem</h5>${n.image ? `<img src="${n.image}" alt="" style="max-width:100%;border-radius:8px;display:block">` : ''}
      <div class="prow" style="margin-top:8px"><button class="pbtn pri" data-pa="imgswap">Trocar imagem…</button><button class="pbtn danger" data-pa="imgdel">Remover</button></div><div class="hint">Dica: com o tópico selecionado, Ctrl+V cola uma imagem.</div>`;
      break;
    case 'more':
      h = `<div class="plist"><button data-pa="child">${fi('plus')}Novo subtópico</button><button data-pa="sib">${fi('plus')}Novo tópico irmão</button><button data-pa="focus">${fi('focus')}${S.focusId === n.id ? 'Sair do foco' : 'Focar neste ramo'}</button>
      ${n.children.length ? `<button data-pa="fold">${fi('chevron')}${n.collapsed ? 'Expandir' : 'Recolher'} ramo</button>` : ''}<button data-pa="dup">${fi('copy')}Duplicar ramo</button><button data-pa="copy">${fi('clipboard')}Copiar ramo</button>
      <button data-pa="connect">${fi('connect')}Conectar a outro tópico</button>${f.parent ? `<button data-pa="del" class="danger">${fi('trash')}Excluir</button>` : ''}</div>`;
      break;
  }
  p.innerHTML = h;
  p.hidden = false;
  positionPop();
}
export const fmtSize = (b) =>
  b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
export const STYLE_KEYS = [
  'fill',
  'border',
  'borderW',
  'borderStyle',
  'lineW',
  'lineStyle',
  'shape',
  'textColor',
  'color',
  'bold',
  'italic',
  'underline',
  'strike',
  'size',
];
export function popNode() {
  return S.sel && find(S.sel)?.node;
}
export function popAct(fn) {
  commit(fn);
  if (POP) {
    renderPop();
    updateOverlay();
  }
}
$('#pop').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pa]');
  if (!b) return;
  if (POP === 'rel') {
    const l = S.map.links.find((x) => x.id === S.selLink);
    if (!l) return;
    if (b.dataset.pa === 'relflip') {
      commit(() => {
        [l.from, l.to] = [l.to, l.from];
      });
      renderRelPop();
    }
    if (b.dataset.pa === 'reldel') {
      closePop();
      deleteSel();
    }
    return;
  }
  const n = popNode();
  if (!n) return;
  const a = b.dataset.pa,
    k = b.dataset.k,
    v = b.dataset.v;
  switch (a) {
    case 'imgswap':
      $('#fImg').dataset.id = n.id;
      $('#fImg').click();
      break;
    case 'imgdel':
      closePop();
      commit(() => {
        delete n.image;
        delete n.imgW;
        delete n.imgH;
      });
      break;
    case 'set': {
      if (k === 'icon' && v) {
        prefs.recentIcons = [v, ...(prefs.recentIcons || []).filter((x) => x !== v)].slice(0, 18);
        savePrefs();
      }
      const T = targets();
      popAct(() =>
        T.forEach((t) => {
          if (v) t[k] = v;
          else delete t[k];
        }),
      );
      break;
    }
    case 'toggle': {
      const T = targets(),
        on = !n[k];
      popAct(() =>
        T.forEach((t) => {
          if (on) t[k] = true;
          else delete t[k];
        }),
      );
      break;
    }
    case 'clearstyle': {
      const T = targets();
      popAct(() => T.forEach((t) => STYLE_KEYS.forEach((x) => delete t[x])));
      break;
    }
    case 'copystyle':
      S.styleClip = {};
      STYLE_KEYS.forEach((x) => {
        if (n[x] != null) S.styleClip[x] = n[x];
      });
      renderPop();
      toast('Estilo copiado — selecione outro tópico e use “Colar estilo”');
      break;
    case 'pastestyle': {
      const T = targets();
      popAct(() =>
        T.forEach((t) => {
          STYLE_KEYS.forEach((x) => delete t[x]);
          Object.assign(t, clone(S.styleClip));
        }),
      );
      break;
    }
    case 'linksave': {
      const val = $('#pLink').value.trim();
      popAct(() => {
        if (val) n.link = val;
        else delete n.link;
      });
      break;
    }
    case 'linkopen':
      if (n.link) window.open(normUrl(n.link), '_blank', 'noopener');
      break;
    case 'linkdel':
      popAct(() => {
        delete n.link;
      });
      break;
    case 'addfile':
      $('#fFile').dataset.id = n.id;
      $('#fFile').click();
      break;
    case 'dlfile': {
      const x = n.files?.find((f) => f.id === v);
      if (x) {
        const l = document.createElement('a');
        l.href = x.data;
        l.download = x.name;
        document.body.appendChild(l);
        l.click();
        l.remove();
      }
      break;
    }
    case 'rmfile':
      popAct(() => {
        n.files = n.files.filter((f) => f.id !== v);
        if (!n.files.length) delete n.files;
      });
      break;
    case 'addcomment': {
      const t = $('#pCm').value.trim();
      if (!t) return;
      const who = $('#pWho').value.trim();
      prefs.author = who;
      savePrefs();
      popAct(() => {
        (n.comments = n.comments || []).push({ id: uid(), who, text: t, at: Date.now() });
      });
      setTimeout(() => $('#pCm')?.focus(), 20);
      break;
    }
    case 'rmcomment':
      popAct(() => {
        n.comments = n.comments.filter((c) => c.id !== v);
        if (!n.comments.length) delete n.comments;
      });
      break;
    case 'prio':
      popAct(() => {
        n.task.prio = v ? +v : '';
      });
      break;
    case 'rmtask':
      closePop();
      commit(() => {
        delete n.task;
      });
      break;
    case 'child':
      closePop();
      addChild(n.id);
      break;
    case 'sib':
      closePop();
      addSibling();
      break;
    case 'focus':
      closePop();
      setFocus(S.focusId === n.id ? null : n.id);
      break;
    case 'fold':
      closePop();
      toggleCollapse(n.id);
      break;
    case 'dup':
      closePop();
      duplicateSel();
      break;
    case 'copy':
      closePop();
      copySel(false);
      break;
    case 'connect':
      closePop();
      startConnect(n.id);
      toast('Clique no tópico de destino');
      break;
    case 'del':
      closePop();
      deleteSel();
      break;
  }
});
$('#pop').addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'pRel') {
    const l = S.map.links.find((x) => x.id === S.selLink);
    if (l && t.value.trim() !== l.label)
      commit(() => {
        l.label = t.value.trim();
      });
    return;
  }
  const n = popNode();
  if (!n) return;
  if (t.type === 'color' && t.dataset.k) {
    const T = targets();
    popAct(() =>
      T.forEach((x) => {
        x[t.dataset.k] = t.value;
      }),
    );
    return;
  }
  switch (t.id) {
    case 'pNote':
      commit(
        () => {
          if (t.value.trim()) n.note = t.value;
          else delete n.note;
        },
        { keepInspector: false },
      );
      break;
    case 'pDone':
      popAct(() => {
        n.task.done = t.checked;
      });
      break;
    case 'pWhoT':
      commit(() => {
        n.task.who = t.value.trim();
      });
      break;
    case 'pDue':
      commit(() => {
        n.task.due = t.value;
      });
      break;
  }
});
$('#pop').addEventListener('input', (e) => {
  if (e.target.id !== 'pIconQ') return;
  const q = norm(e.target.value.trim()),
    p = $('#pop');
  let any = false;
  p.querySelectorAll('.icons').forEach((g) => {
    let vis = 0;
    g.querySelectorAll('.ic').forEach((b) => {
      const ok = !q || (b.dataset.q || '').includes(q);
      b.hidden = !ok;
      if (ok) vis++;
    });
    g.hidden = !vis;
    const h = g.previousElementSibling;
    if (h && h.classList.contains('icat')) h.hidden = !vis;
    if (vis) any = true;
  });
  p.querySelector('.icnone').hidden = any;
});
$('#pop').addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') {
    e.preventDefault();
    closePop();
    updateOverlay();
    return;
  }
  if (e.target.id === 'pRel' && e.key === 'Enter') {
    e.preventDefault();
    e.target.blur();
    return;
  }
  if (e.target.id === 'pLink' && e.key === 'Enter') {
    e.preventDefault();
    $('#pop [data-pa=linksave]').click();
  }
  if (e.target.id === 'pCm' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    $('#pop [data-pa=addcomment]').click();
  }
});
$('#ftb').addEventListener('pointerdown', (e) => e.preventDefault());
$('#ftb').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]');
  if (b) openPop(b.dataset.p);
});
['#plusC', '#plusC2', '#plusS'].forEach((s) => ($(s).innerHTML = fi('plus')));
$('#plusC').onclick = () => {
  closePop();
  // Só no layout de dois lados o botão define o lado; nos outros, o app equilibra
  // para o mapa ficar bem distribuído se o layout for trocado depois.
  addChild(S.sel, curLayout() === 'map' && S.sel === S.map.root.id ? 'right' : undefined);
};
$('#plusC2').onclick = () => {
  closePop();
  addChild(S.sel, 'left');
};
$('#plusS').onclick = () => {
  closePop();
  addSibling();
};
$('#fFile').addEventListener('change', (e) => {
  const f = e.target.files[0],
    id = e.target.dataset.id;
  e.target.value = '';
  if (!f) return;
  if (f.size > 1.5 * 1048576) {
    toast(
      'Arquivo muito grande (máx. 1,5 MB). Use um link do OneDrive/SharePoint para arquivos maiores.',
      5000,
    );
    return;
  }
  const fr = new FileReader();
  fr.onload = () => {
    const n = find(id)?.node;
    if (!n) return;
    commit(() => {
      (n.files = n.files || []).push({
        id: uid(),
        name: f.name,
        type: f.type,
        size: f.size,
        data: fr.result,
      });
    });
    if (POP === 'files') {
      renderPop();
      updateOverlay();
    }
    toast('Arquivo anexado');
  };
  fr.readAsDataURL(f);
});
