// Draws the images that never change: the banner and the tool / contact chips.
// Run by hand after a design change:  node .github/scripts/build-static.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { C, n1, plate, rng, svg, text, textWidth } from './lib.mjs';

const icons = JSON.parse(readFileSync(new URL('./icons.json', import.meta.url), 'utf8'));
const out = new URL('../../assets/', import.meta.url);
mkdirSync(new URL('chips/', out), { recursive: true });
const save = (name, data) => writeFileSync(new URL(name, out), data);

// ---------- banner ----------

function rain(w, h, count, len, seed) {
  const r = rng(seed);
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = r() * (w + 80), y = r() * h, l = len * (0.6 + r() * 0.8);
    // drawn twice, one height apart, so the loop has no seam
    for (const o of [0, -h]) d += `M${n1(x)} ${n1(y + o)}l${n1(-l * 0.16)} ${n1(l)}`;
  }
  return d;
}

function bokeh(spots) {
  return spots.map(([x, y, r, c, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`).join('');
}

const half = (inner) => `${inner}<g transform="scale(-1 1)">${inner}</g>`;

function figure() {
  const cloak = `
    <path fill="#7d4a00" d="M0-186C62-190 118-160 138-96C156-40 150 40 132 96L250 176L300 330H0Z"/>
    <path fill="#c47d05" d="M0-186C50-190 96-172 122-128C100-140 60-156 0-156Z"/>
    <path fill="#f2a90f" d="M122-128C150-80 152 10 130 98L112 74C128 10 124-70 96-116Z"/>
    <path fill="#a96803" d="M130 98L250 176L300 330H214L176 210L104 128Z"/>
    <path fill="#e79c0a" d="M112 74L130 98L238 182L262 330H236L196 206L98 122Z"/>
    <path fill="#5b3400" d="M98 122L176 214L196 330H150L128 236L70 150Z"/>
    <path fill="#c98207" d="M70 150L128 236L150 330H96L84 250L44 170Z"/>`;
  const helmet = `
    <path fill="#070b11" d="M0-156C60-156 100-128 114-76C126-20 120 50 98 122L44 176L0 200Z"/>
    <path fill="#0a0f16" d="M0 128L58 116L92 150L108 330H0Z"/>
    <path fill="#1a2531" d="M0-138C52-138 88-112 98-62C104-22 100 24 88 62L46 124L0 142Z"/>
    <path fill="#2a3947" d="M0-138C52-138 88-112 98-62L74-58C60-92 34-108 0-110Z"/>
    <path fill="#0d141d" d="M0-104C32-102 56-86 68-56L20 8L0 14Z"/>
    <path fill="#354858" d="M0-128L13-122L10-20L0 6Z"/>
    <path fill="#0a0f16" d="M8 30L82-68L90-26L30 46Z"/>
    <path fill="#22303d" d="M92-20C94 10 92 36 84 60L58 98L38 52Z"/>
    <path fill="#3d5263" d="M92-20L84 60L78 62L82-6Z"/>
    <path fill="#121b26" d="M0 22L30 52L50 104L22 126L0 132Z"/>
    <path fill="#2c3d4b" d="M0 22L30 52L36 68L0 50Z"/>
    <path stroke="#070b11" stroke-width="4" d="M6 82L36 74M6 96L42 88M6 110L46 102"/>
    <path fill="#1b2733" d="M14 150L60 136L92 170L100 214L30 200Z"/>
    <path fill="#2a3947" d="M14 150L60 136L68 145L18 162Z"/>
    <path fill="#16202b" d="M10 214L98 228L104 330H10Z"/>
    <path fill="none" stroke="#5fc3dc" stroke-width="1.6" opacity=".55" d="M22-136C62-130 90-108 98-62C103-22 100 24 88 62L48 122"/>`;
  const eye = 'M15 32L80-58L84-34L26 40Z';
  return `${half(cloak)}${half(helmet)}
    <g class="glow" filter="url(#soft)">${half(`<path fill="${C.amber}" d="${eye}"/>`)}</g>
    <g class="eyes">${half(`<path fill="${C.amber}" d="${eye}"/><path fill="#fff6d8" d="M20 32L78-46L79-36L26 36Z"/>`)}</g>`;
}

const motion = (h) => `<style>
.near{animation:fall 1.1s linear infinite}.far{animation:fall 1.9s linear infinite}
.eyes{animation:ignite 1.6s linear .3s backwards}
.glow{opacity:.75;animation:ignite-glow 1.6s linear .3s backwards,breathe 6s ease-in-out 2s infinite}
@keyframes fall{to{transform:translate(${n1(-h * 0.16)}px,${h}px)}}
@keyframes ignite{0%,18%{opacity:.08}22%{opacity:.9}28%,46%{opacity:.15}52%{opacity:1}58%{opacity:.4}70%,100%{opacity:1}}
@keyframes ignite-glow{0%,46%{opacity:0}52%{opacity:.5}58%{opacity:.1}100%{opacity:.75}}
@keyframes breathe{50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.near,.far,.eyes,.glow{animation:none}}
</style>`;

function banner(w, h, { fx, fy, fs, spots, words, shade, cut }) {
  return svg(w, h, 'Nisitha Madhawa',
    'Full Stack Developer and Software Engineering Enthusiast. An armoured figure in a yellow hood stands in the rain at night, eyes glowing.',
    `${motion(h)}<defs>
<clipPath id="p"><path d="${plate(w, h, cut)}"/></clipPath>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a111b"/><stop offset="1" stop-color="#14222f"/></linearGradient>
${shade}
<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="13"/></filter>
</defs><g clip-path="url(#p)"><path fill="url(#sky)" d="M0 0h${w}v${h}H0z"/>
<g filter="url(#blur)">${bokeh(spots)}</g>
<path class="far" stroke="#7fb4c6" stroke-width="1" opacity=".22" d="${rain(w, h, Math.round(w * h / 4200), 20, 7)}"/>
<g transform="translate(${fx} ${fy}) scale(${fs})">${figure()}</g>
<path class="near" stroke="#cfe9f2" stroke-width="1.3" opacity=".3" d="${rain(w, h, Math.round(w * h / 9000), 38, 21)}"/>
<path fill="url(#shade)" d="M0 0h${w}v${h}H0z"/>${words}</g><path fill="none" stroke="${C.edge}" d="${plate(w, h, cut, 0.5)}"/>`);
}

save('banner.svg', banner(880, 360, {
  fx: 676, fy: 176, fs: 0.92, cut: 26,
  shade: '<linearGradient id="shade"><stop offset=".3" stop-color="#0a111b" stop-opacity=".85"/><stop offset=".62" stop-color="#0a111b" stop-opacity="0"/></linearGradient>',
  spots: [[470, 70, 26, '#2f9fbe', 0.5], [530, 118, 14, '#5fd0ea', 0.5], [856, 60, 24, '#ffb81c', 0.55], [842, 150, 13, '#ff8a3c', 0.5],
    [500, 215, 18, '#ff9f2e', 0.4], [400, 60, 16, '#2f9fbe', 0.35], [420, 300, 34, '#c97a10', 0.25], [250, 330, 40, '#2f9fbe', 0.15]],
  words: text("Hi there! I'm", 44, 96, 24, { fill: C.gold })
    + text('Nisitha', 40, 172, 84, { weight: 700, fill: '#ffffff' })
    + text('Madhawa', 40, 250, 84, { weight: 700, fill: '#ffffff' })
    + text('Full Stack Developer', 44, 294, 22, { fill: C.mist })
    + text('Software Engineering Enthusiast', 44, 322, 18, { fill: C.fog }),
}));

save('banner-phone.svg', banner(440, 560, {
  fx: 220, fy: 186, fs: 0.92, cut: 24,
  shade: '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0a111b" stop-opacity="0"/><stop offset=".74" stop-color="#0a111b"/></linearGradient>',
  spots: [[50, 70, 26, '#2f9fbe', 0.5], [30, 190, 14, '#5fd0ea', 0.5], [396, 60, 24, '#ffb81c', 0.55], [412, 180, 13, '#ff8a3c', 0.5]],
  words: text("Hi there! I'm", 28, 372, 24, { fill: C.gold })
    + text('Nisitha', 25, 432, 68, { weight: 700, fill: '#ffffff' })
    + text('Madhawa', 25, 494, 68, { weight: 700, fill: '#ffffff' })
    + text('Full Stack Developer', 28, 526, 20, { fill: C.mist })
    + text('Software Engineering Enthusiast', 28, 548, 16, { fill: C.fog }),
}));

// ---------- chips ----------

function chip(label, icon, solid) {
  const h = 36, w = Math.ceil(44 + textWidth(label, 16) + 14);
  const [bg, edge, ink, mark] = solid ? [C.amber, C.amber, '#1c1300', '#1c1300'] : [C.plate, C.edge, C.mist, C.amber];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">` +
    `<path fill="${bg}" stroke="${edge}" d="${plate(w, h, 9, 0.5)}"/>` +
    `<path fill="${mark}" fill-rule="evenodd" transform="translate(14 9) scale(.75)" d="${icons[icon]}"/>` +
    text(label, 42, 23.5, 16, { fill: ink }) + '</svg>\n';
}

const tools = {
  html5: 'HTML5', css3: ['CSS3', 'css'], sass: 'Sass', bootstrap: 'Bootstrap', javascript: 'JavaScript', react: 'React',
  java: ['Java', 'openjdk'], 'spring-boot': ['Spring Boot', 'springboot'], hibernate: 'Hibernate', php: 'PHP', laravel: 'Laravel',
  nodejs: ['Node.js', 'nodedotjs'], android: 'Android', 'react-native': ['React Native', 'react'],
  mysql: 'MySQL', mongodb: 'MongoDB', oracle: 'Oracle', firebase: 'Firebase', docker: 'Docker',
};
for (const [file, t] of Object.entries(tools)) {
  const [label, icon] = Array.isArray(t) ? t : [t, file];
  save(`chips/${file}.svg`, chip(label, icon, false));
}
for (const [file, label, icon] of [['linkedin', 'LinkedIn', 'linkedin'], ['email', 'Email', 'gmail'], ['facebook', 'Facebook', 'facebook'], ['instagram', 'Instagram', 'instagram']]) {
  save(`chips/${file}.svg`, chip(label, icon, true));
}
