#!/usr/bin/env node
/**
 * scripts/build-assets.mjs
 * ------------------------------------------------------------------
 * Generates the static, hand-designed SVGs used by the profile README:
 *   assets/hero-{light,dark}.svg
 *   assets/projects/<slug>-{light,dark}.svg
 *   assets/contact-{light,dark}.svg
 *
 * The live, data-driven cards are generated separately by
 * scripts/update-stats.mjs (hourly GitHub Action):
 *   assets/stack-{light,dark}.svg
 *   assets/cards/activity-{light,dark}.svg
 *   assets/cards/languages-{light,dark}.svg
 *
 * Design language: Claude / Anthropic editorial — warm ivory paper,
 * terracotta accents, serif display, hairline strokes, soft grain and
 * restrained CSS motion. Animations are pure CSS inside the SVG so they
 * play when GitHub serves the file through an <img> tag, and they stop
 * automatically with prefers-reduced-motion.
 *
 * Usage: node scripts/build-assets.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const METRICS = JSON.parse(readFileSync(join(ROOT, "scripts/font-metrics.json"), "utf8"));

/* ------------------------------------------------------------------ */
/*  Tokens                                                             */
/* ------------------------------------------------------------------ */

const F = {
  serif: "Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif",
  sans: "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif",
  mono: "Consolas, 'SF Mono', ui-monospace, 'Cascadia Mono', Menlo, 'DejaVu Sans Mono', monospace",
};

// Fixed brand colours (Claude-inspired warm palette)
const B = {
  ivoryLight: "#FAF9F5",
  ivory: "#F0EEE6",
  ink: "#1F1E1D",
  inkDeep: "#151413",
  terracotta: "#D97757",
  terracottaDeep: "#B4553A",
  clay: "#CC785C",
  kraft: "#D4A27F",
  manilla: "#EBDBBC",
  cactus: "#BCD1CA",
  sage: "#C9D8CE",
  olive: "#7E9070",
  sky: "#7FA3C4",
};

const T = {
  light: {
    name: "light",
    paper: "#F0EEE6",
    surface: "#FAF9F5",
    fg: "#1F1E1D",
    fgSoft: "#403C36",
    muted: "#6B665D",
    faint: "#989286",
    line: "#D9D3C6",
    lineSoft: "#E7E2D7",
    terracotta: "#D97757",
    terracottaInk: "#B4553A",
    grainRGB: "31 30 29",
    grainOpacity: 0.07,
    shadow: "31 30 29",
    shadowOpacity: 0.18,
    glowA: 0.2,
    glowB: 0.5,
  },
  dark: {
    name: "dark",
    paper: "#1B1A18",
    surface: "#252421",
    fg: "#F0EDE4",
    fgSoft: "#D2CCC0",
    muted: "#A39D90",
    faint: "#807A6F",
    line: "#35322D",
    lineSoft: "#2B2926",
    terracotta: "#E08A6C",
    terracottaInk: "#E08A6C",
    grainRGB: "255 255 255",
    grainOpacity: 0.05,
    shadow: "0 0 0",
    shadowOpacity: 0.5,
    glowA: 0.22,
    glowB: 0.16,
  },
};

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */

const n = (v) => Math.round(v * 100) / 100;

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Text width in px from scripts/font-metrics.json (no kerning, good enough for layout). */
function tw(str, fontKey, size, ls = 0) {
  const table = METRICS[fontKey] || METRICS.sans;
  let w = 0;
  let count = 0;
  for (const ch of String(str)) {
    w += table[ch] ?? (ch === " " ? 0.28 : 0.58);
    count++;
  }
  return w * size + ls * Math.max(0, count - 1);
}

const FONT_KEY = {
  "serif|400": "serif",
  "serif|700": "serifBold",
  "serif|italic": "serifItalic",
  "sans|400": "sans",
  "sans|600": "sansSemi",
  "sans|700": "sansBold",
  "mono|400": "mono",
  "mono|700": "monoBold",
};

/**
 * SVG <text>.
 * o = { x, y, s, f: 'sans'|'serif'|'mono', w: 400|600|700|'italic', size, fill, anchor, ls, op, cls, style, raw }
 */
function T_(o) {
  const { x, y, s, f = "sans", w = 400, size = 16, fill = "#000", anchor = "start", ls = 0, op, cls, style, raw = false } = o;
  const parts = [
    `x="${n(x)}"`,
    `y="${n(y)}"`,
    `font-family="${F[f]}"`,
    `font-size="${n(size)}"`,
    `font-weight="${w === "italic" ? 400 : w}"`,
    w === "italic" ? 'font-style="italic"' : "",
    `fill="${fill}"`,
    anchor !== "start" ? `text-anchor="${anchor}"` : "",
    ls ? `letter-spacing="${n(ls)}"` : "",
    op != null ? `opacity="${n(op)}"` : "",
    cls ? `class="${cls}"` : "",
    style ? `style="${style}"` : "",
  ].filter(Boolean);
  return `<text ${parts.join(" ")}>${raw ? s : esc(s)}</text>`;
}

/** Pill with auto width. Returns { svg, w }. Text is vertically centred on cy. */
function pill(o) {
  const {
    x, cy, label, h = 34, padX = 16, f = "mono", w = 700, size = 12, ls = 0.6,
    fill = "none", stroke = "none", strokeOp, rx, color, dot, dotFill, dotR = 3.2, textOp, cls,
  } = o;
  const dotW = dot ? dotR * 2 + 7 : 0;
  const textW = tw(label, FONT_KEY[`${f}|${w}`] || "sans", size, ls);
  const width = Math.ceil(padX * 2 + textW + dotW + (dot ? 1 : 0));
  const top = cy - h / 2;
  const r = rx ?? h / 2;
  let svg = `<rect x="${n(x)}" y="${n(top)}" width="${width}" height="${h}" rx="${r}" fill="${fill}"${stroke !== "none" ? ` stroke="${stroke}"${strokeOp != null ? ` stroke-opacity="${strokeOp}"` : ""}` : ""}${cls ? ` class="${cls}"` : ""}/>`;
  if (dot) {
    svg += `<circle cx="${n(x + padX + dotR)}" cy="${n(cy)}" r="${dotR}" fill="${dotFill || color}"/>`;
  }
  svg += T_({
    x: x + padX + dotW, y: cy + size * 0.35, s: label, f, w, size, fill: color,
    ls, op: textOp, cls: cls ? `${cls}t` : undefined,
  });
  return { svg, w: width };
}

/** Claude-style irregular spark. Returns markup with local centre at 0,0; caller wraps in transform. */
function sparkMarkup(R, color, { sw, op } = {}) {
  const outer = [0.96, 1.0, 0.86, 0.98, 0.9, 1.0, 0.88, 0.98, 0.92, 1.0, 0.86, 0.95];
  const inner = [0.3, 0.36, 0.26, 0.33, 0.28, 0.36, 0.26, 0.33, 0.3, 0.36, 0.26, 0.32];
  const base = -84;
  const lines = outer.map((fo, i) => {
    const a = ((base + i * 30) * Math.PI) / 180;
    const r1 = R * inner[i];
    const r2 = R * fo;
    return `<line x1="${n(Math.cos(a) * r1)}" y1="${n(Math.sin(a) * r1)}" x2="${n(Math.cos(a) * r2)}" y2="${n(Math.sin(a) * r2)}"/>`;
  });
  return `<g stroke="${color}" stroke-width="${n(sw ?? R * 0.16)}" stroke-linecap="round" fill="none"${op != null ? ` opacity="${op}"` : ""}>${lines.join("")}</g>`;
}

/** Orpheus orbital mark (two overlapping ellipses), drawn around (0,0), height ~ 2*ry. */
function orbitMark(ry, color, sw = 2.2) {
  const rx = ry * 0.61;
  return `<g fill="none" stroke="${color}" stroke-width="${n(sw)}" transform="rotate(37)"><ellipse cx="${n(-rx * 0.32)}" cy="0" rx="${n(rx)}" ry="${n(ry)}"/><ellipse cx="${n(rx * 0.32)}" cy="0" rx="${n(rx)}" ry="${n(ry)}"/></g>`;
}

/** Theme-aware paper grain: a filter (goes in <defs>) and its overlay rect. */
function grainFilter(id, t) {
  const [r, g, b] = t.grainRGB.split(" ").map((v) => (v / 255).toFixed(3));
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  0 0 0 0.9 0"/></filter>`;
}
function grainRect(id, t, w, h, rx) {
  return `<rect x="0" y="0" width="${w}" height="${h}" rx="${rx}" filter="url(#${id})" opacity="${t.grainOpacity}"/>`;
}

const REDUCED = "@media (prefers-reduced-motion: reduce){.a{animation:none!important}}";

/* ------------------------------------------------------------------ */
/*  HERO                                                               */
/* ------------------------------------------------------------------ */

