// Shared drawing helpers. No dependencies: text is drawn from glyph outlines,
// so the images look the same on every device.
import { readFileSync } from 'node:fs';

const glyphs = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8'));

export const C = {
  night: '#0a111b',
  plate: '#131d29',
  edge: '#2c3c4b',
  mist: '#dbe4ea',
  fog: '#93a5b3',
  amber: '#ffb81c',
  gold: '#ffe29a',
};

export const n1 = (v) => +v.toFixed(1);

export function textWidth(str, size, weight = 500) {
  return [...str].reduce((w, ch) => w + (glyphs[weight][ch] || glyphs[weight]['?'])[0], 0) * size / 1000;
}

export function text(str, x, y, size, { weight = 500, fill = C.mist, anchor = 'start' } = {}) {
  const width = textWidth(str, size, weight);
  let pen = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x;
  let d = '';
  for (const ch of str) {
    const [adv, path] = glyphs[weight][ch] || glyphs[weight]['?'];
    let i = 0;
    d += path.replace(/-?\d+/g, (v) => {
      const out = n1((i++ % 2 ? y : pen) + v * size / 1000);
      return out;
    });
    pen += adv * size / 1000;
  }
  return `<path fill="${fill}" d="${d}"/>`;
}

// Deterministic pseudo random numbers, so a rebuild without new data gives the same file.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Panel with two cut corners, like an armour plate.
export function plate(w, h, cut, inset = 0) {
  const a = inset, r = w - inset, b = h - inset;
  return `M${a} ${a}H${r - cut}L${r} ${a + cut}V${b}H${a + cut}L${a} ${b - cut}Z`;
}

export function svg(w, h, title, desc, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">` +
    `<title id="t">${title}</title><desc id="d">${desc}</desc>${body}</svg>\n`;
}
