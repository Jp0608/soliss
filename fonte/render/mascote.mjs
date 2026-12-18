// Renderiza o mascote da MV4 e os adesivos 3D (fonte/render/mascote.html) e grava os originais que o
// npm run imagens espera, em fonte/originais: cada pose em fundo preto (mascote-<pose>.png) e o recorte com
// transparência ao lado (mascote-<pose>-recorte.png). Os adesivos saem direto, recortados, em public/media.
// Rodar da raiz do projeto: node fonte/render/mascote.mjs [pose ...]   e depois   npm run imagens
// Precisa do Playwright com o Chromium (não é dependência do site: só desta ferramenta).
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/')('playwright')); }

const RAIZ = process.cwd(), ORIG = join(RAIZ, 'fonte', 'originais'), MEDIA = join(RAIZ, 'public', 'media');
const POSES = ['frente', 'oi', 'heroi', 'cintura', 'pulo'], ADESIVOS = ['sol', 'painel'];
const pedidos = process.argv.slice(2).length ? process.argv.slice(2) : [...POSES, ...ADESIVOS];
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };

const servidor = http.createServer(async (req, res) => {
  const caminho = join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!caminho.startsWith(RAIZ) || !existsSync(caminho)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] || 'application/octet-stream' }).end(await readFile(caminho));
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const porta = servidor.address().port;
await mkdir(ORIG, { recursive: true });

const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const nome of pedidos) {
    const adesivo = ADESIVOS.includes(nome) || nome === 'raio';
    const [w, h] = adesivo ? [900, 900] : [1100, 1400]; // a tela do navegador; a imagem sai com o dobro
    const pag = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 3 });
    pag.on('console', (m) => { if (m.type() === 'error') console.error(nome, m.text()); });
    pag.on('pageerror', (e) => console.error(nome, e.message));
    await pag.goto(`http://127.0.0.1:${porta}/fonte/render/mascote.html?pose=${nome}`);
    await pag.waitForFunction('window.pronto === true', null, { timeout: 120000 });
    const url = await pag.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    await pag.close();
    const recorte = await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(w * 2, h * 2).png().toBuffer();
    if (adesivo) {
      await sharp(recorte).trim().resize({ width: 360, height: 360, fit: 'inside' }).webp({ quality: 88, alphaQuality: 100, effort: 6 }).toFile(join(MEDIA, `adesivo-${nome}.webp`));
      await writeFile(join(ORIG, `adesivo-${nome}.png`), recorte);
    } else {
      // o original primeiro e o recorte depois: o npm run imagens só aceita o recorte mais novo que o original
      await sharp(recorte).flatten({ background: '#000000' }).png().toFile(join(ORIG, `mascote-${nome}.png`));
      await writeFile(join(ORIG, `mascote-${nome}-recorte.png`), recorte);
      // a guia: a mesma pose com a moldura numa cor forte, só para o npm run imagens medir a tela (a moldura de
      // verdade é prata, sem cor, e a medida precisa de um corpo colorido em volta do vidro)
      const pg = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 3 });
      await pg.goto(`http://127.0.0.1:${porta}/fonte/render/mascote.html?pose=${nome}&guia=1`);
      await pg.waitForFunction('window.pronto === true', null, { timeout: 120000 });
      const ug = await pg.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
      await pg.close();
      await sharp(Buffer.from(ug.split(',')[1], 'base64')).resize(w * 2, h * 2).flatten({ background: '#000000' }).png().toFile(join(ORIG, `mascote-${nome}-guia.png`));
    }
    console.log('ok', nome);
  }
} finally {
  await nav.close();
  servidor.close();
}
