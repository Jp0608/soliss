// Rodapé: a marca gigante de margem a margem. As duas metades ("SOL" e "ISS") chegam das bordas presas à rolagem e,
// quando se encontram, o sol nasce atrás do S (por marco, com um pequeno exagero de escala); rolando de
// volta, ele se põe. O mascote do último cartão olha o cursor.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { criarRosto } from './rosto.js';

export function criarRodape({ reduzido }) {
  const rodape = document.querySelector('[data-rodape]');
  if (!rodape) return;
  const logo = rodape.querySelector('[data-logo]');
  const [esq, dir] = logo.querySelectorAll('[data-metade]');
  const sol = logo.querySelector('[data-sol]');
  const fig = rodape.querySelector('[data-mascote-rodape]');
  if (fig) criarRosto(fig, { tela: 'frente', reduzido });

  // o tamanho da letra sai da largura: mede a palavra a 100 px e escala até a largura da linha
  function ajusta() {
    logo.style.setProperty('--tam', '100px');
    const w = esq.offsetWidth + dir.offsetWidth;
    if (w) logo.style.setProperty('--tam', `${((100 * logo.clientWidth) / w).toFixed(2)}px`);
  }
  ajusta();
  document.fonts?.ready.then(() => { ajusta(); ScrollTrigger.refresh(); });
  addEventListener('resize', ajusta);

  if (reduzido) return;

  // o CSS dá a pose do sol em propriedades soltas (translate, rotate), que valem sem JS; o GSAP as absorve no
  // transform dele, então a pose passa para ele explícita, com o centro em porcentagem (a letra muda de tamanho)
  const giro = parseFloat(getComputedStyle(sol).rotate) || 0;
  gsap.set(sol, { x: 0, y: 0, xPercent: -50, yPercent: -50, rotation: giro, scale: 0.4, opacity: 0 });

  let colado = false;
  function cola(sim) {
    if (sim === colado) return;
    colado = sim;
    gsap.killTweensOf(sol);
    if (sim) gsap.fromTo(sol, { scale: 2.4, rotation: giro - 40, opacity: 0 }, { scale: 1, rotation: giro, opacity: 1, duration: 0.62, ease: 'back.out(2.4)' });
    else gsap.to(sol, { scale: 0.4, rotation: giro + 30, opacity: 0, duration: 0.22, ease: 'power2.in' });
  }

  gsap.timeline({
    scrollTrigger: {
      trigger: logo, start: 'top bottom', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
      onUpdate: (st) => { if (st.progress > 0.97) cola(true); else if (st.progress < 0.9) cola(false); },
      onRefresh: (st) => cola(st.progress > 0.97),
    },
  })
    .fromTo(esq, { x: () => -innerWidth * 0.55 }, { x: 0, ease: 'none' }, 0)
    .fromTo(dir, { x: () => innerWidth * 0.55 }, { x: 0, ease: 'none' }, 0);
}