function hero(themeKey) {
  const t = T[themeKey];
  const dark = themeKey === "dark";
  const W = 1200, H = 620;

  const css = `
.a{transform-box:fill-box;transform-origin:50% 50%}
.rise{animation:rise .85s cubic-bezier(.2,.75,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
.spinSlow{animation:spin 34s linear infinite}
.spinStamp{animation:spin 26s linear infinite}
.spinOrbit{animation:spin 28s linear infinite}
.spinOrbitRev{animation:spin 40s linear infinite}
.spinSlowRev{animation:spinRev 44s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes spinRev{to{transform:rotate(-360deg)}}
.breathe{animation:breathe 5.5s ease-in-out infinite alternate}
@keyframes breathe{from{transform:scale(.9) rotate(-6deg)}to{transform:scale(1.06) rotate(6deg)}}
.floatA{animation:float 6.4s ease-in-out infinite alternate}
.floatB{animation:float 7.4s ease-in-out infinite alternate;animation-delay:-2.6s}
@keyframes float{from{transform:translateY(7px)}to{transform:translateY(-7px)}}
.pulse{animation:pulse 2.6s ease-out infinite}
@keyframes pulse{0%{transform:scale(1);opacity:.55}70%,100%{transform:scale(3.1);opacity:0}}
.blink{animation:blink 1.1s steps(1,end) infinite}
@keyframes blink{0%,55%{opacity:1}56%,100%{opacity:0}}
.sweep{transform-origin:0% 50%;animation:sweep 6s cubic-bezier(.65,0,.2,1) infinite}
@keyframes sweep{0%{transform:scaleX(0)}18%,82%{transform:scaleX(1)}94%,100%{transform:scaleX(0)}}
.load{transform-origin:0% 50%;animation:load 4.6s cubic-bezier(.45,.05,.3,1) infinite}
@keyframes load{0%{transform:scaleX(.08)}55%,100%{transform:scaleX(1)}}
.travel{animation:travel 3.8s cubic-bezier(.5,0,.3,1) infinite}
@keyframes travel{0%,100%{transform:translate(0,0)}45%,55%{transform:translate(-26px,10px)}}
${REDUCED}`;

  /* --- right-hand illustration --- */
  const docX = 846, docY = 106, docW = 216, docH = 300;
  const docCx = docX + docW / 2, docCy = docY + docH / 2;

  const coverW = docW - 40; // 176
  const hlText = "collaboration";
  const hlW = tw(hlText, "serifBold", 23);
  const pdfLines = [
    [coverW, 1],
    [coverW * 0.84, 1],
    [coverW * 0.94, 1],
  ];

  const doc = `
  <g filter="url(#heroShadow)">
    <g transform="rotate(-5 ${docCx} ${docCy})">
      <g class="a floatA">
        <rect x="${docX}" y="${docY}" width="${docW}" height="${docH}" rx="20" fill="${B.ivoryLight}" stroke="${B.ivoryLight}" stroke-opacity="0"/>
        <rect x="${docX + 0.5}" y="${docY + 0.5}" width="${docW - 1}" height="${docH - 1}" rx="20" fill="none" stroke="#1F1E1D" stroke-opacity="0.08"/>
        <!-- file row -->
        <rect x="${docX + 18}" y="${docY + 18}" width="32" height="32" rx="9" fill="${B.terracotta}"/>
        ${T_({ x: docX + 34, y: docY + 40.5, s: "P", f: "serif", w: 700, size: 19, fill: B.ivoryLight, anchor: "middle" })}
        ${T_({ x: docX + 60, y: docY + 31, s: "Contrat.pdf", f: "sans", w: 700, size: 13.5, fill: B.ink })}
        ${T_({ x: docX + 60, y: docY + 46, s: "PDF · 3 pages · local", f: "mono", w: 400, size: 9.6, fill: "#7C766B", ls: 0.2 })}
        <circle cx="${docX + 186}" cy="${docY + 29}" r="1.8" fill="#1F1E1D" opacity=".35"/>
        <circle cx="${docX + 194}" cy="${docY + 29}" r="1.8" fill="#1F1E1D" opacity=".35"/>
        <circle cx="${docX + 202}" cy="${docY + 29}" r="1.8" fill="#1F1E1D" opacity=".35"/>
        <!-- cover block -->
        <rect x="${docX + 20}" y="${docY + 64}" width="${coverW}" height="118" rx="12" fill="${B.manilla}"/>
        <rect x="${docX + 36}" y="${docY + 112}" width="${n(hlW + 6)}" height="24" rx="4" fill="${B.terracotta}" class="a sweep" opacity=".95"/>
        ${T_({ x: docX + 36, y: docY + 100, s: "Contrat de", f: "serif", w: 700, size: 23, fill: B.ink })}
        ${T_({ x: docX + 36, y: docY + 129, s: hlText, f: "serif", w: 700, size: 23, fill: B.ink })}
        <rect x="${docX + 36}" y="${docY + 148}" width="118" height="5" rx="2.5" fill="${B.ink}" opacity=".38"/>
        <rect x="${docX + 36}" y="${docY + 160}" width="82" height="5" rx="2.5" fill="${B.ink}" opacity=".2"/>
        <!-- body lines -->
        ${pdfLines.map(([w, o], i) => `<rect x="${docX + 20}" y="${docY + 198 + i * 12}" width="${n(w)}" height="5" rx="2.5" fill="${B.ink}" opacity="${0.13 + i * 0.015}"/>`).join("")}
        <!-- actions -->
        <rect x="${docX + 20}" y="${docY + 236}" width="82" height="30" rx="15" fill="${B.ink}"/>
        ${T_({ x: docX + 61, y: docY + 255.5, s: "Exporter", f: "sans", w: 600, size: 11.5, fill: B.ivoryLight, anchor: "middle" })}
        <rect x="${docX + 112}" y="${docY + 236}" width="84" height="30" rx="15" fill="none" stroke="${B.ink}" stroke-opacity=".2"/>
        ${T_({ x: docX + 154, y: docY + 255.5, s: "Modifier", f: "sans", w: 600, size: 11.5, fill: B.ink, anchor: "middle" })}
        <!-- progress hairline at the bottom of the page -->
        <rect x="${docX + 20}" y="${docY + 281}" width="176" height="3" rx="1.5" fill="${B.ink}" opacity=".08"/>
      </g>
    </g>
  </g>`;

  // terminal card (front)
  const tmX = 752, tmY = 396, tmW = 250, tmH = 146;
  const tmCx = tmX + tmW / 2, tmCy = tmY + tmH / 2;
  const termBg = dark ? "#111110" : "#1F1E1D";
  const termStrokeOp = dark ? 0.14 : 1;
  const termStrokeColor = dark ? "#FAF9F5" : "#1F1E1D";

  const terminal = `
  <g filter="url(#heroShadowStrong)">
    <g transform="rotate(3 ${tmCx} ${tmCy})">
      <g class="a floatB">
        <rect x="${tmX}" y="${tmY}" width="${tmW}" height="${tmH}" rx="18" fill="${termBg}"/>
        <rect x="${tmX + 0.5}" y="${tmY + 0.5}" width="${tmW - 1}" height="${tmH - 1}" rx="18" fill="none" stroke="${termStrokeColor}" stroke-opacity="${termStrokeOp === 1 ? 0.08 : 0.14}"/>
        <circle cx="${tmX + 20}" cy="${tmY + 18}" r="3.4" fill="${B.terracotta}"/>
        <circle cx="${tmX + 33}" cy="${tmY + 18}" r="3.4" fill="${B.kraft}"/>
        <circle cx="${tmX + 46}" cy="${tmY + 18}" r="3.4" fill="#6A9BCC"/>
        ${T_({ x: tmX + tmW / 2 + 8, y: tmY + 22, s: "chronos — zsh", f: "mono", w: 400, size: 10.5, fill: "#9B958A", anchor: "middle" })}
        <line x1="${tmX + 14}" y1="${tmY + 34}" x2="${tmX + tmW - 14}" y2="${tmY + 34}" stroke="#FAF9F5" stroke-opacity=".08"/>
        ${T_({ x: tmX + 18, y: tmY + 58, s: `<tspan fill="${B.terracotta}">$</tspan> chronos <tspan fill="${B.kraft}">--lap</tspan>`, f: "mono", w: 400, size: 12.5, fill: "#EDE9DF", raw: true })}
        ${T_({ x: tmX + 18, y: tmY + 94, s: `00:07<span fill="${B.terracotta}">.15</span>`, f: "mono", w: 700, size: 31, fill: "#F5F2EA", raw: true })}
        <rect x="${tmX + 152}" y="${tmY + 71}" width="9" height="23" rx="2" fill="${B.terracotta}" class="a blink"/>
        ${T_({ x: tmX + tmW - 18, y: tmY + 91, s: "4 tours", f: "mono", w: 400, size: 9.8, fill: "#9B958A", anchor: "end" })}
        <rect x="${tmX + 18}" y="${tmY + 114}" width="${tmW - 36}" height="4" rx="2" fill="#FAF9F5" opacity=".12"/>
        <rect x="${tmX + 18}" y="${tmY + 114}" width="${tmW - 36}" height="4" rx="2" fill="${B.terracotta}" class="a load"/>
      </g>
    </g>
  </g>`;

  // rotating stamp
  const stCx = 1090, stCy = 474, stR = 55, stTextR = 41.5;
  const stampText = "LOCAL-FIRST · OPEN SOURCE · SANS COMPTE · ";
  const stampFont = 9.2;
  const stampAdv = tw(stampText, "monoBold", stampFont, 0);
  const stampLs = (2 * Math.PI * stTextR - stampAdv) / Math.max(1, stampText.length - 1);
  const stamp = `
  <g filter="url(#heroShadowSoft)">
    <circle cx="${stCx}" cy="${stCy}" r="${stR}" fill="${t.surface}" stroke="${t.line}"/>
    <g class="a spinStamp">
      <defs><path id="heroStampPath" d="M ${stCx - stTextR} ${stCy} a ${stTextR} ${stTextR} 0 1 1 ${stTextR * 2} 0 a ${stTextR} ${stTextR} 0 1 1 ${-stTextR * 2} 0"/></defs>
      ${T_({ x: 0, y: 0, s: `<textPath href="#heroStampPath" startOffset="0">${esc(stampText)}</textPath>`, f: "mono", w: 700, size: stampFont, fill: t.fg, ls: n(stampLs), op: 0.82, raw: true })}
    </g>
    <g transform="translate(${stCx} ${stCy})">${orbitMark(15, B.terracotta, 2.4)}</g>
  </g>`;

  // orbiting satellite dot on the dashed ring (ring centre 976,310 r 208)
  const ringCx = 972, ringCy = 312, ringR = 196;

  /* --- left-hand copy --- */
  const chips = [
    ["local-first", B.terracotta],
    ["open source", "#6A9BCC"],
    ["zéro cloud", B.kraft],
  ];
  let chipSvg = "";
  let cx = 72;
  const chipY = 460;
  for (const [label, dot] of chips) {
    const p = pill({
      x: cx, cy: chipY, label, h: 36, padX: 17, f: "mono", w: 700, size: 12, ls: 0.5,
      fill: t.surface, stroke: t.line, color: t.fgSoft, dot: true, dotFill: dot, dotR: 3.4,
    });
    chipSvg += p.svg;
    cx += p.w + 10;
  }

  const titleSize = 146;
  const titleX = 64;
  const titleY = 312;

  const eyebrow = "DÉVELOPPEUR WEB INDÉPENDANT";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Orpheus, développeur web indépendant — applications web et outils local-first pour le bureau et le terminal.">
<title>Orpheus — développeur web indépendant</title>
<defs>
  <radialGradient id="heroGlowA" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${B.terracotta}" stop-opacity="${t.glowA}"/><stop offset="1" stop-color="${B.terracotta}" stop-opacity="0"/></radialGradient>
  <radialGradient id="heroGlowB" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${B.kraft}" stop-opacity="${t.glowB}"/><stop offset="1" stop-color="${B.kraft}" stop-opacity="0"/></radialGradient>
  <filter id="heroShadow" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="22" stdDeviation="22" flood-color="${t.shadow}" flood-opacity="${t.shadowOpacity}"/></filter>
  <filter id="heroShadowStrong" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="26" stdDeviation="26" flood-color="${t.shadow}" flood-opacity="${dark ? 0.6 : 0.24}"/></filter>
  <filter id="heroShadowSoft" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="${t.shadow}" flood-opacity="${dark ? 0.45 : 0.14}"/></filter>
  ${grainFilter("heroGrain", t)}
</defs>
<style><![CDATA[${css}]]></style>

<!-- backdrop -->
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="30" fill="${t.paper}" stroke="${t.line}"/>
<circle cx="1020" cy="60" r="430" fill="url(#heroGlowA)"/>
<circle cx="130" cy="650" r="380" fill="url(#heroGlowB)"/>

<!-- orbit ring + satellite -->
<circle cx="${ringCx}" cy="${ringCy}" r="${ringR}" fill="none" stroke="${t.fg}" stroke-opacity=".13" stroke-dasharray="1.5 9" stroke-linecap="round"/>
<g transform="translate(${ringCx} ${ringCy})">
  <g class="a spinOrbit">
    <circle cx="${ringR}" cy="0" r="5" fill="${B.terracotta}"/>
    <circle cx="${ringR}" cy="0" r="11" fill="none" stroke="${B.terracotta}" stroke-opacity=".35"/>
  </g>
</g>

<!-- top bar -->
<g class="a rise" style="animation-delay:.05s">
  <g transform="translate(90 58)">${orbitMark(13, t.fg, 2.3)}</g>
  ${T_({ x: 114, y: 62.5, s: "ORPHEUS.WEB", f: "mono", w: 700, size: 12.5, fill: t.fg, ls: 2.3, op: 0.86 })}
  ${T_({ x: 262, y: 62.5, s: "/", f: "mono", w: 400, size: 12.5, fill: B.terracotta, ls: 1 })}
  ${T_({ x: 278, y: 62.5, s: "NATIONALSTAAT", f: "mono", w: 400, size: 12.5, fill: t.muted, ls: 2 })}
</g>
<g class="a rise" style="animation-delay:.15s">
  ${(() => {
    const label = "Disponible pour vos projets";
    const w = Math.ceil(tw(label, "sansSemi", 13.5) + 18 * 2 + 20);
    const x = W - 68 - w, cy = 57;
    return `<rect x="${x}" y="${cy - 20}" width="${w}" height="40" rx="20" fill="${t.surface}" stroke="${t.line}"/>
  <circle cx="${x + 22}" cy="${cy}" r="4.6" fill="none" stroke="${B.terracotta}" class="a pulse"/>
  <circle cx="${x + 22}" cy="${cy}" r="4.6" fill="${B.terracotta}"/>
  ${T_({ x: x + 38, y: cy + 4.9, s: label, f: "sans", w: 600, size: 13.5, fill: t.fgSoft })}`;
  })()}
</g>

<!-- eyebrow -->
<g class="a rise" style="animation-delay:.22s">
  <g transform="translate(81 162) scale(.5)">${sparkMarkup(15, B.terracotta, { sw: 5.2 })}</g>
  ${T_({ x: 102, y: 167, s: eyebrow, f: "mono", w: 700, size: 12.5, fill: t.terracottaInk, ls: 2.4 })}
</g>

<!-- display title -->
<g class="a rise" style="animation-delay:.3s">
  ${T_({ x: titleX, y: titleY, s: `Orpheus<tspan fill="${B.terracotta}">.</tspan>`, f: "serif", w: 700, size: titleSize, fill: t.fg, ls: -3.5, raw: true })}
</g>

<!-- pitch -->
<g class="a rise" style="animation-delay:.4s">
  ${T_({ x: 72, y: 374, s: "Je construis des applications web et des outils pour le bureau", f: "sans", w: 400, size: 21.5, fill: t.fgSoft })}
  ${T_({ x: 72, y: 405, s: `et le terminal — des logiciels qui gardent vos données <tspan font-family="${F.serif}" font-style="italic" font-size="22.5" fill="${t.fg}">chez vous</tspan>.`, f: "sans", w: 400, size: 21.5, fill: t.fgSoft, raw: true })}
</g>

<!-- chips -->
<g class="a rise" style="animation-delay:.5s">${chipSvg}</g>

<!-- footer caption -->
<g class="a rise" style="animation-delay:.62s">
  ${T_({ x: 74, y: 570, s: "PORTFOLIO 2026", f: "mono", w: 700, size: 11.5, fill: t.faint, ls: 2 })}
  <line x1="204" y1="566" x2="232" y2="566" stroke="${t.faint}" stroke-opacity=".5"/>
  ${T_({ x: 244, y: 570, s: "github.com/nationalstaat", f: "mono", w: 400, size: 11.5, fill: t.faint, ls: 1.2 })}
</g>

<!-- illustration: paper document -->
${doc}

<!-- illustration: terminal -->
${terminal}

<!-- illustration: rotating stamp -->
${stamp}

<!-- illustration: Claude-style spark -->
<g transform="translate(1100 128)">
  <g class="a breathe">
    <g class="a spinSlow">
      ${sparkMarkup(42, B.terracotta, { sw: 6.9 })}
    </g>
  </g>
</g>

<!-- tiny decorations -->
<g transform="translate(784 132) scale(.34)" opacity=".85"><g class="a spinSlowRev">${sparkMarkup(14, B.kraft, { sw: 4.8 })}</g></g>
<circle cx="1146" cy="322" r="7" fill="none" stroke="${B.terracotta}" stroke-opacity=".55" stroke-width="2"/>
<circle cx="752" cy="332" r="4" fill="${B.terracotta}" opacity=".75"/>

${grainRect("heroGrain", t, W, H, 30)}
</svg>`;

  return svg;
}

/* ------------------------------------------------------------------ */
/*  PROJECT CARDS                                                      */
/* ------------------------------------------------------------------ */

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}
function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

const CARD_CSS_BASE = `
.a{transform-box:fill-box;transform-origin:50% 50%}
.float{animation:float 6.2s ease-in-out infinite alternate}
@keyframes float{from{transform:translateY(5px)}to{transform:translateY(-5px)}}
.spin{animation:spin 2.9s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.pulse{animation:pulse 2.8s ease-out infinite}
@keyframes pulse{0%{transform:scale(1);opacity:.55}70%,100%{transform:scale(3.4);opacity:0}}
.blink{animation:blink 1.15s steps(1,end) infinite}
@keyframes blink{0%,55%{opacity:1}56%,100%{opacity:0}}
${REDUCED}`;

const PROJECTS = [
  {
    slug: "paperforge",
    index: "01",
    meta: "STUDIO PDF LOCAL-FIRST · OPEN SOURCE",
    title: "Paperforge",
    pitch: ["Créez, modifiez et exportez des PDF vectoriels", "dans le navigateur. Aucun fichier ne quitte l’appareil."],
    chips: ["REACT", "TYPESCRIPT", "VITE", "KONVA", "PDF.JS", "INDEXEDDB"],
    palette: {
      light: { bg: "#D97757", fg: "#1F1E1D", softOp: 0.88, metaOp: 0.74, btnBg: "#1F1E1D", btnFg: "#FAF4EC", borderOp: 0, grainRGB: "0 0 0", grainOp: 0.07, shadow: "31 30 29", shadowOp: 0.28 },
      dark: { bg: "#A44E30", fg: "#FAF3ED", softOp: 0.9, metaOp: 0.8, btnBg: "#FAF3ED", btnFg: "#1F1E1D", borderOp: 0, grainRGB: "255 255 255", grainOp: 0.05, shadow: "0 0 0", shadowOp: 0.5 },
    },
    alt: "Paperforge — créez, modifiez et exportez des PDF vectoriels dans le navigateur, sans qu’aucun fichier ne quitte l’appareil.",
  },
  {
    slug: "loopin",
    index: "02",
    meta: "ÉDITEUR GIF LOCAL · REACT + WASM",
    title: "Loopin",
    pitch: ["Découpez une vidéo, assemblez des photos et vérifiez", "le poids du GIF avant de l’exporter. Tout reste en local."],
    chips: ["REACT", "TYPESCRIPT", "C++", "WEBASSEMBLY", "WEBCODECS", "VITE"],
    palette: {
      light: { bg: "#F2C45A", fg: "#1F1E1D", softOp: 0.86, metaOp: 0.72, btnBg: "#1F1E1D", btnFg: "#F8F0E1", borderOp: 0, grainRGB: "0 0 0", grainOp: 0.07, shadow: "31 30 29", shadowOp: 0.26 },
      dark: { bg: "#EFBB42", fg: "#1F1E1D", softOp: 0.86, metaOp: 0.72, btnBg: "#1F1E1D", btnFg: "#F8F0E1", borderOp: 0, grainRGB: "0 0 0", grainOp: 0.07, shadow: "0 0 0", shadowOp: 0.4 },
    },
    alt: "Loopin — découpez une vidéo ou assemblez des photos, puis vérifiez le poids du GIF avant de l’exporter, en local.",
  },
  {
    slug: "fanctl",
    index: "03",
    meta: "CONTRÔLE MATÉRIEL · RUST + C++",
    title: "FanCtl",
    pitch: ["Pilotez les ventilateurs de votre PC sous Windows", "et Linux : mode auto, manuel ou courbes sur mesure."],
    chips: ["RUST", "EGUI", "C++", "SUPER I/O", "NVML", "HWMON"],
    palette: {
      light: { bg: "#232220", fg: "#F5F0E6", softOp: 0.82, metaOp: 0.62, btnBg: "#F5F0E6", btnFg: "#1F1E1D", borderOp: 0, grainRGB: "255 255 255", grainOp: 0.055, shadow: "0 0 0", shadowOp: 0.45 },
      dark: { bg: "#272624", fg: "#F5F0E6", softOp: 0.82, metaOp: 0.64, btnBg: "#F5F0E6", btnFg: "#1F1E1D", borderOp: 0.14, grainRGB: "255 255 255", grainOp: 0.05, shadow: "0 0 0", shadowOp: 0.55 },
    },
    alt: "FanCtl — pilotez les ventilateurs de votre PC sous Windows et Linux : mode auto, manuel ou courbes sur mesure.",
  },
  {
    slug: "chronos",
    index: "04",
    meta: "OUTIL TERMINAL · C11 SANS DÉPENDANCE",
    title: "Chronos",
    pitch: ["Chronomètre, minuteur et historique dans le terminal.", "Un seul binaire C11, zéro dépendance, moins de 100 Ko."],
    chips: ["C11", "TUI", "0 DÉPENDANCE", "WINDOWS", "LINUX", "MACOS"],
    palette: {
      light: { bg: "#A9CBEF", fg: "#12233B", softOp: 0.88, metaOp: 0.72, btnBg: "#14263F", btnFg: "#EAF1FB", borderOp: 0, grainRGB: "0 0 0", grainOp: 0.06, shadow: "20 35 60", shadowOp: 0.3 },
      dark: { bg: "#1D3D6E", fg: "#DCE9FB", softOp: 0.86, metaOp: 0.7, btnBg: "#DCE9FB", btnFg: "#12233B", borderOp: 0, grainRGB: "255 255 255", grainOp: 0.05, shadow: "0 0 0", shadowOp: 0.5 },
    },
    alt: "Chronos — chronomètre, minuteur et historique dans le terminal, un seul binaire C11 sans dépendance.",
  },
];

/* ---------- Art: Paperforge ---------- */

function artPaperforge(p) {
  const bg = p.bg;
  const css = `
.floatA{animation-delay:-1.2s}
.floatB{animation-delay:-3.4s}
.ants{animation:ants 1.3s linear infinite}
@keyframes ants{to{stroke-dashoffset:-14}}
.grow{transform-origin:50% 100%;animation:grow 4.2s ease-in-out infinite alternate}
@keyframes grow{from{transform:scaleY(.28)}to{transform:scaleY(1)}}
.toolSwipe{animation:toolSwipe 7s cubic-bezier(.6,0,.25,1) infinite}
@keyframes toolSwipe{0%,12%{transform:translateX(0)}22%,34%{transform:translateX(39px)}44%,56%{transform:translateX(78px)}66%,84%{transform:translateX(117px)}94%,100%{transform:translateX(0)}}
.nudgeSlow{animation:nudgeSlow 2.2s ease-in-out infinite alternate}
@keyframes nudgeSlow{from{transform:translate(0,0)}to{transform:translate(4px,-3px)}}`;

  const bars = [26, 42, 33, 56, 68];
  const barRects = bars
    .map((h, i) => `<rect x="${882 + i * 30}" y="${282 - h}" width="14" height="${h}" rx="4" fill="${i === bars.length - 1 ? "#1F1E1D" : "#D97757"}" class="a grow" style="animation-delay:-${(i * 0.55).toFixed(2)}s"/>`)
    .join("");

  const defs = `
  <filter id="pfShadow" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="${p.shadow}" flood-opacity="${p.shadowOp}"/></filter>
  <filter id="pfShadowSm" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="${p.shadow}" flood-opacity="${p.shadowOp * 0.8}"/></filter>`;

  const annuelW = tw("annuel", "serifBold", 25) + 8;

  const body = `
  <!-- back sheet -->
  <g transform="rotate(8 1014 226)">
    <rect x="930" y="86" width="186" height="262" rx="16" fill="#FAF9F5" opacity="${p.dark ? 0.2 : 0.36}"/>
  </g>

  <!-- front sheet -->
  <g filter="url(#pfShadow)">
    <g transform="rotate(-4 955 228)">
      <g class="a float floatA">
        <rect x="848" y="74" width="214" height="308" rx="16" fill="#FAF9F5"/>
        <!-- header -->
        <rect x="864" y="90" width="26" height="26" rx="7" fill="#D97757"/>
        ${T_({ x: 877, y: 108.5, s: "P", f: "serif", w: 700, size: 16, fill: "#FAF9F5", anchor: "middle" })}
        ${T_({ x: 898, y: 101, s: "Rapport annuel", f: "sans", w: 700, size: 12, fill: "#1F1E1D" })}
        ${T_({ x: 898, y: 114, s: "2026 · 12 pages", f: "mono", w: 400, size: 9, fill: "#8B8478" })}
        <!-- title with selection -->
        ${T_({ x: 864, y: 162, s: "Rapport", f: "serif", w: 700, size: 25, fill: "#1F1E1D" })}
        <rect x="${864 - 1}" y="${176}" width="${n(annuelW)}" height="24" rx="3" fill="#D97757" opacity=".9"/>
        ${T_({ x: 864, y: 193, s: "annuel", f: "serif", w: 700, size: 25, fill: "#1F1E1D" })}
        <rect x="857" y="139" width="116" height="62" fill="none" stroke="#B4553A" stroke-width="1.6" stroke-dasharray="4 3" class="a ants"/>
        ${[[855, 137], [969, 137], [855, 197], [969, 197]].map(([hx, hy]) => `<rect x="${hx}" y="${hy}" width="8" height="8" rx="1.6" fill="#FAF9F5" stroke="#B4553A" stroke-width="1.8"/>`).join("")}
        <!-- cursor -->
        <g class="a nudgeSlow">
          <path d="M 986 190 l 0 18 l 4.6 -4.4 l 3.2 7.2 l 3.2 -1.4 l -3.2 -7.2 l 6.2 -0.4 z" fill="#1F1E1D" stroke="#FAF9F5" stroke-width="1.4" stroke-linejoin="round"/>
        </g>
        <!-- chart card -->
        <rect x="864" y="212" width="182" height="86" rx="10" fill="#EBDBBC"/>
        <line x1="882" y1="282" x2="1030" y2="282" stroke="#1F1E1D" stroke-opacity=".16" stroke-width="1"/>
        ${barRects}
        <!-- footer -->
        <circle cx="871" cy="324" r="7" fill="#D97757"/>
        <path d="M 867.6 324.2 l 2.4 2.4 l 4.4 -5" fill="none" stroke="#FAF9F5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        ${T_({ x: 885, y: 327.6, s: "Export PDF · vectoriel", f: "mono", w: 400, size: 9.5, fill: "#5F5A50" })}
        <rect x="864" y="342" width="182" height="4" rx="2" fill="#1F1E1D" opacity=".08"/>
        <rect x="864" y="342" width="182" height="4" rx="2" fill="#D97757" class="a loadBar"/>
      </g>
    </g>
  </g>

  <!-- tool bar -->
  <g filter="url(#pfShadowSm)">
    <g transform="rotate(-2 888 400)">
      <g class="a float floatB">
        <rect x="800" y="378" width="176" height="44" rx="22" fill="#1F1E1D"/>
        <g class="a toolSwipe"><rect x="808" y="386" width="38" height="28" rx="14" fill="#D97757"/></g>
        ${T_({ x: 827, y: 406, s: "T", f: "serif", w: 700, size: 17, fill: "#FAF9F5", anchor: "middle" })}
        <rect x="856" y="393" width="13" height="13" rx="2.5" fill="none" stroke="#FAF9F5" stroke-width="1.8" opacity=".9"/>
        <circle cx="895" cy="399.5" r="6.5" fill="none" stroke="#FAF9F5" stroke-width="1.8" opacity=".9"/>
        <path d="M 933 394 v 12 m -4.5 -4.5 l 4.5 4.5 l 4.5 -4.5 M 928 408 h 10" fill="none" stroke="#FAF9F5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
      </g>
    </g>
  </g>

  <!-- badge -->
  <g filter="url(#pfShadowSm)">
    <g class="a float floatB">
      <rect x="736" y="48" width="142" height="34" rx="17" fill="#FAF9F5"/>
      <circle cx="755" cy="65" r="4" fill="#D97757"/>
      ${T_({ x: 766, y: 69.2, s: "PDF vectoriel", f: "sans", w: 600, size: 12.5, fill: "#1F1E1D" })}
    </g>
  </g>`;

  return { css, defs, body };
}

/* ---------- Art: Loopin ---------- */

function artLoopin(p) {
  const dark = p.dark;
  const css = `
.f0{animation:cyc 2.8s linear infinite;animation-delay:0s}
.f1{animation:cyc 2.8s linear infinite;animation-delay:-.7s}
.f2{animation:cyc 2.8s linear infinite;animation-delay:-1.4s}
.f3{animation:cyc 2.8s linear infinite;animation-delay:-2.1s}
@keyframes cyc{0%,24.9%{opacity:1}25%,100%{opacity:0}}
.playhead{animation:sweepX 2.8s linear infinite}
@keyframes sweepX{from{transform:translateX(0)}to{transform:translateX(252px)}}
.cloud{animation:cloud 6.4s ease-in-out infinite alternate}
@keyframes cloud{from{transform:translateX(-5px)}to{transform:translateX(9px)}}
.framePop{animation:grade 2.8s steps(1,end) infinite}
@keyframes grade{0%,24.9%{filter:none}25%,49.9%{filter:none}50%,100%{filter:none}}`;

  const simSun = [204, 182, 158, 134];
  const birdX = [882, 912, 944, 976];
  const frames = simSun
    .map(
      (cy, i) => `      <g class="f${i}" opacity="${i === 0 ? 1 : 0}">
        <circle cx="${1006 - i * 3}" cy="${cy}" r="${21 + i}" fill="#D97757"/>
        <circle cx="${1006 - i * 3}" cy="${cy}" r="${32 + i}" fill="#D97757" opacity=".22"/>
        <path d="M ${birdX[i]} ${128 + i * 3} q 6 -6 12 0 q 6 -6 12 0" fill="none" stroke="#1F1E1D" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>
      </g>`
    )
    .join("\n");

  const thumbs = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const active = i < 4;
      const x = 808 + i * 42;
      return `<rect x="${x}" y="332" width="36" height="26" rx="5" fill="${active ? "#3B3631" : "#2B2926"}" stroke="${active ? "#D97757" : "#FAF9F5"}" stroke-opacity="${active ? 0.9 : 0.08}" stroke-width="${active ? 1.4 : 1}"/>
      <circle cx="${x + 24 - i * 2}" cy="${348 - i * 3}" r="5" fill="#D97757" opacity="${active ? 0.95 : 0.25}"/>
      <path d="M ${x + 2} 356 C ${x + 10} 346, ${x + 22} 354, ${x + 34} 346 L ${x + 34} 356 Z" fill="#B4553A" opacity="${active ? 0.9 : 0.25}"/>`;
    })
    .join("\n      ");

  const defs = `
  <clipPath id="lpClip"><rect x="842" y="98" width="232" height="148" rx="12"/></clipPath>
  <clipPath id="lpStripClip"><rect x="806" y="330" width="256" height="30" rx="4"/></clipPath>
  <filter id="lpShadow" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="${p.shadow}" flood-opacity="${p.shadowOp}"/></filter>
  <filter id="lpShadowSm" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="${p.shadow}" flood-opacity="${p.shadowOp * 0.85}"/></filter>`;

  const body = `
  <!-- photo frame with looping mini landscape -->
  <g filter="url(#lpShadow)">
    <g transform="rotate(-3 958 196)">
      <g class="a float">
        <rect x="830" y="84" width="256" height="196" rx="20" fill="#FAF9F5"/>
        <g clip-path="url(#lpClip)">
          <rect x="842" y="98" width="232" height="148" fill="#F2E3CB"/>
          <!-- clouds -->
          <g class="a cloud">
            <rect x="864" y="118" width="44" height="10" rx="5" fill="#FAF9F5" opacity=".9"/>
            <rect x="880" y="110" width="26" height="10" rx="5" fill="#FAF9F5" opacity=".9"/>
          </g>
          ${frames}
          <!-- hills -->
          <path d="M 842 246 C 880 206, 930 224, 980 206 C 1020 192, 1050 214, 1074 204 L 1074 250 L 842 250 Z" fill="#D4A27F"/>
          <path d="M 842 250 C 880 226, 930 242, 978 226 C 1020 212, 1056 236, 1074 226 L 1074 250 Z" fill="#C2673F"/>
          <path d="M 842 250 C 900 236, 950 248, 1000 236 C 1040 228, 1060 240, 1074 236 L 1074 250 Z" fill="#9A4A2E"/>
        </g>
        <rect x="842" y="98" width="232" height="148" rx="12" fill="none" stroke="#1F1E1D" stroke-opacity=".1"/>
        <!-- caption strip -->
        ${T_({ x: 844, y: 268.5, s: "voyage.gif", f: "sans", w: 700, size: 12.5, fill: "#1F1E1D" })}
        ${T_({ x: 1072, y: 268, s: "4 images · 12 i/s", f: "mono", w: 400, size: 9.5, fill: "#8B8478", anchor: "end" })}
      </g>
    </g>
  </g>

  <!-- timeline -->
  <g filter="url(#lpShadow)">
    <g transform="rotate(-2 940 334)">
      <g class="a float" style="animation-delay:-2.8s">
        <rect x="786" y="286" width="308" height="98" rx="16" fill="#1F1E1D"/>
        ${T_({ x: 808, y: 310, s: "BOUCLE GIF", f: "mono", w: 700, size: 9.5, fill: "#9B958A", ls: 1.4 })}
        ${T_({ x: 1072, y: 310, s: "≈ 1,8 Mo", f: "mono", w: 700, size: 10, fill: "#E08A6C", anchor: "end" })}
        <g clip-path="url(#lpStripClip)">
          ${thumbs}
        </g>
        <g class="a playhead">
          <line x1="808" y1="325" x2="808" y2="366" stroke="#FAF9F5" stroke-width="2" stroke-linecap="round"/>
          <circle cx="808" cy="366" r="5" fill="#D97757"/>
        </g>
      </g>
    </g>
  </g>

  <!-- GIF badge -->
  <g filter="url(#lpShadowSm)">
    <g class="a float" style="animation-delay:-4.1s">
      <rect x="1034" y="58" width="58" height="32" rx="16" fill="#1F1E1D"/>
      ${T_({ x: 1063, y: 79.3, s: "GIF", f: "mono", w: 700, size: 13, fill: "#FAF9F5", anchor: "middle", ls: 1.2 })}
    </g>
  </g>`;

  return { css, defs, body };
}

