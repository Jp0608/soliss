// Lenis no relógio do GSAP. Sem Lenis com movimento reduzido. No toque, a rolagem é a nativa do aparelho (sem
// syncTouch): o script nunca briga com o dedo nem com a inércia do iOS.
import gsap from 'gsap';
import Lenis from 'lenis';

export const REDUZIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function criarScroll() {
  if (REDUZIDO) return null;
  // a roda desliza e assenta, sem tranco nas cenas presas, mas responde logo (a página não fica para trás do gesto)
  const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
