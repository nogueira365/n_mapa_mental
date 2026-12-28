/**
 * Limpeza de dados que vêm de fora (arquivos importados e pasta sincronizada).
 *
 * Cores, imagens e ids entram direto no HTML/SVG da tela; por isso só passam valores
 * em formatos conhecidos. Funções puras, sem DOM.
 */
import { FONTS, LINES, SHAPES } from '../config/themes.js';

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const IMAGE = /^data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/;
const FILE = /^data:[^"'<>\s]*$/;
const SHAPE_IDS = SHAPES.map((s) => s[0]);
const LINE_IDS = LINES.map((l) => l[0]);
const DASHES = ['dashed', 'dotted'];

/** Id seguro para usar em atributos, seletores e chaves de objeto. */
export const isSafeId = (id) => typeof id === 'string' && /^[A-Za-z0-9][\w-]{0,63}$/.test(id);

const color = (v) => (v === 'transparent' || HEX.test(v) ? v : undefined);
const oneOf = (list) => (v) => (list.includes(v) ? v : undefined);
const flag = (v) => (v ? true : undefined);
const text = (v) => (v == null || v === '' || typeof v === 'object' ? undefined : String(v));
const number = (min, max) => (v) => {
  if (v == null || v === '' || typeof v === 'object') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};
// A interface compara a espessura como texto ("2"), por isso o tipo é preservado.
const width = (v) => (number(0, 20)(v) === undefined ? undefined : String(v));

const FIELDS = {
  color,
  fill: color,
  border: color,
  textColor: color,
  bold: flag,
  italic: flag,
  underline: flag,
  strike: flag,
  collapsed: flag,
  size: oneOf(['s', 'l']),
  side: oneOf(['left', 'right']),
  shape: oneOf(SHAPE_IDS),
  borderStyle: oneOf(DASHES),
  lineStyle: oneOf(DASHES),
  borderW: width,
  lineW: width,
  icon: (v) => (typeof v === 'string' && v.length <= 40 && v ? v : undefined),
  note: text,
  link: text,
  image: (v) => (typeof v === 'string' && IMAGE.test(v) ? v : undefined),
  imgW: number(1, 5000),
  imgH: number(1, 5000),
};

/** Copia para um objeto novo só os campos simples de tópico que são válidos. */
export function cleanFields(n) {
  const o = {};
  for (const k in FIELDS) {
    const v = FIELDS[k](n[k]);
    if (v !== undefined) o[k] = v;
  }
  return o;
}

export const cleanTask = (t) => ({
  done: !!t.done,
  who: text(t.who) || '',
  due: /^\d{4}-\d{2}-\d{2}$/.test(t.due) ? t.due : '',
  prio: [1, 2, 3].includes(Number(t.prio)) ? Number(t.prio) : '',
});

export const isFileData = (v) => typeof v === 'string' && FILE.test(v);

/** Tema importado → tema válido, ou null se não tiver o mínimo (cor central e paleta). */
export function cleanTheme(t) {
  if (!t || typeof t !== 'object' || !HEX.test(t.root) || !Array.isArray(t.pal)) return null;
  const pal = t.pal.filter((c) => HEX.test(c)).slice(0, 8);
  if (!pal.length) return null;
  const o = { name: String(t.name || 'Tema importado').slice(0, 80), root: t.root, pal };
  const set = (k, v) => {
    if (v !== undefined) o[k] = v;
  };
  if (HEX.test(t.rootText)) o.rootText = t.rootText;
  if (HEX.test(t.bg)) o.bg = t.bg;
  if (t.rootTransparent) o.rootTransparent = true;
  set('line', oneOf(LINE_IDS)(t.line));
  set('lineW', number(1, 6)(t.lineW));
  set('borderW', width(t.borderW));
  set('font', oneOf(FONTS)(t.font));
  set('shape0', oneOf(['round', 'rect', 'pill'])(t.shape0));
  set('shape1', oneOf(SHAPE_IDS)(t.shape1));
  set('shape2', oneOf(SHAPE_IDS)(t.shape2));
  return o;
}

/** Objeto { id: tema } → só as entradas válidas. */
export function cleanThemes(themes) {
  const out = {};
  if (themes && typeof themes === 'object')
    for (const [id, t] of Object.entries(themes)) {
      const c = isSafeId(id) && cleanTheme(t);
      if (c) out[id] = c;
    }
  return out;
}
