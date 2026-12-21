import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');
const README_LIGHT_PATH = path.join(ROOT, 'README.light.md');
const README_DARK_PATH = path.join(ROOT, 'README.dark.md');
const FONTS_DIR = path.join(__dirname, 'fonts');

const FONT_REG_BUF = await fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Regular.ttf'));
const FONT_BOLD_BUF = await fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Bold.ttf'));

// Custom minimal line-art icons for logos not in simple-icons
const CUSTOM_ICONS = {
  java: `
    <path d="M5.5 11.2h9.8v2.6a4.9 4.9 0 0 1-9.8 0v-2.6Z" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M15.3 12.1h1.7a2.1 2.1 0 0 1 0 4.2h-2.1" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M3.8 20.1h13.2" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M8.1 8.4c0-1.4 1.3-1.8 1.3-3.2 0-.9-.5-1.4-.9-1.9" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M12.2 8.4c0-1.4 1.3-1.8 1.3-3.2 0-.9-.5-1.4-.9-1.9" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round"/>
  `,
  sun: `
    <circle cx="12" cy="12" r="4" fill="none" stroke="CURRENT" stroke-width="2"/>
    <path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke="CURRENT" stroke-width="2" stroke-linecap="round"/>
  `,
  moon: `
    <path d="M19.2 14.5A7.6 7.6 0 0 1 9.5 4.8a7.7 7.7 0 1 0 9.7 9.7Z" fill="none" stroke="CURRENT" stroke-width="2" stroke-linejoin="round"/>
  `,
  autoTheme: `
    <circle cx="12" cy="12" r="7.5" fill="none" stroke="CURRENT" stroke-width="2"/>
    <path d="M12 4.5a7.5 7.5 0 0 1 0 15V4.5Z" fill="CURRENT"/>
  `,
};

// Crisp 5x7 pixel font for header name grid
const PIXEL_FONT = {
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  'D': ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

const MONTHS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shortHash(text) {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 7);
}

function fmtDatePt(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_PT[Number(m) - 1] || m} ${y}`;
}

function fmtShortDatePt(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y.slice(2)}`;
}

function fmtNumber(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function wrapText(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function uniqueChars(texts) {
  const set = new Set([' ']);
  for (const t of texts) {
    for (const ch of String(t)) set.add(ch);
  }
  return [...set].join('');
}

async function fontFaceCss({ regChars = '', boldChars = '' }) {
  const rules = [];
  if (regChars.trim().length > 0) {
    const buf = await subsetFont(FONT_REG_BUF, uniqueChars([regChars]), { targetFormat: 'woff2' });
    rules.push(
      `@font-face{font-family:'JBMono';font-weight:400;font-style:normal;src:url('data:font/woff2;base64,${Buffer.from(buf).toString('base64')}') format('woff2');}`
    );
  }
  if (boldChars.trim().length > 0) {
    const buf = await subsetFont(FONT_BOLD_BUF, uniqueChars([boldChars]), { targetFormat: 'woff2' });
    rules.push(
      `@font-face{font-family:'JBMono';font-weight:700;font-style:normal;src:url('data:font/woff2;base64,${Buffer.from(buf).toString('base64')}') format('woff2');}`
    );
  }
  return rules.join('\n');
}

function renderIcon(iconKey, color, size = 24) {
  if (CUSTOM_ICONS[iconKey]) {
    const inner = CUSTOM_ICONS[iconKey].replaceAll('CURRENT', color);
    return `<svg x="0" y="0" width="${size}" height="${size}" viewBox="0 0 24 24">${inner}</svg>`;
  }
  const si = simpleIcons[iconKey];
  if (si?.path) {
    return `<svg x="0" y="0" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${si.path}" fill="${color}"/></svg>`;
  }
  // Fallback minimal square glyph
  return `<svg x="0" y="0" width="${size}" height="${size}" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="${color}" stroke-width="2"/><rect x="9" y="9" width="6" height="6" rx="1" fill="${color}"/></svg>`;
}

function sampleData() {
  const rand = seededRand(20261220);
  const today = new Date('2026-12-20T00:00:00Z');
  // Build 53 weeks ending at today (Saturday/Sunday aligned)
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - (52 * 7 + start.getUTCDay()));

  const weeks = [];
  const allDays = [];
  let total = 0;

  for (let w = 0; w < 53; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const cur = new Date(start);
      cur.setUTCDate(start.getUTCDate() + w * 7 + d);
      if (cur > today) continue;
      const iso = cur.toISOString().slice(0, 10);

      // Deterministic realistic activity with one clear longest streak around weeks 26-29
      const inLongest = (w === 26 && d >= 1) || w === 27 || w === 28 || (w === 29 && d <= 2);
      const inCurrent = (w === 51 && d >= 3) || w === 52;
      let count = 0;
      if (inLongest || inCurrent) {
        count = 2 + Math.floor(rand() * 8);
      } else {
        const r = rand();
        if (r > 0.62) count = 1 + Math.floor(rand() * 3);
        if (r > 0.84) count = 4 + Math.floor(rand() * 6);
        if (r > 0.95) count = 10 + Math.floor(rand() * 5);
      }
      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
      const item = { date: iso, count, level };
      week.push(item);
      allDays.push(item);
      total += count;
    }
    weeks.push(week);
  }

  // Compute streaks honestly from the generated sample calendar
  let longest = { length: 0, start: null, end: null };
  let runLen = 0, runStart = null, runEnd = null;
  for (const day of allDays) {
    if (day.count > 0) {
      if (runLen === 0) runStart = day.date;
      runLen++;
      runEnd = day.date;
      if (runLen > longest.length) longest = { length: runLen, start: runStart, end: runEnd };
    } else {
      runLen = 0;
    }
  }
  let current = { length: 0, start: null, end: null };
  let idx = allDays.length - 1;
  if (idx >= 0 && allDays[idx].count > 0) {
    const end = allDays[idx].date;
    let startD = end;
    let len = 0;
    while (idx >= 0 && allDays[idx].count > 0) {
      startD = allDays[idx].date;
      len++;
      idx--;
    }
    current = { length: len, start: startD, end };
  }

  return {
    isSample: true,
    stats: {
      commits: 248,
      prs: 18,
      issues: 12,
      stars: 14,
      repos: 11,
      followers: 27,
    },
    calendar: {
      totalContributions: total,
      weeks,
      streaks: { current, longest },
      startDate: allDays[0]?.date ?? null,
      endDate: allDays[allDays.length - 1]?.date ?? null,
    },
    languages: [
      { name: 'Java', percent: 44 },
      { name: 'TypeScript', percent: 24 },
      { name: 'JavaScript', percent: 16 },
      { name: 'CSS', percent: 9 },
      { name: 'HTML', percent: 7 },
    ],
  };
}

async function loadData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return sampleData();
  }
}

/**
 * Convert avatar photo into a 40x40 grid of 0..6 accent tone indices.
 * 0 = empty background square.
 * 1..6 = light->dark (light mode) or dark->bright (dark mode) so it ALWAYS reads as a face!
 */
