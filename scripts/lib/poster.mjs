/**
 * scripts/lib/poster.mjs
 * ------------------------------------------------------------------
 * Le bandeau du profil : une pile de cartes colorées (style « poster »)
 * déclinée en clair et en sombre.
 *
 *   Orpheus — hero (violet)
 *   01 Paperforge (lime)   02 Loopin (rose)   03 FanCtl (cyan)   04 chronos (encre)
 *   Aussi — Oramail + Portfolio 2026 (lavande)
 *   Activité GitHub — contributions, langages (live)
 *   Stack — 22 logos (encre)
 */
import {
  avatarUri, circle, esc, fitSize, fmt, frNumber, line, logo, measure, rect, rgba, rrect, spark, text,
} from './kit.mjs';

export const W = 1600;
const R = 72; // rayon des cartes ; les cartes se chevauchent de R pour la couture en S
const X = 88; // marge gauche / droite du contenu
const INK = '#14122B';
const WHITE = '#FFFFFF';

/* ------------------------------------------------------------------ */
/*  Palettes                                                           */
/* ------------------------------------------------------------------ */

const THEMES = {
  light: {
    ink: INK,
    hero: { bg: '#5A3FF5', fg: '#FFFFFF', accent: '#CDF25F', accent2: '#FF8FC7', accent3: '#7FE8F2', soft: 'rgba(255,255,255,0.8)' },
    paperforge: {
      bg: '#CDF25F', fg: INK, accent: INK, soft: 'rgba(20,18,43,0.78)', faint: 'rgba(20,18,43,0.56)',
      chipBg: 'rgba(20,18,43,0.07)', chipLine: 'rgba(20,18,43,0.26)', ctaBg: '#14122B', ctaFg: '#CDF25F',
    },
    loopin: {
      bg: '#FF6FB2', fg: '#200A17', accent: '#200A17', soft: 'rgba(32,10,23,0.8)', faint: 'rgba(32,10,23,0.56)',
      chipBg: 'rgba(32,10,23,0.07)', chipLine: 'rgba(32,10,23,0.3)', ctaBg: '#200A17', ctaFg: '#FFA6D0',
    },
    fanctl: {
      bg: '#6FE3EE', fg: '#0B1B22', accent: '#0B1B22', soft: 'rgba(11,27,34,0.8)', faint: 'rgba(11,27,34,0.56)',
      chipBg: 'rgba(11,27,34,0.07)', chipLine: 'rgba(11,27,34,0.3)', ctaBg: '#0B1B22', ctaFg: '#6FE3EE',
    },
    chronos: {
      bg: '#14122B', fg: '#F5F2FF', accent: '#CDF25F', accent2: '#FF7DBB', accent3: '#6FE3EE',
      soft: 'rgba(245,242,255,0.74)', faint: 'rgba(245,242,255,0.5)',
      chipBg: 'rgba(255,255,255,0.07)', chipLine: 'rgba(255,255,255,0.22)', ctaBg: '#CDF25F', ctaFg: '#14122B',
    },
    aussi: { bg: '#ECE6FF', fg: INK, soft: 'rgba(20,18,43,0.66)', faint: 'rgba(20,18,43,0.5)' },
    stats: {
      bg: '#F6F4FF', fg: INK, accent: '#5A3FF5', soft: 'rgba(20,18,43,0.64)', faint: 'rgba(20,18,43,0.46)',
      levels: ['#E9E4FF', '#C7BBFF', '#9F8DFF', '#7159F6', '#4B35E8'],
      barTrack: '#E7E1FF', langColors: ['#5A3FF5', '#FF6FB2', '#45D3E3', '#14122B', '#A594FF', '#D9D2F4'],
    },
    stack: { bg: '#14122B', fg: '#FFFFFF', accent: '#CDF25F', soft: 'rgba(255,255,255,0.62)', icon: '#FFFFFF' },
  },
  dark: {
    ink: INK,
    hero: { bg: '#4B35E9', fg: '#FFFFFF', accent: '#CDF25F', accent2: '#FF8FC7', accent3: '#7FE8F2', soft: 'rgba(255,255,255,0.8)' },
    paperforge: {
      bg: '#B4DA4A', fg: INK, accent: INK, soft: 'rgba(20,18,43,0.78)', faint: 'rgba(20,18,43,0.56)',
      chipBg: 'rgba(20,18,43,0.07)', chipLine: 'rgba(20,18,43,0.26)', ctaBg: '#14122B', ctaFg: '#B4DA4A',
    },
    loopin: {
      bg: '#EE5AA0', fg: '#1E0916', accent: '#1E0916', soft: 'rgba(30,9,22,0.8)', faint: 'rgba(30,9,22,0.56)',
      chipBg: 'rgba(30,9,22,0.07)', chipLine: 'rgba(30,9,22,0.3)', ctaBg: '#1E0916', ctaFg: '#FFA6D0',
    },
    fanctl: {
      bg: '#55D3E2', fg: '#081920', accent: '#081920', soft: 'rgba(8,25,32,0.8)', faint: 'rgba(8,25,32,0.56)',
      chipBg: 'rgba(8,25,32,0.07)', chipLine: 'rgba(8,25,32,0.3)', ctaBg: '#081920', ctaFg: '#55D3E2',
    },
    chronos: {
      bg: '#0B0A1C', fg: '#F5F2FF', accent: '#CDF25F', accent2: '#FF7DBB', accent3: '#6FE3EE',
      soft: 'rgba(245,242,255,0.74)', faint: 'rgba(245,242,255,0.5)',
      chipBg: 'rgba(255,255,255,0.07)', chipLine: 'rgba(255,255,255,0.22)', ctaBg: '#CDF25F', ctaFg: '#0B0A1C',
    },
    aussi: { bg: '#2A2358', fg: '#F5F2FF', soft: 'rgba(245,242,255,0.7)', faint: 'rgba(245,242,255,0.5)' },
    stats: {
      bg: '#1B1742', fg: '#F5F2FF', accent: '#CDF25F', soft: 'rgba(245,242,255,0.68)', faint: 'rgba(245,242,255,0.48)',
      levels: ['#2A255E', '#4B40A6', '#6E5CEA', '#A192FF', '#E3DDFF'],
      barTrack: '#2E2866', langColors: ['#8F7DFF', '#FF7FBC', '#63E2EE', '#CDF25F', '#B9ACFF', '#3B3470'],
    },
    stack: { bg: '#0B0A1C', fg: '#F5F2FF', accent: '#CDF25F', soft: 'rgba(245,242,255,0.6)', icon: '#F3F0FF' },
  },
};

/* ------------------------------------------------------------------ */
/*  Petits utilitaires de mise en page                                 */
/* ------------------------------------------------------------------ */

const baselineMid = (size, font = 'bold') => size * (font === 'mono' || font === 'monoBold' || font === 'monoXB' ? 0.37 : 0.36);

function eyebrow(str, { x = X, y = 72, fill, accent, size = 20, ls = 2.4, sparkColor } = {}) {
  return (
    spark(x + 8, y - 7, 8.5, sparkColor || fill, 3) +
    text(str, { x: x + 30, y, font: 'monoBold', size, fill, ls })
  );
}

