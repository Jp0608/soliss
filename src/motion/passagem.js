// A passagem do hero para os números: a cena do hero vira um cartão no começo da seção dos números (no mercado,
// container transform: a janela fecha em volta da cena parada até o tamanho de um cartão). Tudo é função da rolagem:
// parada, cada posição é sempre o mesmo quadro, e voltar desfaz na mesma medida.
// - O palco do hero fica preso. O texto sobe com a página o tempo todo e passa por baixo do topo; a janela só começa
//   a fechar depois de --hero-texto de rolagem, quando ele já vai alto.
// - A abertura dos números sobe por baixo do hero (numeros.css) e fica presa junto. A cena fecha em linha reta da tela
//   cheia até o lugar do cartão (.numeros__cartao, medido), com o canto chegando ao dos cartões da página, e o azul da
//   seção aparece em volta.
// - A peça principal (o Patch) vai da pose de repouso (--repouso-* no CSS) até o meio do cartão, em pé e inteira, no
//   tamanho que cabe nele. Serve a qualquer peça: é uma imagem de fundo transparente numa caixa, e nada aqui depende
//   do desenho dela.
// - O título da seção sobe colado na borda de baixo da cena e para embaixo do cartão. As duas seções soltam juntas, e
//   o cartão segue com a página.
// O topo: sobre o hero ele não tem fundo (o claro atrás dele é a faixa da cena) e a marca e o menu ficam em
// escuro (data-claro). A fita clareia quando o verde aparece, e o topo fica verde quando a cena já desceu
// da linha de baixo dele.
// A peça é a casa (não tem cara): o parâmetro cara é opcional.
//
// O passeio, antes de a janela fechar. O trecho preso do hero é longo de propósito (--hero-texto): a cena inteira fica
// à vista enquanto as informações aparecem, e a borda só começa a fechar depois da última.
// - o texto sobe e sai (acompanha a rolagem);
// - a casa vai para o meio do espaço que ele deixou e cresce até onde ela e as peças de interface cabem na tela
//   (forma presa à rolagem: voltar desfaz na mesma medida);
// - em quatro marcos, uma peça de interface por vez: nas telas largas ela ganha o destaque (as outras recuam); nas
//   estreitas é aí que ela aparece (motion/hud.js). A casa responde junto: o brilho nos painéis, a luz que atravessa
//   o telhado como o sol no dia, as janelas mais quentes. O texto das peças entra por marco, com duração fixa;
// - um último trecho com tudo à vista, e então a passagem.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import gsap from 'gsap';
import { hoverDeVerdade } from './rolando.js';

// a peça no cartão (deitado, na proporção da casa): a altura (em frações da do cartão), a largura máxima (da largura
// dele) e onde fica o meio dela (da altura dele)
const ALTO = 0.88;
const LARGO = 0.9;
const MEIO = 0.53;
// a peça entra na janela logo no começo (o caminho dela sai rápido e assenta devagar), em vez de ficar cortada pela
// borda que fecha até quase o fim
const ENTRA = (t) => 1 - (1 - t) * (1 - t);
const mistura = (a, b, t) => a + (b - a) * t;
const lim = (v) => Math.min(1, Math.max(0, v));
const suave = (t) => t * t * (3 - 2 * t);
// o passeio, em frações do trecho antes da passagem: de onde até onde a casa vai para o meio, os marcos das quatro
// peças e o ponto em que o destaque solta (tudo à vista antes de a janela fechar)
const CENTRA = [0.08, 0.34];
const MARCOS = [0.36, 0.5, 0.64, 0.78];
const SOLTA = 0.92;
const CRESCE = 1.22; // o quanto a casa pode crescer no passeio