async function buildPortraitGrid(avatarCfg) {
  const N = 40;
  const imgPath = path.join(ROOT, avatarCfg.file || 'profile/avatar.jpg');
  let pipeline = sharp(imgPath);
  if (avatarCfg.rotate) {
    pipeline = pipeline.rotate(avatarCfg.rotate, { background: { r: 245, g: 245, b: 245 } });
  }
  if (avatarCfg.crop) {
    const meta = await pipeline.clone().metadata();
    pipeline = pipeline.extract({
      left: Math.round(meta.width * avatarCfg.crop.left),
      top: Math.round(meta.height * avatarCfg.crop.top),
      width: Math.round(meta.width * avatarCfg.crop.size),
      height: Math.round(meta.height * avatarCfg.crop.size),
    });
  }

  const { data } = await pipeline
    .resize(N, N, { fit: 'cover', position: 'center' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Compute luminance & saturation
  const lum = new Float32Array(N * N);
  const sat = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    sat[i] = max > 0 ? (max - min) / max : 0;
  }

  // Flood-fill neutral bright background from outer edges so white ceiling/walls become empty squares
  const isBg = new Uint8Array(N * N);
  const bgCut = avatarCfg.backgroundCutoff ?? 0.84;
  if (avatarCfg.portraitMask !== false) {
    const queue = [];
    const trySeed = (x, y) => {
      const idx = y * N + x;
      if (isBg[idx]) return;
      if (lum[idx] > bgCut - 0.14 && sat[idx] < 0.2) {
        isBg[idx] = 1;
        queue.push(idx);
      }
    };
    for (let x = 0; x < N; x++) {
      trySeed(x, 0);
      trySeed(x, N - 1);
    }
    for (let y = 0; y < N; y++) {
      trySeed(0, y);
      trySeed(N - 1, y);
    }
    while (queue.length > 0) {
      const cur = queue.pop();
      const cx = cur % N;
      const cy = Math.floor(cur / N);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= N || ny < 0 || ny >= N) continue;
        const ni = ny * N + nx;
        if (isBg[ni]) continue;
        // Flood into bright low-saturation background pixels (keep face skin tones which have higher saturation)
        if (lum[ni] > bgCut - 0.18 && sat[ni] < 0.16) {
          isBg[ni] = 1;
          queue.push(ni);
        }
      }
    }

    // Softly clean corner noise outside a generous head+shoulders silhouette (removes tiny background signs)
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        const nx = (x - (N - 1) * 0.48) / (N * 0.44);
        const ny = (y - (N - 1) * 0.45) / (N * 0.50);
        const inHead = nx * nx + ny * ny <= 1.05;
        const inShoulders = y >= 27 && Math.abs(x - (N - 1) * 0.44) <= N * 0.45;
        const inUpperBg = y < 28 && !inHead;
        if (inUpperBg && sat[idx] < 0.25) isBg[idx] = 1;
        if (y >= 26 && !inHead && !inShoulders) isBg[idx] = 1;
        // Remove isolated dark sign strip in far lower-right outside neck/shirt
        if (y >= 25 && x >= 25) {
          const distNeck = Math.hypot((x - 16) / 10, (y - 31) / 14);
          if (distNeck > 1.0 && (lum[idx] < 0.7 || sat[idx] < 0.28)) isBg[idx] = 1;
        }
      }
    }
    // Remove very bright shirt shoulders blending cleanly as faint tone (keep silhouette strong)
    for (let y = 31; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (!isBg[idx] && lum[idx] > 0.90 && sat[idx] < 0.08) {
          // Keep neck area intact, trim pure white corners
          if (x < 3 || x > 31) isBg[idx] = 1;
        }
      }
    }
  }

  // Remove isolated background speckles outside main face/shoulders cluster
  const cleanedBg = new Uint8Array(isBg);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (cleanedBg[idx]) continue;
        // Count foreground 8-neighbors
        let neighbors = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < N && ny >= 0 && ny < N && !cleanedBg[ny * N + nx]) {
              neighbors++;
            }
          }
        }
        // Trim isolated corner dots & thin sign wisps far from center
        const cornerNoise = (y >= 34 && x <= 8) || (y >= 24 && x >= 27);
        if (neighbors <= 2 || (cornerNoise && neighbors <= 4)) {
          cleanedBg[idx] = 1;
        }
      }
    }
  }
  isBg.set(cleanedBg);

  // Gather foreground luminance percentiles for crisp facial contrast
  const fgLums = [];
  for (let i = 0; i < N * N; i++) {
    if (!isBg[i]) fgLums.push(lum[i]);
  }
  fgLums.sort((a, b) => a - b);
  const pLow = fgLums[Math.floor(fgLums.length * 0.04)] ?? 0.08;
  const pHigh = fgLums[Math.floor(fgLums.length * 0.98)] ?? 0.95;
  const span = Math.max(0.18, pHigh - pLow);

  const grid = [];
  for (let y = 0; y < N; y++) {
    const row = [];
    for (let x = 0; x < N; x++) {
      const idx = y * N + x;
      if (isBg[idx]) {
        row.push(0); // empty background square
        continue;
      }
      // Normalized brightness: 0 = darkest (hair/eyes), 1 = brightest (skin highlight)
      const norm = Math.max(0, Math.min(1, (lum[idx] - pLow) / span));
      // Gentle S-curve / gamma so cheeks and forehead keep rich mid-tone shading
      const curved = Math.pow(norm, 1.18);
      // Map to tone 1..6 (1 = darkest pixel, 6 = brightest skin highlight)
      const brightBucket = 1 + Math.min(5, Math.floor(curved * 6));
      row.push(brightBucket);
    }
    grid.push(row);
  }
  return grid;
}

function buildNamePixelGrid(text) {
  const words = text.toUpperCase().trim().split(/\s+/);
  // Stack two words cleanly for bold chunky pixels; single line if short
  const lines = words.length >= 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [words[0]];

  const measure = (str) => {
    let w = 0;
    for (let i = 0; i < str.length; i++) {
      const g = PIXEL_FONT[str[i]] || PIXEL_FONT[' '];
      w += g[0].length + (i < str.length - 1 ? 1 : 0);
    }
    return w;
  };

  const maxLineW = Math.max(...lines.map(measure));
  const padX = 2;
  const padY = 1;
  const gapY = 2;
  const cols = maxLineW + padX * 2;
  const rows = lines.length * 7 + (lines.length - 1) * gapY + padY * 2;

  const active = Array.from({ length: rows }, () => Array(cols).fill(false));
  lines.forEach((line, li) => {
    const lw = measure(line);
    let cx = padX + Math.floor((maxLineW - lw) / 2);
    const cy = padY + li * (7 + gapY);
    for (const ch of line) {
      const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
      for (let gy = 0; gy < 7; gy++) {
        for (let gx = 0; gx < glyph[0].length; gx++) {
          if (glyph[gy][gx] === '1') {
            active[cy + gy][cx + gx] = true;
          }
        }
      }
      cx += glyph[0].length + 1;
    }
  });

  return { cols, rows, active };
}

