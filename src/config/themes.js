/** Temas prontos, padrões de tema (TDEF) e paletas/opções usadas na formatação. */
/** Tema usado em novos mapas quando o usuário não escolheu outro padrão. */
export const DEFAULT_THEME = 'monoRoxo';
export const THEMES = {
  navy: {
    name: 'Navy',
    root: '#1f3a68',
    pal: ['#2f6fdc', '#0e9f9d', '#e8833a', '#8b5cf6', '#d94667', '#3c9a4c', '#c99a1e', '#5b6b8c'],
  },
  vivo: {
    name: 'Vivo',
    root: '#334155',
    pal: ['#e11d48', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#f97316'],
  },
  pastel: {
    name: 'Pastel',
    root: '#6d5bd0',
    pal: ['#6f9ef0', '#f19a6b', '#6cc48c', '#ee7fa5', '#a48ce8', '#e3bd45', '#5fc2c2', '#b8a07e'],
  },
  floresta: {
    name: 'Floresta',
    root: '#1f4d3a',
    pal: ['#2e8b57', '#7a9a3a', '#c08a2e', '#3b7f8f', '#8c5a3c', '#5c8a6e', '#a3743c', '#4f6d5a'],
  },
  sobrio: {
    name: 'Sóbrio',
    root: '#111827',
    pal: ['#475569', '#64748b', '#334155', '#6b7280', '#52525b', '#57534e', '#4b5563', '#71717a'],
    shape2: 'none',
  },
  corporativo: {
    name: 'Corporativo',
    root: '#1f3a68',
    pal: ['#1f5fbf', '#0f7c86', '#b45309', '#6d28d9', '#be123c', '#15803d', '#a16207', '#475569'],
    line: 'elbow',
    shape0: 'rect',
    shape1: 'rect',
    shape2: 'none',
    font: 'Calibri',
  },
  // Monocromáticos: uma só cor em tons próximos, para mapas sem "carnaval".
  monoAzul: {
    name: 'Mono Azul',
    root: '#1f3a68',
    pal: ['#2f6fdc', '#2a63c6', '#3a78e0', '#2559b3', '#4583e4', '#2f6fdc', '#2a63c6', '#3a78e0'],
  },
  monoGrafite: {
    name: 'Mono Grafite',
    root: '#1f2937',
    pal: ['#4b5563', '#374151', '#5b6573', '#424b58', '#6b7280', '#4b5563', '#374151', '#5b6573'],
  },
  monoVerde: {
    name: 'Mono Verde',
    root: '#14532d',
    pal: ['#15803d', '#166534', '#1e8a47', '#0f6b33', '#2a9653', '#15803d', '#166534', '#1e8a47'],
  },
  monoVinho: {
    name: 'Mono Vinho',
    root: '#5b1a2b',
    pal: ['#9f1239', '#881337', '#ad2347', '#7a1030', '#b83355', '#9f1239', '#881337', '#ad2347'],
  },
  monoRoxo: {
    name: 'Mono Roxo',
    root: '#3b1f6e',
    pal: ['#7c3aed', '#6d28d9', '#8b4ff0', '#5b21b6', '#9661f2', '#7c3aed', '#6d28d9', '#8b4ff0'],
  },
  monoRosa: {
    name: 'Mono Rosa',
    root: '#6b1d45',
    pal: ['#db2777', '#be185d', '#e2438a', '#a3164f', '#e75b98', '#db2777', '#be185d', '#e2438a'],
  },
  monoPetroleo: {
    name: 'Mono Petróleo',
    root: '#113f45',
    pal: ['#0f766e', '#115e59', '#14847b', '#0d5650', '#1b948a', '#0f766e', '#115e59', '#14847b'],
  },
  monoLaranja: {
    name: 'Mono Laranja',
    root: '#6b2e0e',
    pal: ['#ea580c', '#c2410c', '#f06a22', '#a8380b', '#f47c3c', '#ea580c', '#c2410c', '#f06a22'],
  },
  vivoMono: {
    name: 'Vivo Monocromático',
    root: '#8b5cf6',
    rootTransparent: true, // só o contorno
    pal: ['#8b5cf6', '#8b5cf6', '#8b5cf6', '#8b5cf6', '#8b5cf6', '#8b5cf6', '#8b5cf6', '#8b5cf6'],
  },
  lousa: {
    name: 'Lousa',
    root: '#fbbf24',
    rootText: '#111827',
    bg: '#1f2a37',
    pal: ['#60a5fa', '#34d399', '#f472b6', '#fb923c', '#a78bfa', '#facc15', '#2dd4bf', '#f87171'],
    line: 'straight',
    shape0: 'pill',
    shape1: 'pill',
    shape2: 'none',
    lineW: 2,
  },
};
export const TDEF = {
  rootText: '#ffffff',
  bg: '',
  line: 'curve',
  lineW: 2,
  borderW: '',
  shape0: 'round',
  shape1: 'round',
  shape2: 'none',
  font: '',
};
export const FONTS = [
  '',
  'Segoe UI',
  'Calibri',
  'Arial',
  'Verdana',
  'Tahoma',
  'Trebuchet MS',
  'Georgia',
  'Cambria',
  'Consolas',
  'Comic Sans MS',
];
export const SHAPES = [
  ['round', 'Arredondado'],
  ['rect', 'Retângulo'],
  ['pill', 'Pílula'],
  ['fill', 'Preenchido'],
  ['line', 'Sublinhado'],
  ['none', 'Sem borda'],
];
export const LINES = [
  ['curve', 'Curva'],
  ['straight', 'Reta'],
  ['elbow', 'Ângulo'],
];
export const FILLS = [
  '',
  '#ffffff',
  '#fef3c7',
  '#dcfce7',
  '#dbeafe',
  '#fce7f3',
  '#ede9fe',
  '#fee2e2',
  '#e2e8f0',
  '#2f6fdc',
  '#0e9f9d',
  '#3c9a4c',
  '#c99a1e',
  '#e8833a',
  '#d94667',
  '#8b5cf6',
  '#1f3a68',
  '#111827',
];
export const SWATCHES = [
  '',
  '#2f6fdc',
  '#0e9f9d',
  '#3c9a4c',
  '#c99a1e',
  '#e8833a',
  '#d94667',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
  '#1f3a68',
  '#111827',
];