function pillRow(C, items, { x, y, cta, h = 44, size = 20, gap = 10 }) {
  let cx = x;
  let s = '';
  for (const label of items) {
    const w = Math.ceil(measure(label, { font: 'bold', size }) + 34);
    s += rrect(cx, y, w, h, h / 2, C.chipBg, `stroke="${C.chipLine}" stroke-width="1.5"`);
    s += text(label, { x: cx + w / 2, y: y + h / 2 + baselineMid(size), font: 'bold', size, fill: C.fg, anchor: 'middle' });
    cx += w + gap;
  }
  if (cta) {
    const full = `${cta} ↗`;
    const w = Math.ceil(measure(full, { font: 'bold', size }) + 44);
    s += rrect(cx, y, w, h, h / 2, C.ctaBg);
    s += text(full, { x: cx + w / 2, y: y + h / 2 + baselineMid(size), font: 'bold', size, fill: C.ctaFg, anchor: 'middle' });
    cx += w;
  }
  return { svg: s, endX: cx };
}

function fitLines(lines, { font = 'semibold', maxW, start = 33, min = 24 } = {}) {
  let size = start;
  while (size > min && lines.some((l) => measure(l, { font, size }) > maxW)) size -= 1;
  return size;
}

function cardEyebrowTop(C, label, { right = '' } = {}) {
  let s = eyebrow(label, { fill: C.faint, size: 19, ls: 2.2 });
  if (right) s += text(right, { x: W - X, y: 72, font: 'mono', size: 15, fill: C.faint, anchor: 'end', ls: 1.5 });
  return s;
}

/* ------------------------------------------------------------------ */
/*  1. Hero                                                            */
/* ------------------------------------------------------------------ */

function heroCard(C) {
  const v = 604;
  let s = '';

  // Halo graphique : grande étoile en filigrane derrière l'avatar
  s += `<g opacity="0.075">${spark(1400, 372, 318, '#FFFFFF', 46)}</g>`;
  s += `<g opacity="0.5">${spark(1220, 556, 46, C.accent2, 9)}</g>`;

  // Ligne de marque
  s += spark(104, 97, 15, C.accent, 4.2);
  s += text('ORPHEUS.WEB', { x: 132, y: 104, font: 'monoXB', size: 22, fill: C.fg, ls: 2.2 });
  const bw = measure('ORPHEUS.WEB', { font: 'monoXB', size: 22, ls: 2.2 });
  s += text('/', { x: 132 + bw + 16, y: 104, font: 'mono', size: 22, fill: C.fg, opacity: 0.42 });
  s += text('NATIONALSTAAT', { x: 132 + bw + 40, y: 104, font: 'mono', size: 22, fill: C.fg, opacity: 0.6, ls: 2 });

  // Pastille de disponibilité
  {
    const label = 'Disponible pour vos projets';
    const tw = measure(label, { font: 'bold', size: 20 });
    const pw = Math.ceil(tw + 72);
    const px = W - X - pw;
    s += rrect(px, 70, pw, 54, 27, 'rgba(255,255,255,0.14)', 'stroke="rgba(255,255,255,0.36)" stroke-width="1.5"');
    s += circle(px + 29, 97, 7, C.accent);
    s += circle(px + 29, 97, 7, C.accent, 'class="pulse"');
    s += text(label, { x: px + 48, y: 97 + baselineMid(20), font: 'bold', size: 20, fill: C.fg });
  }

  // Avatar dans un cadre blanc légèrement incliné
  s += `<g transform="rotate(-3.5 1410 230)" filter="url(#shadowBig)">`;
  s += rrect(1310, 130, 200, 200, 50, '#FFFFFF');
  s += `<image x="1318" y="138" width="184" height="184" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)" href="${avatarUri()}"/>`;
  s += `</g>`;
  s += circle(1512, 136, 25, C.accent);
  s += spark(1512, 136, 11.5, INK, 3.6);

  // Sur-titre
  s += eyebrow('DÉVELOPPEUR WEB INDÉPENDANT', { x: X, y: 232, fill: C.accent, size: 22, ls: 3.2, sparkColor: C.accent });

  // Nom
  const nameSize = 206;
  const nls = -5;
  const nameW = measure('Orpheus', { font: 'display', size: nameSize, ls: nls });
  s += text('Orpheus', { x: 80, y: 400, font: 'display', size: nameSize, fill: C.fg, ls: nls });
  s += text('.', { x: 80 + nameW, y: 400, font: 'display', size: nameSize, fill: C.accent, ls: nls });

  // Accroche
  {
    const line1 = 'Des applis web et des outils bureau & terminal qui gardent vos données chez vous.';
    const size = fitLines([line1], { font: 'semibold', maxW: 1400, start: 36 });
    s += text(line1, { x: X, y: 478, font: 'semibold', size, fill: C.fg, opacity: 0.94 });
  }

  // Trois piliers
  {
    const items = [
      ['local-first', C.accent],
      ['open source', C.accent2],
      ['zéro cloud', C.accent3],
    ];
    let cx = X;
    const y = 516;
    const ph = 50;
    for (const [label, dot] of items) {
      const tw = measure(label, { font: 'bold', size: 22 });
      const pw = Math.ceil(tw + 70);
      s += rrect(cx, y, pw, ph, ph / 2, 'rgba(255,255,255,0.13)', 'stroke="rgba(255,255,255,0.34)" stroke-width="1.5"');
      s += circle(cx + 28, y + ph / 2, 6, dot);
      s += text(label, { x: cx + 46, y: y + ph / 2 + baselineMid(22), font: 'bold', size: 22, fill: C.fg });
      cx += pw + 12;
    }
  }

  return { v, bg: C.bg, svg: s };
}

/* ------------------------------------------------------------------ */
/*  2. Cartes projets                                                  */
/* ------------------------------------------------------------------ */

function projectCard(C, cfg) {
  const v = cfg.v || 420;
  let s = '';

  s += eyebrow(cfg.eyebrow, { fill: C.faint, size: 20, ls: 2.4, sparkColor: C.accent });

  // Titre
  const titleSize = Math.min(cfg.titleSize || 142, fitSize(cfg.title, { maxW: 800, start: cfg.titleSize || 142 }));
  const tls = -titleSize * 0.025;
  s += text(cfg.title, { x: 82, y: 188, font: 'display', size: titleSize, fill: C.fg, ls: tls });
  if (cfg.dot) {
    const tw = measure(cfg.title, { font: 'display', size: titleSize, ls: tls });
    s += circle(82 + tw + titleSize * 0.045, 188 - titleSize * 0.085, titleSize * 0.085, cfg.dot);
  }

  // Accroche (2 lignes)
  const tSize = fitLines(cfg.tagline, { font: 'semibold', maxW: 796, start: cfg.taglineSize || 33 });
  cfg.tagline.forEach((l, i) => {
    s += text(l, { x: X, y: 270 + i * 46, font: 'semibold', size: tSize, fill: C.soft });
  });

  // Technologies + appel à l'action
  s += pillRow(C, cfg.chips, { x: X, y: 340, cta: cfg.cta, h: 44, size: 20 }).svg;

  // Fenêtre applicative à droite (déborde volontairement de la carte)
  s += cfg.mock(C);

  return { v, bg: C.bg, svg: s };
}

/* ---------- 2.1 Paperforge ---------------------------------------- */

