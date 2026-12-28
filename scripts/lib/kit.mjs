/**
 * scripts/lib/kit.mjs
 * ------------------------------------------------------------------
 * Boîte à outils du bandeau : texte vectorisé (les glyphes sont
 * convertis en tracés SVG, aucune police externe n'est requise),
 * formes utilitaires, logos technos et avatar embarqué.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkitNs from 'fontkit';

const fontkit = fontkitNs.default ?? fontkitNs;

export const SCRIPTS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');

const FONT_FILES = {
  display: 'Bricolage-ExtraBold.ttf',
  medium: 'Manrope-Medium.ttf',
  semibold: 'Manrope-SemiBold.ttf',
  bold: 'Manrope-Bold.ttf',
  extrabold: 'Manrope-ExtraBold.ttf',
  mono: 'JetBrainsMono-Medium.ttf',
  monoBold: 'JetBrainsMono-Bold.ttf',
  monoXB: 'JetBrainsMono-ExtraBold.ttf',
};

const fonts = Object.fromEntries(
  Object.entries(FONT_FILES).map(([key, file]) => [key, fontkit.openSync(join(SCRIPTS_DIR, 'fonts', file))]),
);

export const LOGOS = JSON.parse(readFileSync(join(SCRIPTS_DIR, 'logos.json'), 'utf8'));
const AVATAR_URI = `data:image/jpeg;base64,${readFileSync(join(SCRIPTS_DIR, 'avatar.jpg')).toString('base64')}`;

/* ------------------------------------------------------------------ */
/*  Texte → tracés                                                     */
/* ------------------------------------------------------------------ */

const layoutCache = new Map();

function clean(str) {
  return String(str).replace(/[\u202f\u2009\u2007]/g, ' ');
}

const n1 = (v) => {
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? '0' : String(r);
};

function buildRun(str, fontKey, size, ls) {
  const key = `${fontKey}|${size}|${ls}|${str}`;
  const hit = layoutCache.get(key);
  if (hit) return hit;

  const font = fonts[fontKey] || fonts.semibold;
  const run = font.layout(clean(str));
  const scale = size / font.unitsPerEm;
  let pen = 0;
  let d = '';
  const count = run.glyphs.length;

  for (let i = 0; i < count; i++) {
    const glyph = run.glyphs[i];
    const pos = run.positions[i];
    const gx = pen + (pos.xOffset || 0) * scale;
    const oy = -(pos.yOffset || 0) * scale;
    for (const cmd of glyph.path.commands) {
      const a = cmd.args;
      switch (cmd.command) {
        case 'moveTo':
          d += `M${n1(gx + a[0] * scale)} ${n1(oy - a[1] * scale)}`;
          break;
        case 'lineTo':
          d += `L${n1(gx + a[0] * scale)} ${n1(oy - a[1] * scale)}`;
          break;
        case 'quadraticCurveTo':
          d += `Q${n1(gx + a[0] * scale)} ${n1(oy - a[1] * scale)} ${n1(gx + a[2] * scale)} ${n1(oy - a[3] * scale)}`;
          break;
        case 'bezierCurveTo':
          d += `C${n1(gx + a[0] * scale)} ${n1(oy - a[1] * scale)} ${n1(gx + a[2] * scale)} ${n1(oy - a[3] * scale)} ${n1(gx + a[4] * scale)} ${n1(oy - a[5] * scale)}`;
          break;
        case 'closePath':
          d += 'Z';
          break;
        default:
          break;
      }
    }
    pen += pos.xAdvance * scale + ls;
  }

  const width = count ? pen - ls : 0;
  const out = { d, width };
  layoutCache.set(key, out);
  return out;
}

/** Largeur du texte vectorisé, en px. */
export function measure(str, { font = 'semibold', size = 32, ls = 0 } = {}) {
  return buildRun(String(str), font, size, ls).width;
}

