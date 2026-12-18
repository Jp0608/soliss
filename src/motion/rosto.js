// A cara do mascote, desenhada em código sobre a tela apagada da imagem. Os quatro cantos da tela de cada pose vêm de
// telas.js (escrito pelo fonte/imagens.mjs, em frações da imagem); a camada .rosto é encaixada neles por uma matriz
// afim, então a cara acompanha o giro e a inclinação da tela. Calma de propósito: os olhos seguem o cursor devagar e
// sem salto (no toque, olham para a frente), piscam uma vez de tempos em tempos, e a única expressão é a feliz (classe).
import gsap from 'gsap';
import { TELAS } from './telas.js';

export { TELAS };
const VB = { w: 100, h: 190 }; // o viewBox da cara: desenhada para uma tela em pé, de proporção perto de 1 : 1,9

// o retângulo w × h encaixado no quadrilátero da tela (px) pela matriz afim mais próxima dos quatro cantos: as bordas
// de cima e de baixo na média, as laterais na média, o centro no centro. Afim de propósito, sem a perspectiva de um
// matrix3d: as telas das poses são quase paralelogramos (o canto mais longe erra 1,4% da largura, na pose herói) e,
// com perspectiva, o Chrome pinta os traços do SVG finos demais (a sobrancelha do hero saía com 2 px em vez de 9).
// Tela de outra proporção (outro mascote: um tablet, uma TV, um relógio), mais de 10% longe da da cara: a cara cabe
// inteira no meio, sem esticar (sx, sy encolhem a largura ou a altura). Perto dela (as telas do Patch), preenche a tela.
function encaixa(w, h, [se, sd, id, ie]) {
  let ex = [(sd[0] - se[0] + id[0] - ie[0]) / 2, (sd[1] - se[1] + id[1] - ie[1]) / 2];
  let ey = [(ie[0] - se[0] + id[0] - sd[0]) / 2, (ie[1] - se[1] + id[1] - sd[1]) / 2];
  const cx = (se[0] + sd[0] + id[0] + ie[0]) / 4, cy = (se[1] + sd[1] + id[1] + ie[1]) / 4;
  const desvio = Math.hypot(...ey) / Math.hypot(...ex) / (VB.h / VB.w);
  if (desvio < 1 / 1.1) ex = ex.map((v) => v * desvio); // tela larga: a cara mais estreita que ela
  else if (desvio > 1.1) ey = ey.map((v) => v / desvio); // tela comprida: a cara mais baixa que ela
  return `matrix(${ex[0] / w},${ex[1] / w},${ey[0] / h},${ey[1] / h},${cx - (ex[0] + ey[0]) / 2},${cy - (ex[1] + ey[1]) / 2})`;
}

// o desenho da cara (os estilos estão em sections/hero.css, no bloco "a cara na tela")
const CARA = `<svg viewBox="0 0 100 190">
  <g class="rosto__olho rosto__olho--e"><g class="rosto__forma">
    <g class="rosto__pisca">
      <ellipse class="rosto__halo" cx="31" cy="76" rx="11" ry="15"/>
      <ellipse class="rosto__branco" cx="31" cy="76" rx="11" ry="15"/>
      <g class="rosto__mira"><ellipse class="rosto__pupila" cx="32" cy="79" rx="5.6" ry="7.6"/><circle class="rosto__brilho" cx="34.4" cy="75.6" r="1.7"/></g>
    </g>
    <path class="rosto__feliz" d="M20 80 Q31 63 42 80"/>
  </g></g>
  <g class="rosto__olho rosto__olho--d"><g class="rosto__forma">
    <g class="rosto__pisca">
      <ellipse class="rosto__halo" cx="69" cy="76" rx="11" ry="15"/>
      <ellipse class="rosto__branco" cx="69" cy="76" rx="11" ry="15"/>
      <g class="rosto__mira"><ellipse class="rosto__pupila" cx="70" cy="79" rx="5.6" ry="7.6"/><circle class="rosto__brilho" cx="72.4" cy="75.6" r="1.7"/></g>
    </g>
    <path class="rosto__feliz" d="M58 80 Q69 63 80 80"/>
  </g></g>
  <path class="rosto__sobrancelha rosto__sobrancelha--e" d="M19 53 Q29 45 41 51"/>
  <path class="rosto__sobrancelha rosto__sobrancelha--d" d="M58 50 Q70 41 81 49"/>
  <g class="rosto__boca">
    <path class="rosto__sorriso" d="M33 104 Q50 110 68 100 Q66 125 50 127 Q35 126 33 104Z"/>
    <ellipse class="rosto__o" cx="50" cy="114" rx="8" ry="10"/>
  </g>
</svg>`;