/* ---------- Art: FanCtl ---------- */

function artFanCtl(p) {
  const css = `
.blades{animation:fan 3.4s linear infinite}
@keyframes fan{to{transform:rotate(360deg)}}
.gauge{animation:gauge 5.2s ease-in-out infinite alternate}
@keyframes gauge{from{stroke-dashoffset:290}to{stroke-dashoffset:110}}
.trace{stroke-dasharray:210;animation:trace 4.6s cubic-bezier(.5,0,.3,1) infinite}
@keyframes trace{0%{stroke-dashoffset:210}55%,100%{stroke-dashoffset:0}}
.curve{stroke-dasharray:150;animation:curveDraw 5.2s cubic-bezier(.5,0,.3,1) infinite}
@keyframes curveDraw{0%{stroke-dashoffset:150}45%,100%{stroke-dashoffset:0}}
`;

  // fan blade path pointing up from hub centre
  const bladeAngles = Array.from({ length: 7 }, (_, i) => n((i * 360) / 7));
  const blades = bladeAngles
    .map(
      (a) =>
        `<path d="M 0 -14 C 16 -20 36 -34 30 -58 C 24 -74 2 -62 -4 -38 C -8 -26 -8 -18 0 -14 Z" transform="rotate(${a})" fill="#EFEBE1" opacity="${a % 2 === 0 ? 0.96 : 0.88}"/>`
    )
    .join("");

  const ticks = Array.from({ length: 24 }, (_, i) => {
    const ang = ((i * 15 - 90) * Math.PI) / 180;
    const r1 = i % 2 === 0 ? 104 : 107;
    const r2 = 113;
    return `<line x1="${n(852 + Math.cos(ang) * r1)}" y1="${n(220 + Math.sin(ang) * r1)}" x2="${n(852 + Math.cos(ang) * r2)}" y2="${n(220 + Math.sin(ang) * r2)}" stroke="#FAF9F5" stroke-opacity="${i % 2 === 0 ? 0.3 : 0.16}" stroke-width="2" stroke-linecap="round"/>`;
  }).join("");

  const curveDots = [
    [998, 280], [1030, 272], [1062, 256], [1096, 236], [1128, 214],
  ];
  const curvePath = `M 996 282 C 1024 282, 1036 270, 1054 262 S 1084 248, 1098 234 S 1120 218, 1134 212`;

  const defs = `
  <filter id="fcShadow" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="${p.shadow}" flood-opacity="${p.shadowOp}"/></filter>
  <linearGradient id="fcArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D97757" stop-opacity=".34"/><stop offset="1" stop-color="#D97757" stop-opacity="0"/></linearGradient>`;

  const body = `
  <!-- dial -->
  <g filter="url(#fcShadow)">
    <g class="a float">
      <circle cx="852" cy="220" r="84" fill="#1B1A19"/>
      <circle cx="852" cy="220" r="84" fill="none" stroke="#FAF9F5" stroke-opacity=".07"/>
      <circle cx="852" cy="220" r="70" fill="none" stroke="#FAF9F5" stroke-opacity=".05"/>
      <g transform="rotate(-90 852 220)">
        <circle cx="852" cy="220" r="96" fill="none" stroke="#FAF9F5" stroke-opacity=".1" stroke-width="8"/>
        <circle cx="852" cy="220" r="96" fill="none" stroke="#D97757" stroke-width="8" stroke-linecap="round" stroke-dasharray="603" stroke-dashoffset="150" class="a gauge"/>
      </g>
      ${ticks}
      <g transform="translate(852 220)">
        <g class="a blades">
          ${blades}
        </g>
        <circle r="18" fill="#D97757"/>
        <circle r="18" fill="none" stroke="#1F1E1D" stroke-opacity=".25" stroke-width="1.5"/>
        <circle r="6" fill="#1F1E1D"/>
      </g>
    </g>
  </g>
  ${T_({ x: 852, y: 364, s: `1 240<tspan font-size="13" font-family="${F.mono}" font-weight="700" dx="6" fill="#E08A6C">tr/min</tspan>`, f: "mono", w: 700, size: 28, fill: "#F5F0E6", anchor: "middle", raw: true })}
  ${T_({ x: 852, y: 384, s: "VENTILATEUR 1 · COURBE", f: "mono", w: 700, size: 9, fill: "#9B958A", anchor: "middle", ls: 1.4 })}

  <!-- side panel -->
  <g filter="url(#fcShadow)">
    <g class="a float" style="animation-delay:-3s">
      <rect x="974" y="78" width="182" height="290" rx="20" fill="#2D2B28" stroke="#FAF9F5" stroke-opacity=".08"/>
      ${T_({ x: 994, y: 106, s: "TEMPÉRATURE", f: "mono", w: 700, size: 9.2, fill: "#9B958A", ls: 1.3 })}
      <circle cx="1134" cy="102.5" r="3.4" fill="none" stroke="#E08A6C" class="a pulse"/>
      <circle cx="1134" cy="102.5" r="3.4" fill="#E08A6C"/>
      ${T_({ x: 994, y: 144, s: `58<tspan font-size="22" dx="2">°C</tspan>`, f: "mono", w: 700, size: 32, fill: "#F5F0E6", raw: true })}
      ${T_({ x: 1138, y: 143, s: "+2°", f: "mono", w: 700, size: 11, fill: "#E08A6C", anchor: "end" })}
      <!-- sparkline -->
      <path d="M 994 186 C 1008 174, 1018 184, 1032 178 S 1052 164, 1068 172 S 1094 178, 1110 166 S 1128 158, 1138 162 L 1138 192 L 994 192 Z" fill="url(#fcArea)"/>
      <path d="M 994 186 C 1008 174, 1018 184, 1032 178 S 1052 164, 1068 172 S 1094 178, 1110 166 S 1128 158, 1138 162" fill="none" stroke="#D97757" stroke-width="2.6" stroke-linecap="round" pathLength="210" class="a trace"/>
      <line x1="994" y1="206" x2="1136" y2="206" stroke="#FAF9F5" stroke-opacity=".08"/>
      <!-- fan curve graph -->
      ${T_({ x: 994, y: 226, s: "COURBE 5 POINTS", f: "mono", w: 700, size: 9.2, fill: "#9B958A", ls: 1.3 })}
      <rect x="994" y="236" width="144" height="70" rx="9" fill="#232220"/>
      <line x1="1002" y1="258" x2="1130" y2="258" stroke="#FAF9F5" stroke-opacity=".06" stroke-dasharray="2 5"/>
      <line x1="1002" y1="280" x2="1130" y2="280" stroke="#FAF9F5" stroke-opacity=".06" stroke-dasharray="2 5"/>
      <path d="${curvePath}" fill="none" stroke="#E08A6C" stroke-width="2.6" stroke-linecap="round" pathLength="150" class="a curve"/>
      ${curveDots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 4 ? 4.2 : 3.2}" fill="#232220" stroke="${i === 4 ? "#E08A6C" : "#D4A27F"}" stroke-width="2"/>`).join("")}
      <!-- segmented control -->
      ${[[994, "Auto", false], [1042, "Manuel", false], [1090, "Courbe", true]]
        .map(([x, label, active]) =>
          `${active ? `<rect x="${x}" y="320" width="46" height="26" rx="13" fill="#D97757"/>` : `<rect x="${x}" y="320" width="46" height="26" rx="13" fill="none" stroke="#FAF9F5" stroke-opacity=".16"/>`}
      ${T_({ x: x + 23, y: 336.8, s: label, f: "sans", w: 600, size: 10.5, fill: active ? "#1F1E1D" : "#C9C3B6", anchor: "middle" })}`
        )
        .join("")}
    </g>
  </g>`;

  return { css, defs, body };
}

/* ---------- Art: Chronos ---------- */

function artChronos(p) {
  const dark = p.dark;
  const css = `