function mockPaperforge() {
  const win = { x: 928, y: 30, w: 780, h: 470, r: 30 };
  let s = `<g transform="translate(${win.x} ${win.y})">`;
  s += `<g filter="url(#shadowBig)">${rrect(0, 0, win.w, win.h, win.r, '#F7F7FB')}</g>`;
  s += `<g clip-path="url(#winClip780)">`;

  // Barre de fenêtre
  s += rect(0, 0, win.w, 58, 'fill="#FFFFFF"');
  s += line(0, 58, win.w, 58, '#E8E6F1', 1.5);
  [['#FF6FB2', 28], ['#CDF25F', 48], ['#6FE3EE', 68]].forEach(([c, cx]) => (s += circle(cx, 29, 6.5, c)));
  s += rrect(98, 12, 34, 34, 10, INK);
  s += text('P', { x: 115, y: 36, font: 'display', size: 22, fill: '#CDF25F', anchor: 'middle' });
  s += text('Rapport annuel.pdf', { x: 144, y: 27, font: 'bold', size: 21, fill: INK });
  s += text('12 pages · vectoriel · local', { x: 144, y: 45, font: 'mono', size: 12.5, fill: '#8B87A0' });
  s += rrect(452, 13, 92, 32, 16, '#FFFFFF', 'stroke="rgba(20,18,43,0.2)" stroke-width="1.5"');
  s += text('Modifier', { x: 498, y: 34, font: 'bold', size: 15, fill: INK, anchor: 'middle' });
  s += rrect(554, 13, 104, 32, 16, INK);
  s += text('Exporter', { x: 606, y: 34, font: 'bold', size: 15, fill: '#CDF25F', anchor: 'middle' });

  // Panneau pages (gauche)
  s += rect(0, 58, 98, win.h, 'fill="#FFFFFF"');
  s += line(98, 58, 98, win.h, '#E8E6F1', 1.5);
  s += text('PAGES', { x: 18, y: 86, font: 'monoBold', size: 10.5, fill: '#9A96AD', ls: 1.8 });
  for (let i = 0; i < 3; i++) {
    const ty = 100 + i * 86;
    const active = i === 0;
    s += rrect(20, ty, 58, 74, 7, '#FFFFFF', `stroke="${active ? INK : '#E2E0EC'}" stroke-width="${active ? 2.2 : 1.5}"`);
    s += rect(28, ty + 12, 28, 5, `rx="2.5" fill="${active ? INK : '#CFCCDD'}"`);
    s += rect(28, ty + 22, 40, 4, 'rx="2" fill="#E4E2EE"');
    s += rect(28, ty + 30, 34, 4, 'rx="2" fill="#E4E2EE"');
    s += rect(28, ty + 44, 42, 18, `rx="4" fill="${active ? '#CDF25F' : '#F0EFF6'}"`);
  }

  // Zone de travail
  s += rect(98, 58, 504, win.h, 'fill="#EFEEF6"');
  s += rect(98, 58, 504, win.h, 'fill="url(#pfDots)" opacity="0.55"');

  // Page
  s += `<g filter="url(#shadowSmall)">${rrect(152, 80, 300, 420, 7, '#FFFFFF')}</g>`;
  s += text('RAPPORT ANNUEL · 2026', { x: 176, y: 112, font: 'monoBold', size: 10.5, fill: '#9A96AD', ls: 1.4 });
  s += text('Rapport', { x: 174, y: 160, font: 'display', size: 42, fill: INK, ls: -1 });
  s += text('annuel', { x: 174, y: 204, font: 'display', size: 42, fill: INK, ls: -1 });
  // Sélection du titre
  s += rect(164, 121, 198, 98, 'rx="5" fill="none" stroke="#5A3FF5" stroke-width="2.2"');
  [[160, 117], [358, 117], [160, 215], [358, 215]].forEach(([hx, hy]) => {
    s += `<rect x="${hx}" y="${hy}" width="9" height="9" fill="#FFFFFF" stroke="#5A3FF5" stroke-width="2.2"/>`;
  });
  s += `<path d="M366 211 l0 24 l6.5 -6 l4.8 11.2 l5.2 -2.4 l-4.9 -11 l8.7 -0.3 Z" fill="${INK}" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/>`;
  s += rrect(230, 238, 62, 22, 11, '#5A3FF5');
  s += text('Titre 1', { x: 261, y: 253.5, font: 'bold', size: 12.5, fill: '#FFFFFF', anchor: 'middle' });

  // Paragraphe factice
  s += rect(176, 274, 230, 6, 'rx="3" fill="#E1DFEA"');
  s += rect(176, 288, 196, 6, 'rx="3" fill="#E1DFEA"');
  s += rect(176, 302, 214, 6, 'rx="3" fill="#E1DFEA"');

  // Graphique
  s += rrect(176, 326, 248, 100, 10, '#F5F4FA');
  const bars = [[28, '#CFCBE2'], [46, '#CFCBE2'], [36, '#CFCBE2'], [66, INK], [52, '#5A3FF5']];
  bars.forEach(([bh, c], i) => {
    s += rrect(196 + i * 40, 398 - bh, 24, bh, 6, c);
  });
  [0, 1, 2, 3, 4].forEach((i) => (s += rect(198 + i * 40, 408, 20, 4, 'rx="2" fill="#DAD7E8"')));

  // Badge flottant
  s += `<g filter="url(#shadowSmall)">${rrect(448, 72, 150, 36, 18, INK)}</g>`;
  s += circle(468, 90, 5, '#CDF25F');
  s += text('PDF vectoriel', { x: 481, y: 95.5, font: 'bold', size: 15, fill: '#FFFFFF' });

  // Inspecteur (coupé par le bord droit de la carte)
  s += rect(602, 58, 178, win.h, 'fill="#FFFFFF"');
  s += line(602, 58, 602, win.h, '#E8E6F1', 1.5);
  s += text('STYLE', { x: 618, y: 88, font: 'monoBold', size: 10.5, fill: '#9A96AD', ls: 1.8 });
  s += rrect(618, 102, 30, 30, 8, INK);
  s += text('B', { x: 633, y: 122.5, font: 'bold', size: 16, fill: '#FFFFFF', anchor: 'middle' });
  s += rrect(654, 102, 30, 30, 8, '#F1EFF8');
  s += text('I', { x: 669, y: 122.5, font: 'bold', size: 16, fill: '#6B6785', anchor: 'middle' });
  s += rrect(618, 144, 30, 30, 8, '#F1EFF8');
  s += text('U', { x: 633, y: 164.5, font: 'bold', size: 15, fill: '#6B6785', anchor: 'middle' });

  s += `</g>`;
  s += rrect(0, 0, win.w, win.h, win.r, 'none', 'stroke="rgba(20,18,43,0.08)" stroke-width="1.5"');
  s += `</g>`;
  return s;
}

/* ---------- 2.2 Loopin -------------------------------------------- */

