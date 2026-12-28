/** Diálogo de temas: prévia, edição e tema padrão. */
import { CUSTOM, allThemes, getTheme, saveThemes, themeExists } from '../config/theme-store.js';
import { DEFAULT_THEME, FONTS, LINES, SHAPES, TDEF } from '../config/themes.js';
import { commit } from '../core/history.js';
import { flushSave, scheduleSave } from '../core/persistence.js';
import { prefs, savePrefs } from '../core/prefs.js';
import { S } from '../core/state.js';
import { LS } from '../core/storage.js';
import { $, cvVar, esc, lum, uid } from '../core/utils.js';
import { syncWrite } from '../io/folder-sync.js';
import { edgePath } from '../render/edges.js';
import { render } from '../render/render.js';
import { toast } from './toast.js';

export let TM_SEL = null;
let edited = false; // o tema do mapa aberto mudou e precisa ser salvo/sincronizado
export const tDots = (t) =>
  `<span class="tdots"><i style="background:${t.root}"></i>${(t.pal || [])
    .slice(0, 5)
    .map((c) => `<i style="background:${c}"></i>`)
    .join('')}</span>`;
export function themePreview(t) {
  t = { ...TDEF, ...t };
  const bg = t.bg || cvVar('--canvas') || '#fafbfd',
    dk = t.bg ? lum(t.bg) < 0.45 : lum(bg) < 0.45,
    txt = dk ? '#e6ebf4' : '#1b2433';
  const W = 340,
    H = 150,
    fam = (t.font || 'Segoe UI').replace(/"/g, '');
  const root = { x: 120, y: 57, w: 100, h: 36, lvl: 0 },
    rr = t.shape0 === 'pill' ? 18 : t.shape0 === 'rect' ? 3 : 10;
  const ks = [
    { x: 250, y: 20, dir: 1, t: 'Ideia' },
    { x: 250, y: 104, dir: 1, t: 'Tarefa' },
    { x: 28, y: 20, dir: -1, t: 'Meta' },
    { x: 28, y: 104, dir: -1, t: 'Nota' },
  ];
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="${fam}, sans-serif"><rect width="${W}" height="${H}" fill="${bg}"/>`;
  ks.forEach((k, i) => {
    const c = t.pal[i % t.pal.length],
      cb = { x: k.x, y: k.y, w: 62, h: 26, dir: k.dir, lvl: 1, ul: t.shape1 === 'line' };
    s += `<path d="${edgePath(root, cb, t.line)}" stroke="${c}" stroke-width="${(+t.lineW || 2) + 1}" fill="none" stroke-linecap="round"/>`;
    const sh = t.shape1;
    let tc = txt;
    if (['round', 'rect', 'pill'].includes(sh)) {
      const r = sh === 'pill' ? 13 : sh === 'rect' ? 2 : 7;
      s += `<rect x="${cb.x}" y="${cb.y}" width="${cb.w}" height="${cb.h}" rx="${r}" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="2"/>`;
    } else if (sh === 'fill') {
      s += `<rect x="${cb.x}" y="${cb.y}" width="${cb.w}" height="${cb.h}" rx="6" fill="${c}"/>`;
      tc = '#fff';
    } else if (sh === 'line')
      s += `<line x1="${cb.x}" y1="${cb.y + cb.h}" x2="${cb.x + cb.w}" y2="${cb.y + cb.h}" stroke="${c}" stroke-width="2"/>`;
    s += `<text x="${cb.x + cb.w / 2}" y="${cb.y + cb.h / 2}" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="600" fill="${tc}">${k.t}</text>`;
  });
  s += t.rootTransparent
    ? `<rect x="${root.x + 1}" y="${root.y + 1}" width="${root.w - 2}" height="${root.h - 2}" rx="${rr}" fill="${bg}" stroke="${t.root}" stroke-width="2"/>`
    : `<rect x="${root.x}" y="${root.y}" width="${root.w}" height="${root.h}" rx="${rr}" fill="${t.root}"/>`;
  s += `<text x="${root.x + root.w / 2}" y="${root.y + root.h / 2}" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="700" fill="${t.rootTransparent ? txt : t.rootText}">Tema</text>`;
  return s + '</svg>';
}
export function openThemes() {
  TM_SEL = S.map.theme && themeExists(S.map.theme) ? S.map.theme : DEFAULT_THEME;
  renderThemes();
  $('#themesDlg').showModal();
}
export function renderThemeList() {
  $('#tmList').innerHTML =
    Object.entries(allThemes())
      .map(
        ([id, t]) =>
          `<button class="tmi ${id === TM_SEL ? 'on' : ''}" data-id="${id}">${tDots(t)}<span>${esc(t.name)}${id === S.map.theme ? ' ✓' : ''}</span>${id === (prefs.defaultTheme || DEFAULT_THEME) ? '<em title="Padrão para novos mapas">★</em>' : ''}${CUSTOM[id] ? '' : '<small>pronto</small>'}</button>`,
      )
      .join('') +
    '<button class="tmi" data-a="new" style="color:var(--sel);font-weight:600">＋ Novo tema</button>';
}
export function renderThemes() {
  renderThemeList();
  const t = getTheme(TM_SEL),
    custom = !!CUSTOM[TM_SEL],
    isDef = TM_SEL === (prefs.defaultTheme || DEFAULT_THEME);
  const sel = (k, opts) =>
    `<select data-k="${k}">${opts.map(([v, l]) => `<option value="${v}" ${String(t[k]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  let h = `<div id="tmPrev">${themePreview(t)}</div>`;
  if (custom) {
    h += `<div class="tform">
      <label class="full">Nome do tema<input data-k="name" value="${esc(t.name)}"></label>
      <label>Tópico central — fundo<input type="color" data-k="root" value="${t.root}"></label>
      <label>Tópico central — texto<input type="color" data-k="rootText" value="${t.rootText}"></label>
      <label class="chkl full"><input type="checkbox" data-k="rootTransparent" ${t.rootTransparent ? 'checked' : ''}> Tópico central transparente (sem preenchimento; a cor de fundo acima vira a cor da borda)</label>
      <label class="full">Cores dos ramos (na ordem em que são criados)<span class="pal8">${t.pal.map((c, i) => `<input type="color" data-k="pal" data-i="${i}" value="${c}">`).join('')}</span></label>
      <label>Fundo do mapa<span class="prow"><label class="chkl" style="color:var(--text)"><input type="checkbox" data-k="bgOn" ${t.bg ? 'checked' : ''}> Fundo próprio</label><input type="color" data-k="bg" value="${t.bg || '#ffffff'}" ${t.bg ? '' : 'disabled'}></span></label>
      <label>Fonte${sel(
        'font',
        FONTS.map((f) => [f, f || 'Padrão do app']),
      )}</label>
      <label>Tipo de linha${sel('line', LINES)}</label>
      <label>Espessura da linha<input type="range" min="1" max="6" step="1" data-k="lineW" value="${t.lineW}"></label>
      <label>Espessura da borda dos tópicos${sel('borderW', [
        ['', 'Padrão'],
        ['0', 'Sem borda'],
        ['1', '1 px'],
        ['2', '2 px'],
        ['3', '3 px'],
        ['4', '4 px'],
        ['6', '6 px'],
      ])}</label>
      <label>Forma do tópico central${sel(
        'shape0',
        SHAPES.filter((s) => ['round', 'rect', 'pill'].includes(s[0])),
      )}</label>
      <label>Forma do 1º nível${sel('shape1', SHAPES)}</label>
      <label>Forma dos demais níveis${sel('shape2', SHAPES)}</label>
    </div>`;
  } else
    h += `<div class="tnote">Este é um tema pronto. Para mudar cores, fonte, linhas ou formas, clique em <b>Duplicar para editar</b> e ajuste a cópia.</div>`;
  h += `<div class="tacts"><button class="btnp" data-a="use">${TM_SEL === S.map.theme ? '✓ Em uso neste mapa' : 'Usar neste mapa'}</button>
    <button class="btn" data-a="default" ${isDef ? 'disabled' : ''}>${isDef ? '★ Padrão para novos mapas' : '☆ Definir como padrão'}</button>
    <button class="btn" data-a="dup">⧉ ${custom ? 'Duplicar' : 'Duplicar para editar'}</button>${custom ? '<button class="btn danger" data-a="del">Excluir tema</button>' : ''}
    <button class="btn" data-a="applyall" title="Aplicar este tema a todos os mapas salvos">Aplicar a todos os mapas</button></div>`;
  $('#tmEdit').innerHTML = h;
}
export function newCustomTheme(base, name) {
  const id = 't_' + uid();
  CUSTOM[id] = { ...getTheme(base), name, pal: [...getTheme(base).pal] };
  saveThemes();
  TM_SEL = id;
  renderThemes();
}
$('#tmList').addEventListener('click', (e) => {
  const b = e.target.closest('.tmi');
  if (!b) return;
  if (b.dataset.a === 'new') {
    newCustomTheme(TM_SEL, 'Meu tema');
    return;
  }
  TM_SEL = b.dataset.id;
  renderThemes();
});
$('#tmEdit').addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (!a) return;
  switch (a) {
    case 'use':
      if (S.map.theme !== TM_SEL)
        commit(() => {
          S.map.theme = TM_SEL;
        });
      renderThemes();
      break;
    case 'default':
      prefs.defaultTheme = TM_SEL;
      savePrefs();
      renderThemes();
      toast('Novos mapas usarão o tema “' + getTheme(TM_SEL).name + '”');
      break;
    case 'dup':
      newCustomTheme(TM_SEL, getTheme(TM_SEL).name + ' (cópia)');
      break;
    case 'del':
      if (
        !confirm(
          'Excluir o tema “' +
            getTheme(TM_SEL).name +
            '”? Mapas que o usam voltam para o tema ' +
            getTheme(DEFAULT_THEME).name +
            '.',
        )
      )
        return;
      delete CUSTOM[TM_SEL];
      saveThemes();
      if (prefs.defaultTheme === TM_SEL) {
        prefs.defaultTheme = DEFAULT_THEME;
        savePrefs();
      }
      TM_SEL = DEFAULT_THEME;
      render();
      renderThemes();
      break;
    case 'applyall': {
      if (!confirm('Aplicar o tema “' + getTheme(TM_SEL).name + '” a todos os ' + S.index.length + ' mapas?'))
        return;
      flushSave();
      S.index.forEach((x) => {
        if (x.id === S.map.id) return;
        const m = LS.get('mm.map.' + x.id, null);
        if (m) {
          m.theme = TM_SEL;
          m.updated = Date.now();
          LS.set('mm.map.' + x.id, m);
          syncWrite(x.id);
        }
      });
      commit(() => {
        S.map.theme = TM_SEL;
      });
      renderThemes();
      toast('Tema aplicado a todos os mapas');
      break;
    }
  }
});
export function onThemeInput(e) {
  const t = e.target,
    k = t.dataset.k,
    th = CUSTOM[TM_SEL];
  if (!k || !th) return;
  if (k === 'pal') th.pal[+t.dataset.i] = t.value;
  else if (k === 'bgOn') {
    const ci = $('#tmEdit [data-k=bg]');
    ci.disabled = !t.checked;
    th.bg = t.checked ? ci.value : '';
  } else if (k === 'lineW') th.lineW = +t.value;
  else if (k === 'rootTransparent') th.rootTransparent = t.checked;
  else th[k] = t.value;
  saveThemes();
  $('#tmPrev').innerHTML = themePreview(getTheme(TM_SEL));
  renderThemeList();
  if (S.map.theme === TM_SEL) {
    edited = true;
    render({ keepInspector: true });
  }
}
$('#tmEdit').addEventListener('input', onThemeInput);
$('#tmEdit').addEventListener('change', (e) => {
  if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox') onThemeInput(e);
});
$('#themesDlg').addEventListener('close', () => {
  if (edited) scheduleSave();
  edited = false;
});