.roll{animation:roll 10s steps(10,end) infinite}
@keyframes roll{to{transform:translateY(-520px)}}
.loadBar{transform-origin:0% 50%;animation:loadBar 7s linear infinite}
@keyframes loadBar{from{transform:scaleX(.06)}to{transform:scaleX(1)}}
.ring{stroke-dasharray:36;animation:ring 7s linear infinite}
@keyframes ring{from{stroke-dashoffset:36}to{stroke-dashoffset:0}}`;

  const size = 46;
  const adv = 0.5498 * size; // Consolas advance
  const text = "00:00:07.15";
  const x0 = 966 - (text.length * adv) / 2;
  const cxOf = (i) => x0 + i * adv + adv / 2;

  const defs = `
  <clipPath id="chDigitClip"><rect x="${n(x0 + 7 * adv)}" y="150" width="${n(adv)}" height="54"/></clipPath>
  <filter id="chShadow" x="-30%" y="-25%" width="160%" height="160%"><feDropShadow dx="0" dy="22" stdDeviation="22" flood-color="${p.shadow}" flood-opacity="${p.shadowOp}"/></filter>
  <filter id="chShadowSm" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="${p.shadow}" flood-opacity="${p.shadowOp * 0.8}"/></filter>`;

  const rollDigits = Array.from({ length: 11 }, (_, k) => T_({ x: cxOf(7), y: 192 + k * 52, s: String(k % 10), f: "mono", w: 700, size, fill: "#F5F2EA", anchor: "middle" })).join("");

  const rows = [
    { n: "4", split: "00:00:01.434", total: "00:00:07.155", latest: true },
    { n: "3", split: "00:00:01.812", total: "00:00:05.721", latest: false },
    { n: "2", split: "00:00:02.030", total: "00:00:03.909", latest: false },
  ];
  const lapRows = rows
    .map((r, i) => {
      const y = 276 + i * 21;
      const fill = r.latest ? "#F5F2EA" : i === 1 ? "#BDB7AA" : "#938D82";
      return `${
        r.latest
          ? `<rect x="814" y="${y - 15}" width="292" height="22" rx="6" fill="#D97757" opacity=".2"/><rect x="814" y="${y - 15}" width="3" height="22" rx="1.5" fill="#D97757"/>`
          : ""
      }
      ${T_({ x: 822, y, s: r.n, f: "mono", w: 400, size: 12, fill })}
      ${T_({ x: 968, y, s: r.split, f: "mono", w: 400, size: 12, fill, anchor: "end" })}
      ${T_({ x: 1106, y, s: r.total, f: "mono", w: r.latest ? 700 : 400, size: 12, fill: r.latest ? "#E08A6C" : fill, anchor: "end" })}`;
    })
    .join("\n      ");

  const body = `
  <g filter="url(#chShadow)">
    <g class="a float" style="animation-delay:-1.6s">
      <rect x="800" y="70" width="330" height="300" rx="18" fill="#161514"/>
      <rect x="800.5" y="70.5" width="329" height="299" rx="17.5" fill="none" stroke="#FAF9F5" stroke-opacity=".11"/>
      <!-- title bar -->
      <circle cx="822" cy="90" r="3.6" fill="#D97757"/>
      <circle cx="836" cy="90" r="3.6" fill="#D4A27F"/>
      <circle cx="850" cy="90" r="3.6" fill="#9CC0EA"/>
      ${T_({ x: 965, y: 94, s: "chronos — terminal", f: "mono", w: 400, size: 10.5, fill: "#9B958A", anchor: "middle" })}
      <line x1="818" y1="106" x2="1112" y2="106" stroke="#FAF9F5" stroke-opacity=".08"/>
      <!-- header -->
      ${T_({ x: 822, y: 132, s: "CHRONOMÈTRE", f: "mono", w: 700, size: 10, fill: "#E08A6C", ls: 2.2 })}
      <circle cx="1038" cy="128.5" r="3.6" fill="none" stroke="#E08A6C" class="a pulse"/>
      <circle cx="1038" cy="128.5" r="3.6" fill="#E08A6C"/>
      ${T_({ x: 1108, y: 132, s: "EN COURS", f: "mono", w: 700, size: 10, fill: "#9CC0EA", anchor: "end", ls: 1.6 })}
      <!-- big time with rolling seconds digit -->
      ${T_({ x: x0, y: 192, s: "00:00:0", f: "mono", w: 700, size, fill: "#F5F2EA" })}
      <g clip-path="url(#chDigitClip)"><g class="a roll">${rollDigits}</g></g>
      ${T_({ x: x0 + 8 * adv, y: 192, s: ".15", f: "mono", w: 700, size, fill: "#E08A6C" })}
      <!-- progress -->
      <rect x="822" y="216" width="286" height="6" rx="3" fill="#FAF9F5" opacity=".1"/>
      <rect x="822" y="216" width="286" height="6" rx="3" fill="#D97757" class="a loadBar"/>
      <!-- laps -->
      ${T_({ x: 822, y: 252, s: "N°", f: "mono", w: 700, size: 9.2, fill: "#8A857B", ls: 1.2 })}
      ${T_({ x: 968, y: 252, s: "TEMPS", f: "mono", w: 700, size: 9.2, fill: "#8A857B", anchor: "end", ls: 1.2 })}
      ${T_({ x: 1106, y: 252, s: "TOTAL", f: "mono", w: 700, size: 9.2, fill: "#8A857B", anchor: "end", ls: 1.2 })}
      ${lapRows}
      <line x1="818" y1="336" x2="1112" y2="336" stroke="#FAF9F5" stroke-opacity=".08"/>
      ${T_({ x: 965, y: 354, s: "ESPACE  Pause     L  Tour     R  Réinitialiser", f: "mono", w: 400, size: 9.2, fill: "#8A857B", anchor: "middle", ls: 0.4 })}
    </g>
  </g>

  <!-- floating badge -->
  <g filter="url(#chShadowSm)">
    <g class="a float" style="animation-delay:-4.2s">
      <rect x="776" y="52" width="156" height="34" rx="17" fill="${dark ? "#DCE9FB" : "#14263F"}"/>
      <circle cx="795" cy="69" r="4" fill="${dark ? "#1D3D6E" : "#A9CBEF"}"/>
      ${T_({ x: 806, y: 73.3, s: "C11 · < 100 Ko", f: "mono", w: 700, size: 12, fill: dark ? "#14263F" : "#EAF1FB" })}
    </g>
  </g>`;

  return { css, defs, body };
}

const ART = { paperforge: artPaperforge, loopin: artLoopin, fanctl: artFanCtl, chronos: artChronos };

function projectCard(project, themeKey) {
  const W = 1200, H = 452;
  const pal = project.palette[themeKey];
  const p = { ...pal, dark: themeKey === "dark" };
  const { fg } = p;
  const art = ART[project.slug](p);

  // Grain tone follows the foreground: dark ink -> black noise, light ink -> white noise.
  const [fr, fgG, fb] = hexToRgb(fg);
  const grainTone = fr * 0.299 + fgG * 0.587 + fb * 0.114 > 140 ? "1" : "0";

  /* meta row */
  const metaY = 68;
  const idxW = tw(project.index, "monoBold", 12.5, 2);
  let meta = T_({ x: 64, y: metaY, s: project.index, f: "mono", w: 700, size: 12.5, fill: fg, ls: 2 });
  meta += T_({ x: 64 + idxW + 8, y: metaY, s: "/ 04", f: "mono", w: 400, size: 12.5, fill: fg, op: 0.5, ls: 1.6 });
  const sepX = 64 + idxW + 8 + tw("/ 04", "mono", 12.5, 1.6) + 18;
  meta += `<circle cx="${n(sepX)}" cy="${metaY - 4.5}" r="3" fill="${fg}" opacity=".45"/>`;
  meta += T_({ x: sepX + 14, y: metaY, s: project.meta, f: "mono", w: 700, size: 12.5, fill: fg, op: p.metaOp, ls: 1.9 });

  /* title */
  const title = T_({ x: 60, y: 201, s: project.title, f: "serif", w: 700, size: 94, fill: fg, ls: -1.8 });

  /* pitch */
  const pitch = project.pitch
    .map((line, i) => {
      const wLine = tw(line, "sans", 22);
      if (wLine > 690) console.warn(`  ! pitch too wide (${Math.round(wLine)}px): ${line}`);
      return T_({ x: 64, y: 259 + i * 32, s: line, f: "sans", w: 400, size: 22, fill: fg, op: p.softOp });
    })
    .join("\n  ");

  /* chips */
  let cx = 64;
  const chipY = 345;
  let chips = "";
  for (const label of project.chips) {
    const cp = pill({
      x: cx, cy: chipY, label, h: 34, padX: 15, f: "mono", w: 700, size: 11, ls: 1.1,
      fill: rgba(fg, 0.085), stroke: rgba(fg, 0.26), color: fg, textOp: 0.92,
    });
    chips += cp.svg;
    cx += cp.w + 8;
  }
  if (cx - 8 > 730) console.warn(`  ! chips overflow on ${project.slug}/${themeKey}: ends at ${cx - 8}`);

  /* button */
  const btnLabel = "VOIR LE DÉPÔT";
  const btnTextW = tw(btnLabel, "monoBold", 12, 1.3);
  const btnW = Math.ceil(22 + btnTextW + 12 + 14 + 22);
  const btnX = 64, btnCy = 402, btnH = 44;
  const arrowX = btnX + 22 + btnTextW + 12;
  const button = `
  <rect x="${btnX}" y="${btnCy - btnH / 2}" width="${btnW}" height="${btnH}" rx="${btnH / 2}" fill="${p.btnBg}"/>
  ${T_({ x: btnX + 22, y: btnCy + 4.3, s: btnLabel, f: "mono", w: 700, size: 12, fill: p.btnFg, ls: 1.3 })}
  <g transform="translate(${n(arrowX)} ${btnCy - 6.5})"><g class="a nudge"><path d="M 1 12 L 12.5 0.5 M 4 0.5 H 12.5 V 9" fill="none" stroke="${p.btnFg}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;

  // button arrow nudge is shared; project-specific motion comes from art.css
  const css = `${CARD_CSS_BASE}\n${art.css}\n.nudge{animation:nudge .95s ease-in-out infinite alternate}\n@keyframes nudge{from{transform:translate(0,0)}to{transform:translate(3px,-3px)}}`;

  const borderAttr = p.borderOp > 0 ? ` stroke="${rgba(fg, p.borderOp)}"` : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(project.alt)}">
