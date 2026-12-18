// Renderiza as oito imagens de antes e depois de "Como funciona" (as cenas 3D de fonte/render/casa.html) no Chromium
// sem tela e grava em fonte/originais/conserto-<tipo>-<lado>.png (1620 × 1080, 3 : 2; rende em 2× e reduz).
// Rodar da raiz do projeto: node fonte/render/casa.mjs            (as oito, tamanho final)
//                           node fonte/render/casa.mjs --rascunho <pasta> [nomes...]   (1×, para conferir rápido)
// Precisa do three (devDependency) e de um Playwright com Chromium (PLAYWRIGHT=/caminho/do/playwright, se não achar).
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, '..', '..');
const req = createRequire(join(RAIZ, 'package.json'));
const sharp = req('sharp');
let chromium;
for (const p of [process.env.PLAYWRIGHT, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean)) {
  try { ({ chromium } = req(p)); break; } catch { /* tenta o próximo */ }
}
if (!chromium) throw new Error('não achei o Playwright: instale ou aponte com PLAYWRIGHT=/caminho/do/playwright');

// as oito versões. Cada passo tem a sua cena, a sua câmera e a sua cor de fundo (o par de antes e depois de um passo
// usa a mesma câmera, porque a foto vira em ladrilhos de uma para a outra): a conta é a folha da conta de luz em
// destaque e depois o celular com a foto enviada; o orçamento, a conta e a folha do orçamento lado a lado; a
// instalação, a ilha inteira com a casa; os créditos, a conta de luz com as moedas.
const CAM = {
  foto: { az: 16, el: 12, dist: 19.5, alvo: [0.35, 2.55, 0.3] },
  orcamento: { az: 3, el: 15, dist: 17.5, alvo: [0.55, 2.12, 0.3] },
  creditos: { az: -22, el: 13, dist: 20.2, alvo: [0.3, 1.8, 0.2] },
};
const VERSOES = {
  'conserto-conta-antes': { cena: 'foto', cam: CAM.foto, modo: 'laranja', astro: null, fundo: { luz: [0.42, 0.45], chao: 0.9 } },
  'conserto-conta-depois': { cena: 'foto', cam: CAM.foto, modo: 'laranja', celular: true, astro: null, fundo: { luz: [0.42, 0.45], chao: 0.9 } },
  'conserto-orcamento-antes': { cena: 'orcamento', cam: CAM.orcamento, modo: 'verde', astro: [-0.8, 0.7, 30, 0.95], fundo: { luz: [0.5, 0.45], chao: 0.88 } },
  'conserto-orcamento-depois': { cena: 'orcamento', cam: CAM.orcamento, modo: 'verde', orcamento: true, astro: [-0.8, 0.7, 30, 0.95], fundo: { luz: [0.5, 0.45], chao: 0.88 } },
  'conserto-instalacao-antes': { paineis: false, modo: 'dia' },
  'conserto-instalacao-depois': { paineis: true, modo: 'dia' },
  'conserto-creditos-antes': { cena: 'creditos', cam: CAM.creditos, paineis: true, modo: 'marinho', janelas: 'acesas', setas: 'usa', lampada: true, astro: [-0.74, 0.66, 30, 1.0], fundo: { luz: [0.5, 0.5], chao: 0.93 } },
  'conserto-creditos-depois': { cena: 'creditos', cam: CAM.creditos, paineis: true, modo: 'marinho', setas: 'credito', credito: true, astro: [-0.74, 0.66, 30, 1.0], fundo: { luz: [0.5, 0.5], chao: 0.93 } },
};

const args = process.argv.slice(2);
const rascunho = args[0] === '--rascunho';
const saida = rascunho ? args[1] : join(RAIZ, 'fonte', 'originais');
const nomes = (rascunho ? args.slice(2) : args).filter((n) => VERSOES[n]);
const lista = nomes.length ? nomes : Object.keys(VERSOES);
await mkdir(saida, { recursive: true });

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const servidor = http.createServer(async (pedido, resposta) => {
  try {
    const caminho = normalize(decodeURIComponent(new URL(pedido.url, 'http://x').pathname));
    const arq = join(RAIZ, caminho);
    if (!arq.startsWith(RAIZ)) throw new Error('fora');
    resposta.writeHead(200, { 'content-type': TIPOS[extname(arq)] || 'application/octet-stream' });
    resposta.end(await readFile(arq));
  } catch { resposta.writeHead(404); resposta.end(); }
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const porta = servidor.address().port;

const LARG = rascunho ? 1620 : 3240;
const navegador = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pagina = await navegador.newPage({ viewport: { width: 1200, height: 800 } });
  pagina.on('console', (m) => { if (m.type() === 'error') console.error('[pagina]', m.text()); });
  pagina.on('pageerror', (e) => console.error('[erro]', e.message));
  await pagina.goto(`http://127.0.0.1:${porta}/fonte/render/casa.html?w=${LARG}`);
  await pagina.waitForFunction('window.pronto === true', null, { timeout: 60000 });
  for (const nome of lista) {
    const t = Date.now();
    const { url, pontos } = await pagina.evaluate((o) => window.gera(o), VERSOES[nome]);
    const png = Buffer.from(url.split(',')[1], 'base64');
    const arq = join(saida, `${nome}.png`);
    if (rascunho) await writeFile(arq, png);
    else await sharp(png).resize({ width: 1620, height: 1080, kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(arq);
    // os pontos da cena em frações da imagem: as camadas vivas do site (sections/consertos.css) usam estes números
    console.log(`${nome}  ${((Date.now() - t) / 1000).toFixed(1)} s  ${JSON.stringify(pontos)}`);
  }
} finally {
  await navegador.close();
  servidor.close();
}