function wrapSvg({ width, height, palette, style, body, ariaLabel }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(ariaLabel)}">
  <defs>
    <clipPath id="card-clip">
      <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="18"/>
    </clipPath>
  </defs>
  <style><![CDATA[
    * { box-sizing: border-box; }
    text { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    ${style}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  ]]></style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="18" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  <g clip-path="url(#card-clip)">
    ${body}
  </g>
</svg>
`;
}

function sampleBadgeSvg(x, y, palette, isDark) {
  const bg = isDark ? '#2A1214' : '#F4DFD8';
  const stroke = isDark ? '#5A1B20' : '#E5BDB4';
  const dot = palette.squares[3];
  return `
    <g transform="translate(${x}, ${y})">
      <rect width="104" height="22" rx="6" fill="${bg}" stroke="${stroke}" stroke-width="1"/>
      <rect x="8" y="8" width="6" height="6" rx="1.5" fill="${dot}"/>
      <text x="20" y="15" font-size="10.5" font-weight="700" fill="${palette.muted}">Sample data</text>
    </g>
  `;
}

function cardHeaderSvg(config, palette, mode, portraitGrid, fontsCss) {
  const W = 1280, H = 420;
  const isDark = mode === 'dark';
  const sq = palette.squares;
  const pTones = palette.portrait; // [0]=empty bg, [1..6]=light->dark in light mode, dark->bright in dark mode

  // Left: 40x40 portrait rounded squares
  const N = 40;
  const pCell = 7.4;
  const pGap = 1.3;
  const pTotal = N * pCell + (N - 1) * pGap;
  const px0 = 38;
  const py0 = Math.round((H - pTotal) / 2);

  // Portrait frame border glow/squares
  let portraitRects = '';
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const bucket = portraitGrid[y][x]; // 0 = empty, 1 = darkest photo pixel, 6 = brightest photo pixel
      let fill;
      if (bucket === 0) {
        fill = pTones[0];
      } else if (isDark) {
        // Dark mode: dark hair/eyes -> low dark tones (1..2), bright skin -> bright coral tones (5..6)
        fill = pTones[bucket];
      } else {
        // Light mode: dark hair/eyes -> deep dark red tones (6..5), bright skin -> soft blush tones (1..2)
        fill = pTones[7 - bucket];
      }
      const wave = Math.min(19, Math.floor(((x + y) / (2 * N - 2)) * 20));
      const rx = (px0 + x * (pCell + pGap)).toFixed(1);
      const ry = (py0 + y * (pCell + pGap)).toFixed(1);
      portraitRects += `<rect class="p p-${wave}" x="${rx}" y="${ry}" width="${pCell}" height="${pCell}" rx="1.6" fill="${fill}"/>`;
    }
  }

  // Right: 5x7 pixel font name on contribution grid
  const { cols, rows, active } = buildNamePixelGrid(config.headerName || config.name);
  const availW = 804;
  const availH = 264;
  const step = Math.floor(Math.min(availW / cols, availH / rows) * 10) / 10;
  const gGap = Math.max(2, +(step * 0.17).toFixed(1));
  const gCell = +(step - gGap).toFixed(1);
  const gridW = cols * step - gGap;
  const gridH = rows * step - gGap;
  const gx0 = Math.round(426 + (availW - gridW) / 2);
  const gy0 = 42 + Math.round((availH - gridH) / 2);

  const rand = seededRand(1337 + (isDark ? 99 : 0));
  const nameColor = isDark ? '#FF5A5E' : '#E1141A';
  const nameCore = isDark ? '#FFA39E' : '#9A0B10';
  const sheenColor = isDark ? '#FFE6E3' : '#FF8E85';

  let nameGridRects = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rx = (gx0 + c * step).toFixed(1);
      const ry = (gy0 + r * step).toFixed(1);
      const bgLvl = rand() < 0.62 ? 0 : rand() < 0.88 ? 1 : 2;
      const bgFill = sq[bgLvl];
      const colBand = Math.min(19, Math.floor((c / Math.max(1, cols - 1)) * 20));

      // Base contribution square (visible always, slightly richer during intro)
      nameGridRects += `<rect class="bg-c" x="${rx}" y="${ry}" width="${gCell}" height="${gCell}" rx="2.6" fill="${bgFill}"/>`;

      if (active[r][c]) {
        const isEdge = r === 0 || r === rows - 1 || !active[r - 1][c] || !active[r + 1][c];
        const fill = isEdge ? nameColor : nameCore;
        // Foreground pixel square lights up left-to-right on top of the contribution square
        nameGridRects += `<rect class="nm nm-${colBand}" x="${rx}" y="${ry}" width="${gCell}" height="${gCell}" rx="2.6" fill="${fill}"/>`;
        // Soft sweeping sheen layer
        nameGridRects += `<rect class="sh sh-${colBand}" x="${rx}" y="${ry}" width="${gCell}" height="${gCell}" rx="2.6" fill="${sheenColor}" opacity="0"/>`;
      }
    }
  }

  // Wave delay CSS for 20 bands (keeps CSS compact!)
  let waveCss = '';
  for (let i = 0; i < 20; i++) {
    const pDelay = (i * 0.055).toFixed(3);
    const nDelay = (i * 0.065).toFixed(3);
    const sDelay = (i * 0.06).toFixed(3);
    waveCss += `.p-${i}{animation-delay:${pDelay}s;}`;
    waveCss += `.nm-${i}{animation-delay:${nDelay}s;}`;
    waveCss += `.sh-${i}{animation-delay:${sDelay}s;}`;
  }

  // Vertical divider line made of small squares between portrait and name
  let divRects = '';
  for (let i = 0; i < 24; i++) {
    const dy = 40 + i * 14.5;
    const tone = i % 6 === 0 ? sq[3] : sq[1];
    divRects += `<rect x="405" y="${dy.toFixed(1)}" width="3" height="8" rx="1" fill="${tone}" opacity="0.7"/>`;
  }

  // Subtle decorative corner squares
  const metaY = 352;
  const infoText = `
    <g transform="translate(${gx0}, ${metaY})">
      <rect x="0" y="-15" width="12" height="12" rx="3" fill="${sq[3]}"/>
      <text x="22" y="-3" font-size="22" font-weight="700" fill="${palette.text}">${esc(config.role)}</text>
      <text x="22" y="24" font-size="15.5" font-weight="400" fill="${palette.muted}">${esc(config.location)}  ·  @${esc(config.username)}</text>
      <g transform="translate(${Math.round(gridW - 148)}, -12)">
        <text x="0" y="10" font-size="11.5" fill="${palette.muted}">less</text>
        ${sq.map((col, idx) => `<rect x="${36 + idx * 16}" y="0" width="12" height="12" rx="2.5" fill="${col}"/>`).join('')}
        <text x="120" y="10" font-size="11.5" fill="${palette.muted}">more</text>
      </g>
    </g>
  `;

  const style = `
    ${fontsCss}
    /* Resting frame at t=0 is the finished, readable card! */
    .p {
      transform-box: fill-box;
      transform-origin: center;
      animation: portraitWave 14s ease-in-out infinite;
    }
    @keyframes portraitWave {
      0%, 60% { opacity: 1; transform: scale(1); }
      67% { opacity: 0.14; transform: scale(0.72); }
      74% { opacity: 0.14; transform: scale(0.72); }
      82% { opacity: 1; transform: scale(1); }
      100% { opacity: 1; transform: scale(1); }
    }
    .nm {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameIgnite 14s ease-in-out infinite;
    }
    @keyframes nameIgnite {
      0%, 56% { opacity: 1; transform: scale(1); }
      63%, 70% { opacity: 0; transform: scale(0.6); }
      77% { opacity: 1; transform: scale(1.06); }
      81%, 100% { opacity: 1; transform: scale(1); }
    }
    .sh {
      animation: nameSheen 14s ease-in-out infinite;
    }
    @keyframes nameSheen {
      0%, 14% { opacity: 0; }
      19% { opacity: 0.72; }
      25%, 86% { opacity: 0; }
      90% { opacity: 0.65; }
      96%, 100% { opacity: 0; }
    }
    .meta-fade {
      animation: metaHold 14s ease-in-out infinite;
    }
    @keyframes metaHold {
      0%, 60% { opacity: 1; }
      66%, 73% { opacity: 0.25; }
      80%, 100% { opacity: 1; }
    }
    ${waveCss}
  `;

  const body = `
    <rect x="${px0 - 12}" y="${py0 - 12}" width="${(pTotal + 24).toFixed(1)}" height="${(pTotal + 24).toFixed(1)}" rx="12" fill="${isDark ? '#1B0D0E' : '#F6EAE3'}" stroke="${palette.border}" stroke-width="1"/>
    ${portraitRects}
    ${divRects}
    ${nameGridRects}
    <g class="meta-fade">${infoText}</g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `${config.name} — ${config.role}, ${config.location}`,
  });
}

