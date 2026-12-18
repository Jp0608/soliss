// Prepara as imagens do site a partir dos originais (fonte/originais, em PNG, JPG ou WebP) e grava em public/media.
// Rodar da raiz do projeto: npm run imagens. Só trata o que estiver em fonte/originais (uma pose, as fotos, tudo).
//
// O mascote é gerado em fundo preto, com a tela APAGADA: a cara dele é desenhada em código por cima da tela
// (src/motion/rosto.js), para piscar, seguir o cursor e reagir. Por isso, além do recorte, este script acha a tela
// de cada pose sozinho (a maior mancha escura e sem cor dentro do corpo), mede os quatro cantos dela e escreve as
// frações (0 a 1 da imagem final) em src/motion/telas.js. Serve para qualquer mascote com uma tela ou um visor
// escuro cercado por um corpo colorido (azul, laranja, verde...; não branco, preto nem cinza: para esses, uma guia
// <nome>-guia.png com o corpo colorido, ver `guia` abaixo). Também escreve as
// medidas que o CSS usa em src/styles/mascote.css (a proporção de cada pose e a caixa da tela da pose do hero) e
// acerta o width, o height e o srcset dos <img> do mascote em src/sections/*.html.
//
// O recorte usa o "recorte de objeto" do macOS (Vision, em recorta.swift, ao lado) e tira o fundo pela cor
// (semFundo), para não sobrar anel escuro em volta quando o mascote pousa sobre a cor da marca. Em outro
// sistema, recorte com qualquer removedor de fundo e salve ao lado do original como <nome>-recorte.png.
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------- o que muda com outro mascote ----------
// As poses: o arquivo em fonte/originais (sem o .png), as larguras do WebP (a primeira é a cheia) e se sai
// espelhada (o Patch que acena no hero entra pela direita: espelhado, a mão que acena fica do lado de dentro).
// Os nomes das poses (heroi, frente, oi, cintura, pulo) são os que o site usa; outro mascote faz as mesmas cinco.
const POSES = [
  ['mascote-heroi', [1100, 640]],
  ['mascote-frente', [900, 520]],
  ['mascote-oi', [1000, 560, 240], true],
  ['mascote-cintura', [900, 520]],
  ['mascote-pulo', [900, 520]],
];

const AQUI = dirname(fileURLToPath(import.meta.url));
const ORIG = join(AQUI, 'originais'), MEDIA = join(process.cwd(), 'public', 'media');
const SRC = join(process.cwd(), 'src');
mkdirSync(MEDIA, { recursive: true });
// o original de cada nome: <nome>.png, .jpg, .jpeg ou .webp
const o = (n) => ['.png', '.jpg', '.jpeg', '.webp'].map((e) => join(ORIG, n + e)).find(existsSync) ?? join(ORIG, `${n}.png`);
const tem = (n) => existsSync(o(n));
// a guia de medida: a mesma pose com o corpo numa cor forte (<nome>-guia.png, escrita pelo fonte/render/mascote.mjs),
// usada só para achar e medir a tela quando o corpo de verdade não tem cor (a moldura prata da MV4). Sem ela, mede
// no próprio original.
const guia = (n) => (existsSync(join(ORIG, `${n}-guia.png`)) ? join(ORIG, `${n}-guia.png`) : o(n));

// o recorte fica guardado ao lado do original e só se refaz quando o original é mais novo (a pose gerada de novo)
const velho = (a, b) => !existsSync(a) || statSync(a).mtimeMs < statSync(b).mtimeMs;
function recorta(n) {
  const saida = join(ORIG, `${n}-recorte.png`);
  if (velho(saida, o(n))) {
    try {
      execFileSync('swift', [join(AQUI, 'recorta.swift'), o(n), saida], { stdio: 'inherit' });
    } catch {
      throw new Error(`${n}: o recorte automático precisa do macOS (swift). Recorte ${o(n)} em qualquer removedor de fundo `
        + `e salve o PNG com transparência, no mesmo tamanho, como ${saida}; depois rode de novo.`);
    }
  }
  return saida;
}

