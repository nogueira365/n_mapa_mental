/** Dados do mapa embutidos em PNG (chunk tEXt) e SVG (metadata). */
import { CUSTOM } from '../config/theme-store.js';
import { S } from '../core/state.js';

export const b64enc = (s) => btoa(unescape(encodeURIComponent(s))),
  b64dec = (b) => decodeURIComponent(escape(atob(b)));
export const mapPayload = () =>
  JSON.stringify({ app: 'mapas-mentais', version: 1, ...S.map, themeData: CUSTOM[S.map.theme] || undefined });
export const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export const crc32 = (b) => {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
export async function pngWithData(blob) {
  const src = new Uint8Array(await blob.arrayBuffer()),
    data = new TextEncoder().encode('mindmap\0' + b64enc(mapPayload()));
  const chunk = new Uint8Array(12 + data.length),
    dv = new DataView(chunk.buffer);
  dv.setUint32(0, data.length);
  chunk.set([116, 69, 88, 116], 4);
  chunk.set(data, 8);
  dv.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  const iend = src.length - 12,
    out = new Uint8Array(src.length + chunk.length);
  out.set(src.subarray(0, iend));
  out.set(chunk, iend);
  out.set(src.subarray(iend), iend + chunk.length);
  return new Blob([out], { type: 'image/png' });
}
export function pngReadData(u) {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  let p = 8;
  while (p + 8 <= u.length) {
    const len = dv.getUint32(p),
      type = String.fromCharCode(...u.subarray(p + 4, p + 8));
    if (type === 'tEXt') {
      const d = u.subarray(p + 8, p + 8 + len),
        z = d.indexOf(0);
      if (z > 0 && new TextDecoder('latin1').decode(d.subarray(0, z)) === 'mindmap') {
        try {
          return b64dec(new TextDecoder('latin1').decode(d.subarray(z + 1)));
        } catch (e) {
          return null;
        }
      }
    }
    if (type === 'IEND') break;
    p += 12 + len;
  }
  return null;
}
export const svgWithData = (svg) =>
  svg.replace(
    '</svg>',
    `<metadata><mmdata xmlns="urn:mapas-mentais">${b64enc(mapPayload())}</mmdata></metadata></svg>`,
  );