function cardAboutSvg(config, palette, mode, fontsCss) {
  const W = 1280;
  const sq = palette.squares;
  const entries = config.about.map((item, i) => ({
    ...item,
    hash: shortHash(item.message),
    lines: wrapText(item.message, 102),
    isHead: i === 0,
  }));

  const rowHeights = entries.map((e) => 38 + e.lines.length * 25 + 22);
  const topPad = 76;
  const bottomPad = 28;
  const H = topPad + rowHeights.reduce((a, b) => a + b, 0) + bottomPad;
  const lineX = 56;

  // Calculate Y coordinate of each commit node
  const nodeYs = [];
  let cursorY = topPad + 14;
  for (let i = 0; i < entries.length; i++) {
    nodeYs.push(cursorY);
    cursorY += rowHeights[i];
  }
  const graphTop = nodeYs[0] ?? topPad;
  const graphBottom = nodeYs[nodeYs.length - 1] ?? topPad;
  const graphLen = Math.max(1, graphBottom - graphTop);

  let rowsSvg = '';
  entries.forEach((e, i) => {
    const ny = nodeYs[i];
    const delay = (i * 0.45).toFixed(2);
    const badge = e.isHead
      ? `<rect x="${lineX + 106}" y="${ny - 13}" width="126" height="22" rx="5" fill="${mode === 'dark' ? '#3B0F13' : '#F6DBD4'}" stroke="${sq[3]}" stroke-width="1"/>
         <text x="${lineX + 169}" y="${ny + 2}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${sq[4]}">(HEAD -&gt; main)</text>`
      : '';
    const dateText = e.date ? `<text x="${W - 44}" y="${ny + 3}" text-anchor="end" font-size="13" fill="${palette.muted}">${esc(e.date)}</text>` : '';
    const msgLines = e.lines
      .map(
        (ln, li) =>
          `<text x="${lineX + 34}" y="${ny + 30 + li * 25}" font-size="15.5" font-weight="400" fill="${palette.text}">${esc(ln)}</text>`
      )
      .join('');

    rowsSvg += `
      <g class="cmt" style="animation-delay:${delay}s">
        <rect x="${lineX - 7}" y="${ny - 7}" width="14" height="14" rx="3" fill="${e.isHead ? sq[3] : sq[2]}" stroke="${palette.card}" stroke-width="2"/>
        <text x="${lineX + 34}" y="${ny + 3}" font-size="14" font-weight="700" fill="${mode === 'dark' ? sq[4] : sq[4]}">${e.hash}</text>
        ${badge}
        ${dateText}
        ${msgLines}
      </g>
    `;
  });

  const style = `
    ${fontsCss}
    .branch {
      stroke-dasharray: ${graphLen};
      stroke-dashoffset: 0;
      animation: drawBranch 13s ease-in-out infinite;
    }
    @keyframes drawBranch {
      0%, 64% { stroke-dashoffset: 0; opacity: 1; }
      72% { stroke-dashoffset: ${graphLen}; opacity: 0.2; }
      84%, 100% { stroke-dashoffset: 0; opacity: 1; }
    }
    .cmt {
      animation: commitPop 13s ease-in-out infinite;
    }
    @keyframes commitPop {
      0%, 64% { opacity: 1; transform: translateX(0); }
      71% { opacity: 0; transform: translateX(-10px); }
      75% { opacity: 0; transform: translateX(-10px); }
      84%, 100% { opacity: 1; transform: translateX(0); }
    }
  `;

  const body = `
    <g transform="translate(36, 36)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${sq[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">$ git log --graph --oneline</text>
      <text x="${W - 76}" y="-1" text-anchor="end" font-size="13" fill="${palette.muted}">Sobre</text>
    </g>
    <line x1="36" y1="54" x2="${W - 36}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    <line class="branch" x1="${lineX}" y1="${graphTop}" x2="${lineX}" y2="${graphBottom}" stroke="${sq[3]}" stroke-width="3" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `Sobre ${config.name} — git log`,
  });
}

function cardStackSvg(config, palette, mode, fontsCss) {
  const W = 1280;
  const cols = 8;
  const items = config.stack;
  const rows = Math.ceil(items.length / cols);
  const tile = 126;
  const gap = 24;
  const rowW = Math.min(items.length, cols) * tile + (Math.min(items.length, cols) - 1) * gap;
  const fullGridW = cols * tile + (cols - 1) * gap;
  const gridX0 = Math.round((W - fullGridW) / 2);
  const centerOffset = items.length < cols ? Math.round((fullGridW - rowW) / 2) : 0;
  const topY = 78;
  const H = topY + rows * tile + (rows - 1) * gap + 36;
  const sq = palette.squares;
  const iconColor = mode === 'dark' ? '#FBF3EC' : '#1E0B0C';
  const tileBg = mode === 'dark' ? '#1C0E10' : '#F6EAE2';

  let tilesSvg = '';
  items.forEach((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const tx = gridX0 + centerOffset + c * (tile + gap);
    const ty = topY + r * (tile + gap);
    const delay = (idx * 0.14).toFixed(2);
    const iconSvg = renderIcon(item.icon, iconColor, 44);
    tilesSvg += `
      <g transform="translate(${tx}, ${ty})">
        <g class="tile" style="animation-delay:${delay}s">
          <rect width="${tile}" height="${tile}" rx="14" fill="${tileBg}" stroke="${palette.border}" stroke-width="1.25"/>
          <rect x="10" y="10" width="8" height="8" rx="2" fill="${sq[1 + (idx % 4)]}"/>
          <rect x="${tile - 18}" y="10" width="8" height="8" rx="2" fill="${sq[0]}"/>
          <g transform="translate(${(tile - 44) / 2}, 26)">${iconSvg}</g>
          <text x="${tile / 2}" y="${tile - 22}" text-anchor="middle" font-size="14" font-weight="700" fill="${palette.text}">${esc(item.name)}</text>
        </g>
      </g>
    `;
  });

  const style = `
    ${fontsCss}
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: flipTile 11s ease-in-out infinite;
    }
    @keyframes flipTile {
      0%, 62% { transform: scaleX(1); opacity: 1; }
      69% { transform: scaleX(0); opacity: 0.2; }
      76% { transform: scaleX(0); opacity: 0.2; }
      83% { transform: scaleX(1.03); opacity: 1; }
      87%, 100% { transform: scaleX(1); opacity: 1; }
    }
  `;

  const body = `
    <g transform="translate(36, 36)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${sq[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">Stack</text>
      <text x="${W - 76}" y="-1" text-anchor="end" font-size="13" fill="${palette.muted}">${items.length} tecnologias</text>
    </g>
    <line x1="36" y1="54" x2="${W - 36}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    ${tilesSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `Stack tecnológica de ${config.name}`,
  });
}

