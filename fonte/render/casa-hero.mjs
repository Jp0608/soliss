// A casa do hero: recorta a imagem gerada (fonte/originais/casa-hero.png, casa de dois andares com painéis, fundo
// azul-claro liso) e escreve o que o hero usa:
//   public/media/casa-hero.webp e casa-hero-900.webp  a casa recortada (fundo transparente)
//   public/media/casa-hero-mapas.png                  os mapas do WebGL (motion/casa.js), um por canal (no verde, a marca
//                                                     dos painéis e das janelas e, em valores baixos, o clarão delas):
//       R = profundidade (0 longe, 1 perto), G = painéis (no telhado) e janelas (na fachada), B = o quanto a planta balança
// Rodar: node fonte/render/casa-hero.mjs   (--prova <pasta> escreve também as imagens de conferência)
// As regiões (telhado, janelas, lajes) estão em px da imagem original, 1376 × 768: trocar a imagem pede remedir.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sharp = createRequire(path.join(raiz, 'package.json'))('sharp');
const prova = process.argv.includes('--prova') ? process.argv[process.argv.indexOf('--prova') + 1] : null;

const ORIG = path.join(raiz, 'fonte/originais/casa-hero.png');
const { data: px, info } = await sharp(ORIG).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const at = (x, y) => (y * W + x) * 3;

// ---------- regiões medidas na imagem ----------
const TELHADO = [[556, 139], [814, 139], [1068, 256], [302, 256]]; // o trapézio do telhado (nunca é fundo)
const BEIRAL = [[1059, 255], [972, 313], [966, 255]]; // o forro do beiral da direita: na sombra, quase da cor do céu
const JANELAS = [ // x0, y0, x1, y1
  [404, 307, 465, 404], [404, 484, 465, 580],      // esquerda: cima, baixo
  [632, 310, 734, 444], [632, 483, 734, 626],      // portas do meio
  [817, 303, 970, 399], [817, 482, 970, 581],      // direita
];
const GRAMA_Y = 622; // a linha do gramado: acima dela, o verde é planta (balança); abaixo, grama
const dentro = (p, x, y) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };

// ---------- o fundo: o azul-claro (e a sombra azulada, e o clarão do canto), ligado à borda ----------
const ceu = (i) => { const r = px[i], g = px[i + 1], b = px[i + 2]; return b - r >= 20 && r > 105 && g > r; };
const fundo = new Uint8Array(W * H);
const fila = [];
const tenta = (x, y) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const k = y * W + x;
  if (fundo[k]) return;
  const clarao = x < 250 && y < 210; // o brilho do canto de cima: quase branco
  if (!clarao && (!ceu(k * 3) || dentro(TELHADO, x, y) || dentro(BEIRAL, x, y))) return;
  fundo[k] = 1; fila.push(k);
};
for (let x = 0; x < W; x++) { tenta(x, 0); tenta(x, H - 1); }
for (let y = 0; y < H; y++) { tenta(0, y); tenta(W - 1, y); }
while (fila.length) { const k = fila.pop(), x = k % W, y = (k / W) | 0; tenta(x + 1, y); tenta(x - 1, y); tenta(x, y + 1); tenta(x, y - 1); }

// ---------- alfa suave na borda e a cor sem o azul do fundo ----------
// na faixa de 2 px junto do fundo, o alfa sai de quanto a cor ainda tem de céu; a cor é desmisturada do fundo local
const FUNDO = [206, 233, 248];
const rgba = Buffer.alloc(W * H * 4);
const viz = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && fundo[Y * W + X]) return true; } return false; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const k = y * W + x, i = k * 3, o = k * 4;
  let a = fundo[k] ? 0 : 1;
  let r = px[i], g = px[i + 1], b = px[i + 2];
  if (a && viz(x, y, 2)) {
    // quanto de céu sobrou: a diferença azul − vermelho (20 no céu, ~0 na casa e negativa no verde)
    const s = Math.min(1, Math.max(0, (b - r - 4) / 34)) * (r > 105 ? 1 : 0.35);
    a = 1 - s * (viz(x, y, 1) ? 1 : 0.5);
    if (a < 1 && a > 0.02) { r = (r - (1 - a) * FUNDO[0]) / a; g = (g - (1 - a) * FUNDO[1]) / a; b = (b - (1 - a) * FUNDO[2]) / a; }
  }
  rgba[o] = Math.max(0, Math.min(255, r)); rgba[o + 1] = Math.max(0, Math.min(255, g)); rgba[o + 2] = Math.max(0, Math.min(255, b)); rgba[o + 3] = Math.round(a * 255);
}

