/**
 * scripts/update-stats.mjs
 * ------------------------------------------------------------------
 * Hourly GitHub Action: regenerates every live card in the warm
 * editorial palette, for both light and dark themes:
 *   assets/stack-{light,dark}.svg          (boîte à outils + langages live)
 *   assets/cards/activity-{light,dark}.svg (calendrier de contributions)
 *   assets/cards/languages-{light,dark}.svg
 *
 * Run locally with a token that can read your contributions:
 *   $env:GITHUB_TOKEN = (gh auth token); node scripts/update-stats.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const METRICS = JSON.parse(readFileSync(fileURLToPath(new URL("./font-metrics.json", import.meta.url)), "utf8"));

const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
const USERNAME = process.env.PROFILE_USER || "nationalstaat";
const TZ = "Europe/Paris";

const SERIF = "Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif";
const SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
const MONO = "Consolas, 'SF Mono', ui-monospace, 'Cascadia Mono', Menlo, 'DejaVu Sans Mono', monospace";

const THEMES = {
  light: {
    panel: "#FAF9F5",
    border: "#D9D3C6",
    ink: "#1F1E1D",
    soft: "#403C36",
    muted: "#6B665D",
    faint: "#989286",
    accent: "#B4553A",
    bar: "#D97757",
    track: "#E9E4D8",
    cellLine: "#DDD7CA",
    levels: ["#ECE8DD", "#F5D3C4", "#EBAE95", "#DF8A6A", "#C15F3C"],
    glow: "#D97757",
    glowOp: 0.1,
  },
  dark: {
    panel: "#1F1E1D",
    border: "#35322D",
    ink: "#F0EDE4",
    soft: "#D2CCC0",
    muted: "#A39D90",
    faint: "#807A6F",
    accent: "#E08A6C",
    bar: "#E08A6C",
    track: "#2B2926",
    cellLine: "#302E2A",
    levels: ["#2A2926", "#4A2E24", "#6E3B2A", "#A0502F", "#D97757"],
    glow: "#D97757",
    glowOp: 0.14,
  },
};

const LANG_DOTS = ["#D97757", "#D4A27F", "#B4553A", "#7FA3C4", "#A39D90", "#C2673F"];

const GQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gql(query, variables, attempt = 1) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN}`,
      "User-Agent": "profile-stats-updater",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    if (attempt < 3) {
      await sleep(1500 * attempt);
      return gql(query, variables, attempt + 1);
    }
    throw new Error(`GitHub GraphQL ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function text({ x, y, s, fill, size = 14, f = "sans", w = 400, anchor = "start", ls = 0, raw = false }) {
  const fam = f === "serif" ? SERIF : f === "mono" ? MONO : SANS;
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="${fam}" font-size="${size}" font-weight="${w}"${anchor !== "start" ? ` text-anchor="${anchor}"` : ""}${ls ? ` letter-spacing="${ls}"` : ""}>${raw ? s : esc(s)}</text>`;
}

function formatDate(d, opts = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("fr-FR", { ...opts, timeZone: TZ }).format(d);
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} ko`;
  return `${bytes} o`;
}

/** Claude-style irregular spark used as an eyebrow mark. */
function spark(cx, cy, R, color, sw = 2) {
  const outer = [0.96, 1.0, 0.86, 0.98, 0.9, 1.0, 0.88, 0.98, 0.92, 1.0, 0.86, 0.95];
  const inner = [0.3, 0.36, 0.26, 0.33, 0.28, 0.36, 0.26, 0.33, 0.3, 0.36, 0.26, 0.32];
  const lines = outer.map((fo, i) => {
    const a = ((-84 + i * 30) * Math.PI) / 180;
    return `<line x1="${(cx + Math.cos(a) * R * inner[i]).toFixed(2)}" y1="${(cy + Math.sin(a) * R * inner[i]).toFixed(2)}" x2="${(cx + Math.cos(a) * R * fo).toFixed(2)}" y2="${(cy + Math.sin(a) * R * fo).toFixed(2)}"/>`;
  });
  return `<g stroke="${color}" stroke-width="${sw}" stroke-linecap="round" fill="none">${lines.join("")}</g>`;
}