function cardStatsSvg(data, palette, mode, fontsCss) {
  const W = 630, H = 380;
  const sq = palette.squares;
  const isDark = mode === 'dark';

  const metrics = [
    { key: 'Commits', value: data.stats.commits },
    { key: 'PRs', value: data.stats.prs },
    { key: 'Issues', value: data.stats.issues },
    { key: 'Stars', value: data.stats.stars },
    { key: 'Repos', value: data.stats.repos },
  ];

  const maxBlocks = 12;
  const maxVal = Math.max(...metrics.map((m) => m.value), 1);
  const maxRef = Math.max(maxVal, 20);
  const colW = 104;
  const gapX = 12;
  const totalW = metrics.length * colW + (metrics.length - 1) * gapX;
  const x0 = Math.round((W - totalW) / 2);
  const baseBottomY = 308;
  const blkW = 54;
  const blkH = 13;
  const blkGap = 4;

  let towersSvg = '';
  metrics.forEach((m, mi) => {
    const cx = x0 + mi * (colW + gapX) + colW / 2;
    const bx = cx - blkW / 2;
    const logHeight =
      m.value <= 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / Math.log10(maxRef + 1)) * maxBlocks)));

    // Subtle base tray below each tower (keeps floating number crystal clear)
    for (let b = 0; b < maxBlocks; b++) {
      const by = baseBottomY - (b + 1) * blkH - b * blkGap;
      towersSvg += `<rect x="${bx}" y="${by}" width="${blkW}" height="${blkH}" rx="3.5" fill="${sq[0]}" opacity="0.22"/>`;
    }

    // Filled dropping blocks
    for (let b = 0; b < logHeight; b++) {
      const by = baseBottomY - (b + 1) * blkH - b * blkGap;
      const lvl = b >= logHeight - 2 ? 4 : b >= Math.floor(logHeight * 0.55) ? 3 : b >= 2 ? 2 : 1;
      const delay = (mi * 0.16 + b * 0.045).toFixed(3);
      towersSvg += `<rect class="blk" style="animation-delay:${delay}s" x="${bx}" y="${by}" width="${blkW}" height="${blkH}" rx="3.5" fill="${sq[lvl]}"/>`;
    }

    const numY = baseBottomY - logHeight * (blkH + blkGap) - 10;
    const numDelay = (mi * 0.16 + logHeight * 0.045).toFixed(3);
    const pillW = Math.max(38, String(fmtNumber(m.value)).length * 10 + 14);
    towersSvg += `
      <g class="val" style="animation-delay:${numDelay}s">
        <rect x="${cx - pillW / 2}" y="${numY - 15}" width="${pillW}" height="21" rx="5" fill="${palette.card}"/>
        <text x="${cx}" y="${numY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}">${fmtNumber(m.value)}</text>
      </g>
      <text x="${cx}" y="${baseBottomY + 26}" text-anchor="middle" font-size="13" font-weight="700" fill="${palette.muted}">${esc(m.key)}</text>
    `;
  });

  const style = `
    ${fontsCss}
    .blk {
      animation: dropBlock 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes dropBlock {
      0%, 60% { transform: translateY(0); opacity: 1; }
      68% { transform: translateY(-34px); opacity: 0; }
      72% { transform: translateY(-34px); opacity: 0; }
      80% { transform: translateY(0); opacity: 1; }
      100% { transform: translateY(0); opacity: 1; }
    }
    .val {
      animation: valPop 12s ease-in-out infinite;
    }
    @keyframes valPop {
      0%, 60% { opacity: 1; }
      68%, 75% { opacity: 0; }
      83%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <g transform="translate(30, 36)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${sq[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">Estatísticas</text>
      <text x="22" y="18" font-size="11.5" fill="${palette.muted}">escala logarítmica · ${fmtNumber(data.stats.followers)} seguidores</text>
    </g>
    ${data.isSample ? sampleBadgeSvg(W - 134, 22, palette, isDark) : ''}
    <line x1="30" y1="68" x2="${W - 30}" y2="68" stroke="${palette.border}" stroke-width="1"/>
    ${towersSvg}
    <text x="${W / 2}" y="${H - 18}" text-anchor="middle" font-size="11" fill="${palette.muted}">último ano de atividade pública</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `Estatísticas do GitHub — Commits, PRs, Issues, Stars e Repos`,
  });
}

function allocate100(languages) {
  const top = languages.slice(0, 6);
  const restPct = languages.slice(6).reduce((a, l) => a + l.percent, 0);
  const items = top.map((l) => ({ name: l.name, raw: l.percent }));
  if (restPct > 0.2) items.push({ name: 'Outras', raw: restPct });
  const sum = items.reduce((a, i) => a + i.raw, 0) || 1;
  const scaled = items.map((i) => {
    const exact = (i.raw / sum) * 100;
    return { name: i.name, exact, floor: Math.floor(exact), frac: exact - Math.floor(exact) };
  });
  let total = scaled.reduce((a, i) => a + i.floor, 0);
  const order = [...scaled].sort((a, b) => b.frac - a.frac);
  let idx = 0;
  while (total < 100 && order.length > 0) {
    order[idx % order.length].floor += 1;
    total += 1;
    idx += 1;
  }
  return scaled.filter((i) => i.floor > 0).map((i) => ({ name: i.name, pct: i.floor }));
}

function cardLanguagesSvg(data, palette, mode, fontsCss) {
  const W = 630, H = 380;
  const sq = palette.squares;
  const isDark = mode === 'dark';
  const langColors = palette.languages;
  const alloc = data.languages?.length ? allocate100(data.languages) : [];

  // Map 100 squares to language color indices
  const cells = [];
  alloc.forEach((item, li) => {
    for (let k = 0; k < item.pct; k++) {
      cells.push(langColors[li % langColors.length]);
    }
  });
  while (cells.length < 100) cells.push(sq[0]);

  const gCell = 22;
  const gGap = 4;
  const gx0 = 36;
  const gy0 = 92;

  let gridSvg = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx0 + c * (gCell + gGap);
    const y = gy0 + r * (gCell + gGap);
    const band = i % 20;
    const delay = (i * 0.018).toFixed(3);
    gridSvg += `<rect class="lc" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="4" fill="${cells[i]}"/>`;
  }

  let legendSvg = '';
  const lx = 330;
  const ly0 = 104;
  if (alloc.length === 0) {
    legendSvg = `<text x="${lx}" y="${ly0 + 40}" font-size="14" fill="${palette.muted}">Sem linguagens detectadas</text>`;
  } else {
    alloc.forEach((item, i) => {
      const ly = ly0 + i * 38;
      const color = langColors[i % langColors.length];
      const delay = (0.1 + i * 0.12).toFixed(2);
      legendSvg += `
        <g class="lg" style="animation-delay:${delay}s" transform="translate(${lx}, ${ly})">
          <rect x="0" y="-11" width="14" height="14" rx="3.5" fill="${color}"/>
          <text x="24" y="1" font-size="15" font-weight="700" fill="${palette.text}">${esc(item.name)}</text>
          <text x="264" y="1" text-anchor="end" font-size="15" font-weight="700" fill="${palette.muted}">${item.pct}%</text>
          <rect x="24" y="9" width="240" height="4" rx="2" fill="${sq[0]}"/>
          <rect x="24" y="9" width="${Math.max(4, Math.round(item.pct * 2.4))}" height="4" rx="2" fill="${color}"/>
        </g>
      `;
    });
  }

  const style = `
    ${fontsCss}
    .lc {
      transform-box: fill-box;
      transform-origin: center;
      animation: langCell 12s ease-in-out infinite;
    }
    @keyframes langCell {
      0%, 58% { opacity: 1; transform: scale(1); }
      66% { opacity: 0.12; transform: scale(0.55); }
      72% { opacity: 0.12; transform: scale(0.55); }
      81%, 100% { opacity: 1; transform: scale(1); }
    }
    .lg {
      animation: legendFade 12s ease-in-out infinite;
    }
    @keyframes legendFade {
      0%, 60% { opacity: 1; }
      68%, 74% { opacity: 0.2; }
      83%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <g transform="translate(30, 36)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${sq[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">Linguagens</text>
      <text x="22" y="18" font-size="11.5" fill="${palette.muted}">grade 10×10 · cada quadrado = 1%</text>
    </g>
    ${data.isSample ? sampleBadgeSvg(W - 134, 22, palette, isDark) : ''}
    <line x1="30" y1="68" x2="${W - 30}" y2="68" stroke="${palette.border}" stroke-width="1"/>
    ${gridSvg}
    ${legendSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `Distribuição de linguagens em grade 10x10`,
  });
}

