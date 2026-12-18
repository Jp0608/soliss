// O hero em movimento, fora a entrada (motion/abertura.js) e a rolagem (motion/passagem.js):
// - o mouse, amaciado, mexe direto em poucas peças (só transformação, nada de variável de CSS na cena: mudar uma
//   variável lá em cima refaria o estilo do hero inteiro a cada quadro): as quatro peças de interface, cada uma na sua
//   profundidade, o clarão do sol, o leque dos raios e a luz que segue o cursor; a casa recebe o mesmo movimento como câmera
//   (motion/casa.js);
// - passar o mouse na casa acende os painéis e faz o brilho varrer o telhado de novo;
// - a rolagem inclina a câmera um pouco enquanto o texto sobe.
// Só roda com o hero na tela. No toque não há mouse: a casa fica com o vaivém lento dela e a rolagem.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hoverDeVerdade } from './rolando.js';

export function criarHero({ hero, casa, huds, reduzido }) {
  const cena = hero.querySelector('[data-cena]');
  const figura = hero.querySelector('[data-casa]');
  if (!cena || reduzido) return;
  const e = casa.estado;
  const sol = hero.querySelector('.hero__sol'), luz = hero.querySelector('.hero__luz'), raios = hero.querySelector('.hero__raios');
  const pares = (huds?.lista || []).map((h) => ({ el: h.par, prof: h.prof }));

  // ---------- o mouse ----------
  let alvoX = 0, alvoY = 0, x = 0, y = 0, rodando = false, naTela = true, larg = innerWidth, alto = innerHeight;
  function passo() {
    x += (alvoX - x) * 0.07; y += (alvoY - y) * 0.07;
    for (const p of pares) p.el.style.transform = `translate3d(${(x * p.prof * -15).toFixed(2)}px, ${(y * p.prof * -11).toFixed(2)}px, 0)`;
    if (sol) sol.style.transform = `translate3d(${(x * -22).toFixed(2)}px, ${(y * -14).toFixed(2)}px, 0)`;
    if (raios) raios.style.transform = `translate3d(${(x * -14).toFixed(2)}px, ${(y * -9).toFixed(2)}px, 0) rotate(${(x * 5).toFixed(3)}deg)`;
    if (luz) luz.style.transform = `translate3d(${(x * 0.34 * larg).toFixed(1)}px, ${(y * 0.26 * alto).toFixed(1)}px, 0)`;
    e.camX = x; e.camY = y * 0.8;
    rodando = naTela && (Math.abs(alvoX - x) > 0.0006 || Math.abs(alvoY - y) > 0.0006);
    if (rodando) requestAnimationFrame(passo);
  }
  const anda = () => { if (!rodando && naTela) { rodando = true; requestAnimationFrame(passo); } };
  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (ev) => {
      if (!naTela || ev.pointerType === 'touch') return;
      alvoX = (ev.clientX / larg) * 2 - 1;
      alvoY = (ev.clientY / alto) * 2 - 1;
      anda();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { alvoX = 0; alvoY = 0; anda(); });
    addEventListener('resize', () => { larg = innerWidth; alto = innerHeight; }, { passive: true });
  }
  new IntersectionObserver(([i]) => { naTela = i.isIntersecting; }, { rootMargin: '40px' }).observe(hero.querySelector('[data-palco]'));

  // ---------- a casa responde ao mouse em cima dela: os painéis acendem e o brilho passa ----------
  if (figura) {
    const corpo = figura.querySelector('.casa__corpo');
    let dentro = false, r = null;
    // a caixa da casa é lida uma vez por entrada do mouse na cena (e quando a página rola), não a cada movimento
    const caixa = () => { r = corpo.getBoundingClientRect(); };
    cena.addEventListener('pointerenter', caixa, { passive: true });
    addEventListener('scroll', () => { r = null; }, { passive: true });
    addEventListener('resize', () => { r = null; }, { passive: true });
    const sobre = (ev) => {
      if (!r) caixa();
      const d = hoverDeVerdade(ev) && ev.clientX > r.left + r.width * 0.08 && ev.clientX < r.right - r.width * 0.08 && ev.clientY > r.top && ev.clientY < r.bottom;
      if (d === dentro) return;
      dentro = d;
      gsap.to(e, { toque: d ? 1 : 0, duration: d ? 0.5 : 0.9, ease: 'power2.out', overwrite: 'auto' });
      if (d && e.varre >= 1.35) casa.varrer(1300);
    };
    cena.addEventListener('pointermove', sobre, { passive: true });
    cena.addEventListener('pointerleave', () => { if (dentro) { dentro = false; gsap.to(e, { toque: 0, duration: 0.9, overwrite: 'auto' }); } });
  }

  // ---------- a rolagem: a câmera sobe um pouco enquanto o texto sai ----------
  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: 'bottom top',
    onUpdate: (self) => { e.rolagem = -Math.min(1, self.progress * 2.4) * 1.1; },
  });
}