function panelSvg(theme, width, height, label, body) {
  const C = theme;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">
  <defs>
    <radialGradient id="panelGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${C.glow}" stop-opacity="${C.glowOp}"/>
      <stop offset="1" stop-color="${C.glow}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="28" fill="${C.panel}" stroke="${C.border}"/>
  <circle cx="${width - 40}" cy="0" r="280" fill="url(#panelGlow)"/>
${body}
</svg>
`;
}

function header(C, width, title, subtitle, y = 62) {
  return `  ${spark(51, y - 8, 7.5, C.accent, 2.1)}
  ${text({ x: 70, y, s: title, fill: C.ink, size: 30, f: "serif", w: 700, ls: -0.4 })}
  ${text({ x: width - 40, y: y - 5, s: subtitle, fill: C.faint, size: 11, f: "mono", w: 700, anchor: "end", ls: 1.6 })}`;
}

function languagesCard(theme, languages, stats) {
  const C = THEMES[theme];
  const top = languages.slice(0, 6);
  const rowH = 38;
  const startY = 118;
  const width = 1200;
  const height = startY + top.length * rowH + 30;
  const trackX = 232;
  const trackW = 720;
  const all = languages.reduce((s, l) => s + l.size, 0) || 1;

  const rows = top.map((lang, i) => {
    const y = startY + i * rowH;
    const share = lang.size / all;
    const w = Math.max(6, Math.round(share * trackW));
    const dot = LANG_DOTS[i % LANG_DOTS.length];
    return `  <circle cx="48" cy="${y - 5}" r="5" fill="${dot}"/>
  ${text({ x: 64, y, s: lang.name, fill: C.soft, size: 15, f: "sans", w: 600 })}
  <rect x="${trackX}" y="${y - 11}" width="${trackW}" height="10" rx="5" fill="${C.track}"/>
  <rect x="${trackX}" y="${y - 11}" width="${w}" height="10" rx="5" fill="${C.bar}" opacity="${(0.95 - i * 0.08).toFixed(2)}"/>
  ${text({ x: trackX + trackW + 66, y, s: `${(share * 100).toFixed(1)}%`, fill: C.accent, size: 13, f: "mono", w: 700, anchor: "end" })}
  ${text({ x: width - 48, y, s: formatBytes(lang.size), fill: C.faint, size: 11, f: "mono", anchor: "end" })}`;
  });

  const footer = text({
    x: 48, y: height - 22, s: `POIDS DU CODE · ${stats.languageCount} LANGAGES DÉTECTÉS · ${stats.repos} DÉPÔTS PUBLICS`,
    fill: C.faint, size: 10, f: "mono", w: 700, ls: 1.5,
  });

  return panelSvg(
    C, width, height,
    `Langages : ${top.map((l) => l.name).join(", ")}`,
    [
      header(C, width, "Langages", `MIS À JOUR LE ${formatDate(stats.updatedAt).toUpperCase()}`),
      `  <line x1="48" y1="84" x2="${width - 48}" y2="84" stroke="${C.border}"/>`,
      footer,
      ...rows,
    ].join("\n")
  );
}

function activityCard(theme, stats) {
  const C = THEMES[theme];
  const weeks = stats.weeks;
  const cell = 13;
  const gap = 4;
  const gx = 96;
  const gy = 110;
  const width = 1200;
  const height = gy + 7 * (cell + gap) - gap + 40;
  const levels = C.levels;

  const levelFor = (n) => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);

  const cells = [];
  weeks.forEach((week, wi) => {
    week.contributionDays.forEach((day) => {
      const n = day.contributionCount;
      cells.push(
        `  <rect x="${gx + wi * (cell + gap)}" y="${gy + new Date(day.date).getUTCDay() * (cell + gap)}" width="${cell}" height="${cell}" rx="3.5" fill="${levels[levelFor(n)]}"${n ? "" : ` stroke="${C.cellLine}"`}><title>${esc(day.date)} · ${n}</title></rect>`
      );
    });
  });

  // Month markers: drop any label that would collide with the following one
  // (typically the trailing "déc" at the far left of the 12-month window).
  const monthCandidates = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const first = week.contributionDays[0];
    if (!first) return;
    const month = new Date(`${first.date}T00:00:00Z`).getUTCMonth();
    if (month !== lastMonth && wi < weeks.length - 3) {
      lastMonth = month;
      const label = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" })
        .format(new Date(`${first.date}T00:00:00Z`))
        .replace(".", "");
      monthCandidates.push({ x: gx + wi * (cell + gap), label });
    }
  });
  const monthLabels = monthCandidates
    .filter((m, i) => {
      const next = monthCandidates[i + 1];
      return !next || next.x - m.x >= 38;
    })
    .map((m) => text({ x: m.x, y: gy - 12, s: m.label, fill: C.faint, size: 10.5, f: "mono" }));

  const dayLabels = [
    [1, "lun"],
    [3, "mer"],
    [5, "ven"],
  ].map(([row, label]) =>
    text({ x: gx - 14, y: gy + row * (cell + gap) + cell - 3, s: label, fill: C.faint, size: 10.5, f: "mono", anchor: "end" })
  );

  const summaryX = 1044;
  const summary = [
    text({ x: summaryX, y: gy + 34, s: String(stats.contributions), fill: C.accent, size: 42, f: "serif", w: 700, ls: -1 }),
    text({ x: summaryX + 2, y: gy + 56, s: "CONTRIBUTIONS", fill: C.faint, size: 10, f: "mono", w: 700, ls: 1.5 }),
    `  <line x1="${summaryX}" y1="${gy + 74}" x2="${width - 44}" y2="${gy + 74}" stroke="${C.border}"/>`,
    text({ x: summaryX, y: gy + 100, s: `${stats.commits} commits`, fill: C.ink, size: 16, f: "sans", w: 600 }),
    text({ x: summaryX + 2, y: gy + 120, s: `${stats.prs} PR · ${stats.issues} issues`, fill: C.muted, size: 11.5, f: "mono" }),
  ];

  const legend = [];
  const ly = height - 26;
  legend.push(text({ x: gx, y: ly + 4, s: "MOINS", fill: C.faint, size: 9.5, f: "mono", w: 700, ls: 1.2 }));
  levels.forEach((lvl, i) => {
    legend.push(`<rect x="${gx + 58 + i * 19}" y="${ly - 9}" width="13" height="13" rx="3.5" fill="${lvl}"${i === 0 ? ` stroke="${C.cellLine}"` : ""}/>`);
  });
  legend.push(text({ x: gx + 58 + 5 * 19 + 4, y: ly + 4, s: "PLUS", fill: C.faint, size: 9.5, f: "mono", w: 700, ls: 1.2 }));

  return panelSvg(
    C, width, height,
    `Activité GitHub : ${stats.contributions} contributions sur les douze derniers mois`,
    [
      header(C, width, "Activité GitHub", `12 DERNIERS MOIS · ${formatDate(stats.updatedAt).toUpperCase()}`),
      `  <line x1="48" y1="84" x2="${width - 48}" y2="84" stroke="${C.border}"/>`,
      ...monthLabels,
      ...dayLabels,
      ...cells,
      ...summary,
      ...legend,
    ].join("\n")
  );
}

/* ------------------------------------------------------------------ */
/*  Stack card (live: curated tools + languages pulled from GitHub)    */
/* ------------------------------------------------------------------ */

const FONT_KEY = {
  "sans|400": "sans",
  "sans|600": "sansSemi",
  "sans|700": "sansBold",
  "mono|400": "mono",
  "mono|700": "monoBold",
};

/** Text width in px from scripts/font-metrics.json (same metrics as build-assets.mjs). */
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

// Every stack I work with, grouped. The "LANGAGES" row is prepended live from GitHub.
const STACK_ROWS = [
  {
    label: "INTERFACES",
    dot: "#D97757",
    items: ["TypeScript", "React", "Next.js", "Vite", "Tailwind CSS", "Konva", "Three.js", "GLSL"],
  },
  {
    label: "DONNÉES",
    dot: "#4F86C6",
    items: ["Node.js", "Express", "PostgreSQL", "SQLite", "IndexedDB", "Dexie", "Electron"],
  },
  {
    label: "SYSTÈME",
    dot: "fg",
    items: ["Rust", "C11", "C++", "WebAssembly", "Python", "PySide6", "Go"],
  },
  {
    label: "OUTILS",
    dot: "#C2673F",
    items: ["Git", "GitHub Actions", "Linux", "Windows", "Playwright"],
  },
];

function stackClock(d) {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(d);
}

function stackCard(theme, stats) {
  const dark = theme === "dark";
  const W = 1200;
  const bg = dark ? "#26231F" : "#EBDBBC";
  const fg = dark ? "#F3EBDD" : "#1F1E1D";
  const muted = dark ? "#B3AB9C" : "#5C5548";
  const faint = dark ? "#8F887B" : "#7A7264";
  const chipFill = dark ? "rgba(255,255,255,0.055)" : "#FAF9F5";
  const chipStroke = dark ? "rgba(255,255,255,0.14)" : "rgba(31,30,29,0.2)";
  const chipText = dark ? "#F3EBDD" : "#1F1E1D";
  const accent = dark ? "#E08A6C" : "#B4553A";
  const rule = dark ? "rgba(255,255,255,0.1)" : "rgba(31,30,29,0.14)";
  const grainTone = dark ? "1" : "0";

  const chipH = 40, padX = 16, dotGap = 17, gap = 9, lineGap = 12, chipR = 20;
  const labelX = 64, startX = 196, maxX = W - 64;
  const firstCy = 224;
  const chipTextY = 5.2;
  const lineStep = chipH + lineGap;

  /* Build chips: { w, draw(x, cy) } */
  const all = stats.languages.reduce((s, l) => s + l.size, 0) || 1;
  const liveRow = {
    label: "LANGAGES",
    chips: stats.languages.slice(0, 6).map((lang, i) => {
      const name = lang.name;
      const pct = `${((lang.size / all) * 100).toFixed(1).replace(".", ",")} %`;
      const nameW = tw(name, "sansSemi", 15);
      const pctW = tw(pct, "monoBold", 12);
      const w = Math.ceil(padX * 2 + dotGap + nameW + 8 + pctW);
      const dot = LANG_DOTS[i % LANG_DOTS.length];
      return {
        w,
        draw: (x, cy) => `<rect x="${x}" y="${cy - chipR}" width="${w}" height="${chipH}" rx="${chipR}" fill="${chipFill}" stroke="${chipStroke}"/><circle cx="${x + padX + 4}" cy="${cy}" r="4" fill="${dot}"/>${text({ x: x + padX + dotGap, y: cy + chipTextY, s: name, fill: chipText, size: 15, f: "sans", w: 600 })}${text({ x: x + padX + dotGap + nameW + 8, y: cy + 4.3, s: pct, fill: accent, size: 12, f: "mono", w: 700 })}`,
      };
    }),
  };

  const curatedRows = STACK_ROWS.map((row) => {
    const dot = row.dot === "fg" ? fg : row.dot;
    return {
      label: row.label,
      chips: row.items.map((label) => {
        const textW = tw(label, "sansSemi", 15);
        const w = Math.ceil(padX * 2 + dotGap + textW);
        return {
          w,
          draw: (x, cy) => `<rect x="${x}" y="${cy - chipR}" width="${w}" height="${chipH}" rx="${chipR}" fill="${chipFill}" stroke="${chipStroke}"/><circle cx="${x + padX + 4}" cy="${cy}" r="4" fill="${dot}"/>${text({ x: x + padX + dotGap, y: cy + chipTextY, s: label, fill: chipText, size: 15, f: "sans", w: 600 })}`,
        };
      }),
    };
  });

  /* Flow chips into lines, then let the height follow the content. */
  let lineCy = firstCy;
  let rowsSvg = "";
  for (const row of [liveRow, ...curatedRows]) {
    const firstLineCy = lineCy;
    let x = startX;
    let chipsSvg = "";
    for (const chip of row.chips) {
      if (x + chip.w > maxX && x > startX) {
        x = startX;
        lineCy += lineStep;
      }
      chipsSvg += chip.draw(x, lineCy);
      x += chip.w + gap;
    }
    rowsSvg += `\n  ${text({ x: labelX, y: firstLineCy + 4.3, s: row.label, fill: accent, size: 11.5, f: "mono", w: 700, ls: 2 })}${chipsSvg}`;
    lineCy += lineStep;
  }

  const lastBottom = lineCy - lineGap - chipH / 2;
  const dividerY = lastBottom + 24;
  const footerY = dividerY + 24;
  const H = footerY + 28;

  const stamp = `${formatDate(stats.updatedAt).toUpperCase()} À ${stackClock(stats.updatedAt)}`;

  const css = `
.a{transform-box:fill-box;transform-origin:50% 50%}
.spinSlow{animation:spin 38s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.breathe{animation:breathe 6s ease-in-out infinite alternate}
@keyframes breathe{from{transform:scale(.9) rotate(-8deg)}to{transform:scale(1.06) rotate(8deg)}}
.fadeUp{animation:fadeUp .8s cubic-bezier(.2,.75,.2,1) both}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@media (prefers-reduced-motion: reduce){.a{animation:none!important}}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Boîte à outils : ${esc([...stats.languages.slice(0, 6).map((l) => l.name), ...STACK_ROWS.flatMap((r) => r.items)].join(", "))}.">
<title>Boîte à outils — ${esc(STACK_ROWS.flatMap((r) => r.items).join(", "))}</title>
<defs>
  <radialGradient id="stGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#D97757" stop-opacity="${dark ? 0.16 : 0.18}"/><stop offset="1" stop-color="#D97757" stop-opacity="0"/></radialGradient>
  <filter id="stGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 ${grainTone}  0 0 0 0 ${grainTone}  0 0 0 0 ${grainTone}  0 0 0 0.9 0"/></filter>
</defs>
<style><![CDATA[${css}]]></style>

<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="32" fill="${bg}"${dark ? ` stroke="${THEMES.dark.border}"` : ""}/>
<circle cx="1130" cy="10" r="300" fill="url(#stGlow)"/>

<!-- header -->
<g class="a fadeUp" style="animation-delay:.05s">
  ${spark(73, 64, 7.5, accent, 2.6)}
  ${text({ x: 94, y: 69, s: "BOÎTE À OUTILS", fill: accent, size: 12.5, f: "mono", w: 700, ls: 2.4 })}
</g>
<g class="a fadeUp" style="animation-delay:.12s">
  ${text({ x: 60, y: 140, s: `Ce que j'utilise<tspan fill="${accent}">.</tspan>`, fill: fg, size: 66, f: "serif", w: 700, ls: -1.4, raw: true })}
</g>
<g class="a fadeUp" style="animation-delay:.2s">
  ${text({ x: W - 64, y: 118, s: "Du navigateur au terminal,", fill: muted, size: 18, anchor: "end" })}
  ${text({ x: W - 64, y: 143, s: `sans détour ni <tspan font-family="${SERIF}" font-style="italic" font-size="19.5" fill="${fg}">dépendance inutile</tspan>.`, fill: muted, size: 18, anchor: "end", raw: true })}
</g>

<!-- rotating spark, top right -->
<g transform="translate(1118 70)">
  <g class="a breathe"><g class="a spinSlow">${spark(0, 0, 21, accent, 4.4).replace("<g ", `<g opacity="0.9" `)}</g></g>
</g>

<line x1="64" y1="178" x2="${W - 64}" y2="178" stroke="${rule}"/>

<!-- rows -->
<g class="a fadeUp" style="animation-delay:.28s">${rowsSvg}
</g>

<line x1="64" y1="${dividerY}" x2="${W - 64}" y2="${dividerY}" stroke="${rule}"/>

<!-- live footer -->
${text({ x: 66, y: footerY, s: `MIS À JOUR LE ${stamp} · ACTUALISATION HORAIRE`, fill: accent, size: 10.5, f: "mono", w: 700, ls: 1.5 })}
${text({ x: W - 66, y: footerY, s: `${stats.repos} DÉPÔTS PUBLICS · ${stats.languageCount} LANGAGES`, fill: faint, size: 10.5, f: "mono", w: 700, anchor: "end", ls: 1.5 })}

<rect x="0" y="0" width="${W}" height="${H}" rx="32" filter="url(#stGrain)" opacity="${dark ? 0.05 : 0.07}"/>
</svg>`;
}

async function fetchStats() {
  const data = await gql(GQL_QUERY, { login: USERNAME });
  const user = data.user;
  const contrib = user.contributionsCollection;

  const repos = user.repositories.nodes;
  const langMap = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages.edges) {
      const cur = langMap.get(edge.node.name) || { name: edge.node.name, color: edge.node.color, size: 0 };
      cur.size += edge.size;
      langMap.set(edge.node.name, cur);
    }
  }
  const languages = [...langMap.values()].sort((a, b) => b.size - a.size);

  return {
    contributions: contrib.contributionCalendar.totalContributions,
    commits: contrib.totalCommitContributions,
    prs: contrib.totalPullRequestContributions,
    issues: contrib.totalIssueContributions,
    reviews: contrib.totalPullRequestReviewContributions,
    repos: user.repositories.totalCount,
    languages,
    topLanguage: languages[0]?.name ?? "—",
    languageCount: languages.length,
    weeks: contrib.contributionCalendar.weeks,
    updatedAt: new Date(),
  };
}

async function main() {
  const stats = await fetchStats();

  mkdirSync("assets/cards", { recursive: true });
  for (const theme of ["light", "dark"]) {
    writeFileSync(`assets/cards/languages-${theme}.svg`, languagesCard(theme, stats.languages, stats));
    writeFileSync(`assets/cards/activity-${theme}.svg`, activityCard(theme, stats));
    writeFileSync(`assets/stack-${theme}.svg`, stackCard(theme, stats));
  }
  console.log(`Stats updated: ${stats.contributions} contributions, ${stats.languageCount} languages, ${stats.repos} repos.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