<title>${esc(project.title)} — ${esc(project.meta)}</title>
<defs>
  ${art.defs}
  <filter id="cardGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 ${grainTone}  0 0 0 0 ${grainTone}  0 0 0 0 ${grainTone}  0 0 0 0.9 0"/></filter>
</defs>
<style><![CDATA[${css}]]></style>

<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="32" fill="${p.bg}"${borderAttr}/>
${T_({ x: 1168, y: 356, s: project.index, f: "serif", w: 700, size: 260, fill: fg, anchor: "end", op: 0.06 })}

${meta}
${title}
${pitch}
${chips}
${button}

${art.body}

<rect x="0" y="0" width="${W}" height="${H}" rx="32" filter="url(#cardGrain)" opacity="${p.grainOp}"/>
</svg>`;
}

/* ------------------------------------------------------------------ */
/*  CONTACT                                                            */
/* ------------------------------------------------------------------ */

function contact(themeKey) {
  const t = T[themeKey];
  const dark = themeKey === "dark";
  const W = 1200, H = 372;

  // Inverted block: ink in light mode, warm ivory paper in dark mode.
  const bg = dark ? "#F0EEE6" : "#1F1E1D";
  const fg = dark ? "#1F1E1D" : "#FAF9F5";
  const muted = dark ? "#5E594F" : "#B9B2A5";
  const accent = dark ? "#B4553A" : "#E08A6C";
  const terracotta = "#D97757";
  const pillFill = dark ? "rgba(31,30,29,0.055)" : "rgba(255,255,255,0.07)";
  const pillStroke = dark ? "rgba(31,30,29,0.22)" : "rgba(255,255,255,0.2)";
  const grainTone = dark ? "0" : "1";

  const css = `