function cardStreakSvg(data, palette, mode, fontsCss) {
  const W = 1280, H = 310;
  const sq = palette.squares;
  const isDark = mode === 'dark';
  const weeks = data.calendar.weeks || [];
  const streaks = data.calendar.streaks || { current: { length: 0 }, longest: { length: 0 } };
  const lStart = streaks.longest?.start;
  const lEnd = streaks.longest?.end;

  const cell = 12.6;
  const gap = 3.0;
  const step = cell + gap;
  const gx0 = 36;
  const gy0 = 104;

  // Month labels above contribution graph
  let lastMonth = '';
  let monthLabels = '';
  weeks.forEach((week, wi) => {
    const first = week[0];
    if (!first?.date) return;
    const m = first.date.slice(5, 7);
    if (m !== lastMonth) {
      lastMonth = m;
      const mx = gx0 + wi * step;
      if (wi === 0 || mx > gx0 + 26) {
        monthLabels += `<text x="${mx.toFixed(1)}" y="${gy0 - 10}" font-size="11" fill="${palette.muted}">${MONTHS_PT[Number(m) - 1] || m}</text>`;
      }
    }
  });

  // Collect streak day order for one-by-one highlight wave
  let streakIdx = 0;
  const streakHighlightColor = isDark ? '#FF9E99' : '#1E0B0C';
  let graphSvg = '';
  let streakCss = '';

  weeks.forEach((week, wi) => {
    week.forEach((day, di) => {
      const x = (gx0 + wi * step).toFixed(1);
      const y = (gy0 + di * step).toFixed(1);
      const colFill = sq[day.level ?? 0];
      const inLongest = lStart && lEnd && day.date >= lStart && day.date <= lEnd && (day.count ?? 0) > 0;
      const colDelay = (wi * 0.022).toFixed(3);

      graphSvg += `<rect class="yr" style="animation-delay:${colDelay}s" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${colFill}"/>`;
      if (inLongest) {
        const sDelay = (streakIdx * 0.09).toFixed(3);
        graphSvg += `<rect class="st-ring" style="animation-delay:${sDelay}s" x="${(Number(x) - 0.8).toFixed(1)}" y="${(Number(y) - 0.8).toFixed(1)}" width="${(cell + 1.6).toFixed(1)}" height="${(cell + 1.6).toFixed(1)}" rx="3.2" fill="none" stroke="${streakHighlightColor}" stroke-width="2"/>`;
        streakIdx += 1;
      }
    });
  });

  // Side stats panel
  const panelX = 890;
  const panelW = 354;
  const panelBg = isDark ? '#1B0D0E' : '#F6EAE2';
  const totalRange = `${fmtShortDatePt(data.calendar.startDate)} – ${fmtShortDatePt(data.calendar.endDate)}`;
  const curRange = streaks.current?.length > 0 ? `${fmtShortDatePt(streaks.current.start)} – ${fmtShortDatePt(streaks.current.end)}` : 'sem dias ativos';
  const longRange = streaks.longest?.length > 0 ? `${fmtShortDatePt(streaks.longest.start)} – ${fmtShortDatePt(streaks.longest.end)}` : 'sem dias ativos';

  const sideSvg = `
    <g transform="translate(${panelX}, 78)">
      <rect width="${panelW}" height="196" rx="14" fill="${panelBg}" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(22, 34)">
        <text x="0" y="0" font-size="11.5" fill="${palette.muted}">Total de contribuições</text>
        <text x="0" y="29" font-size="27" font-weight="700" fill="${palette.text}">${fmtNumber(data.calendar.totalContributions)}</text>
        <text x="310" y="26" text-anchor="end" font-size="11" fill="${palette.muted}">${totalRange}</text>
      </g>
      <line x1="22" y1="80" x2="${panelW - 22}" y2="80" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(22, 108)">
        <text x="0" y="0" font-size="11.5" fill="${palette.muted}">Sequência atual</text>
        <text x="0" y="27" font-size="24" font-weight="700" fill="${sq[3]}">${streaks.current?.length ?? 0} ${(streaks.current?.length ?? 0) === 1 ? 'dia' : 'dias'}</text>
        <text x="310" y="24" text-anchor="end" font-size="11" fill="${palette.muted}">${curRange}</text>
      </g>
      <line x1="22" y1="149" x2="${panelW - 22}" y2="149" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(22, 171)">
        <text x="0" y="-2" font-size="11.5" fill="${palette.muted}">Maior sequência</text>
        <text x="310" y="-2" text-anchor="end" font-size="11" fill="${palette.muted}">${longRange}</text>
        <text x="0" y="15" font-size="15" font-weight="700" fill="${palette.text}">${streaks.longest?.length ?? 0} ${(streaks.longest?.length ?? 0) === 1 ? 'dia consecutivo' : 'dias consecutivos'}</text>
      </g>
    </g>
  `;

  // Compact bottom legend under the graph
  const legendBottom = `
    <g transform="translate(${gx0}, 244)">
      <rect x="0" y="0" width="12" height="12" rx="2.5" fill="none" stroke="${streakHighlightColor}" stroke-width="1.8"/>
      <text x="20" y="10" font-size="11.5" fill="${palette.muted}">Maior sequência (${streaks.longest?.length ?? 0} dias)</text>
      <g transform="translate(684, 0)">
        <text x="0" y="10" font-size="11" fill="${palette.muted}">Menos</text>
        ${sq.map((col, idx) => `<rect x="${42 + idx * 16}" y="0" width="12" height="12" rx="2.5" fill="${col}"/>`).join('')}
        <text x="128" y="10" font-size="11" fill="${palette.muted}">Mais</text>
      </g>
    </g>
  `;

  const style = `
    ${fontsCss}
    .yr {
      animation: yearBuild 14s ease-in-out infinite;
    }
    @keyframes yearBuild {
      0%, 58% { opacity: 1; }
      65%, 71% { opacity: 0.14; }
      81%, 100% { opacity: 1; }
    }
    .st-ring {
      animation: streakLight 14s ease-in-out infinite;
    }
    @keyframes streakLight {
      0%, 55% { opacity: 0.92; stroke-width: 1.9; }
      64%, 74% { opacity: 0; }
      80% { opacity: 1; stroke-width: 2.6; }
      86%, 100% { opacity: 0.92; stroke-width: 1.9; }
    }
    ${streakCss}
  `;

  const body = `
    <g transform="translate(36, 36)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${sq[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">Sequência e Contribuições</text>
    </g>
    ${data.isSample ? sampleBadgeSvg(W - 140, 22, palette, isDark) : ''}
    <line x1="36" y1="54" x2="${W - 36}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    ${monthLabels}
    ${graphSvg}
    ${legendBottom}
    ${sideSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `Gráfico anual de contribuições e maior sequência`,
  });
}

function cardProjectsTitleSvg(config, palette, fontsCss) {
  const W = 1280, H = 74;
  const sq = palette.squares;
  let pips = '';
  for (let i = 0; i < 6; i++) {
    const delay = (i * 0.18).toFixed(2);
    pips += `<rect class="pip" style="animation-delay:${delay}s" x="${W - 134 + i * 16}" y="31" width="11" height="11" rx="2.5" fill="${sq[Math.min(4, 1 + (i % 4))]}"/>`;
  }

  const style = `
    ${fontsCss}
    .pip { animation: pipWave 11s ease-in-out infinite; }
    @keyframes pipWave {
      0%, 60% { opacity: 1; }
      72% { opacity: 0.22; }
      84%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <g transform="translate(36, 43)">
      <rect x="0" y="-13" width="14" height="14" rx="3.5" fill="${sq[3]}"/>
      <text x="26" y="0" font-size="18" font-weight="700" fill="${palette.text}">Projetos</text>
      <text x="132" y="-1" font-size="13" fill="${palette.muted}">· ${config.projects.length} ${config.projects.length === 1 ? 'repositório em destaque' : 'repositórios em destaque'}</text>
    </g>
    ${pips}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: 'Projetos em destaque',
  });
}

