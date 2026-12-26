// Draws the stats images from the public GitHub contribution calendar.
// Usage: node .github/scripts/build-stats.mjs <output folder>
// Needs no token. If GitHub cannot be read it stops with an error and writes nothing,
// so the last good images stay in place.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { C, n1, plate, rng, svg, text, textWidth } from './lib.mjs';

const USER = 'nisithamadhawa';
const FIRST_YEAR = 2019;
const COMMITS_URL = `https://github-readme-stats-eight-theta.vercel.app/api?username=${USER}&include_all_commits=true&count_private=true`;
const out = process.argv[2] || 'dist';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
// Contributions are dated in the author's own time zone, which can already be a day ahead of UTC.
let today = iso(Date.now());
const tomorrow = iso(Date.now() + DAY);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const num = (v) => v.toLocaleString('en-US');
const nice = (d) => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
      return await res.text();
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
}

// ---------- data ----------

async function year(y) {
  const html = await get(`https://github.com/users/${USER}/contributions?from=${y}-01-01&to=${y}-12-31`);
  const dates = {};
  for (const m of html.matchAll(/data-date="([\d-]+)" id="([\w-]+)"/g)) dates[m[2]] = m[1];
  const found = [];
  for (const m of html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>\s*(No|[\d,]+) contributions?/g)) {
    if (dates[m[1]]) found.push([dates[m[1]], m[2] === 'No' ? 0 : +m[2].replace(/,/g, '')]);
  }
  if (found.length < 300 && y < +today.slice(0, 4)) throw new Error(`Only ${found.length} days read for ${y}; the page layout may have changed`);
  if (!found.length && today.slice(5) > '01-02') throw new Error(`No days read for ${y}`);
  return found.filter(([d, c]) => d.startsWith(String(y)) && (d <= today || (d === tomorrow && c)));
}

const thisYear = +today.slice(0, 4);
const years = Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const days = new Map((await Promise.all(years.map(year))).flat().sort((a, b) => (a[0] < b[0] ? -1 : 1)));
if (days.has(tomorrow)) today = tomorrow;
const total = [...days.values()].reduce((a, b) => a + b, 0);
if (!total) throw new Error('No contributions read');

// The commit count includes private work, which only this service knows. Fall back to the last known value.
let commits = +(process.env.LAST_COMMITS || 0);
try { commits = JSON.parse(readFileSync(join(out, 'stats.json'), 'utf8')).commits || commits; } catch {}
try {
  const card = await get(COMMITS_URL);
  const m = card.match(/Total Commits[^:]*:\s*([\d,]+)/i) || card.match(/data-testid="commits"[^>]*>\s*([\d,]+)\s*</);
  if (m) commits = Math.max(commits, +m[1].replace(/,/g, ''));
} catch (e) { console.warn('Commit count not refreshed:', e.message); }

const byYear = years.map((y) => [y, [...days].reduce((s, [d, c]) => s + (d.startsWith(String(y)) ? c : 0), 0)]);
let longest = { len: 0 }, run = 0, busiest = ['', 0];
const byMonth = {};
for (const [d, c] of days) {
  run = c ? run + 1 : 0;
  if (run > longest.len) longest = { len: run, to: d, from: iso(Date.parse(d) - (run - 1) * DAY) };
  if (c > busiest[1]) busiest = [d, c];
  byMonth[d.slice(0, 7)] = (byMonth[d.slice(0, 7)] || 0) + c;
}
let current = 0;
for (let t = Date.parse(today) - (days.get(today) ? 0 : DAY); days.get(iso(t)); t -= DAY) current++;
const topMonth = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0];
const activeDays = [...days].filter(([d, c]) => c && Date.parse(d) > Date.parse(today) - 365 * DAY).length;

const sunday = Date.parse(today) - new Date(today).getUTCDay() * DAY;
const weeks = Array.from({ length: 53 }, (_, i) => {
  const start = sunday - (52 - i) * 7 * DAY;
  let count = 0;
  for (let k = 0; k < 7; k++) count += days.get(iso(start + k * DAY)) || 0;
  return { start, count };
});

const lastYear = weeks.reduce((s, k) => s + k.count, 0);

// ---------- city: one tower per week, one lit window per contribution ----------

function stat(x, y, value, label, size) {
  return text(value, x, y, size, { weight: 700, fill: '#ffffff' }) + text(label, x + 1, y + 24, 16, { fill: C.fog });
}

