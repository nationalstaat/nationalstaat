import { avatarUri, circle, esc, frNumber, line, logo, measure, rrect, text } from './kit.mjs';
import { knot } from './knot.mjs';

export const ink = '#141127',
  lime = '#d1fc64',
  pink = '#ff8ac4',
  cyan = '#77e6fa';
export const type = (str, x, y, size, fill = ink, font = 'bold', ls = 0, anchor = 'start') =>
  text(str, { x, y, size, fill, font, ls, anchor });
export const mono = (str, x, y, size, fill = ink, ls = 0, anchor = 'start') =>
  type(str, x, y, size, fill, 'monoBold', ls, anchor);
export const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
export const move = (cls, body) => `<g class="${cls}">${body}</g>`;
export const repeat = (n, render) => Array.from({ length: n }, (_, i) => render(i)).join('');
export const gradient = (id, colors, coords = 'x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${coords}>` +
  colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('') +
  '</linearGradient>';
export const arrow = (x, y, color, scale = 1) =>
  group(
    `translate(${x} ${y}) scale(${scale})`,
    path(
      'M-10 10L10 -10M-9 -10H10V9',
      'none',
      `stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"`,
    ),
  );
export const star = (x, y, r, color) =>
  group(
    `translate(${x} ${y}) scale(${r / 30})`,
    move('twinkle', path('M0 -30Q2 -2 30 0Q2 2 0 30Q-2 2 -30 0Q-2 -2 0 -30Z', color)),
  );
export const asterisk = (x, y, r, color) =>
  group(
    `translate(${x} ${y})`,
    move(
      'turn',
      repeat(6, (i) => group(`rotate(${i * 30})`, rrect(-r * 0.08, -r, r * 0.16, 2 * r, 1, color))),
    ),
  );
export const dots = (color = '#fff', opacity = 0.19) =>
  `<pattern id="dots" width="21" height="21" patternUnits="userSpaceOnUse">${circle(1.6, 1.6, 1.45, color, `opacity="${opacity}"`)}</pattern>`;

export function panel(title, w, h, bg, body, defs = '', css = '', radius = 36) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${esc(title)}</title>
<defs>
<clipPath id="frame">${rrect(0, 0, w, h, radius, 'white')}</clipPath>
${defs}
</defs>
<style>
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes gleam{50%{transform:scale(.62) rotate(25deg)}}
.turn{animation:spin 30s linear infinite}
.twinkle{animation:gleam 4s ease-in-out infinite}
${css.trim()}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<g clip-path="url(#frame)">
${rrect(0, 0, w, h, 0, bg)}
${body}
</g>
</svg>\n`;
}

export function hero() {
  const defs =
    gradient('violet', ['#3921ce', '#5c39f9', '#775bff'], 'x2="1" y2=".6"') +
    dots() +
    `<radialGradient id="light"><stop stop-color="#f6adff" stop-opacity=".68"/><stop offset="1" stop-color="#c1b6ff" stop-opacity="0"/></radialGradient>
    <clipPath id="avatar">${circle(86, 76, 28, 'white')}</clipPath>`;
  const name = 'Orpheus',
    size = 182;
  const end = measure(name, { size, font: 'display', ls: -5 }) + 48;
  const orbit = `<ellipse rx="336" ry="120" stroke="white" fill="none" stroke-opacity=".44" stroke-width="1.5"/>`;
  const body =
    rrect(0, 0, 1200, 480, 0, 'url(#dots)') +
    circle(962, 245, 371, 'url(#light)') +
    group(
      'translate(960 239) rotate(-32)',
      orbit +
        move(
          'trail',
          orbit.replace(
            'stroke-opacity=".44"',
            'stroke-dasharray="30 1483" pathLength="1513" stroke-linecap="round"',
          ),
        ),
    ) +
    group('translate(960 239) rotate(43)', orbit.replace('.44', '.25')) +
    group(
      'translate(957 244)',
      move('float', `<image x="-223" y="-223" width="446" height="446" href="${knot()}"/>`),
    ) +
    asterisk(782, 98, 39, lime) +
    star(1124, 366, 41, '#fff') +
    star(1088, 396, 16, pink) +
    star(1072, 58, 18, '#fff') +
    circle(729, 369, 9, pink) +
    circle(86, 76, 31, '#fff') +
    `<image x="58" y="48" width="56" height="56" clip-path="url(#avatar)" href="${avatarUri()}"/>` +
    mono('@nationalstaat', 132, 84, 24, '#fff') +
    type(name, 48, 262, size, '#fff', 'display', -5) +
    circle(end + 24, 245, 18, lime) +
    type('Développeur indépendant', 60, 339, 39, '#fff', 'bold', -1) +
    rrect(60, 384, 215, 58, 29, lime) +
    type('Portfolio', 89, 423, 27, ink, 'extrabold') +
    arrow(234, 413, ink, 0.88) +
    mono('WEB  /  BUREAU  /  TERMINAL', 305, 420, 21, '#fff', 0.4);
  return panel(
    'Orpheus, développeur indépendant · @nationalstaat',
    1200,
    480,
    'url(#violet)',
    body,
    defs,
    `
    @keyframes drift{0%,100%{transform:translateY(4px) rotate(-6deg)}50%{transform:translateY(-9px) rotate(9deg)}}
    @keyframes trace{to{stroke-dashoffset:-1513}}
    .float{animation:drift 10s ease-in-out infinite}
    .trail{animation:trace 12s linear infinite}
  `,
    42,
  );
}

function languageBar(stats, fg, colors) {
  const total = stats.languages.reduce((s, l) => s + l.size, 0);
  if (!total) return '';
  const shown = stats.languages.slice(0, 4);
  if (stats.languages.length > 4)
    shown.push({ name: 'Autres', size: total - shown.reduce((s, l) => s + l.size, 0) });

  const labelFor = ({ name, size }) =>
    name + '  ' + (size / total < 0.001 ? '< 0,1' : ((size * 100) / total).toFixed(1).replace('.', ',')) + ' %';
  const options = { font: 'bold', size: 23 };
  const textWidth = () => shown.reduce((sum, l) => sum + measure(labelFor(l), options), 0);
  while (options.size > 12 && textWidth() + shown.length * 44 > 1104) options.size--;
  const spacing = (1104 - textWidth() - 23 * shown.length) / Math.max(1, shown.length - 1);
  let x = 48,
    labels = 48;
  const entries = shown.map(({ name, size }, i) => {
    const pct = size / total,
      width = 1104 * pct;
    const label = labelFor({ name, size });
    const out =
      rrect(x, 236, width, 16, 0, colors[i]) +
      circle(labels + 7, 291, 7, colors[i]) +
      text(label, { ...options, x: labels + 23, y: 299, fill: fg });
    labels += measure(label, options) + 23 + spacing;
    x += width;
    return out;
  });
  return entries.join('');
}

export function activity(stats, dark) {
  const fg = dark ? '#f5f2ff' : ink,
    dim = dark ? '#c6bfec' : '#514c70',
    bg = dark ? '#211d37' : '#f1effc';
  const colors = dark
    ? ['#a28aff', pink, cyan, lime, '#b3afca']
    : ['#6641fc', '#ed4996', '#00a6ca', '#83b51c', '#9992b8'];
  const date = stats.weeks.at(-1)?.days.at(-1)?.date ?? stats.updatedAt.slice(0, 10);
  const title = 'Activité GitHub';
  let body =
    asterisk(63, 55, 17, colors[0]) +
    mono('ACTIVITÉ GITHUB', 99, 63, 22, fg, 1.6) +
    mono('12 MOIS  /  ' + date.split('-').reverse().join('.'), 1152, 63, 20, dim, 0.4, 'end');

  const weeks = stats.weeks.slice(-12);
  const peak = Math.max(1, ...weeks.flatMap((w) => w.days.map((d) => d.count)));
  const levels = dark
    ? ['#3c3657', '#63529f', '#9a7ffc', '#c5a5ff', lime]
    : ['#ddd9f1', '#b6a4ff', '#957afa', '#704ef4', '#4122be'];
  weeks.forEach((week, col) =>
    week.days.forEach((day) => {
      const row = new Date(day.date + 'T00:00:00Z').getUTCDay();
      const level = Math.ceil(4 * Math.sqrt(day.count / peak));
      body += rrect(891 + col * 22, 94 + row * 16, 18, 12, 3, levels[level]);
    }),
  );
  body += mono(weeks.length + ' SEMAINES', 1021, 222, 16, dim, 0.4, 'middle');
  const metrics = [
    [stats.contributions, 'Contributions'],
    [stats.commits, 'Commits'],
    [stats.repos, 'Dépôts publics'],
    [stats.languageCount, 'Langages'],
  ];
  metrics.forEach(([n, label], i) => {
    const x = [48, 285, 478, 688][i];
    body +=
      type(
        frNumber(n),
        x,
        165,
        Math.min(79, 17000 / measure(frNumber(n), { font: 'display', size: 100 })),
        i === 0 ? colors[0] : fg,
        'display',
        -3,
      ) + type(label, x, 201, 23, dim);
    if (i > 0) body += line(x - 24, 115, x - 24, 200, dim, 1.3, 'opacity=".32"');
  });
  body += languageBar(stats, fg, colors);
  return panel(title, 1200, 340, bg, body);
}

export function stack() {
  const names = [
    'typescript',
    'react',
    'vite',
    'threedotjs',
    'electron',
    'rust',
    'c',
    'cplusplus',
    'webassembly',
    'sqlite',
    'git',
    'linux',
  ];
  let body = mono('STACK', 45, 70, 23, lime, 1) + line(160, 35, 160, 91, '#575370', 1.5);
  names.forEach((name, i) => {
    body += logo(name, 204 + i * 82, 42, 42, '#faf9ff');
  });
  return panel('Outils de développement', 1200, 126, ink, body, '', '', 31);
}