/** Taille de police pour tenir dans maxW. */
export function fitSize(str, { font = 'display', maxW, start = 160, ls = 0 } = {}) {
  const w100 = buildRun(String(str), font, 100, ls).width;
  return Math.min(start, Math.floor((maxW / w100) * 100));
}

/**
 * Texte vectorisé.
 * @param {string} str
 * @param {{x?:number,y?:number,font?:string,size?:number,fill?:string,opacity?:number,anchor?:'start'|'middle'|'end',ls?:number,rotate?:number,extra?:string}} o
 */
export function text(str, o = {}) {
  const { x = 0, y = 0, font = 'semibold', size = 32, fill = '#000', opacity, anchor = 'start', ls = 0, rotate, extra = '' } = o;
  const { d, width } = buildRun(String(str), font, size, ls);
  if (!d) return '';
  let dx = x;
  if (anchor === 'middle') dx -= width / 2;
  else if (anchor === 'end') dx -= width;
  const transform = `translate(${n1(dx)} ${n1(y)})${rotate ? ` rotate(${rotate})` : ''}`;
  const op = opacity != null && opacity !== 1 ? ` opacity="${opacity}"` : '';
  return `<g transform="${transform}"${op}${fill ? ` fill="${fill}"` : ''}${extra ? ` ${extra}` : ''}><path d="${d}"/></g>`;
}

/* ------------------------------------------------------------------ */
/*  Petites formes                                                     */
/* ------------------------------------------------------------------ */

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const fmt = n1;

export function rgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function rect(x, y, w, h, attrs = '') {
  return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" ${attrs}/>`;
}

export function rrect(x, y, w, h, r, fill, extra = '') {
  return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(r)}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
}

export function circle(cx, cy, r, fill, extra = '') {
  return `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r)}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
}

export function line(x1, y1, x2, y2, stroke, sw = 1, extra = '') {
  return `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${stroke}" stroke-width="${sw}"${extra ? ` ${extra}` : ''}/>`;
}

/** Étoile-astérisque irrégulière : la marque de fabrique Orpheus. */
export function spark(cx, cy, R, color, sw = 2, spokes = 12, rot = -84) {
  const outer = [0.96, 1.0, 0.86, 0.98, 0.9, 1.0, 0.88, 0.98, 0.92, 1.0, 0.86, 0.95];
  const inner = [0.3, 0.36, 0.26, 0.33, 0.28, 0.36, 0.26, 0.33, 0.3, 0.36, 0.26, 0.32];
  let out = `<g stroke="${color}" stroke-width="${n1(sw)}" stroke-linecap="round" fill="none">`;
  for (let i = 0; i < spokes; i++) {
    const a = ((rot + (i * 360) / spokes) * Math.PI) / 180;
    const k = i % 12;
    const fo = spokes === 12 ? outer[k] : 0.95 + 0.05 * Math.cos(i * 2.1);
    const fi = spokes === 12 ? inner[k] : 0.3 + 0.05 * Math.sin(i * 1.7);
    out += `<line x1="${n1(cx + Math.cos(a) * R * fi)}" y1="${n1(cy + Math.sin(a) * R * fi)}" x2="${n1(cx + Math.cos(a) * R * fo)}" y2="${n1(cy + Math.sin(a) * R * fo)}"/>`;
  }
  return `${out}</g>`;
}

/** Logo techno (simple-icons, viewBox 24×24). */
export function logo(name, x, y, size, fill, opacity = 1) {
  const item = LOGOS[name];
  if (!item) return '';
  const s = size / 24;
  return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s.toFixed(4)})" opacity="${opacity}"><path fill="${fill}" d="${item.path}"/></g>`;
}

export function avatarUri() {
  return AVATAR_URI;
}

/** Icône enveloppe simple (24×24), traits arrondis. */
export function envelope(x, y, size, color, sw = 2.2) {
  const s = size / 24;
  return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s.toFixed(3)})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M4 8l7.1 5.2a1.5 1.5 0 0 0 1.8 0L20 8"/></g>`;
}

/** Format nombre à la française : 1 240. */
export function frNumber(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