function mockLoopin() {
  const win = { x: 928, y: 30, w: 780, h: 470, r: 30 };
  let s = `<g transform="translate(${win.x} ${win.y})">`;
  s += `<g filter="url(#shadowBig)">${rrect(0, 0, win.w, win.h, win.r, '#FCFBFF')}</g>`;
  s += `<g clip-path="url(#winClip780)">`;

  // Barre de fenêtre
  s += rect(0, 0, win.w, 58, 'fill="#FFFFFF"');
  s += line(0, 58, win.w, 58, '#EFEBF6', 1.5);
  [['#FF6FB2', 28], ['#CDF25F', 48], ['#6FE3EE', 68]].forEach(([c, cx]) => (s += circle(cx, 29, 6.5, c)));
  s += rrect(96, 12, 34, 34, 10, '#FF6FB2');
  s += `<path d="M106 30 a8 8 0 1 1 3.2 6.4" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`;
  s += `<path d="M112.5 33.5 l-4 3.4 l-1.2 -5.6 Z" fill="#FFFFFF"/>`;
  s += text('voyage.gif', { x: 142, y: 27, font: 'bold', size: 21, fill: INK });
  s += text('4 images · 12 i/s · 640 px', { x: 142, y: 45, font: 'mono', size: 12.5, fill: '#8B87A0' });

  // Aperçu (paysage synthwave)
  s += `<clipPath id="lpPreview"><rect x="26" y="76" width="336" height="212" rx="20"/></clipPath>`;
  s += `<g clip-path="url(#lpPreview)">`;
  s += rect(26, 76, 336, 212, 'fill="url(#lpSky)"');
  for (const [sx, sy, sr, so] of [[70, 104, 1.6, 0.9], [118, 92, 1.1, 0.6], [214, 100, 1.4, 0.8], [270, 88, 1.2, 0.6], [312, 112, 1.8, 0.9], [160, 84, 1, 0.5], [44, 136, 1.2, 0.5]]) {
    s += circle(sx, sy, sr, '#FFFFFF', `opacity="${so}"`);
  }
  s += circle(194, 172, 82, '#CDF25F', 'opacity="0.16"');
  s += circle(194, 172, 54, '#CDF25F');
  s += `<path d="M26 292 L104 206 L162 246 L228 188 L296 240 L342 204 L362 224 L362 292 Z" fill="#33247F"/>`;
  s += `<path d="M26 292 L82 258 L132 276 L194 238 L252 268 L302 250 L362 274 L362 292 Z" fill="#171040"/>`;
  s += rect(26, 84, 102, 30, 'rx="15" fill="rgba(10,7,32,0.5)"');
  s += circle(44, 99, 4.5, '#CDF25F');
  s += text('Aperçu', { x: 55, y: 104, font: 'bold', size: 14.5, fill: '#FFFFFF' });
  s += `</g>`;

  // Panneau poids
  s += rrect(382, 76, 276, 212, 20, '#FFFFFF', 'stroke="#EFEBF6" stroke-width="1.5"');
  s += text('POIDS DU GIF', { x: 404, y: 104, font: 'monoBold', size: 12, fill: '#8B87A0', ls: 1.6 });
  s += text('≈ 1,8 Mo', { x: 400, y: 158, font: 'display', size: 50, fill: INK, ls: -1 });
  s += text('limite 10 Mo · calculé en local', { x: 404, y: 182, font: 'semibold', size: 14.5, fill: '#777390' });
  s += rrect(404, 196, 232, 10, 5, '#EFEDF8');
  s += rrect(404, 196, 46, 10, 5, '#FF6FB2');
  // chips
  s += rrect(404, 222, 72, 30, 15, '#F4F2FA');
  s += text('12 i/s', { x: 440, y: 242, font: 'bold', size: 13.5, fill: INK, anchor: 'middle' });
  s += rrect(484, 222, 86, 30, 15, '#F4F2FA');
  s += text('640×640', { x: 527, y: 242, font: 'bold', size: 13.5, fill: INK, anchor: 'middle' });
  s += rrect(578, 222, 58, 30, 15, '#F4F2FA');
  s += text('5 s', { x: 607, y: 242, font: 'bold', size: 13.5, fill: INK, anchor: 'middle' });

  // Bouton créer
  s += rrect(404, 256, 232, 32, 16, '#200A17');
  s += text('Créer le GIF', { x: 520, y: 277.5, font: 'bold', size: 15, fill: '#FFA6D0', anchor: 'middle' });

  // Timeline
  s += rrect(26, 300, 632, 150, 20, '#FFFFFF', 'stroke="#EFEBF6" stroke-width="1.5"');
  s += text('IMAGES', { x: 44, y: 322, font: 'monoBold', size: 10.5, fill: '#9A96AD', ls: 1.6 });
  s += text('SÉLECTION 4 IMAGES · 5,0 s', { x: 610, y: 322, font: 'mono', size: 10.5, fill: '#B0ACBF', anchor: 'end', ls: 1.2 });
  s += `<clipPath id="lpFrame"><rect width="92" height="54" rx="9"/></clipPath>`;
  for (let i = 0; i < 5; i++) {
    const fx = 44 + i * 104;
    const fy = 332;
    s += `<g transform="translate(${fx} ${fy})" clip-path="url(#lpFrame)">`;
    s += rect(0, 0, 92, 54, `fill="${['#3A2A8E', '#3F2C96', '#44309E', '#3A2A8E', '#4A34A6'][i]}"`);
    s += circle(46, 42, 18, '#CDF25F');
    s += `<path d="M0 54 L22 36 L42 46 L64 32 L92 46 L92 54 Z" fill="#171040"/>`;
    s += `</g>`;
  }
  // poignées de coupe + tête de lecture
  s += rrect(40, 328, 7, 62, 3.5, INK);
  s += rrect(494, 328, 7, 62, 3.5, INK);
  s += rect(350, 322, 3, 72, 'rx="1.5" fill="#FF6FB2"');
  s += circle(351.5, 322, 8, '#FF6FB2', `stroke="#FFFFFF" stroke-width="2.5"`);

  s += `</g>`;
  s += rrect(0, 0, win.w, win.h, win.r, 'none', 'stroke="rgba(20,18,43,0.08)" stroke-width="1.5"');
  s += `</g>`;
  return s;
}

/* ---------- 2.3 FanCtl -------------------------------------------- */