export function criarRosto(figura, { tela, reduzido = false }) {
  const rosto = figura.querySelector('[data-rosto]');
  // a cara: cada pose recebe uma cópia do desenho (CARA, abaixo). Se alguma figura já trouxer a cara no HTML (para a
  // primeira pintura), vale a dela
  if (!rosto.firstElementChild) rosto.innerHTML = CARA;
  const img = figura.querySelector('img');
  const q = TELAS[tela];
  const miras = rosto.querySelectorAll('.rosto__mira');
  const piscas = rosto.querySelectorAll('.rosto__pisca');
  let centro = { x: 0, y: 0 }; // centro da cara na tela, para a direção do olhar
  let largura = 1; // largura da tela em px, para o alcance do olhar

  function mapeia() {
    const W = img.clientWidth, H = img.clientHeight;
    if (!W || !H) return;
    const pts = [q.se, q.sd, q.id, q.ie].map(([x, y]) => [x * W, y * H]);
    // a camada tem o tamanho real da tela (raster nítido) e a matriz só gira e entorta
    largura = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    const w = Math.round(largura), h = Math.round((largura * VB.h) / VB.w);
    rosto.style.width = `${w}px`;
    rosto.style.height = `${h}px`;
    rosto.style.transform = encaixa(w, h, pts);
    mede();
  }
  function mede() {
    const r = img.getBoundingClientRect();
    const cx = (q.se[0] + q.sd[0] + q.id[0] + q.ie[0]) / 4, cy = (q.se[1] + q.sd[1] + q.id[1] + q.ie[1]) / 4;
    centro = { x: r.left + cx * r.width, y: r.top + cy * r.height * 0.8 };
  }
  new ResizeObserver(mapeia).observe(img);
  if (img.complete) mapeia(); else img.addEventListener('load', mapeia, { once: true });

  // ---------- o olhar ----------
  const ALCANCE = { x: 4, y: 4.6 }; // em unidades do viewBox
  const alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0 };
  let visivel = true;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fino) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const dx = e.clientX - centro.x, dy = e.clientY - centro.y;
      const dist = Math.hypot(dx, dy) || 1, forca = Math.min(1, dist / (largura * 3.2));
      alvo.x = (dx / dist) * forca * ALCANCE.x;
      alvo.y = (dy / dist) * forca * ALCANCE.y;
    }, { passive: true });
    // o cursor saiu da janela: os olhos voltam devagar para a frente
    document.documentElement.addEventListener('pointerleave', () => { alvo.x = 0; alvo.y = 0; });
  }
  addEventListener('scroll', mede, { passive: true });
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(figura);

  const tick = (t, dms) => {
    if (!visivel || reduzido) return;
    // segue numa curva só (sem mola, sem salto): ~63% do caminho em 0,2 s
    const k = 1 - Math.exp(-Math.min(dms, 50) / 200);
    atual.x += (alvo.x - atual.x) * k; atual.y += (alvo.y - atual.y) * k;
    const tr = `translate(${atual.x.toFixed(2)}px, ${atual.y.toFixed(2)}px)`;
    miras.forEach((m) => { m.style.transform = tr; });
  };
  gsap.ticker.add(tick);

  // ---------- piscar: uma vez só, de 3,6 a 7,2 s ----------
  // Web Animations, não GSAP: o olho fecha no próprio centro pelo CSS (transform-box: fill-box). O GSAP embute a
  // origem na matriz contando com a caixa do SVG inteiro e, somada ao fill-box, o olho fechava descendo até a boca.
  const PISCADA = [
    { transform: 'scaleY(1)', easing: 'cubic-bezier(0.55, 0.085, 0.68, 0.53)' }, // fecha em 80 ms (power2.in)
    { transform: 'scaleY(0.08)', offset: 0.38, easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)' }, // abre em 130 ms
    { transform: 'scaleY(1)' },
  ];
  let proxima;
  function pisca() {
    if (!reduzido && visivel && !rosto.classList.contains('is-feliz')) {
      piscas.forEach((p) => p.animate(PISCADA, { duration: 210 }));
    }
    proxima = setTimeout(pisca, 3600 + Math.random() * 3600);
  }
  proxima = setTimeout(pisca, 2600);

  // ---------- expressões ----------
  function expressao(nome) {
    rosto.classList.toggle('is-feliz', nome === 'feliz');
  }
  return {
    rosto,
    expressao,
    mapeia,
    parar() { clearTimeout(proxima); gsap.ticker.remove(tick); },
  };
}