// distância de cada ponto às sementes (os pontos com 0) num mapa W × H, em duas passadas
function distancia(d, W, H) {
  const D = Math.SQRT2;
  const olha = (k, j, custo) => { if (d[j] + custo < d[k]) d[k] = d[j] + custo; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if (x > 0) olha(k, k - 1, 1);
    if (y > 0) { olha(k, k - W, 1); if (x > 0) olha(k, k - W - 1, D); if (x < W - 1) olha(k, k - W + 1, D); }
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const k = y * W + x;
    if (x < W - 1) olha(k, k + 1, 1);
    if (y < H - 1) { olha(k, k + W, 1); if (x < W - 1) olha(k, k + W + 1, D); if (x > 0) olha(k, k + W - 1, D); }
  }
}
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Fundo liso fora, sem anel: alfa = o maior entre a silhueta firme do Vision e o quanto a cor do ponto se
// afastou do fundo; a cor sai sem a parte do fundo misturada nela. Devolve os pontos (RGBA) e a caixa aparada.
async function semFundo(n) {
  const BANDA = 16;
  const foto = sharp(o(n)).removeAlpha();
  const { data: cor, info } = await foto.clone().raw().toBuffer({ resolveWithObject: true });
  const lisa = await foto.clone().blur(1.2).raw().toBuffer();
  const W = info.width, H = info.height, N = W * H;
  const sil = await sharp(recorta(n)).ensureAlpha().extractChannel(3).raw().toBuffer();
  const meio = (c) => { const h = new Uint32Array(256); let t = 0; for (let i = 0; i < N; i++) if (sil[i] === 0) { h[cor[i * 3 + c]]++; t++; } let s = 0; for (let v = 0; v < 256; v++) { s += h[v]; if (s >= t / 2) return v; } return 0; };
  const B = [meio(0), meio(1), meio(2)];
  const longe = (px, i) => {
    let m = 0;
    for (let c = 0; c < 3; c++) { const v = px[i * 3 + c], f = B[c], a = v < f ? (f - v) / f : (v - f) / (255 - f || 1); if (a > m) m = a; }
    return m * 255;
  };
  const conta = new Uint32Array(256);
  let nFora = 0;
  for (let i = 0; i < N; i++) if (sil[i] === 0) { conta[Math.min(255, Math.round(longe(cor, i)))]++; nFora++; }
  let ruido = 0;
  for (let s = 0; ruido < 255 && (s += conta[ruido]) < nFora * 0.995;) ruido++;
  ruido += 1;
  const RASO = [Math.max(4, ruido), Math.max(22, ruido * 2.2)];
  const fora = new Float32Array(N);
  for (let i = 0; i < N; i++) fora[i] = sil[i] >= 190 ? 1e6 : 0;
  distancia(fora, W, H);

  const px = Buffer.alloc(N * 4);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < N; i++) {
    const d = longe(cor, i);
    let m = suave(0.6, 0.95, sil[i] / 255);
    if (m > 0 && fora[i] < BANDA) m *= Math.max(suave(RASO[0], RASO[1], longe(lisa, i)), suave(BANDA * 0.5, BANDA, fora[i]));
    const a = Math.max(m, (d / 255) * suave(ruido * 0.6, ruido * 2.2, d));
    if (a < 1 / 255) continue;
    for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.min(255, Math.max(0, Math.round(B[c] + (cor[i * 3 + c] - B[c]) / a)));
    px[i * 4 + 3] = Math.round(a * 255);
    if (px[i * 4 + 3] >= 6) { const x = i % W, y = (i - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const caixa = { left: Math.max(0, x0 - 2), top: Math.max(0, y0 - 2) };
  caixa.width = Math.min(W, x1 + 3) - caixa.left; caixa.height = Math.min(H, y1 + 3) - caixa.top;
  return { px, W, H, caixa };
}

// O meio da tela: a maior mancha escura e sem cor (o vidro apagado e a moldura) dentro da silhueta do recorte. O
// fundo preto fica de fora (está fora da silhueta), e os vãos entre o braço e o corpo também. Devolve um ponto
// dentro dela, em px do original: o centro da mancha, ou o ponto dela mais perto dele se a mancha for torta.
async function meioDaTela(n) {
  const { data, info } = await sharp(guia(n)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const sil = await sharp(recorta(n)).ensureAlpha().extractChannel(3).raw().toBuffer();
  const escuro = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2], mx = Math.max(r, g, b);
    escuro[i] = sil[i] >= 128 && mx - Math.min(r, g, b) < 40 && mx < 120 ? 1 : 0;
  }
  const grupo = new Int32Array(N).fill(-1), fila = new Int32Array(N);
  let melhor = null;
  for (let s = 0, g = 0; s < N; s++) {
    if (!escuro[s] || grupo[s] >= 0) continue;
    let ini = 0, fim = 0, sx = 0, sy = 0;
    fila[fim++] = s; grupo[s] = g;
    while (ini < fim) {
      const k = fila[ini++], x = k % W, y = (k - x) / W;
      sx += x; sy += y;
      for (const j of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1]) {
        if (j >= 0 && escuro[j] && grupo[j] < 0) { grupo[j] = g; fila[fim++] = j; }
      }
    }
    if (!melhor || fim > melhor.n) melhor = { g, n: fim, x: sx / fim, y: sy / fim };
    g++;
  }
  if (!melhor || melhor.n < N * 0.01) throw new Error(`${n}: não achei a tela (uma área escura e sem cor dentro do corpo)`);
  const { x, y } = melhor;
  let meio = [x, y];
  if (grupo[Math.round(y) * W + Math.round(x)] !== melhor.g) { // o centro caiu num reflexo: o ponto da mancha mais perto
    let d = Infinity;
    for (let k = 0; k < N; k++) if (grupo[k] === melhor.g) { const px = k % W, py = (k - px) / W, e = (px - x) ** 2 + (py - y) ** 2; if (e < d) { d = e; meio = [px, py]; } }
  }
  return meio;
}