function mockFanctl() {
  const win = { x: 930, y: 30, w: 780, h: 470, r: 30 };
  const MINT = '#59E6C4';
  const PANEL = '#161B27';
  const BG = '#0F131C';
  let s = `<g transform="translate(${win.x} ${win.y})">`;
  s += `<g filter="url(#shadowBig)">${rrect(0, 0, win.w, win.h, win.r, BG)}</g>`;
  s += `<g clip-path="url(#winClip780)">`;

  // Barre de titre
  s += `<path d="M42 22 c6 0 10 4 10 10 h-6 c0 -3 -2 -4 -4 -4 c-3 0 -4 3 -4 6 c0 4 2 6 5 6 v5 c-6 0 -11 -4 -11 -11 c0 -7 4 -12 10 -12 Z" fill="${MINT}"/>`;
  s += text('FanCtl', { x: 62, y: 42, font: 'extrabold', size: 22, fill: '#F2F6FC' });
  s += circle(160, 34, 4, '#CDF25F');
  s += text('Simulation', { x: 172, y: 38.5, font: 'bold', size: 14, fill: '#8B97AC' });
  s += rrect(530, 16, 118, 32, 16, MINT);
  s += text('Tout en auto', { x: 589, y: 37, font: 'bold', size: 14, fill: '#06181C', anchor: 'middle' });
  s += line(0, 62, win.w, 62, 'rgba(255,255,255,0.07)', 1.5);

  // Carte ventilateur
  s += rrect(18, 76, 350, 330, 22, PANEL, 'stroke="rgba(255,255,255,0.06)" stroke-width="1.5"');
  s += text('CPU Fan', { x: 40, y: 110, font: 'bold', size: 19, fill: '#F2F6FC' });
  s += text('Courbe', { x: 346, y: 109, font: 'monoBold', size: 12, fill: MINT, anchor: 'end', ls: 1.2 });

  // Cadran
  const cx = 116;
  const cy = 208;
  for (let i = 0; i < 24; i++) {
    const a = (i * 15 * Math.PI) / 180;
    const r1 = 85;
    const r2 = 89;
    const major = i % 2 === 0;
    s += line(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * (major ? r2 : r1 + 2.5), cy + Math.sin(a) * (major ? r2 : r1 + 2.5), major ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)', 2, 'stroke-linecap="round"');
  }
  s += circle(cx, cy, 75, 'none', 'stroke="#252E41" stroke-width="10"');
  s += `<path d="M116 133 A75 75 0 1 1 102 282.7" fill="none" stroke="${MINT}" stroke-width="10" stroke-linecap="round"/>`;
  s += `<g transform="translate(${cx} ${cy})"><g class="spin">`;
  for (let i = 0; i < 7; i++) {
    const a = (i * 360) / 7;
    s += `<g transform="rotate(${fmt(a)})"><path d="M0 -14 C16 -24 34 -38 27 -56 C14 -62 2 -46 0 -20 Z" fill="#BCC8DA"/><path d="M2 -18 C12 -26 22 -36 21 -48" fill="none" stroke="#E7EDF6" stroke-width="2" stroke-linecap="round" opacity="0.55"/></g>`;
  }
  s += circle(0, 0, 15, MINT);
  s += circle(0, 0, 6, BG);
  s += `</g></g>`;
  s += text('53 %', { x: cx, y: 316, font: 'monoXB', size: 18, fill: MINT, anchor: 'middle' });

  // TR/min + sparkline
  s += text('1 404', { x: 208, y: 200, font: 'display', size: 44, fill: '#F2F6FC', ls: -1 });
  s += text('tr/min', { x: 211, y: 224, font: 'semibold', size: 15, fill: '#8794A8' });
  s += `<path d="M210 288 L242 280 L264 284 L288 264 L310 268 L338 244 L338 292 L210 292 Z" fill="rgba(89,230,196,0.12)"/>`;
  s += `<polyline points="210,288 242,280 264,284 288,264 310,268 338,244" fill="none" stroke="${MINT}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += circle(338, 244, 4, BG, `stroke="${MINT}" stroke-width="2.6"`);
  s += text('min 801', { x: 210, y: 312, font: 'mono', size: 11, fill: '#6E7B90' });
  s += text('max 1 404', { x: 346, y: 312, font: 'mono', size: 11, fill: '#6E7B90', anchor: 'end' });

  // Segmented control
  const segs = ['Auto', 'Manuel', 'Courbe'];
  segs.forEach((label, i) => {
    const sx = 40 + i * 101;
    const active = i === 2;
    s += rrect(sx, 342, 96, 36, 18, active ? MINT : '#1C2332');
    s += text(label, { x: sx + 48, y: 359 + baselineMid(14), font: 'bold', size: 14, fill: active ? '#06181C' : '#93A0B4', anchor: 'middle' });
  });

  // Colonne droite : températures
  s += rrect(382, 76, 268, 150, 22, PANEL, 'stroke="rgba(255,255,255,0.06)" stroke-width="1.5"');
  s += text('Températures', { x: 402, y: 108, font: 'bold', size: 17.5, fill: '#F2F6FC' });
  const temps = [['CPU Package', '60,8 °C', MINT], ['GPU', '51,8 °C', '#6FE3EE'], ['VRM', '43,7 °C', '#CDF25F']];
  temps.forEach(([name, val, c], i) => {
    const ty = 138 + i * 27;
    s += text(name, { x: 402, y: ty, font: 'semibold', size: 14.5, fill: '#C7D1E0' });
    s += text(val, { x: 628, y: ty, font: 'monoBold', size: 13.5, fill: c, anchor: 'end' });
    s += line(402, ty + 9, 628, ty + 9, 'rgba(255,255,255,0.05)', 1);
  });

  // Colonne droite : courbe
  s += rrect(382, 240, 268, 166, 22, PANEL, 'stroke="rgba(255,255,255,0.06)" stroke-width="1.5"');
  s += text('Courbe 5 points', { x: 402, y: 272, font: 'bold', size: 17.5, fill: '#F2F6FC' });
  s += rrect(566, 256, 66, 24, 12, 'rgba(255,255,255,0.07)');
  s += text('50 ms', { x: 599, y: 272.5, font: 'monoBold', size: 11.5, fill: '#9BA8BC', anchor: 'middle' });
  for (const gy of [300, 332, 364, 390]) s += line(402, gy, 630, gy, 'rgba(255,255,255,0.06)', 1);
  const pts = [[404, 384], [456, 370], [510, 350], [564, 330], [626, 304]];
  const poly = pts.map((p) => p.join(',')).join(' ');
  s += `<polygon points="${poly} 626,390 404,390" fill="rgba(89,230,196,0.10)"/>`;
  s += `<polyline points="${poly}" fill="none" stroke="${MINT}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  pts.forEach(([px, py]) => (s += circle(px, py, 5.5, BG, `stroke="${MINT}" stroke-width="2.6"`)));

  s += `</g>`;
  s += rrect(0, 0, win.w, win.h, win.r, 'none', 'stroke="rgba(255,255,255,0.1)" stroke-width="1.5"');
  s += `</g>`;
  return s;
}

/* ---------- 2.4 chronos ------------------------------------------- */

function mockChronos() {
  const win = { x: 930, y: 30, w: 780, h: 470, r: 30 };
  const LIME = '#CDF25F';
  const PINK = '#FF7DBB';
  const BG = '#080712';
  let s = `<g transform="translate(${win.x} ${win.y})">`;
  s += `<g filter="url(#shadowBig)">${rrect(0, 0, win.w, win.h, win.r, BG)}</g>`;
  s += `<g clip-path="url(#winClip780)">`;

  // Barre de titre
  [['#FF6FB2', 28], ['#CDF25F', 48], ['#6FE3EE', 68]].forEach(([c, cx]) => (s += circle(cx, 27, 6.5, c)));
  const tLabel = 'chronos — terminal';
  const tlw = measure(tLabel, { font: 'mono', size: 15 });
  s += text(tLabel, { x: 360 - tlw / 2, y: 32, font: 'mono', size: 15, fill: '#8F88BC' });
  s += rect(360 + tlw / 2 + 6, 19, 8, 15, `rx="1.5" fill="${LIME}" class="blink"`);
  s += line(0, 54, win.w, 54, 'rgba(255,255,255,0.08)', 1.5);

  // Chronomètre
  s += text('CHRONOMÈTRE', { x: 28, y: 92, font: 'monoBold', size: 13, fill: LIME, ls: 1.8 });
  const enCours = 'EN COURS';
  const ew = measure(enCours, { font: 'monoBold', size: 12, ls: 1.4 });
  s += text(enCours, { x: 348, y: 92, font: 'monoBold', size: 12, fill: PINK, anchor: 'end', ls: 1.4 });
  s += circle(348 - ew - 12, 87, 4, PINK, 'class="blink"');
  const t1 = '00:00:00';
  s += text(t1, { x: 26, y: 158, font: 'monoXB', size: 47, fill: '#F5F2FF' });
  s += text('.15', { x: 26 + measure(t1, { font: 'monoXB', size: 47 }), y: 158, font: 'monoXB', size: 47, fill: LIME });

  // Barre de progression
  s += rrect(28, 180, 318, 5, 2.5, 'rgba(255,255,255,0.1)');
  s += rrect(28, 180, 246, 5, 2.5, LIME);

  // Tableau des tours
  const colN = 28;
  const colT = 78;
  const colTot = 348;
  s += text('N°', { x: colN, y: 218, font: 'mono', size: 11.5, fill: 'rgba(245,242,255,0.4)', ls: 1.2 });
  s += text('TEMPS', { x: colT, y: 218, font: 'mono', size: 11.5, fill: 'rgba(245,242,255,0.4)', ls: 1.2 });
  s += text('TOTAL', { x: colTot, y: 218, font: 'mono', size: 11.5, fill: 'rgba(245,242,255,0.4)', anchor: 'end', ls: 1.2 });
  const laps = [['4', '00:00:01.434', '00:00:07.155'], ['3', '00:00:01.812', '00:00:05.721'], ['2', '00:00:02.030', '00:00:03.909'], ['1', '00:00:01.879', '00:00:01.879']];
  laps.forEach(([n, t, tot], i) => {
    const ly = 250 + i * 30;
    const active = i === 0;
    if (active) s += rrect(18, ly - 21, 336, 31, 8, 'rgba(205,242,95,0.09)');
    const fill = active ? LIME : '#B9B3DC';
    const font = active ? 'monoBold' : 'mono';
    s += text(n, { x: colN, y: ly, font, size: 15.5, fill });
    s += text(t, { x: colT, y: ly, font, size: 15.5, fill });
    s += text(tot, { x: colTot, y: ly, font, size: 15.5, fill: active ? LIME : 'rgba(185,179,220,0.82)', anchor: 'end' });
  });
  s += text('ESPACE pause · L tour · R réinitialiser', { x: 28, y: 372, font: 'mono', size: 11, fill: 'rgba(245,242,255,0.36)', ls: 0.8 });

  // Panneau minuteur / historique
  s += rrect(378, 76, 270, 322, 22, 'rgba(255,255,255,0.035)', 'stroke="rgba(255,255,255,0.08)" stroke-width="1.5"');
  s += text('MINUTEUR', { x: 400, y: 106, font: 'monoBold', size: 12, fill: 'rgba(245,242,255,0.46)', ls: 1.6 });
  const rx = 514;
  const ry = 178;
  s += circle(rx, ry, 46, 'none', 'stroke="rgba(255,255,255,0.1)" stroke-width="8"');
  s += `<path d="M514 132 A46 46 0 1 1 483.5 212.1" fill="none" stroke="${PINK}" stroke-width="8" stroke-linecap="round"/>`;
  s += text('04:32', { x: rx, y: ry + 8, font: 'monoXB', size: 23, fill: '#F5F2FF', anchor: 'middle' });
  s += line(400, 252, 626, 252, 'rgba(255,255,255,0.08)', 1.5);
  s += text('HISTORIQUE', { x: 400, y: 282, font: 'monoBold', size: 12, fill: 'rgba(245,242,255,0.46)', ls: 1.6 });
  const hist = [['Minuteur', '04:32'], ['Chrono', '00:12:07'], ['Chrono', '00:04:51']];
  hist.forEach(([name, val], i) => {
    const hy = 314 + i * 30;
    s += text(name, { x: 400, y: hy, font: 'semibold', size: 14.5, fill: '#C7C1E6' });
    s += text(val, { x: 626, y: hy, font: 'mono', size: 13.5, fill: '#8F88BC', anchor: 'end' });
  });

  s += `</g>`;
  s += rrect(0, 0, win.w, win.h, win.r, 'none', 'stroke="rgba(255,255,255,0.13)" stroke-width="1.5"');
  s += `</g>`;
  return s;
}

