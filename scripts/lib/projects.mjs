import { circle, line, rrect } from './kit.mjs';
import {
  ink,
  lime,
  pink,
  cyan,
  type,
  mono,
  path,
  group,
  move,
  repeat,
  gradient,
  arrow,
  star,
  asterisk,
  panel,
  dots,
} from './poster.mjs';

function windowFrame(bg, fg, title, body, rotation = 0) {
  const titleBar =
    repeat(3, (i) => circle(24 + i * 17, 23, 5.2, ['#ff736a', '#ffce56', '#42d99b'][i])) +
    mono(title, 250, 29, 15, fg, 0, 'middle') +
    line(0, 46, 500, 46, fg, 1, 'opacity=".15"');
  return group(
    `translate(50 228) rotate(${rotation} 250 155)`,
    rrect(-9, 6, 518, 330, 28, ink, 'opacity=".11"') +
      rrect(-4, 1, 508, 330, 25, ink, 'opacity=".11"') +
      rrect(0, 0, 500, 330, 22, bg, `stroke="${fg}" stroke-opacity=".23" stroke-width="2"`) +
      titleBar +
      body,
  );
}

function paper() {
  const flower = repeat(12, (i) => group(`rotate(${i * 30})`, rrect(-12, -79, 24, 90, 12, '#633bff')));
  const handles = [0, 1, 2, 3]
    .map((i) =>
      rrect(
        255 + (i % 2) * 170,
        80 + Math.floor(i / 2) * 170,
        10,
        10,
        1,
        'white',
        'stroke="#6735fd" stroke-width="2"',
      ),
    )
    .join('');
  const selection =
    rrect(260, 85, 170, 170, 0, 'none', 'stroke="#6735fd" stroke-width="2"') +
    handles +
    group('translate(340 170)', move('turn', flower) + circle(0, 0, 21, ink)) +
    group(
      'translate(429 248)',
      path('M0 0L6 35L14 25L22 40L30 35L21 21L35 19Z', ink, 'stroke="white" stroke-width="2.5"'),
    );
  const page =
    rrect(17, 63, 466, 262, 6, '#f1effb') +
    mono('VOL. 01', 42, 104, 17, ink, 1) +
    line(42, 122, 218, 122, ink, 2) +
    type('Forme', 39, 182, 58, ink, 'display', -2) +
    type('& objet', 39, 234, 58, ink, 'display', -2) +
    rrect(43, 254, 144, 6, 3, ink) +
    move('drag', selection);
  return {
    art: windowFrame('#fff', ink, 'édition.pdf', page, -3),
    css: `@keyframes drag{0%,18%,100%{transform:translate(0,0)}45%,70%{transform:translate(-20px,12px)}}
    .drag{animation:drag 6s ease-in-out infinite}`,
  };
}

function loopin() {
  const defs =
    gradient('sky', ['#372088', '#9d53ef', '#ff85b4', '#ffc573']) +
    gradient('water', ['#eb86b5', '#8752d9', '#372080']) +
    gradient('sun', ['#fffac2', '#ffbc65']) +
    `<clipPath id="screen">${rrect(16, 60, 468, 164, 9, 'white')}</clipPath>`;
  const landscape =
    rrect(16, 60, 468, 164, 0, 'url(#sky)') +
    repeat(21, (i) => circle(25 + ((i * 137) % 450), 65 + ((i * 37) % 57), i % 3 === 0 ? 1.8 : 1, '#ffefe1')) +
    move('sun', circle(264, 149, 51, 'url(#sun)')) +
    star(105, 98, 11, '#fff') +
    star(385, 112, 7, '#fff') +
    path(
      'M16 107L73 145L117 123L186 164L209 149L254 178L299 164L323 151L359 158L429 115L484 132V181H16Z',
      '#8441a4',
    ) +
    rrect(16, 176, 468, 52, 0, 'url(#water)') +
    move(
      'ripples',
      repeat(8, (i) => rrect(239 + 14 * Math.sin(i * 8), 177 + 5 * i, 60 - i * 5, 2.4, 1, '#ffd392')),
    ) +
    path(
      'M16 112L74 154L100 149L141 171L197 187L109 198L129 203L16 225ZM484 118L426 150L411 146L359 175L318 183L421 193L386 202L484 218Z',
      '#28144d',
    ) +
    path('M16 166L65 195L167 211L207 225H16ZM484 169L414 205L342 217L329 225H484Z', ink);
  const timeline =
    path('M22 243V268L43 255Z', ink) +
    rrect(61, 251, 409, 8, 4, '#e7dafa') +
    rrect(61, 251, 409, 8, 4, '#ea4d99', 'class="progress"') +
    move('playhead', circle(61, 255, 10, '#da2185'));
  return {
    defs,
    art: windowFrame('white', ink, 'crépuscule.gif', `<g clip-path="url(#screen)">${landscape}</g>` + timeline, 3),
    css: `@keyframes sunset{0%,100%{transform:translateY(-13px)}50%{transform:translateY(34px)}}
    @keyframes travel{to{transform:translateX(409px)}}
    @keyframes progress{to{transform:scaleX(1)}}
    .sun{animation:sunset 8s ease-in-out infinite}
    @keyframes wave{50%{transform:translateX(-11px);opacity:.37}}
    .ripples{animation:wave 4s ease-in-out infinite}
    .playhead{animation:travel 8s linear infinite;transform:translateX(166px)}
    .progress{transform-origin:61px 255px;transform:scaleX(.406);animation:progress 8s linear infinite}
    @media(prefers-reduced-motion:no-preference){.playhead{transform:translateX(0)}.progress{transform:scaleX(0)}}`,
  };
}

