// A casa do hero, viva: um plano de WebGL por cima do <img> (sem biblioteca: um programa só), com a imagem recortada
// e os mapas que o fonte/render/casa-hero.mjs escreve (R profundidade, G painéis e janelas, B o balanço das plantas).
// O que o shader faz, tudo sobre a mesma foto:
// - profundidade: cada ponto desloca conforme a distância dele (o telhado para um lado, o jardim para o outro) quando
//   a câmera anda: com o mouse, com a rolagem e, parada, num vaivém bem lento;
// - painéis: um brilho que varre o telhado (na entrada, de tempos em tempos e ao passar o mouse) e um reflexo que
//   acompanha a luz;
// - janelas: apagadas no começo, acendem uma a uma e depois respiram de leve, com o clarão quente em volta (o clarão
//   vem pronto no mapa: são quatro leituras de textura por ponto, nada de laço);
// - plantas: balançam, mais na ponta que no pé;
// - luz: o lado de onde ela vem acompanha o mouse; na entrada a casa sai do frio e escuro para o sol.
// Sem WebGL (ou com movimento reduzido) fica o <img>, com as janelas acesas, e nada mais muda.
// As frações de tela abaixo (a linha entre telhado e fachada, as colunas das janelas) são as da imagem atual.
const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main() {
  vUv = (vec2(p.x, -p.y) * 0.5) * 1.08 + 0.5; // a tela é 8% maior que a imagem: a folga do deslocamento
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uCasa, uMapas;
uniform vec2 uCam;      // a câmera, de -1 a 1
uniform vec2 uLuzDe;    // de onde vem a luz, em frações da imagem
uniform float uTempo, uAcende, uVarre, uExpo, uToque, uCalor;

float aceso(float ordem) { return smoothstep(ordem * 0.15, ordem * 0.15 + 0.2, uAcende); }

void main() {
  // quatro leituras de textura por ponto, ao todo (o clarão das janelas já vem pronto no mapa):
  // a profundidade desloca a leitura (duas voltas: a segunda corrige a primeira)
  vec2 forca = uCam * vec2(0.014, 0.009);
  vec2 uv = vUv - (texture2D(uMapas, vUv).r - 0.47) * forca;
  vec3 m1 = texture2D(uMapas, uv).rgb;
  uv = vUv - (m1.r - 0.47) * forca;
  // as plantas balançam
  float planta = m1.b;
  uv.x += planta * (sin(uTempo * 1.25 + uv.x * 36.0 + uv.y * 9.0) * 0.0026 + sin(uTempo * 2.3 + uv.x * 70.0) * 0.0009);
  uv.y += planta * sin(uTempo * 1.7 + uv.x * 22.0) * 0.0008;

  vec2 fora = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  vec4 c = texture2D(uCasa, uv) * fora.x * fora.y; // cor já multiplicada pelo alfa
  float g = texture2D(uMapas, uv).g;
  vec3 cor = c.rgb;
  float telhado = 1.0 - step(0.27, uv.y);
  float marca = smoothstep(0.52, 0.86, g);              // os painéis (no telhado) e os vidros (na fachada)
  float halo = min(g * 2.2, 1.0) * (1.0 - marca) * (1.0 - telhado); // o clarão em volta dos vidros

  // ---------- as janelas ----------
  float janela = marca * (1.0 - telhado);
  float coluna = step(0.33, uv.x) + step(0.61, uv.x);  // 0 esquerda, 1 meio, 2 direita
  float baixo = step(0.6, uv.y);
  // a ordem em que acendem: a porta de baixo, a sala, o quarto de cima, a porta da sacada, e a lateral
  float ordem = baixo > 0.5 ? (coluna > 1.5 ? 1.0 : (coluna > 0.5 ? 0.0 : 5.0)) : (coluna > 1.5 ? 2.0 : (coluna > 0.5 ? 3.0 : 4.0));
  float on = aceso(ordem);
  float claro = dot(cor, vec3(0.3, 0.55, 0.15));
  vec3 apagada = claro * vec3(0.3, 0.37, 0.5) + 0.02 * c.a;
  float respira = 1.0 + 0.04 * sin(uTempo * 0.9 + ordem * 2.1) + 0.5 * sin(on * 3.1416) + 0.16 * uCalor;
  cor = mix(cor, mix(apagada, cor * respira, on), janela);
  cor += halo * smoothstep(0.1, 1.0, uAcende) * vec3(1.0, 0.66, 0.28) * (0.42 + 0.5 * uCalor) * c.a;

  // ---------- os painéis ----------
  float painel = marca * telhado;
  float eixo = uv.x * 0.92 + uv.y * 1.5;
  float d1 = (eixo - uVarre * 1.7 + 0.2) / 0.075;
  float d2 = (uv.x - uLuzDe.x) / 0.26;
  cor += painel * c.a * (exp(-d1 * d1) * vec3(0.8, 0.9, 1.0) * 0.62 + exp(-d2 * d2) * vec3(0.5, 0.72, 1.0) * 0.17
    + uToque * vec3(0.2, 0.42, 0.8) * 0.3 + 0.025 * sin(uTempo * 0.8 + uv.x * 64.0));

  // ---------- a luz ----------
  float lado = dot(uv - 0.5, uLuzDe - 0.5);
  cor *= 1.0 + 0.34 * lado;
  cor += max(lado, 0.0) * vec3(0.16, 0.1, 0.0) * c.a;
  cor = mix(cor * vec3(0.58, 0.66, 0.84), cor, uExpo);

  gl_FragColor = vec4(cor, c.a);
}`;

function programa(gl) {
  const sombra = (tipo, fonte) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sombra(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sombra(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'programa');
  return prog;
}

const carrega = (src) => new Promise((ok, erro) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => ok(img);
  img.onerror = () => erro(new Error(`não carregou: ${src}`));
  img.src = src;
});

export function criarCasa(figura, { reduzido } = {}) {
  // o que a entrada e o hero animam: acende (0 a 1, as janelas), varre (0 a 1, o brilho nos painéis), expo (a luz da
  // cena), toque (o azul dos painéis ao passar o mouse), calor (as janelas mais fortes) e a câmera (mouse, rolagem e entrada somados)
  const estado = { acende: 0, varre: -0.4, expo: 0, toque: 0, calor: 0, camX: 0, camY: 0, entraX: 0, entraY: 0, rolagem: 0, luzX: 0.24, luzY: 0.1 };
  const nada = { estado, viva: false, pronta: Promise.resolve(false), varrer() {}, para() {}, escala() {} };
  const tela = figura?.querySelector('[data-casa-tela]');
  const foto = figura?.querySelector('img');
  if (!tela || !foto || reduzido) return nada;
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return nada;

  let prog;
  try { prog = programa(gl); } catch { return nada; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uCasa', 'uMapas', 'uCam', 'uLuzDe', 'uTempo', 'uAcende', 'uVarre', 'uExpo', 'uToque', 'uCalor'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const textura = (img, unidade, multiplica) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unidade);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, multiplica);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  // ---------- o tamanho: o da caixa na tela, com a densidade limitada (no toque, 1,5) ----------
  // A tela nunca passa do tamanho da própria imagem (desenhar mais pontos que a foto tem não mostra nada a mais) e,
  // para segurar 60 quadros por segundo, a densidade cai um degrau sempre que os quadros começam a atrasar (mais de
  // 20 ms, um quadro perdido a 60 Hz); ela não volta a subir, para a imagem não ficar mudando.
  const fino = matchMedia('(pointer: fine)').matches;
  let teto = fino ? 2 : 1.5, antes = 0, lentos = 0, vistos = 0, aquece = 120, maior = 1, larguraFoto = 1840;
  function ritmo(agora) {
    const dt = agora - antes; antes = agora;
    if (dt > 250) return; // voltou de uma pausa
    if (aquece > 0) { aquece--; return; } // a entrada não conta
    vistos++;
    if (dt > 20) lentos++;
    if (vistos >= 50) {
      if (lentos > 14 && teto > 0.75) { teto = Math.max(0.75, teto - 0.25); medida = 0; }
      vistos = 0; lentos = 0;
    }
  }
  let medida = 0, cw = 0, ch = 0;
  function mede() {
    // o tamanho da caixa só é lido quando ela muda (ResizeObserver): nada de leitura de layout a cada quadro
    if (medida) return;
    medida = 1;
    const dpr = Math.min(devicePixelRatio || 1, teto) * maior;
    const k = Math.min(1, (larguraFoto * 1.08) / Math.max(1, cw * dpr));
    const w = Math.max(2, Math.round(cw * dpr * k)), h = Math.max(2, Math.round(ch * dpr * k));
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); }
  }
  new ResizeObserver(() => { cw = tela.clientWidth; ch = tela.clientHeight; medida = 0; }).observe(tela);
  cw = tela.clientWidth; ch = tela.clientHeight;

  // ---------- o quadro ----------
  let vivo = false, visivel = true, raf = 0, t0 = performance.now(), parado = false;
  let proximaVarrida = 0;
  function quadro(agora) {
    raf = 0;
    if (!vivo || !visivel || parado || document.hidden) return;
    const t = (agora - t0) / 1000;
    ritmo(agora);
    // de tempos em tempos, sozinho, o brilho passa de novo pelos painéis
    if (proximaVarrida && t > proximaVarrida && estado.varre >= 1.35) { api.varrer(); }
    mede();
    // a câmera parada tem um vaivém lento; o mouse, a rolagem e a entrada somam
    const cx = estado.camX + estado.entraX + Math.sin(t * 0.21) * 0.16;
    const cy = estado.camY + estado.entraY + estado.rolagem + Math.cos(t * 0.17) * 0.1;
    gl.uniform2f(u.uCam, cx, cy);
    gl.uniform2f(u.uLuzDe, estado.luzX + estado.camX * 0.3, estado.luzY);
    gl.uniform1f(u.uTempo, t);
    gl.uniform1f(u.uAcende, estado.acende);
    gl.uniform1f(u.uVarre, estado.varre);
    gl.uniform1f(u.uExpo, estado.expo);
    gl.uniform1f(u.uToque, estado.toque);
    gl.uniform1f(u.uCalor, estado.calor);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(quadro);
  }
  const acorda = () => { if (!raf && vivo && visivel && !parado && !document.hidden) raf = requestAnimationFrame(quadro); };

  // só desenha com a casa na tela e a aba à vista
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; acorda(); }, { rootMargin: '80px' }).observe(figura);
  document.addEventListener('visibilitychange', acorda);
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); vivo = false; figura.classList.remove('is-viva'); });

  // a varrida: o brilho atravessa os painéis (uma interpolação simples, sem depender do GSAP)
  let varrendo = 0;
  const api = {
    estado,
    get viva() { return vivo; },
    varrer(dura = 1500) {
      const ini = performance.now();
      cancelAnimationFrame(varrendo);
      const passo = (agora) => {
        const k = Math.min(1, (agora - ini) / dura);
        estado.varre = -0.3 + 1.7 * (k * k * (3 - 2 * k));
        if (k < 1) varrendo = requestAnimationFrame(passo);
        else proximaVarrida = (performance.now() - t0) / 1000 + 6 + Math.random() * 4;
      };
      varrendo = requestAnimationFrame(passo);
    },
    para(sim) { parado = sim; acorda(); },
    // a casa vai aparecer maior que a caixa dela (o passeio do hero aumenta a peça): a tela ganha os pontos a mais
    escala(v) { const n = Math.min(1.5, Math.max(1, v)); if (Math.abs(n - maior) > 0.02) { maior = n; medida = 0; } },
  };

  // ---------- as texturas: a imagem que o <img> escolheu (a menor no celular) e os mapas ----------
  const base = import.meta.env.BASE_URL;
  const daFoto = () => (foto.complete && foto.currentSrc ? Promise.resolve() : new Promise((ok) => { foto.addEventListener('load', ok, { once: true }); foto.addEventListener('error', ok, { once: true }); }));
  api.pronta = daFoto()
    .then(() => Promise.all([carrega(foto.currentSrc || foto.src), carrega(`${base}media/casa-hero-mapas.png`)]))
    .then(([casa, mapas]) => {
      larguraFoto = casa.naturalWidth || larguraFoto;
      textura(casa, 0, true);
      textura(mapas, 1, false);
      gl.uniform1i(u.uCasa, 0);
      gl.uniform1i(u.uMapas, 1);
      vivo = true;
      mede();
      quadro(performance.now()); // o primeiro quadro já desenhado antes de trocar a foto pela tela
      figura.classList.add('is-viva');
      return true;
    })
    .catch(() => false);
  return api;
}