function cardProjectSvg(project, palette, mode, fontsCss) {
  const W = 630, H = 224;
  const sq = palette.squares;
  const isDark = mode === 'dark';
  const descLines = wrapText(project.description || '', 50).slice(0, 2);

  // Tags layout
  let tx = 30;
  let ty = 152;
  const tagBg = isDark ? '#2A1214' : '#F4DFD8';
  const tagStroke = isDark ? '#4F1B20' : '#E5C3B9';
  let tagsSvg = '';
  for (const tag of project.tags || []) {
    const tw = Math.max(54, tag.length * 7.8 + 18);
    if (tx + tw > W - 30) {
      tx = 30;
      ty += 28;
    }
    tagsSvg += `
      <rect x="${tx}" y="${ty - 14}" width="${tw.toFixed(0)}" height="23" rx="6" fill="${tagBg}" stroke="${tagStroke}" stroke-width="1"/>
      <text x="${(tx + tw / 2).toFixed(0)}" y="${ty + 1}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.muted}">${esc(tag)}</text>
    `;
    tx += tw + 8;
  }

  let barSvg = '';
  for (let i = 0; i < 32; i++) {
    const delay = (i * 0.04).toFixed(2);
    const fill = i < 18 ? sq[3] : i < 25 ? sq[2] : sq[1];
    barSvg += `<rect class="pb" style="animation-delay:${delay}s" x="${30 + i * 17.9}" y="${H - 20}" width="13" height="6" rx="1.8" fill="${fill}"/>`;
  }

  const style = `
    ${fontsCss}
    .pb { animation: projBar 11s ease-in-out infinite; }
    @keyframes projBar {
      0%, 62% { opacity: 1; }
      72% { opacity: 0.16; }
      84%, 100% { opacity: 1; }
    }
    .arrow-sq { animation: arrowPulse 11s ease-in-out infinite; }
    @keyframes arrowPulse {
      0%, 62% { opacity: 1; }
      72% { opacity: 0.35; }
      84%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <g transform="translate(30, 44)">
      <rect x="0" y="-15" width="14" height="14" rx="3.5" fill="${sq[3]}"/>
      <text x="24" y="-1" font-size="20" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
      <g class="arrow-sq" transform="translate(${W - 92}, -18)">
        <rect width="32" height="32" rx="8" fill="${tagBg}" stroke="${tagStroke}" stroke-width="1"/>
        <path d="M11 21L21 11M13 11h8v8" fill="none" stroke="${sq[isDark ? 4 : 3]}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>
    ${descLines.map((ln, i) => `<text x="30" y="${80 + i * 24}" font-size="14.5" fill="${palette.muted}">${esc(ln)}</text>`).join('')}
    <g transform="translate(30, 120)">
      <rect x="0" y="-10" width="11" height="11" rx="3" fill="${sq[3]}"/>
      <text x="19" y="0" font-size="13" font-weight="700" fill="${palette.text}">${esc(project.language || 'Code')}</text>
    </g>
    ${tagsSvg}
    ${barSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `${project.name} — ${project.description}`,
  });
}

function cardLinkSvg(link, palette, mode, fontsCss) {
  const W = 296, H = 90;
  const sq = palette.squares;
  const isDark = mode === 'dark';
  const iconColor = isDark ? '#FBF3EC' : '#1E0B0C';
  const chipBg = isDark ? '#2A1214' : '#F4DFD8';

  let pips = '';
  for (let i = 0; i < 14; i++) {
    const delay = (i * 0.08).toFixed(2);
    pips += `<rect class="lp" style="animation-delay:${delay}s" x="${22 + i * 18.2}" y="${H - 15}" width="13" height="5" rx="1.5" fill="${i < 8 ? sq[3] : sq[1]}"/>`;
  }

  const style = `
    ${fontsCss}
    .lp { animation: linkWave 10s ease-in-out infinite; }
    @keyframes linkWave {
      0%, 60% { opacity: 1; }
      72% { opacity: 0.16; }
      85%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <g transform="translate(20, 22)">
      <rect width="42" height="42" rx="10" fill="${chipBg}" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(9, 9)">${renderIcon(link.icon, iconColor, 24)}</g>
    </g>
    <text x="76" y="40" font-size="16.5" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
    <text x="76" y="59" font-size="11.5" fill="${palette.muted}">${esc(link.handle || '')}</text>
    <path d="M${W - 32} 36l8 8-8 8" fill="none" stroke="${sq[isDark ? 4 : 3]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    ${pips}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `${link.label} ${link.handle || ''}`.trim(),
  });
}