/* ------------------------------------------------------------------ */
/*  3. Aussi — Oramail + Portfolio 2026                                */
/* ------------------------------------------------------------------ */

function aussiCard(C) {
  const v = 334;
  const tileW = 698;
  const tileH = 192;
  const ty = 94;
  let s = '';
  s += eyebrow('AUSSI · DEUX AUTRES PROJETS', { fill: C.faint, size: 19, ls: 2.2, sparkColor: C.fg });
  s += text('06 projets publics · tout est open source', { x: W - X, y: 70, font: 'semibold', size: 18, fill: C.soft, anchor: 'end' });

  /* --- Oramail --- */
  const x1 = X;
  s += `<g filter="url(#shadowTile)">${rrect(x1, ty, tileW, tileH, 32, '#FFFFFF')}</g>`;
  s += rrect(x1 + 28, ty + 26, 48, 48, 14, '#FF7A2F');
  s += `<g transform="translate(${x1 + 28} ${ty + 26})">${envelopeTile('#FFFFFF')}</g>`;
  s += text('Oramail', { x: x1 + 92, y: ty + 62, font: 'display', size: 52, fill: INK, ls: -1.2 });
  s += text('Boîte mail temporaire pour Windows.', { x: x1 + 30, y: ty + 116, font: 'semibold', size: 24, fill: 'rgba(20,18,43,0.8)' });
  s += text('ELECTRON · TYPESCRIPT · SQLITE', { x: x1 + 30, y: ty + 158, font: 'monoBold', size: 15, fill: '#B8550F', ls: 1.4 });

  // Mini boîte de réception
  const mx = x1 + 452;
  const my = ty + 24;
  s += rrect(mx, my, 218, 144, 20, '#F7F5FC', 'stroke="#ECE8F6" stroke-width="1.5"');
  s += circle(mx + 22, my + 28, 11, '#FFE3D1');
  s += text('@', { x: mx + 22, y: my + 33, font: 'bold', size: 15, fill: '#FF7A2F', anchor: 'middle' });
  s += text('atelier@mail.tm', { x: mx + 42, y: my + 27, font: 'bold', size: 14.5, fill: INK });
  s += text('Boîte de réception', { x: mx + 42, y: my + 43, font: 'mono', size: 10.5, fill: '#8B87A0' });
  s += line(mx + 16, my + 58, mx + 202, my + 58, '#ECE8F6', 1.5);
  [['Bienvenue sur Oramail', 'il y a 2 min', true], ['Votre code de vérification', 'il y a 6 min', false]].forEach(([t, time, unread], i) => {
    const ry = my + 82 + i * 38;
    s += circle(mx + 24, ry - 4, 4, unread ? '#FF7A2F' : '#D7D2E8');
    s += text(t, { x: mx + 38, y: ry, font: 'bold', size: 13.5, fill: unread ? INK : 'rgba(20,18,43,0.68)' });
    s += text(time, { x: mx + 38, y: ry + 16, font: 'mono', size: 10.5, fill: '#9A96AD' });
  });

  /* --- Portfolio 2026 --- */
  const x2 = X + tileW + 28;
  s += `<g filter="url(#shadowTile)">${rrect(x2, ty, tileW, tileH, 32, INK)}</g>`;
  s += text('Portfolio 2026', { x: x2 + 30, y: ty + 78, font: 'display', size: 50, fill: '#FFFFFF', ls: -1.2 });
  s += text('Sculptures 3D en verre et lumière.', { x: x2 + 30, y: ty + 126, font: 'semibold', size: 24, fill: 'rgba(245,242,255,0.84)' });
  s += text('VITE · THREE.JS · GLSL', { x: x2 + 30, y: ty + 162, font: 'monoBold', size: 15, fill: '#CDF25F', ls: 1.4 });

  // Sculpture en verre stylisée
  const sx = x2 + 588;
  const sy = ty + 96;
  s += `<g transform="translate(${sx} ${sy})">`;
  s += circle(0, 0, 78, 'url(#orbGlow)');
  s += `<g fill="none" stroke-linecap="round" filter="url(#softGlow)">`;
  s += `<ellipse cx="0" cy="0" rx="64" ry="27" transform="rotate(24)" stroke="url(#ribbonA)" stroke-width="19"/>`;
  s += `<ellipse cx="0" cy="0" rx="58" ry="24" transform="rotate(-38)" stroke="url(#ribbonB)" stroke-width="17"/>`;
  s += `<ellipse cx="0" cy="0" rx="52" ry="22" transform="rotate(84)" stroke="url(#ribbonC)" stroke-width="16"/>`;
  s += `</g>`;
  s += `<g fill="none" stroke-linecap="round" opacity="0.65">`;
  s += `<path d="M-46 -18 C-24 -38 22 -38 46 -14" transform="rotate(24)" stroke="#FFFFFF" stroke-width="2.4"/>`;
  s += `<path d="M-40 22 C-10 8 18 6 44 18" transform="rotate(-38)" stroke="#FFFFFF" stroke-width="2"/>`;
  s += `</g>`;
  s += spark(-78, -62, 8, '#CDF25F', 2.6, 4, -90);
  s += spark(80, 56, 6, '#FFFFFF', 2.2, 4, -90);
  s += `</g>`;

  return { v, bg: C.bg, svg: s };
}