function fan() {
  const defs =
    gradient('blade', ['#ddfaff', '#80dfef', '#146496'], 'x2="1" y2="1"') +
    gradient('fill', ['#255569', '#13192d']);
  const blades = repeat(9, (i) =>
    group(
      `rotate(${40 * i})`,
      path('M-8 -13C-42 -37 -39 -78 -18 -82Q-2 -86 13 -81C-6 -62 20 -38 7 -14Z', 'url(#blade)'),
    ),
  );
  const rotor = group(
    'translate(132 174)',
    circle(0, 0, 100, '#08101b', 'stroke="#2b4056" stroke-width="6"') +
      circle(
        0,
        0,
        97,
        'none',
        `stroke="${cyan}" stroke-width="5" stroke-dasharray="465 145" transform="rotate(-92)"`,
      ) +
      move('rotor', blades) +
      circle(0, 0, 24, '#162236', 'stroke="#435777" stroke-width="2"') +
      circle(0, 0, 10, cyan),
  );
  const graph = 'M267 248L308 232L349 228L394 201L451 171';
  const info =
    mono('CPU FAN', 269, 102, 17, cyan, 1) +
    type('1 404', 264, 157, 57, 'white', 'display', -1) +
    mono('RPM', 411, 157, 18, '#c3d6e5') +
    repeat(4, (i) => line(267, 182 + i * 24, 458, 182 + i * 24, '#34445c', 1)) +
    path(graph + 'V260H267Z', 'url(#fill)') +
    path(graph, 'none', `stroke="${cyan}" stroke-width="4" stroke-linecap="round"`) +
    [
      [267, 248],
      [308, 232],
      [349, 228],
      [394, 201],
      [451, 171],
    ]
      .map(([x, y]) => circle(x, y, 5, ink, `stroke="${cyan}" stroke-width="3"`))
      .join('');
  return {
    defs,
    art: windowFrame('#101729', '#f4f9ff', 'FanCtl', rotor + info, 2),
    css: '.rotor{animation:spin 4.5s linear infinite}',
  };
}