// A tela apagada: as quatro bordas da tela (vidro + moldura preta) contra o corpo, cada uma por uma reta, e os cantos
// onde as retas se cruzam. As laterais são varridas na horizontal a partir do meio da tela; a de cima e a de baixo, ao
// longo do eixo comprido da tela (a pose de lado vem inclinada). O corpo é a cor da capa: primeiro, qualquer cor forte
// nas laterais dá o matiz dela; depois as bordas se medem só contra esse matiz, e o que tem outra cor (o curativo
// colado na tela) é atravessado. A de cima só na metade esquerda (o curativo cobre o canto de cima à direita), e cada
// reta descarta os pontos que fogem dela.
const matiz = (r, g, b) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx === mn) return 0;
  const h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
  return (h * 60 + 360) % 360;
};
// x = a*y + b (em pé) ou y = a*x + b (deitada), por mínimos quadrados, tirando em até 4 voltas os pontos a mais de
// 2,5 vezes o desvio mediano (e de 2 px) da reta
function reta(pts, deitada) {
  let usa = pts, fit;
  for (let volta = 0; volta < 4; volta++) {
    let s1 = 0, s2 = 0, s11 = 0, s12 = 0;
    const k = usa.length;
    for (const [x, y] of usa) { const u = deitada ? x : y, v = deitada ? y : x; s1 += u; s2 += v; s11 += u * u; s12 += u * v; }
    const a = (k * s12 - s1 * s2) / (k * s11 - s1 * s1);
    fit = { a, b: (s2 - a * s1) / k };
    const desvio = ([x, y]) => Math.abs((deitada ? y : x) - (fit.a * (deitada ? x : y) + fit.b));
    const med = usa.map(desvio).sort((m, n) => m - n)[Math.floor(usa.length / 2)];
    const ficam = pts.filter((q) => desvio(q) <= Math.max(2, med * 2.5));
    if (ficam.length === usa.length || ficam.length < 5) break;
    usa = ficam;
  }
  return fit;
}
async function tela(n, [cx, cy]) {
  const { data, info } = await sharp(guia(n)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const px = (x, y) => { const i = (Math.round(y) * W + Math.round(x)) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  const forte = (x, y) => { const [r, g, b] = px(x, y), mx = Math.max(r, g, b); return mx > 90 && mx - Math.min(r, g, b) > 60; };
  const andaCom = (teste) => (x, y, dx, dy) => { while (x > 0 && y > 0 && x < W - 1 && y < H - 1 && !teste(x, y)) { x += dx; y += dy; } return [x - dx, y - dy]; };
  // 1) a cor da capa: o matiz mediano onde as laterais param, numa faixa do meio da tela
  let anda = andaCom(forte);
  const hs = [];
  for (let y = cy - 60; y <= cy + 60; y += 4) {
    for (const d of [-1, 1]) { const [x] = anda(cx, y, d, 0); hs.push(matiz(...px(x + d, y))); }
  }
  hs.sort((a, b) => a - b);
  const capa = hs[Math.floor(hs.length / 2)];
  const longe = (h) => Math.min(Math.abs(h - capa), 360 - Math.abs(h - capa));
  const corpo = (x, y) => { const [r, g, b] = px(x, y), mx = Math.max(r, g, b); return mx > 60 && mx - Math.min(r, g, b) > 40 && longe(matiz(r, g, b)) < 30; };
  // 2) as bordas contra a capa
  anda = andaCom(corpo);
  const [, yc] = anda(cx, cy, 0, -1), [, yb] = anda(cx, cy, 0, 1);
  const esq = [], dir = [], cima = [], baixo = [];
  for (let y = Math.round(yc + (yb - yc) * 0.3); y < yc + (yb - yc) * 0.7; y += 3) { esq.push(anda(cx, y, -1, 0)); dir.push(anda(cx, y, 1, 0)); }
  const L = reta(esq, false), R = reta(dir, false);
  const nv = Math.hypot(L.a, 1), vx = L.a / nv, vy = 1 / nv, ux = vy, uy = -vx;
  const xL = L.a * cy + L.b, xR = R.a * cy + R.b, larg = xR - xL, mx = (xL + xR) / 2;
  for (let f = -0.32; f <= 0.32; f += 0.02) {
    const x = mx + ux * f * larg, y = cy + uy * f * larg;
    if (f <= 0.02) cima.push(anda(x, y, -vx, -vy));
    baixo.push(anda(x, y, vx, vy));
  }
  const T = reta(cima, true), B = reta(baixo, true);
  const cruza = (lat, hor) => { const y = (hor.a * lat.b + hor.b) / (1 - hor.a * lat.a); return [lat.a * y + lat.b, y]; };
  return { se: cruza(L, T), sd: cruza(R, T), id: cruza(R, B), ie: cruza(L, B) };
}

const feito = [];
const telas = {}; // os cantos da tela de cada pose, para src/motion/telas.js
const css = {}; // as medidas para src/styles/mascote.css
const pc = (v) => `${+(v * 100).toFixed(2)}%`;
// dentro da tela medida a imagem é sempre opaca e com a cor original: o recorte pela cor confunde o vidro preto
// com o fundo preto e abria buracos na tela da pose de lado
async function telaOpaca(n, r, t) {
  const { data: cor } = await sharp(o(n)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const q = [t.se, t.sd, t.id, t.ie];
  const cx = q.reduce((a, p) => a + p[0], 0) / 4, cy = q.reduce((a, p) => a + p[1], 0) / 4;
  const dentro = q.map(([x, y]) => [cx + (x - cx) * 0.995, cy + (y - cy) * 0.995]);
  const lado = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const xs = dentro.map((p) => p[0]), ys = dentro.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      let ok = true;
      for (let k = 0; k < 4 && ok; k++) if (lado(dentro[k], dentro[(k + 1) % 4], x, y) < 0) ok = false;
      if (!ok || x < 0 || y < 0 || x >= r.W || y >= r.H) continue;
      const i = y * r.W + x;
      r.px[i * 4] = cor[i * 3]; r.px[i * 4 + 1] = cor[i * 3 + 1]; r.px[i * 4 + 2] = cor[i * 3 + 2]; r.px[i * 4 + 3] = 255;
    }
  }
}

for (const [n, larguras, espelha] of POSES) {
  if (!tem(n)) continue;
  const r = await semFundo(n);
  const t = await tela(n, await meioDaTela(n));
  await telaOpaca(n, r, t);
  let png = await sharp(r.px, { raw: { width: r.W, height: r.H, channels: 4 } }).extract(r.caixa).png().toBuffer();
  const reto = png;
  if (espelha) png = await sharp(png).flop().png().toBuffer();
  for (const w of larguras) {
    const nome = w === larguras[0] ? n : `${n}-${w}`;
    await sharp(png).resize({ width: Math.min(w, r.caixa.width) }).webp({ quality: 86, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(join(MEDIA, `${nome}.webp`));
  }
  const fr = ([x, y]) => [+((x - r.caixa.left) / r.caixa.width).toFixed(4), +((y - r.caixa.top) / r.caixa.height).toFixed(4)];
  // espelhado: x vira 1 − x e os cantos da esquerda trocam com os da direita
  const ve = ([x, y]) => [+(1 - x).toFixed(4), y];
  const quad = espelha ? { se: ve(fr(t.sd)), sd: ve(fr(t.se)), id: ve(fr(t.ie)), ie: ve(fr(t.id)) } : { se: fr(t.se), sd: fr(t.sd), id: fr(t.id), ie: fr(t.ie) };
  const pose = n.replace('mascote-', '');
  telas[pose] = quad;
  const cheia = await sharp(join(MEDIA, `${n}.webp`)).metadata();
  css[`--${n}`] = `${cheia.width} / ${cheia.height}`;
  if (pose === 'oi') {
    // a caixa da tela (onde a fita do topo põe a cara feliz)
    const q = Object.values(quad), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    Object.assign(css, {
      '--oi-tela-x': pc(Math.min(...xs)), '--oi-tela-y': pc(Math.min(...ys)),
      '--oi-tela-largura': pc(Math.max(...xs) - Math.min(...xs)), '--oi-tela-altura': pc(Math.max(...ys) - Math.min(...ys)),
    });
  }
  feito.push(`${n} ${r.caixa.width}×${r.caixa.height}  tela (frações da imagem): ${JSON.stringify(quad)}`);
  png = reto;
  // conferência: a tela medida desenhada sobre o recorte (fica em originais, fora do site)
  const c = r.caixa, q = [t.se, t.sd, t.id, t.ie].map(([x, y]) => `${(x - c.left).toFixed(1)},${(y - c.top).toFixed(1)}`).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}"><polygon points="${q}" fill="none" stroke="#ff2c55" stroke-width="3"/></svg>`;
  await sharp(png).flatten({ background: '#111111' }).composite([{ input: Buffer.from(svg) }]).png().toFile(join(ORIG, `${n}-tela.png`));
}
// os adesivos 3D: gerados juntos numa folha 2 × 2 em fundo preto; cada quarto vira um original e sai recortado
const ADESIVOS = ['curativo', 'cronometro', 'raio', 'bateria']; // na ordem da folha: cima esq., cima dir., baixo esq., baixo dir.
if (tem('adesivos')) {
  const { width: W, height: H } = await sharp(o('adesivos')).metadata();
  for (const [i, nome] of ADESIVOS.entries()) {
    const n = `adesivo-${nome}`;
    if (velho(o(n), o('adesivos'))) await sharp(o('adesivos')).extract({ left: (i % 2) * Math.floor(W / 2), top: Math.floor(i / 2) * Math.floor(H / 2), width: Math.floor(W / 2), height: Math.floor(H / 2) }).png().toFile(o(n));
    const r = await semFundo(n);
    await sharp(r.px, { raw: { width: r.W, height: r.H, channels: 4 } }).extract(r.caixa).resize({ width: 360, height: 360, fit: 'inside' })
      .webp({ quality: 86, alphaQuality: 100, effort: 6 }).toFile(join(MEDIA, `${n}.webp`));
    feito.push(`${n} ${r.caixa.width}×${r.caixa.height}`);
  }
}
// as fotos de antes e depois dos consertos da semana (pares no mesmo enquadramento): duas larguras, para a tela
// grande e para o celular; os ladrilhos (src/motion/consertos.js) escolhem pela largura do quadro
const CONSERTOS = ['conta', 'orcamento', 'instalacao', 'creditos']; // os quatro passos de "Como funciona" da MV4
for (const c of CONSERTOS) {
  for (const lado of ['antes', 'depois']) {
    const n = `conserto-${c}-${lado}`;
    if (!tem(n)) continue;
    for (const w of [1080, 720]) {
      await sharp(o(n)).resize({ width: w, height: Math.round((w * 2) / 3), fit: 'cover' })
        .webp({ quality: w > 800 ? 74 : 72, effort: 6, smartSubsample: true }).toFile(join(MEDIA, `${n}-${w}.webp`));
    }
    feito.push(n);
  }
}
// ---------- o que o site lê das imagens novas ----------
// os cantos da tela de cada pose, num arquivo só (motion/rosto.js lê daqui)
if (Object.keys(telas).length) {
  const ant = existsSync(join(SRC, 'motion', 'telas.js')) ? (await import(join(SRC, 'motion', 'telas.js'))).TELAS : {};
  const tudo = { ...ant, ...telas };
  const linhas = Object.entries(tudo).map(([k, q]) => `  ${k}: { ${['se', 'sd', 'id', 'ie'].map((c) => `${c}: [${q[c].join(', ')}]`).join(', ')} },`);
  writeFileSync(join(SRC, 'motion', 'telas.js'), `// Os quatro cantos da tela de cada pose do mascote, em frações da imagem (0 a 1): superior esquerdo, superior
// direito, inferior direito e inferior esquerdo. Escrito pelo npm run imagens (fonte/imagens.mjs): não edite à mão.
export const TELAS = {
${linhas.join('\n')}
};
`);
  feito.push(`src/motion/telas.js: ${Object.keys(telas).join(', ')}`);
}
// as medidas que o CSS usa, num arquivo só (a proporção de cada pose dá a altura da caixa dela; o resto, a caixa da
// tela da pose do hero)
const MCSS = join(SRC, 'styles', 'mascote.css');
if (Object.keys(css).length) {
  const ant = existsSync(MCSS) ? Object.fromEntries([...readFileSync(MCSS, 'utf8').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]])) : {};
  const tudo = { ...ant, ...css };
  writeFileSync(MCSS, `/* O mascote, medido pelo npm run imagens (fonte/imagens.mjs) nas imagens de public/media: não edite à mão.
   --mascote-<pose>: a proporção da imagem (largura / altura), que dá a altura da caixa de cada pose.
   --oi-tela-*: a caixa da tela da pose do hero (mascote-oi), onde a fita do topo põe a cara feliz. */
:root {
${Object.entries(tudo).map(([k, v]) => `  ${k}: ${v};`).join('\n')}
}
`);
  feito.push(`src/styles/mascote.css: ${Object.keys(css).length} medidas`);
}
// width, height e srcset dos <img> do mascote no HTML, pelo tamanho real dos arquivos (o navegador reserva o lugar
// pela proporção do width e do height e escolhe a imagem do srcset pela largura declarada)
const largura = async (f) => (existsSync(join(MEDIA, f)) ? (await sharp(join(MEDIA, f)).metadata()) : null);
const pasta = join(SRC, 'sections');
for (const arq of existsSync(pasta) ? readdirSync(pasta).filter((f) => f.endsWith('.html')) : []) {
  const html = readFileSync(join(pasta, arq), 'utf8');
  let novo = html;
  for (const tag of html.match(/<img\b[^>]*\bsrc="\/media\/mascote-[a-z]+(?:-\d+)?\.webp"[^>]*>/g) || []) {
    const pose = tag.match(/\/media\/(mascote-[a-z]+)/)[1];
    const cheia = await largura(`${pose}.webp`);
    if (!cheia) continue;
    let t = tag;
    for (const [c, f, w] of [...tag.matchAll(/\/media\/(mascote-[a-z]+(?:-\d+)?\.webp) (\d+)w/g)].map((m) => [m[0], m[1], m[2]])) {
      const m = await largura(f);
      if (m && String(m.width) !== w) t = t.replace(c, `/media/${f} ${m.width}w`);
    }
    const larg = /\bsrcset=/.test(tag) ? cheia.width : +(tag.match(/\bwidth="(\d+)"/) || [])[1] || cheia.width;
    t = t.replace(/\bwidth="\d+"/, `width="${larg}"`).replace(/\bheight="\d+"/, `height="${Math.round((larg * cheia.height) / cheia.width)}"`);
    novo = novo.replace(tag, t);
  }
  if (novo !== html) { writeFileSync(join(pasta, arq), novo); feito.push(`src/sections/${arq}: tamanhos do mascote acertados`); }
}
console.log(feito.length ? feito.join('\n') : 'nada em fonte/originais');