.a{transform-box:fill-box;transform-origin:50% 50%}
.fadeUp{animation:fadeUp .85s cubic-bezier(.2,.75,.2,1) both}
@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
.spinStamp{animation:spin 28s linear infinite}
.spinOrbit{animation:spin 16s linear infinite}
.spinOrbitRev{animation:spinRev 24s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes spinRev{to{transform:rotate(-360deg)}}
.breathe{animation:breathe 5.5s ease-in-out infinite alternate}
@keyframes breathe{from{transform:scale(.92) rotate(-6deg)}to{transform:scale(1.05) rotate(6deg)}}
.pulse{animation:pulse 2.6s ease-out infinite}
@keyframes pulse{0%{transform:scale(1);opacity:.55}70%,100%{transform:scale(3.1);opacity:0}}
.nudge{animation:nudge .95s ease-in-out infinite alternate}
@keyframes nudge{from{transform:translate(0,0)}to{transform:translate(3px,-3px)}}
${REDUCED}`;

  const stCx = 1010, stCy = 186;
  const titleSize = 68;
  const titleY = 172;

  /* contact pills */
  const mail = "webdevorpheus@gmail.com";
  const mailPadX = 24, mailH = 54, mailY = 302;
  const mailTextW = tw(mail, "monoBold", 15.5, 0.3);
  const mailW = Math.ceil(mailPadX * 2 + 26 + mailTextW + 18 + 18 + 6);
  const mailArrowX = 64 + mailPadX + 26 + mailTextW + 18;

  const discordLabel = "Discord";
  const discordValue = "nationalstaat";
  const dcTextW = tw(discordLabel, "sansSemi", 15) + 10 + tw(discordValue, "monoBold", 15) + 26;
  const dcW = Math.ceil(20 + dcTextW + 24);
  const dcX = 64 + mailW + 12;

  const pills = `
  <rect x="64" y="${mailY - mailH / 2}" width="${mailW}" height="${mailH}" rx="${mailH / 2}" fill="${terracotta}"/>
  <circle cx="88" cy="${mailY}" r="4" fill="${dark ? "#1F1E1D" : "#FAF9F5"}"/>
  ${T_({ x: 104, y: mailY + 5.4, s: mail, f: "mono", w: 700, size: 15.5, fill: dark ? "#1F1E1D" : "#FAF9F5", ls: 0.3 })}
  <g transform="translate(${n(mailArrowX)} ${mailY - 8})"><g class="a nudge"><path d="M 1 14 L 14.5 0.5 M 4.5 0.5 H 14.5 V 10.5" fill="none" stroke="${dark ? "#1F1E1D" : "#FAF9F5"}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></g></g>
  <rect x="${dcX}" y="${mailY - mailH / 2}" width="${dcW}" height="${mailH}" rx="${mailH / 2}" fill="${pillFill}" stroke="${pillStroke}"/>
  <circle cx="${dcX + 24}" cy="${mailY}" r="4" fill="${accent}"/>
  ${T_({ x: dcX + 38, y: mailY + 5.3, s: `${esc(discordLabel)}  <tspan font-family="${F.mono}" font-weight="700" fill="${fg}">${esc(discordValue)}</tspan>`, f: "sans", w: 600, size: 15, fill: muted, raw: true })}`;

  /* rotating stamp */
  const textR = 93, font = 10.2;
  const stampText = "OUVERT AUX PROJETS · FREELANCE · OPEN SOURCE · ";
  const adv = tw(stampText, "monoBold", font, 0);
  const ls = (2 * Math.PI * textR - adv) / Math.max(1, stampText.length - 1);

  const rings = [138, 162].map((r, i) => `<circle cx="${stCx}" cy="${stCy}" r="${r}" fill="none" stroke="${fg}" stroke-opacity="${i === 0 ? 0.16 : 0.1}" stroke-width="1"${i === 1 ? ' stroke-dasharray="1.5 9" stroke-linecap="round"' : ""}/>`).join("");

  const stamp = `
  ${rings}
  <g transform="translate(${stCx} ${stCy})"><g class="a spinOrbit"><circle cx="162" cy="0" r="5.5" fill="${terracotta}"/><circle cx="162" cy="0" r="12" fill="none" stroke="${terracotta}" stroke-opacity=".4"/></g></g>
  <g transform="translate(${stCx} ${stCy})"><g class="a spinOrbitRev"><circle cx="138" cy="0" r="3.2" fill="${accent}"/></g></g>
  <g class="a spinStamp">
    <defs><path id="ctStampPath" d="M ${stCx - textR} ${stCy} a ${textR} ${textR} 0 1 1 ${textR * 2} 0 a ${textR} ${textR} 0 1 1 ${-textR * 2} 0"/></defs>
    ${T_({ x: 0, y: 0, s: `<textPath href="#ctStampPath" startOffset="0">${esc(stampText)}</textPath>`, f: "mono", w: 700, size: font, fill: accent, ls: n(ls), raw: true })}
  </g>
  <circle cx="${stCx}" cy="${stCy}" r="64" fill="${terracotta}"/>
  <g transform="translate(${stCx} ${stCy})">
    <g class="a breathe">${sparkMarkup(34, "#1F1E1D", { sw: 6.2 })}</g>
  </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Travaillons ensemble — écrivez-moi à webdevorpheus@gmail.com ou sur Discord : nationalstaat.">
<title>Travaillons ensemble — webdevorpheus@gmail.com · Discord nationalstaat</title>
<defs>
  <radialGradient id="ctGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#D97757" stop-opacity="${dark ? 0.16 : 0.24}"/><stop offset="1" stop-color="#D97757" stop-opacity="0"/></radialGradient>
  <filter id="ctGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 ${grainTone}  0 0 0 0 ${grainTone}  0 0 0 0 ${grainTone}  0 0 0 0.9 0"/></filter>
</defs>
<style><![CDATA[${css}]]></style>

<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="32" fill="${bg}"${dark ? ` stroke="${t.line}"` : ""}/>
<circle cx="1046" cy="186" r="290" fill="url(#ctGlow)"/>

<!-- copy -->
<g class="a fadeUp" style="animation-delay:.05s">
  <g transform="translate(73 82) scale(.5)">${sparkMarkup(15, accent, { sw: 5.2 })}</g>
  ${T_({ x: 94, y: 87, s: "TRAVAILLONS ENSEMBLE", f: "mono", w: 700, size: 12.5, fill: accent, ls: 2.4 })}
</g>
<g class="a fadeUp" style="animation-delay:.12s">
  ${T_({ x: 60, y: titleY, s: "Un projet en tête ?", f: "serif", w: 700, size: titleSize, fill: fg, ls: -1.6 })}
  ${T_({ x: 64, y: titleY + 46, s: `Écrivez-moi : je réponds vite, et on voit ensemble si je peux vous aider.`, f: "sans", w: 400, size: 20, fill: muted })}
</g>
<g class="a fadeUp" style="animation-delay:.2s">
  ${pills}
</g>

<!-- micro footer -->
<g class="a fadeUp" style="animation-delay:.28s">
  ${T_({ x: 66, y: 350, s: "ORPHEUS.WEB", f: "mono", w: 700, size: 10.5, fill: muted, ls: 2, op: 0.85 })}
  <line x1="184" y1="346.5" x2="206" y2="346.5" stroke="${muted}" stroke-opacity=".6"/>
  ${T_({ x: 216, y: 350, s: "web, bureau, terminal — local-first", f: "mono", w: 400, size: 10.5, fill: muted, ls: 1.2, op: 0.85 })}
</g>

<!-- stamp -->
${stamp}

<rect x="0" y="0" width="${W}" height="${H}" rx="32" filter="url(#ctGrain)" opacity="${dark ? 0.06 : 0.08}"/>
</svg>`;
}

/* ------------------------------------------------------------------ */
/*  Build                                                              */
/* ------------------------------------------------------------------ */

function writeAsset(rel, svg) {
  const full = join(ROOT, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, svg.endsWith("\n") ? svg : svg + "\n");
  console.log(`  ${rel.padEnd(40)} ${(Buffer.byteLength(svg) / 1024).toFixed(1).padStart(6)} Ko`);
}

function main() {
  console.log("Building profile assets…");
  for (const theme of ["light", "dark"]) {
    writeAsset(`assets/hero-${theme}.svg`, hero(theme));
    for (const project of PROJECTS) {
      writeAsset(`assets/projects/${project.slug}-${theme}.svg`, projectCard(project, theme));
    }
    writeAsset(`assets/contact-${theme}.svg`, contact(theme));
  }
}

main();