function city(w, h, { list, cols, win, tower, ground, room, left, stats, note, cut }) {
  const [ww, wh, gx, gy] = win;
  const step = (w - left * 2 - tower) / (list.length - 1);
  const rows = Math.max(...list.map((k) => Math.ceil(k.count / cols)), 1);
  const pitch = Math.min(wh + gy, (room - 10) / rows);
  const pane = Math.min(wh, pitch * 0.62);
  const r = rng(93);

  // far skyline, decoration only: no windows, so it cannot be read as data
  let far = `M0 ${ground}`;
  for (let x = 0; x < w;) { const b = 16 + r() * 34, t = 20 + r() * room * 0.3; far += `V${n1(ground - t)}h${n1(b)}`; x += b; }
  far += `V${ground}Z`;

  const peak = list.reduce((a, b) => (b.count > a.count ? b : a));
  let towers = '', lights = '', labels = '', lastMonth = -1, lastX = -99;
  list.forEach((k, i) => {
    const x = left + i * step, need = Math.ceil(k.count / cols) * pitch;
    const tall = n1(Math.max(need + 8, 12 + r() * 9)), top = n1(ground - tall);
    const slope = tower * 0.3, flip = r() > 0.5;
    towers += `M${n1(x)} ${ground}V${n1(top - (flip ? slope : 0))}L${n1(x + tower)} ${n1(top - (flip ? 0 : slope))}V${ground}Z`;
    if (k.count) {
      const pad = (tower - cols * ww - (cols - 1) * gx) / 2;
      let d = '', spark = '';
      for (let c = 0; c < k.count; c++) {
        const wx = n1(x + pad + (c % cols) * (ww + gx)), wy = n1(ground - 3 - pane - Math.floor(c / cols) * pitch);
        const p = `M${wx} ${wy}h${ww}v${n1(pane)}h${-ww}z`;
        if (r() < 0.05) spark += p; else d += p;
      }
      const delay = n1(0.2 + (i / list.length) * 2.2);
      lights += `<g class="on" style="animation-delay:${delay}s"><title>${k.count} in the week of ${nice(iso(k.start))}</title><path d="${d}"/>${spark ? `<path class="tw" style="animation-delay:-${n1(r() * 7)}s" d="${spark}"/>` : ''}</g>`;
    }
    if (k === peak && k.count) {
      const right = x < w / 2, tx = right ? x + tower + 10 : x - 10, anchor = right ? 'start' : 'end';
      labels += text(`${num(k.count)} in one week`, tx, top + 12, 16, { weight: 700, anchor, fill: '#ffffff' })
        + text(`from ${nice(iso(k.start))}`, tx, top + 32, 15, { anchor, fill: C.fog });
    }
    const m = new Date(k.start).getUTCMonth();
    if (m !== lastMonth && (lastMonth !== -1 || new Date(k.start).getUTCDate() < 15) && x - lastX > 34 && x < w - left - 18) { labels += text(MONTHS[m], x, ground + 26, 15, { fill: C.fog }); lastX = x; }
    lastMonth = m;
  });

  return svg(w, h, 'GitHub contributions drawn as a city at night',
    `${num(total)} contributions since ${FIRST_YEAR}, ${num(lastYear)} in the last year, longest streak ${longest.len} days. Each tower is a week and each lit window is one contribution.`,
    `<style>.on{animation:on .5s steps(3) backwards}.tw{animation:tw 7s steps(1) infinite}
@keyframes on{from{opacity:0}}@keyframes tw{0%,100%{opacity:1}82%{opacity:.25}90%{opacity:1}}
@media (prefers-reduced-motion:reduce){.on,.tw{animation:none}}</style><defs>
<clipPath id="p"><path d="${plate(w, h, cut)}"/></clipPath>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a111b"/><stop offset=".55" stop-color="#132333"/><stop offset="1" stop-color="#5a3a12"/></linearGradient>
<linearGradient id="wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb81c" stop-opacity=".28"/><stop offset="1" stop-color="#ffb81c" stop-opacity="0"/></linearGradient>
</defs><g clip-path="url(#p)"><path fill="${C.night}" d="M0 0h${w}v${h}H0z"/><path fill="url(#sky)" d="M0 0h${w}v${ground}H0z"/>
<path fill="#101c28" d="${far}"/>
<path fill="#070c13" stroke="#24323f" stroke-width=".7" d="${towers}"/><g fill="${C.amber}">${lights}</g>
<path fill="url(#wet)" d="M0 ${ground}h${w}v9H0z"/><path fill="${C.amber}" opacity=".6" d="M0 ${ground}h${w}v1H0z"/>
${labels}${stats}${note}</g><path fill="none" stroke="${C.edge}" d="${plate(w, h, cut, 0.5)}"/>`);
}