function cardFooterSvg(palette, mode, fontsCss) {
  const W = 1280, H = 108;
  const sq = palette.squares;
  const totalSquares = 32;
  const startX = 336;
  const sqW = 14;
  const sqGap = 5;

  let barSvg = '';
  for (let i = 0; i < totalSquares; i++) {
    const delay = (i * 0.045).toFixed(3);
    const fill = i === totalSquares - 1 ? sq[4] : i > totalSquares * 0.65 ? sq[3] : sq[2];
    barSvg += `
      <rect x="${startX + i * (sqW + sqGap)}" y="46" width="${sqW}" height="14" rx="3" fill="${sq[0]}"/>
      <rect class="fp" style="animation-delay:${delay}s" x="${startX + i * (sqW + sqGap)}" y="46" width="${sqW}" height="14" rx="3" fill="${fill}"/>
    `;
  }

  const style = `
    ${fontsCss}
    .fp { animation: footFill 11s ease-in-out infinite; }
    @keyframes footFill {
      0%, 58% { opacity: 1; }
      66%, 72% { opacity: 0; }
      81%, 100% { opacity: 1; }
    }
    .done-msg { animation: doneHold 11s ease-in-out infinite; }
    @keyframes doneHold {
      0%, 58% { opacity: 1; }
      65%, 80% { opacity: 0; }
      86%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <g transform="translate(36, 58)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${sq[3]}"/>
      <text x="22" y="0" font-size="16.5" font-weight="700" fill="${palette.text}">$ git push origin main</text>
    </g>
    ${barSvg}
    <g class="done-msg" transform="translate(${W - 36}, 58)">
      <text x="0" y="0" text-anchor="end" font-size="15" font-weight="700" fill="${sq[mode === 'dark' ? 4 : 3]}">Everything up-to-date</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: 'git push origin main — Everything up-to-date',
  });
}

function cardThemeToggleSvg({ label, icon, active }, palette, mode, fontsCss) {
  const W = 186, H = 46;
  const sq = palette.squares;
  const isDark = mode === 'dark';
  const bg = active ? (isDark ? '#3B0F13' : '#F6DBD4') : palette.card;
  const border = active ? sq[isDark ? 4 : 3] : palette.border;
  const fg = active ? (isDark ? '#FBF3EC' : '#1E0B0C') : palette.muted;
  const iconCol = active ? sq[isDark ? 4 : 3] : palette.muted;

  const style = `
    ${fontsCss}
    .tg-pip { animation: tgPulse 10s ease-in-out infinite; }
    @keyframes tgPulse {
      0%, 68% { opacity: 1; }
      78% { opacity: 0.35; }
      88%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="18" fill="${bg}" stroke="${border}" stroke-width="1.5"/>
    <g transform="translate(18, 13)">${renderIcon(icon, iconCol, 20)}</g>
    <text x="48" y="28" font-size="14.5" font-weight="700" fill="${fg}">${esc(label)}</text>
    ${active ? `<rect class="tg-pip" x="${W - 26}" y="18" width="10" height="10" rx="2.5" fill="${sq[isDark ? 4 : 3]}"/>` : `<rect x="${W - 26}" y="18" width="10" height="10" rx="2.5" fill="${sq[0]}"/>`}
  `;

  return wrapSvg({
    width: W,
    height: H,
    palette,
    style,
    body,
    ariaLabel: `Tema ${label}${active ? ' (ativo)' : ''}`,
  });
}

function imgCard(baseName, alt, width, variant = 'auto') {
  if (variant === 'light') {
    return `<img alt="${esc(alt)}" src="./profile/cards/${baseName}-light.svg" width="${width}">`;
  }
  if (variant === 'dark') {
    return `<img alt="${esc(alt)}" src="./profile/cards/${baseName}-dark.svg" width="${width}">`;
  }
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${baseName}-dark.svg"><img alt="${esc(alt)}" src="./profile/cards/${baseName}-light.svg" width="${width}"></picture>`;
}

function buildThemeBar(config, variant) {
  const autoUrl = `https://github.com/${config.username}`;
  const lightUrl = `https://github.com/${config.username}/${config.username}/blob/main/README.light.md`;
  const darkUrl = `https://github.com/${config.username}/${config.username}/blob/main/README.dark.md`;

  const btn = (key, label, url) => {
    const isActive = variant === key;
    const base = `theme-${key}-${isActive ? 'active' : 'idle'}`;
    return `<a href="${url}">${imgCard(base, `Alternar para tema ${label}`, '15%', variant)}</a>`;
  };

  return `${btn('light', 'Claro', lightUrl)} ${btn('dark', 'Escuro', darkUrl)} ${btn('auto', 'Auto', autoUrl)}`;
}

function buildReadme(config, variant = 'auto') {
  const parts = [];
  parts.push(`<div align="center">`);
  parts.push(`  <p align="right">${buildThemeBar(config, variant)}</p>`);
  parts.push(`  ${imgCard('header', `${config.name} — ${config.role}, ${config.location}`, '100%', variant)}`);
  parts.push(`  <br><br>`);
  parts.push(`  ${imgCard('about', `Sobre ${config.name} em formato git log`, '100%', variant)}`);
  parts.push(`  <br><br>`);
  parts.push(`  ${imgCard('stack', `Stack tecnológica de ${config.name}`, '100%', variant)}`);
  parts.push(`  <br><br>`);
  parts.push(`  ${imgCard('stats', `Estatísticas do GitHub de ${config.name}`, '49%', variant)} ${imgCard('languages', `Linguagens usadas por ${config.name}`, '49%', variant)}`);
  parts.push(`  <br><br>`);
  parts.push(`  ${imgCard('streak', `Gráfico de contribuições e maior sequência de ${config.name}`, '100%', variant)}`);
  parts.push(`  <br><br>`);
  parts.push(`  ${imgCard('projects-title', `Projetos em destaque de ${config.name}`, '100%', variant)}`);
  parts.push(`  <br><br>`);

  // Projects paired at 49%
  for (let i = 0; i < config.projects.length; i += 2) {
    const row = config.projects.slice(i, i + 2).map((p, off) => {
      const idx = i + off;
      return `<a href="${esc(p.url)}">${imgCard(`project-${idx}`, `${p.name} — ${p.description}`, '49%', variant)}</a>`;
    });
    parts.push(`  ${row.join(' ')}`);
    if (i + 2 < config.projects.length) parts.push(`  <br>`);
  }

  parts.push(`  <br><br>`);

  // Links at 23% each
  const linkTags = config.links.map((l, idx) =>
    `<a href="${esc(l.url)}">${imgCard(`link-${idx}`, `${l.label} de ${config.name}`, '23%', variant)}</a>`
  );
  parts.push(`  ${linkTags.join(' ')}`);
  parts.push(`  <br><br>`);
  parts.push(`  ${imgCard('footer', 'git push origin main — Everything up-to-date', '100%', variant)}`);
  parts.push(`</div>\n`);

  return parts.join('\n');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = await loadData();
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const portraitGrid = await buildPortraitGrid(config.avatar || { file: 'profile/avatar.jpg' });

  // Prepare per-card minimal subsetted JetBrains Mono fonts
  const headerFonts = await fontFaceCss({
    regChars: `${config.location} @${config.username} · less more`,
    boldChars: `${config.role}`,
  });
  const aboutFonts = await fontFaceCss({
    regChars: config.about.map((a) => `${a.message} ${a.date || ''} Sobre`).join(' '),
    boldChars: `$ git log --graph --oneline (HEAD -> main) 0123456789abcdef`,
  });
  const stackFonts = await fontFaceCss({
    regChars: `${config.stack.length} tecnologias`,
    boldChars: `Stack ${config.stack.map((s) => s.name).join(' ')}`,
  });
  const statsFonts = await fontFaceCss({
    regChars: `escala logarítmica · ${fmtNumber(data.stats.followers)} seguidores último ano de atividade pública`,
    boldChars: `Estatísticas Commits PRs Issues Stars Repos Sample data 0123456789.,`,
  });
  const langNames = (data.languages || []).map((l) => l.name).join(' ') + ' Outras Sem linguagens detectadas';
  const langFonts = await fontFaceCss({
    regChars: `grade 10×10 · cada quadrado = 1% Sem linguagens detectadas`,
    boldChars: `Linguagens Sample data ${langNames} 0123456789%`,
  });
  const streakFonts = await fontFaceCss({
    regChars: `${MONTHS_PT.join(' ')} Total de contribuições Sequência atual Maior sequência sem dias ativos dias Menos Mais 0123456789/–()`,
    boldChars: `Sequência e Contribuições Sample data 0123456789., dias consecutivos`,
  });
  const projTitleFonts = await fontFaceCss({
    regChars: `· ${config.projects.length} repositório em destaque repositórios em destaque`,
    boldChars: `Projetos`,
  });
  const footerFonts = await fontFaceCss({
    regChars: '',
    boldChars: `$ git push origin main Everything up-to-date`,
  });

  const written = [];
  const writeCard = async (baseName, lightSvg, darkSvg) => {
    const lp = path.join(CARDS_DIR, `${baseName}-light.svg`);
    const dp = path.join(CARDS_DIR, `${baseName}-dark.svg`);
    await fs.writeFile(lp, lightSvg, 'utf8');
    await fs.writeFile(dp, darkSvg, 'utf8');
    written.push(lp, dp);
  };

  for (const [name, fn] of [
    ['header', (p, m) => cardHeaderSvg(config, p, m, portraitGrid, headerFonts)],
    ['about', (p, m) => cardAboutSvg(config, p, m, aboutFonts)],
    ['stack', (p, m) => cardStackSvg(config, p, m, stackFonts)],
    ['stats', (p, m) => cardStatsSvg(data, p, m, statsFonts)],
    ['languages', (p, m) => cardLanguagesSvg(data, p, m, langFonts)],
    ['streak', (p, m) => cardStreakSvg(data, p, m, streakFonts)],
    ['projects-title', (p) => cardProjectsTitleSvg(config, p, projTitleFonts)],
    ['footer', (p, m) => cardFooterSvg(p, m, footerFonts)],
  ]) {
    await writeCard(name, fn(config.colors.light, 'light'), fn(config.colors.dark, 'dark'));
  }

  for (let i = 0; i < config.projects.length; i++) {
    const proj = config.projects[i];
    const pf = await fontFaceCss({
      regChars: `${proj.description || ''}`,
      boldChars: `${proj.name} ${proj.language || ''} ${(proj.tags || []).join(' ')}`,
    });
    await writeCard(
      `project-${i}`,
      cardProjectSvg(proj, config.colors.light, 'light', pf),
      cardProjectSvg(proj, config.colors.dark, 'dark', pf)
    );
  }

  for (let i = 0; i < config.links.length; i++) {
    const lk = config.links[i];
    const lf = await fontFaceCss({
      regChars: `${lk.handle || ''}`,
      boldChars: `${lk.label}`,
    });
    await writeCard(
      `link-${i}`,
      cardLinkSvg(lk, config.colors.light, 'light', lf),
      cardLinkSvg(lk, config.colors.dark, 'dark', lf)
    );
  }

  // Theme toggle buttons (Claro / Escuro / Auto) — active & idle variants
  const themeBtnFont = await fontFaceCss({ regChars: '', boldChars: 'Claro Escuro Auto' });
  const themeDefs = [
    { key: 'light', label: 'Claro', icon: 'sun' },
    { key: 'dark', label: 'Escuro', icon: 'moon' },
    { key: 'auto', label: 'Auto', icon: 'autoTheme' },
  ];
  for (const def of themeDefs) {
    for (const active of [true, false]) {
      const baseName = `theme-${def.key}-${active ? 'active' : 'idle'}`;
      await writeCard(
        baseName,
        cardThemeToggleSvg({ ...def, active }, config.colors.light, 'light', themeBtnFont),
        cardThemeToggleSvg({ ...def, active }, config.colors.dark, 'dark', themeBtnFont)
      );
    }
  }

  // Remove stale card files not belonging to current render
  const keep = new Set(written.map((p) => path.basename(p)));
  for (const f of await fs.readdir(CARDS_DIR)) {
    if (f.endsWith('.svg') && !keep.has(f)) {
      await fs.unlink(path.join(CARDS_DIR, f));
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config, 'auto'), 'utf8');
  await fs.writeFile(README_LIGHT_PATH, buildReadme(config, 'light'), 'utf8');
  await fs.writeFile(README_DARK_PATH, buildReadme(config, 'dark'), 'utf8');
  console.log(`Renderizados ${written.length} cartões SVG (${data.isSample ? 'dados de exemplo / Sample data' : 'dados reais do GitHub'}) e README.md / README.light.md / README.dark.md atualizados.`);
}

main().catch((err) => {
  console.error('Erro ao renderizar cartões:', err);
  process.exit(1);
});