export function criarPassagem({ hero, numeros, cara, topo, corTopo, casa, huds, reduzido }) {
  const palco = hero.querySelector('[data-palco]');
  const cena = hero.querySelector('[data-cena]');
  const texto = hero.querySelector('[data-hero-texto]');
  const peca = hero.querySelector('[data-mascote]');
  const trilho = numeros.querySelector('[data-numeros-trilho]');
  const alvo = numeros.querySelector('[data-numeros-cartao]');
  const palcoNumeros = alvo.parentElement;
  const titulo = numeros.querySelector('[data-numeros-titulo]');
  const pulso = hero.querySelector('.casa__pulso');
  const estado = casa?.estado;

  // ---------- as medidas (refeitas a cada refresh do ScrollTrigger), em px do palco do hero ----------
  let m, g = 0;
  function mede() {
    const W = palco.clientWidth, H = palco.clientHeight;
    // o cartão: os dois palcos ficam presos no alto da tela ao mesmo tempo, então a conta é a da posição dele no
    // palco dos números (que não muda com a rolagem)
    const a = alvo.getBoundingClientRect(), pn = palcoNumeros.getBoundingClientRect(), ph = palco.getBoundingClientRect();
    const Q = { x: a.left - ph.left, y: a.top - pn.top, w: a.width, h: a.height };
    // a peça: a caixa dela sem transformação, a pose de repouso (frações da caixa) e a do fim, no meio do cartão
    const L = peca.offsetLeft, T = peca.offsetTop, w = peca.offsetWidth, h = peca.offsetHeight;
    const cs = getComputedStyle(peca);
    const v = (n) => parseFloat(cs.getPropertyValue(n)) || 0;
    const s = Math.min((ALTO * Q.h) / h, (LARGO * Q.w) / w);
    // o passeio: a casa (o miolo dela: as pontas do gramado podem sair da tela) e as peças de interface, juntas, no
    // meio do espaço livre abaixo do topo, no maior tamanho que cabe
    const alto = topo?.offsetHeight || 0;
    let x0 = w * 0.09, x1 = w * 0.91, y0 = 0, y1 = h * 1.03;
    for (const hud of huds?.lista || []) {
      const el = hud.el;
      if (!el.offsetWidth) continue; // escondida neste tamanho de tela
      x0 = Math.min(x0, el.offsetLeft); x1 = Math.max(x1, el.offsetLeft + el.offsetWidth);
      y0 = Math.min(y0, el.offsetTop); y1 = Math.max(y1, el.offsetTop + el.offsetHeight);
    }
    const folga = W < 761 ? 8 : 22;
    // nas telas estreitas há uma peça no canto de cima à direita, onde a fita do topo desce além do fio: o espaço
    // livre começa abaixo da ponta dela
    const fita = W < 1101 ? (topo?.querySelector('.fita')?.offsetHeight || alto) : alto;
    const cima = Math.max(alto, fita) + (W < 761 ? 8 : 18);
    const livre = { x: folga, y: cima, w: W - 2 * folga, h: H - cima - (W < 761 ? 14 : 18) };
    const sp = reduzido ? 1 : Math.max(0.6, Math.min(CRESCE, livre.w / (x1 - x0), livre.h / (y1 - y0)));
    const passeio = reduzido ? { x: 0, y: 0, s: 1 } : {
      s: sp,
      x: livre.x + livre.w / 2 - (L + w / 2) - ((x0 + x1) / 2 - w / 2) * sp,
      y: livre.y + livre.h / 2 - (T + h / 2) - ((y0 + y1) / 2 - h / 2) * sp,
    };
    casa?.escala(sp);
    m = {
      W, H, Q, raio: parseFloat(getComputedStyle(alvo).borderTopLeftRadius) || 0, alto,
      de: { x: v('--repouso-x') * w, y: v('--repouso-y') * h, giro: v('--repouso-giro') },
      passeio, fecha: trilho.offsetHeight - palcoNumeros.offsetHeight, // a rolagem da passagem, em px
      para: { x: Q.x + Q.w / 2 - (L + w / 2), y: Q.y + Q.h * MEIO - (T + h / 2), s },
    };
  }

  // ---------- a pose da peça: do repouso ao passeio (p, de 0 a 1) e do passeio ao cartão (g, de 0 a 1) ----------
  let p = 0, pose = '';
  function posa() {
    const { de, passeio, para } = m;
    const u = ENTRA(g);
    const x = mistura(mistura(de.x, passeio.x, p), para.x, u), y = mistura(mistura(de.y, passeio.y, p), para.y, u);
    const sc = mistura(mistura(1, passeio.s, p), para.s, u), giro = mistura(de.giro, 0, Math.max(p, u));
    const nova = p === 0 && g === 0 ? '' : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${giro.toFixed(3)}deg) scale(${sc.toFixed(5)})`;
    if (nova !== pose) { pose = nova; peca.style.transform = nova; } // sem pose: a de repouso do CSS
  }

  // ---------- o passeio: f é a fração do trecho antes da passagem ----------
  let passoAtual = -1, soltou = false;
  function passeia(f) {
    p = reduzido ? 0 : suave(lim((f - CENTRA[0]) / (CENTRA[1] - CENTRA[0])));
    posa();
    let n = 0;
    while (n < MARCOS.length && f >= MARCOS[n]) n++;
    const solta = f >= SOLTA;
    if (n === passoAtual && solta === soltou) return;
    passoAtual = n; soltou = solta;
    huds?.passo(n, solta);
    if (!estado || reduzido) return;
    // a casa responde à peça da vez
    const foco = solta ? 0 : n;
    gsap.to(estado, { toque: foco === 1 ? 1 : 0, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
    if (foco === 1 && estado.varre >= 1.35) casa.varrer(1500);
    gsap.to(estado, { luzX: foco === 2 ? 0.78 : 0.24, duration: foco === 2 ? 2.2 : 1.2, ease: 'sine.inOut', overwrite: 'auto' });
    gsap.to(estado, { calor: foco === 3 ? 1 : 0, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
    if (foco === 4 && pulso) gsap.fromTo(pulso, { scale: 1.9 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
  }

  // ---------- um quadro da passagem: tudo sai de g (0 na tela cheia, 1 no cartão) ----------
  let some = -1;
  function quadro(e) {
    g = e;
    const { W, H, Q } = m;
    // a janela: cada borda anda em linha reta até a do cartão, e o canto chega ao dos cartões
    if (g > 0) {
      const t = Q.y * g, l = Q.x * g, r = (W - Q.x - Q.w) * g, b = (H - Q.y - Q.h) * g;
      cena.style.clipPath = `inset(${t.toFixed(2)}px ${r.toFixed(2)}px ${b.toFixed(2)}px ${l.toFixed(2)}px round ${(m.raio * g).toFixed(2)}px)`;
    } else {
      cena.style.clipPath = '';
    }
    posa();
    // as peças de interface e o ponto dos painéis somem conforme a janela fecha (a opacidade direto nas duas peças,
    // sem variável de CSS na cena) e deixam de pegar o mouse
    const o = Math.round(lim(1 - g * 3.4) * 100) / 100;
    if (o !== some) {
      some = o;
      if (huds?.caixa) huds.caixa.style.opacity = o === 1 ? '' : String(o);
      if (pulso) pulso.style.opacity = o === 1 ? '' : String(o);
      cena.toggleAttribute('data-fechando', g > 0.25);
    }
    // o título vem colado na borda de baixo da cena: sempre no azul, nunca por baixo dela
    titulo.style.transform = g < 1 ? `translate3d(0, ${((H - Q.y - Q.h) * (1 - g)).toFixed(2)}px, 0)` : '';
    // o topo: a fita clareia com o azul aparecendo; o fundo fica azul quando a cena desce da linha de baixo dele
    topo?.toggleAttribute('data-fita-clara', g > 0);
    // sobre o hero claro, a marca e o menu ficam em escuro até a borda de cima da cena passar por eles
    topo?.toggleAttribute('data-claro', g < 1 && Q.y * g < m.alto * 0.42);
    const nav = g >= 1 || Q.y * g >= m.alto ? 'marca' : 'transparente';
    if (numeros.dataset.nav !== nav) { numeros.dataset.nav = nav; corTopo?.(); }
    if (g < 1 && feliz) { feliz = false; cara?.expressao('normal'); }
  }

  // ---------- o cartão formado sorri com o mouse em cima, como o da garantia ----------
  let feliz = false;
  const sorri = (ev) => { if (g >= 1 && !feliz && hoverDeVerdade(ev)) { feliz = true; cara?.expressao('feliz'); } };
  cena.addEventListener('pointerenter', sorri);
  cena.addEventListener('pointermove', sorri);
  cena.addEventListener('pointerleave', () => { if (feliz) { feliz = false; cara?.expressao('normal'); } });

  // ---------- a rolagem: o texto pelo trecho preso do hero, a janela pelo dos números ----------
  // (no movimento reduzido a janela não anda: corta do começo para o fim no meio do trecho)
  mede();
  quadro(0);
  if (huds) huds.aoTrocar = () => ScrollTrigger.refresh();
  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: () => `+=${hero.offsetHeight - palco.offsetHeight}`,
    onRefresh: (self) => { mede(); sobe(self); }, onUpdate: sobe,
  });
  function sobe(self) {
    const anda = self.progress * (self.end - self.start);
    // o texto acompanha a página até sair por cima (depois disso não precisa mais andar)
    texto.style.transform = `translate3d(0, ${(-Math.min(anda, m.H * 1.2)).toFixed(2)}px, 0)`;
    const antes = Math.max(1, self.end - self.start - m.fecha);
    passeia(anda / antes);
  }
  const fecha = (self) => quadro(reduzido ? (self.progress >= 0.5 ? 1 : 0) : self.progress);
  const st = ScrollTrigger.create({
    trigger: trilho, start: 'top top', end: () => `+=${trilho.offsetHeight - palcoNumeros.offsetHeight}`,
    onRefresh: (self) => { mede(); fecha(self); },
    onUpdate: fecha,
  });
  return { st, mede };
}
