import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(__dirname, 'cards');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const PORT = Number(process.env.PORT || 4173);

function buildColumn(config, theme) {
  const img = (name, alt, width) =>
    `<img src="/profile/cards/${name}-${theme}.svg" alt="${alt}" style="width:${width};height:auto;display:inline-block;vertical-align:top;border-radius:14px;" />`;

  const projectsRows = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects
      .slice(i, i + 2)
      .map(
        (p, off) =>
          `<a href="${p.url}" target="_blank" rel="noreferrer" style="width:49%;display:inline-block;text-decoration:none;">${img(`project-${i + off}`, p.name, '100%')}</a>`
      )
      .join('');
    projectsRows.push(`<div class="row center">${pair}</div>`);
  }

  const linksRow = config.links
    .map(
      (l, i) =>
        `<a href="${l.url}" target="_blank" rel="noreferrer" style="width:23%;display:inline-block;text-decoration:none;">${img(`link-${i}`, l.label, '100%')}</a>`
    )
    .join('');

  return `
    <section class="gh-frame gh-${theme}">
      <div class="gh-head">
        <span class="gh-dot"></span>
        <span>README.md — ${theme === 'light' ? 'Modo claro' : 'Modo escuro'} (896px)</span>
      </div>
      <div class="gh-body">
        <div class="row theme-bar">
          <a href="#light" onclick="setMode('light');return false;" style="width:15%;display:inline-block;">${img(`theme-light-${theme === 'light' ? 'active' : 'idle'}`, 'Claro', '100%')}</a>
          <a href="#dark" onclick="setMode('dark');return false;" style="width:15%;display:inline-block;">${img(`theme-dark-${theme === 'dark' ? 'active' : 'idle'}`, 'Escuro', '100%')}</a>
          <a href="#both" onclick="setMode('both');return false;" style="width:15%;display:inline-block;">${img(`theme-auto-idle`, 'Auto', '100%')}</a>
        </div>
        ${img('header', `${config.name}`, '100%')}
        ${img('about', `Sobre ${config.name}`, '100%')}
        ${img('stack', 'Stack tecnológica', '100%')}
        <div class="row between">
          ${img('stats', 'Estatísticas', '49%')}
          ${img('languages', 'Linguagens', '49%')}
        </div>
        ${img('streak', 'Sequência e contribuições', '100%')}
        ${img('projects-title', 'Projetos', '100%')}
        ${projectsRows.join('\n')}
        <div class="row center links">${linksRow}</div>
        ${img('footer', 'git push origin main', '100%')}
      </div>
    </section>
  `;
}

async function renderHtml() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Pré-visualização — ${config.name} Profile Cards</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      background: #0d1117;
      color: #e6edf3;
      padding: 20px;
    }
    .toolbar {
      max-width: 1840px;
      margin: 0 auto 20px;
      display: flex;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      padding: 12px 16px;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 10px;
    }
    .title { font-weight: 700; font-size: 14px; }
    .btns { display: flex; gap: 8px; }
    button {
      background: #21262d;
      color: #e6edf3;
      border: 1px solid #30363d;
      border-radius: 8px;
      padding: 6px 12px;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    button.active {
      background: #E1141A;
      border-color: #FF5A5E;
      color: #fff;
      font-weight: 700;
    }
    .grid {
      max-width: 1840px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      align-items: start;
    }
    .grid.single {
      max-width: 936px;
      grid-template-columns: 1fr;
    }
    .gh-frame {
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #30363d;
      max-width: 896px;
      width: 100%;
      margin: 0 auto;
    }
    .gh-light { background: #ffffff; border-color: #d0d7de; color: #1f2328; }
    .gh-dark { background: #0d1117; border-color: #30363d; color: #e6edf3; }
    .gh-head {
      padding: 10px 14px;
      font-size: 12px;
      display: flex;
      gap: 8px;
      align-items: center;
      border-bottom: 1px solid rgba(128,128,128,0.22);
    }
    .gh-dot { width: 8px; height: 8px; border-radius: 2px; background: #E1141A; display: inline-block; }
    .gh-body {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .row { display: flex; gap: 2%; width: 100%; flex-wrap: wrap; }
    .row.between { justify-content: space-between; }
    .row.center { justify-content: center; gap: 16px; }
    .row.links { justify-content: center; gap: 14px; }
    .row.theme-bar { justify-content: flex-end; gap: 8px; }
    .hidden { display: none !important; }
    @media (max-width: 1120px) {
      .grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="title">Pré-visualização local — ${config.username}/README.md</div>
    <div class="btns">
      <button id="b-both" class="active" onclick="setMode('both')">Lado a lado</button>
      <button id="b-light" onclick="setMode('light')">Claro</button>
      <button id="b-dark" onclick="setMode('dark')">Escuro</button>
    </div>
  </div>
  <main id="grid" class="grid">
    <div id="col-light">${buildColumn(config, 'light')}</div>
    <div id="col-dark">${buildColumn(config, 'dark')}</div>
  </main>
  <script>
    function setMode(m) {
      const grid = document.getElementById('grid');
      const light = document.getElementById('col-light');
      const dark = document.getElementById('col-dark');
      ['both','light','dark'].forEach(k => document.getElementById('b-' + k).classList.toggle('active', k === m));
      if (m === 'both') {
        grid.classList.remove('single');
        light.classList.remove('hidden');
        dark.classList.remove('hidden');
      } else if (m === 'light') {
        grid.classList.add('single');
        light.classList.remove('hidden');
        dark.classList.add('hidden');
      } else {
        grid.classList.add('single');
        light.classList.add('hidden');
        dark.classList.remove('hidden');
      }
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (reqUrl.pathname === '/' || reqUrl.pathname === '/index.html') {
      const html = await renderHtml();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }
    if (reqUrl.pathname.startsWith('/profile/cards/') && reqUrl.pathname.endsWith('.svg')) {
      const file = path.basename(reqUrl.pathname);
      const data = await fs.readFile(path.join(CARDS_DIR, file));
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(data);
      return;
    }
    if (reqUrl.pathname === '/README.md') {
      const data = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(data);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Pré-visualização rodando em http://127.0.0.1:${PORT}/`);
});