const since = `contributions since ${FIRST_YEAR}`;
const streak = `${longest.len} days`;
const wide = city(880, 500, {
  list: weeks, cols: 2, win: [4, 3, 1.5, 1.5], tower: 13, left: 36, ground: 428, room: 290, cut: 26,
  stats: stat(36, 84, num(total), since, 68)
    + stat(350, 84, num(lastYear), 'in the last year', 44)
    + (commits ? stat(520, 84, num(commits), 'commits', 44) : '')
    + stat(690, 84, streak, 'longest streak', 44),
  note: text('Each tower is a week. Each lit window is one contribution.', 36, 482, 16, { fill: C.gold }),
});
const phone = city(440, 640, {
  list: weeks.slice(-26), cols: 2, win: [4, 3, 1.5, 1.5], tower: 13, left: 24, ground: 556, room: 330, cut: 24,
  stats: stat(24, 78, num(total), since, 68)
    + stat(24, 164, num(lastYear), 'in the last year', 38)
    + (commits ? stat(150, 164, num(commits), 'commits', 38) : '')
    + stat(276, 164, streak, 'longest streak', 38),
  note: text('The last six months. One tower is a week,', 24, 606, 16, { fill: C.gold }) + text('one lit window is one contribution.', 24, 626, 16, { fill: C.gold }),
});

// ---------- records: contributions per year and the current run ----------

function yearBars(x, y, w, h) {
  const max = Math.max(...byYear.map((b) => b[1])), step = w / byYear.length, bw = Math.min(34, step * 0.62);
  return byYear.map(([yr, c], i) => {
    const bx = x + i * step, bh = Math.max(2, (c / max) * h), cx = bx + bw / 2, r = Math.min(4, bh / 2), last = i === byYear.length - 1;
    return `<path class="bar" style="animation-delay:${n1(0.1 * i)}s" fill="${last ? C.amber : '#9a6d14'}" d="M${n1(bx)} ${y}V${n1(y - bh + r)}q0 ${-r} ${r} ${-r}h${n1(bw - 2 * r)}q${r} 0 ${r} ${r}V${y}Z"/>`
      + text(num(c), cx, y - bh - 8, 16, { weight: 700, anchor: 'middle', fill: last ? '#ffffff' : C.mist })
      + text(String(yr), cx, y + 22, 15, { anchor: 'middle', fill: C.fog });
  }).join('') + `<path stroke="${C.edge}" d="M${x} ${y + 0.5}h${n1(w - step + bw)}"/>`;
}

function lamps(x, y, w) {
  const step = w / 14;
  return Array.from({ length: 14 }, (_, i) => {
    const lit = days.get(iso(Date.parse(today) - (13 - i) * DAY));
    return `<path fill="${lit ? C.amber : C.night}" stroke="${lit ? C.amber : C.edge}" d="M${n1(x + i * step)} ${y}h${n1(step - 5)}v20h${n1(5 - step)}z"/>`;
  }).join('');
}

function side(x, y, w) {
  const line = (label, value, ly) => text(label, x, ly, 16, { fill: C.fog }) + text(value, x + w, ly, 16, { anchor: 'end', fill: C.mist });
  const [big, label] = current > 1 ? [`${current} days`, 'current streak'] : [`${activeDays}`, 'active days in the last year'];
  return text(big, x, y + 38, 44, { weight: 700, fill: '#ffffff' })
    + text(label, x + textWidth(big, 44, 700) + 12, y + 38, 16, { fill: C.fog })
    + lamps(x, y + 60, w) + text('Last 14 days', x, y + 101, 15, { fill: C.fog })
    + line('Busiest day', `${nice(busiest[0])} (${num(busiest[1])})`, y + 142)
    + line('Busiest month', `${MONTHS[+topMonth[0].slice(5) - 1]} ${topMonth[0].slice(0, 4)} (${num(topMonth[1])})`, y + 168);
}

function records(w, h, cut, body) {
  return svg(w, h, 'GitHub activity by year',
    `${byYear.map(([y, c]) => `${y}: ${c}`).join(', ')}. Current streak ${current} days. Busiest day ${nice(busiest[0])} with ${busiest[1]} contributions.`,
    `<style>.bar{transform-box:fill-box;transform-origin:bottom;animation:up .7s cubic-bezier(.2,.8,.2,1) backwards}@keyframes up{from{transform:scaleY(0)}}@media (prefers-reduced-motion:reduce){.bar{animation:none}}</style>` +
    `<path fill="${C.night}" stroke="${C.edge}" d="${plate(w, h, cut, 0.5)}"/>${body}`);
}

const recWide = records(880, 260, 26, text('Contributions by year', 36, 44, 18) + yearBars(36, 208, 450, 116) + side(540, 28, 304));
const recPhone = records(440, 470, 24, text('Contributions by year', 24, 42, 18) + yearBars(24, 208, 404, 118) + side(24, 276, 392));

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'city.svg'), wide);
writeFileSync(join(out, 'city-phone.svg'), phone);
writeFileSync(join(out, 'records.svg'), recWide);
writeFileSync(join(out, 'records-phone.svg'), recPhone);
const summary = { total, lastYear, commits, current, longest, busiest, topMonth, activeDays, byYear };
writeFileSync(join(out, 'stats.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify(summary), 'max week', Math.max(...weeks.map((k) => k.count)));