function chronos() {
  const fg = '#f7f3ff';
  const digits = repeat(10, (i) =>
    mono(String(i), 0, 0, 52, lime, 0, 'middle').replace('<g ', `<g class="digit d${i}" `),
  );
  const time = mono('00:00:0', 30, 162, 52, fg) + group('translate(264 162)', digits);
  const dial = group(
    'translate(389 166)',
    circle(0, 0, 79, 'none', 'stroke="#3a3753" stroke-width="9"') +
      circle(
        0,
        0,
        79,
        'none',
        `stroke="${lime}" stroke-width="9" pathLength="100" stroke-dasharray="100" stroke-dashoffset="35" transform="rotate(-90)" class="dial"`,
      ) +
      repeat(40, (i) => group(`rotate(${i * 9})`, line(0, -65, 0, i % 5 ? -60 : -52, '#86819d', 2))) +
      move('hand', line(0, 8, 0, -53, pink, 5, 'stroke-linecap="round"')) +
      circle(0, 0, 7, pink),
  );
  const terminal =
    mono('CHRONOMÈTRE', 32, 96, 20, lime) +
    time +
    line(32, 188, 270, 188, '#413e57', 2) +
    mono('ESPACE', 32, 225, 17, fg) +
    mono('pause', 142, 225, 17, '#b3afca') +
    mono('R', 32, 254, 17, fg) +
    mono('réinitialiser', 142, 254, 17, '#b3afca') +
    dial;
  return {
    art: windowFrame('#121121', fg, 'chronos  /  terminal', terminal, -2),
    css: `
    @keyframes tick{0%,9.999%{opacity:1}10%,100%{opacity:0}}
    @keyframes count{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
    .digit{opacity:0;animation:tick 10s linear infinite}
    .d6{opacity:1}
    ${repeat(10, (i) => `.d${i}{animation-delay:${i - 10}s}`)}
    .hand{animation:spin 10s linear infinite}
    .dial{animation:count 10s linear infinite}
    @media(prefers-reduced-motion:reduce){.hand{transform:rotate(234deg)}}`,
  };
}

function mail() {
  const letter =
    rrect(-65, -53, 130, 90, 11, '#fff') + repeat(3, (i) => rrect(-48, -34 + i * 13, 78 - i * 9, 5, 2, ink));
  const art = group(
    'translate(425 127) rotate(-12)',
    rrect(-80, -35, 160, 103, 10, ink) +
      move('letter', letter) +
      path('M-80 -28L0 19L80 -28V58Q80 68 70 68H-70Q-80 68 -80 58Z', '#ff793f') +
      path('M-76 65L-7 11Q0 5 7 11L76 65Q74 68 69 68H-69Q-74 68 -76 65', '#ff9758') +
      circle(68, -29, 18, ink) +
      circle(68, -29, 8, lime),
  );
  return {
    art,
    css: '@keyframes lift{50%{transform:translateY(-21px)}}.letter{animation:lift 5s ease-in-out infinite}',
  };
}

function portfolio() {
  const art = group(
    'translate(432 127)',
    move(
      'turn',
      repeat(3, (i) =>
        group(
          `rotate(${60 * i})`,
          `<ellipse rx="87" ry="33" fill="none" stroke="${[pink, lime, cyan][i]}" stroke-width="12"/>`,
        ),
      ),
    ) + star(0, 0, 28, 'white'),
  );
  return { art };
}

const works = [
  ['paperforge', 'Paperforge', '01  /  REACT + TS', 'Éditeur PDF dans le navigateur', lime, ink, paper],
  ['loopin', 'Loopin', '02  /  C++ + WASM', 'Des vidéos et photos aux GIF', pink, ink, loopin],
  ['fanctl', 'FanCtl', '03  /  RUST + C++', 'Pilotage des ventilateurs du PC', cyan, ink, fan],
  ['chronos', 'chronos', '04  /  C11', 'Chronomètre dans le terminal', '#292347', '#fff', chronos],
  ['oramail', 'Oramail', '05  /  ELECTRON', 'E-mail temporaire', '#ffce9d', ink, mail],
  ['portfolio', 'Portfolio', '06  /  WEBGL', 'Sculptures en 3D', '#6042ef', '#fff', portfolio],
];

export function projects() {
  return works.map(([slug, name, tag, desc, bg, fg, illustrate], i) => {
    const mini = i >= 4,
      h = mini ? 240 : 508;
    const { art, defs = '', css = '' } = illustrate();
    const body =
      rrect(0, 0, 600, h, 0, 'url(#dots)') +
      mono(tag, 36, 55, 20, fg, 0.7) +
      type(name, 32, mini ? 140 : 143, mini ? 71 : 91, fg, 'display', -1.6) +
      type(desc, 37, mini ? 190 : 188, mini ? 27 : 29, fg, 'bold', -0.6) +
      circle(551, 49, 26, fg) +
      arrow(551, 49, bg, 0.85) +
      art;
    return [slug, panel(name + ' · ' + desc, 600, h, bg, body, dots(fg, 0.085) + defs, css, 32)];
  });
}