// ---------- a caixa da casa (com uma folga) ----------
let x0 = W, y0 = H, x1 = 0, y1 = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rgba[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
const F = 14;
x0 = Math.max(0, x0 - F); y0 = Math.max(0, y0 - F); x1 = Math.min(W - 1, x1 + F); y1 = Math.min(H - 1, y1 + F);
const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
const corte = { left: x0, top: y0, width: cw, height: ch };
const casa = sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract(corte);
const midia = path.join(raiz, 'public/media');
const G = 2; // a imagem tem ~900 px de casa: dobra com lanczos e um fio de nitidez para a tela 2x
await casa.clone().resize(cw * G, ch * G, { kernel: 'lanczos3' }).sharpen({ sigma: 0.7, m1: 0.6, m2: 1.2 }).webp({ quality: 84, alphaQuality: 92, effort: 6 }).toFile(path.join(midia, 'casa-hero.webp'));
await casa.clone().resize(900, null, { kernel: 'lanczos3' }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(path.join(midia, 'casa-hero-900.webp'));
await casa.clone().png().toFile(path.join(raiz, 'fonte/originais/casa-hero-recorte.png'));

// ---------- os mapas ----------
const prof = new Float32Array(W * H), marca = new Float32Array(W * H), balanco = new Float32Array(W * H);
const noRet = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const k = y * W + x, i = k * 3, r = px[i], g = px[i + 1], b = px[i + 2];
  if (fundo[k]) { prof[k] = -1; continue; }
  let d = 0.45; // a fachada
  if (y < 258) d = 0.16 + 0.4 * Math.max(0, (y - 139) / 117);          // o telhado: a cumeeira longe, o beiral perto
  else if (y < 286) d = 0.52;                                           // o beiral por baixo
  if (x >= 466 && x <= 617 && y >= 276 && y <= 628) d = 0.5;           // o painel de madeira, um passo à frente
  if (y >= 392 && y <= 446 && x >= 602 && x <= 982) d = 0.52;           // a grade da sacada
  if (y >= 440 && y <= 462 && ((x >= 318 && x <= 466) || (x >= 598 && x <= 1056))) d = 0.56; // as lajes
  if (JANELAS.some((j) => noRet(j, x, y)) && !(y >= 392 && y <= 446 && x >= 602)) d = 0.41;   // o vidro, para dentro
  const verde = g > r + 8 && g > b + 14;
  if (y > 612 && !verde) d = Math.max(d, 0.5 + 0.5 * Math.min(1, (y - 612) / 60)); // degraus e calçada
  if (verde && y > 520) d = 0.7 + 0.3 * Math.min(1, Math.max(0, (y - 560) / 110)); // plantas e gramado: o mais perto
  prof[k] = d;
  // painéis: o azul fundo dentro do telhado; janelas: a luz quente dentro dos retângulos
  if (y < 258 && b > r + 28 && b > g + 10) marca[k] = 1;
  else if (JANELAS.some((j) => noRet(j, x, y)) && r > 150 && g > 128 && r >= b) marca[k] = 1;
  if (verde && y < GRAMA_Y + 6 && y > 520) balanco[k] = Math.min(1, Math.max(0, (GRAMA_Y + 6 - y) / 55));
}
// o fundo herda a profundidade do vizinho mais próximo (a borda da casa não estica ao deslocar)
for (let passo = 0; passo < 40; passo++) {
  const novo = new Float32Array(prof);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; if (prof[k] >= 0) continue;
    let s = 0, n = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = prof[Y * W + X]; if (v >= 0) { s += v; n++; } }
    if (n) novo[k] = s / n;
  }
  prof.set(novo);
}
const mapas = Buffer.alloc(W * H * 3);
for (let k = 0; k < W * H; k++) { mapas[k * 3] = Math.round(255 * Math.max(0, prof[k] < 0 ? 0.45 : prof[k])); mapas[k * 3 + 1] = Math.round(255 * marca[k]); mapas[k * 3 + 2] = Math.round(255 * balanco[k]); }
// cada canal com o seu desfoque: a profundidade bem lisa, as marcas quase nítidas, o balanço liso
const canal = async (c, sigma) => sharp(mapas, { raw: { width: W, height: H, channels: 3 } }).extract(corte).extractChannel(c).blur(sigma).raw().toBuffer();
const [cr, cg, cb] = await Promise.all([canal(0, 7), canal(1, 0.8), canal(2, 4)]);
const MW = Math.round(cw * 0.75), MH = Math.round(ch * 0.75);
// o clarão em volta das janelas mora no mesmo canal das marcas, na metade de baixo dos valores (o shader lê a marca
// acima de ~0,6 e o clarão abaixo): é o desfoque largo só das janelas, sem os painéis (a linha do telhado é 27% da altura)
const linha = Math.round(ch * 0.27);
const soJanelas = Buffer.from(cg);
soJanelas.fill(0, 0, linha * cw);
const halo = await sharp(soJanelas, { raw: { width: cw, height: ch, channels: 1 } }).blur(15).raw().toBuffer();
const junto = Buffer.alloc(cw * ch * 3);
for (let k = 0; k < cw * ch; k++) {
  junto[k * 3] = cr[k];
  junto[k * 3 + 1] = k >= linha * cw ? Math.max(cg[k], Math.min(115, Math.round(halo[k] * 0.5))) : cg[k];
  junto[k * 3 + 2] = cb[k];
}
await sharp(junto, { raw: { width: cw, height: ch, channels: 3 } }).resize(MW, MH).png({ compressionLevel: 9 }).toFile(path.join(midia, 'casa-hero-mapas.png'));

console.log(`casa-hero: ${cw * G} × ${ch * G} (corte ${x0},${y0} ${cw} × ${ch}), mapas ${MW} × ${MH}`);
if (prova) {
  await casa.clone().flatten({ background: '#f4efe6' }).png().toFile(path.join(prova, 'casa-prova-bege.png'));
  await casa.clone().flatten({ background: '#08193a' }).png().toFile(path.join(prova, 'casa-prova-escuro.png'));
  await sharp(path.join(midia, 'casa-hero-mapas.png')).resize(cw, ch).png().toFile(path.join(prova, 'casa-prova-mapas.png'));
}