function envelopeTile(color) {
  return `<g transform="translate(12 13) scale(1)" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><rect x="1" y="4" width="22" height="16" rx="4"/><path d="M2 7l8.5 6.2a2.5 2.5 0 0 0 3 0L22 7"/></g>`;
}

/* ------------------------------------------------------------------ */
/*  4. Activité GitHub (live)                                          */
/* ------------------------------------------------------------------ */

function languageShares(stats, max = 5) {
  const all = stats.languages || [];
  const total = all.reduce((a, l) => a + l.size, 0) || 1;
  const top = all.slice(0, max).map((l) => ({ name: l.name, size: l.size, share: l.size / total }));
  const rest = all.slice(max).reduce((a, l) => a + l.size, 0);
  if (rest > 0) top.push({ name: 'Autres', size: rest, share: rest / total });
  return top;
}

function formatDate(d) {
  const s = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(d));
  return s.replace(/\u202f/g, ' ').toUpperCase();
}

function formatPct(share) {
  return `${(share * 100).toFixed(1).replace('.', ',')} %`;
}

function statsCard(C, stats) {
  const v = 404;
  let s = '';

  s += eyebrow('ACTIVITÉ GITHUB · 12 DERNIERS MOIS', { fill: C.soft, size: 19, ls: 2.2, sparkColor: C.accent });
  s += text(`MIS À JOUR LE ${formatDate(stats.updatedAt)} · ACTUALISATION HORAIRE`, { x: W - X, y: 72, font: 'mono', size: 14.5, fill: C.faint, anchor: 'end', ls: 1.4 });

  // Colonne gauche : contributions + mini-stats
  const num = frNumber(stats.contributions);
  s += text(num, { x: 84, y: 200, font: 'display', size: 124, fill: C.accent, ls: -3 });
  const nw = measure(num, { font: 'display', size: 124, ls: -3 });
  s += text('contributions', { x: 84 + nw + 20, y: 192, font: 'bold', size: 27, fill: C.fg });
  s += text('sur les douze derniers mois', { x: 88, y: 238, font: 'semibold', size: 20, fill: C.soft });

  const minis = [
    [frNumber(stats.repos), 'DÉPÔTS PUBLICS'],
    [frNumber(stats.commits), 'COMMITS'],
    [String(stats.languageCount), 'LANGAGES'],
  ];
  minis.forEach(([v, label], i) => {
    const mx = 88 + i * 178;
    s += text(v, { x: mx, y: 300, font: 'display', size: 44, fill: C.fg, ls: -0.8 });
    s += text(label, { x: mx + 2, y: 320, font: 'monoBold', size: 12.5, fill: C.faint, ls: 1.4 });
  });

  // Carte de chaleur
  const gx = 676;
  const gy = 142;
  const cell = 11.6;
  const pitch = 15.8;
  const weeks = stats.weeks || [];
  const levelFor = (n) => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);

  // Libellés des mois
  let lastMonth = -1;
  const months = [];
  weeks.forEach((week, wi) => {
    const first = week.days[0];
    if (!first) return;
    const d = new Date(`${first.date}T00:00:00Z`);
    const m = d.getUTCMonth();
    if (m !== lastMonth && wi < weeks.length - 2) {
      lastMonth = m;
      const label = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' }).format(d).replace('.', '');
      months.push({ x: gx + wi * pitch, label });
    }
  });
  months
    .filter((m, i) => !months[i + 1] || months[i + 1].x - m.x >= 44)
    .forEach((m) => (s += text(m.label, { x: m.x, y: gy - 16, font: 'mono', size: 13, fill: C.faint })));

  // Libellés des jours
  [[1, 'lun'], [3, 'mer'], [5, 'ven']].forEach(([row, label]) => {
    s += text(label, { x: gx - 14, y: gy + row * pitch + cell - 1.5, font: 'mono', size: 12.5, fill: C.faint, anchor: 'end' });
  });

  // Cellules
  weeks.forEach((week, wi) => {
    week.days.forEach((day, di) => {
      const n = day.count || 0;
      const cxi = gx + wi * pitch;
      const cyi = gy + di * pitch;
      s += `<rect x="${fmt(cxi)}" y="${fmt(cyi)}" width="${cell}" height="${cell}" rx="3.2" fill="${C.levels[levelFor(n)]}"><title>${esc(day.date)} · ${n}</title></rect>`;
    });
  });

  // Légende : MOINS ■■■■■ PLUS, alignée à droite sous la carte de chaleur
  {
    const ly = 266;
    const sq = cell;
    const sg = 4;
    const plusW = measure('PLUS', { font: 'monoBold', size: 11.5, ls: 1.2 });
    const moinsW = measure('MOINS', { font: 'monoBold', size: 11.5, ls: 1.2 });
    const squaresW = 5 * sq + 4 * sg;
    const sx = W - X - plusW - 9 - squaresW;
    const mxx = sx - 10 - moinsW;
    s += text('MOINS', { x: mxx, y: ly + 10, font: 'monoBold', size: 11.5, fill: C.faint, ls: 1.2 });
    for (let i = 0; i < 5; i++) s += rrect(sx + i * (sq + sg), ly, sq, sq, 3.2, C.levels[i]);
    s += text('PLUS', { x: W - X - plusW, y: ly + 10, font: 'monoBold', size: 11.5, fill: C.faint, ls: 1.2 });
  }

  // Barre des langages
  const shares = languageShares(stats, 5);
  const bx = X;
  const by = 326;
  const bw = W - 2 * X;
  const bh = 16;
  const gap = 6;
  const usable = bw - gap * (shares.length - 1);
  let cur = bx;
  shares.forEach((sh, i) => {
    const w = Math.max(10, usable * sh.share);
    s += rrect(cur, by, w, bh, bh / 2, C.langColors[i % C.langColors.length]);
    cur += w + gap;
  });

  // Légende des langages, répartie sur la largeur
  const labels = shares.map((sh) => {
    const name = sh.name;
    const pct = formatPct(sh.share);
    const nw2 = measure(name, { font: 'bold', size: 19 });
    const pw2 = measure(pct, { font: 'monoBold', size: 16 });
    return { name, pct, nw: nw2, pw: pw2, total: 15 + nw2 + 8 + pw2 };
  });
  const sumW = labels.reduce((a, l) => a + l.total, 0);
  const space = labels.length > 1 ? Math.max(10, Math.min(46, (bw - sumW) / (labels.length - 1))) : 0;
  let lx2 = bx;
  labels.forEach((l, i) => {
    const ly = 376;
    s += circle(lx2 + 7, ly - 6.5, 6.5, C.langColors[i % C.langColors.length]);
    s += text(l.name, { x: lx2 + 21, y: ly, font: 'bold', size: 19, fill: C.fg });
    s += text(l.pct, { x: lx2 + 21 + l.nw + 8, y: ly, font: 'monoBold', size: 16, fill: C.soft });
    lx2 += l.total + space;
  });

  return { v, bg: C.bg, svg: s };
}

/* ------------------------------------------------------------------ */
/*  5. Stack                                                           */
/* ------------------------------------------------------------------ */

const STACK_TOP = ['typescript', 'react', 'nextdotjs', 'vite', 'tailwindcss', 'threedotjs', 'electron', 'rust', 'c', 'cplusplus', 'webassembly'];
const STACK_BOTTOM = ['nodedotjs', 'express', 'postgresql', 'sqlite', 'python', 'go', 'git', 'githubactions', 'linux', 'gnubash', 'windows'];

function stackCard(C) {
  const v = 240;
  let s = '';
  s += eyebrow('STACK · 22 OUTILS', { fill: C.accent, size: 19, ls: 2.2, sparkColor: C.accent });
  s += text('Du navigateur au métal, sans dépendance inutile.', { x: W - X, y: 70, font: 'semibold', size: 19, fill: C.soft, anchor: 'end' });

  const size = 48;
  const gapX = 46;
  const totalW = 11 * size + 10 * gapX;
  const startX = (W - totalW) / 2;
  [STACK_TOP, STACK_BOTTOM].forEach((row, ri) => {
    row.forEach((name, i) => {
      const lx = startX + i * (size + gapX);
      const ly = 92 + ri * 68;
      s += logo(name, lx, ly, size, C.icon, 0.94);
    });
  });

  return { v, bg: C.bg, svg: s };
}

/* ------------------------------------------------------------------ */
/*  Assemblage                                                         */
/* ------------------------------------------------------------------ */

const RIBBON_DEFS = `
  <linearGradient id="ribbonA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF6FB2"/><stop offset="0.5" stop-color="#8F7DFF"/><stop offset="1" stop-color="#6FE3EE"/></linearGradient>
  <linearGradient id="ribbonB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CDF25F"/><stop offset="0.55" stop-color="#6FE3EE"/><stop offset="1" stop-color="#5A3FF5"/></linearGradient>
  <linearGradient id="ribbonC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A3FF5"/><stop offset="1" stop-color="#FF8FC7"/></linearGradient>
  <radialGradient id="orbGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#6C55FF" stop-opacity="0.55"/><stop offset="1" stop-color="#6C55FF" stop-opacity="0"/></radialGradient>
  <radialGradient id="lpSun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#CDF25F" stop-opacity="0.5"/><stop offset="1" stop-color="#CDF25F" stop-opacity="0"/></radialGradient>
  <linearGradient id="lpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E1552"/><stop offset="0.55" stop-color="#7A3BB5"/><stop offset="1" stop-color="#FF7DBB"/></linearGradient>
  <pattern id="pfDots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="#14122B"/></pattern>
`;

export function buildPoster(themeName, stats) {
  const T = THEMES[themeName];
  const cards = [
    { id: 'hero', ...heroCard(T.hero) },
    {
      id: 'paperforge',
      ...projectCard(T.paperforge, {
        eyebrow: '01 · STUDIO PDF LOCAL-FIRST · OPEN SOURCE',
        title: 'Paperforge',
        dot: INK,
        tagline: ['Créez, modifiez et exportez des PDF vectoriels', 'dans le navigateur. Aucun fichier ne quitte l’appareil.'],
        chips: ['React', 'TypeScript', 'Konva', 'pdf-lib'],
        cta: 'Essayer',
        mock: mockPaperforge,
      }),
    },
    {
      id: 'loopin',
      ...projectCard(T.loopin, {
        eyebrow: '02 · ÉDITEUR GIF LOCAL · REACT + WASM',
        title: 'Loopin',
        dot: '#200A17',
        tagline: ['Coupez une vidéo ou assemblez des photos, vérifiez', 'le poids du GIF, puis exportez-le. Tout reste en local.'],
        chips: ['React', 'TypeScript', 'C++', 'WebAssembly'],
        cta: 'Essayer',
        mock: mockLoopin,
      }),
    },
    {
      id: 'fanctl',
      ...projectCard(T.fanctl, {
        eyebrow: '03 · CONTRÔLE MATÉRIEL · RUST + C++',
        title: 'FanCtl',
        dot: '#0B1B22',
        tagline: ['Pilotez les ventilateurs de votre PC sous Windows', 'et Linux : mode auto, manuel ou courbe sur mesure.'],
        chips: ['Rust', 'egui', 'C++', 'Super I/O'],
        cta: 'Télécharger',
        mock: mockFanctl,
      }),
    },
    {
      id: 'chronos',
      ...projectCard(T.chronos, {
        eyebrow: '04 · OUTIL TERMINAL · C11 SANS DÉPENDANCE',
        title: 'chronos',
        dot: '#CDF25F',
        titleSize: 150,
        tagline: ['Chronomètre, minuteur et historique dans le terminal.', 'Un seul binaire C11, zéro dépendance, moins de 100 Ko.'],
        chips: ['C11', 'TUI', '0 dépendance', 'Windows · Linux · macOS'],
        cta: 'Voir le dépôt',
        mock: mockChronos,
      }),
    },
    { id: 'aussi', ...aussiCard(T.aussi) },
    { id: 'stats', ...statsCard(T.stats, stats) },
    { id: 'stack', ...stackCard(T.stack) },
  ];

  // Assemblage : la carte suivante recouvre les R derniers pixels de la
  // précédente ; ses coins arrondis laissent réapparaître la couleur d'avant,
  // ce qui dessine la couture en S. `v` = hauteur visible de chaque carte.
  let top = 0;
  let body = '';
  const clips = [];
  cards.forEach((card, i) => {
    const last = i === cards.length - 1;
    const bgH = card.v + (last ? 0 : R);
    clips.push(`<clipPath id="card${i}"><rect x="0" y="${top}" width="${W}" height="${card.v}" rx="${R}"/></clipPath>`);
    body += `<rect x="0" y="${top}" width="${W}" height="${bgH}" rx="${R}" fill="${card.bg}"/>`;
    body += `<g clip-path="url(#card${i})"><g transform="translate(0 ${top})">${card.svg}</g></g>`;
    top += card.v;
  });
  const H = top;

  const title = 'Orpheus — développeur web indépendant';
  const desc = `Bandeau du profil de nationalstaat : Orpheus, développeur web indépendant. Projets local-first : Paperforge (studio PDF dans le navigateur), Loopin (éditeur GIF), FanCtl (contrôle des ventilateurs), chronos (chronomètre terminal en C11), Oramail (boîte mail temporaire Windows) et Portfolio 2026 (sculptures WebGL). Stack : TypeScript, React, Vite, Rust, C++, WebAssembly, Python. Contact : webdevorpheus@gmail.com.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="posterTitle posterDesc">
<title id="posterTitle">${esc(title)}</title>
<desc id="posterDesc">${esc(desc)}</desc>
<defs>
  ${RIBBON_DEFS}
  <clipPath id="avatarClip"><rect x="1318" y="138" width="184" height="184" rx="44"/></clipPath>
  <clipPath id="winClip780"><rect width="780" height="470" rx="30"/></clipPath>
  <filter id="shadowBig" x="-15%" y="-15%" width="130%" height="150%"><feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#05031A" flood-opacity="0.30"/></filter>
  <filter id="shadowSmall" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#05031A" flood-opacity="0.16"/></filter>
  <filter id="shadowTile" x="-10%" y="-20%" width="120%" height="170%"><feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#0B0828" flood-opacity="0.16"/></filter>
  <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="0.4"/></filter>
  ${clips.join('\n  ')}
</defs>
<style><![CDATA[
  .spin{animation:spin 5s linear infinite;transform-box:fill-box;transform-origin:center}
  @keyframes spin{to{transform:rotate(360deg)}}
  .pulse{animation:pulse 2.2s ease-in-out infinite}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
  .blink{animation:blink 1.3s steps(2,start) infinite}
  @keyframes blink{to{opacity:0}}
  @media (prefers-reduced-motion: reduce){.spin,.pulse,.blink{animation:none!important}}
]]></style>
${body}
</svg>
`;
}
