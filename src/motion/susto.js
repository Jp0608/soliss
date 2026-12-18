// Capítulo 1, o susto do mês: a seção alta com o palco preso. A rolagem (p, de 0 a 1) anda só forma, escrita direto no
// elemento por transform e opacity: as barras do consumo crescem, o total engorda, o sol nasce atrás da conta, o céu
// esquenta e, no fim, as barras e o total encolhem e ficam verdes. As frases trocam por marco (a linha sobe de dentro da
// máscara, com duração fixa), e cada marco tem o seu golpe: o carimbo "Chegou", as moedas fugindo da conta, o selo do
// sol. Fora da tela, nada roda. Com movimento reduzido (ou sem JS), a seção fica solta e no estado final (CSS).
import gsap from 'gsap';

const MARCOS = [0, 0.22, 0.46, 0.7]; // onde cada frase entra
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const faixa = (p, a, b) => lim((p - a) / (b - a));
const suave = (t) => t * t * (3 - 2 * t);

export function criarSusto({ lenis, reduzido }) {
  const secao = document.querySelector('.susto');
  if (!secao || reduzido) return;
  const frases = [...secao.querySelectorAll('.susto__frase')];
  const linhas = frases.map((f) => [...f.querySelectorAll('.linha > span')]);
  const pontos = [...secao.querySelectorAll('.susto__pontos li')];
  const fim = secao.querySelector('[data-susto-fim]');
  const conta = secao.querySelector('[data-conta]');
  const sol = secao.querySelector('.susto__sol');
  const ceu = secao.querySelector('.susto__ceu');
  const barras = [...secao.querySelectorAll('.susto__barras span')];
  const verdes = barras.map((b) => b.lastElementChild);
  const valor = secao.querySelector('.susto__valor');
  const valorVerde = valor.lastElementChild;
  const carimbo = secao.querySelector('[data-carimbo]');
  const selo = secao.querySelector('[data-selo]');
  const moedas = [...secao.querySelectorAll('[data-moedas] i')];
  let perto = false, marco = -1, ultimo = -1;
  gsap.set(linhas.flat(), { yPercent: 105, opacity: 0 });

  function frase(n) {
    if (n === marco) return;
    const antes = marco;
    marco = n;
    if (antes >= 0) {
      gsap.getTweensOf(linhas[antes]).forEach((t) => t.kill());
      gsap.to(linhas[antes], { yPercent: -105, opacity: 0, duration: 0.35, ease: 'power2.in', stagger: 0.03 });
    }
    gsap.getTweensOf(linhas[n]).forEach((t) => t.kill());
    gsap.fromTo(linhas[n], { yPercent: 105, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: antes >= 0 ? 0.18 : 0 });
    pontos.forEach((pt, i) => pt.classList.toggle('is-on', i <= n));
    fim.classList.toggle('is-on', n === MARCOS.length - 1);
    golpe(n, n > antes);
  }

  // o golpe de cada marco: só na ida; na volta, desfaz sem festa
  function golpe(n, ida) {
    gsap.to(carimbo, n >= 0 && n < 3
      ? { opacity: 1, scale: 1, rotation: -16, duration: ida && n === 0 ? 0.5 : 0.25, ease: 'back.out(3)', overwrite: true }
      : { opacity: 0, scale: 1.3, duration: 0.25, ease: 'power2.in', overwrite: true });
    if (n === 1 && ida) {
      moedas.forEach((m, i) => {
        gsap.killTweensOf(m);
        const lado = i % 2 ? 1 : -1;
        gsap.timeline()
          .set(m, { opacity: 1, x: 0, y: 0, scale: 0.6, rotation: 0 })
          .to(m, { x: lado * (140 + i * 60), y: -(160 + i * 45), scale: 1, rotation: lado * 220, duration: 0.7, ease: 'power2.out', delay: i * 0.08 })
          .to(m, { y: '+=520', opacity: 0, rotation: '+=' + lado * 120, duration: 0.8, ease: 'power2.in' });
      });
    }
    gsap.to(selo, n === 3
      ? { opacity: 1, scale: 1, rotation: 10, duration: ida ? 0.8 : 0.3, ease: 'elastic.out(1, 0.55)', delay: ida ? 0.35 : 0, overwrite: true }
      : { opacity: 0, scale: 0, duration: 0.25, ease: 'power2.in', overwrite: true });
  }

  function quadro() {
    if (!perto) return;
    const r = secao.getBoundingClientRect();
    const p = lim(-r.top / Math.max(1, r.height - innerHeight));
    const q = Math.round(p * 2000) / 2000;
    if (q === ultimo) return;
    ultimo = q;
    let n = 0;
    MARCOS.forEach((m, i) => { if (p >= m) n = i; });
    frase(n);

    const cresce = suave(faixa(p, 0, 0.3));        // a conta pesa
    const nasce = suave(faixa(p, 0.4, 0.78));      // o sol sobe
    const alivia = suave(faixa(p, 0.62, 0.92));    // a conta encolhe e fica verde
    barras.forEach((b, i) => {
      const atraso = i * 0.03;
      const c = suave(faixa(p, atraso * 0.6, 0.3 + atraso));
      const a = suave(faixa(p, 0.62 + atraso * 0.5, 0.86 + atraso * 0.5));
      b.style.transform = `scaleY(${(0.35 + 0.65 * c - 0.68 * a).toFixed(4)})`;
      verdes[i].style.opacity = a.toFixed(3);
    });
    valor.style.transform = `scaleX(${(0.55 + 0.45 * suave(faixa(p, 0.18, 0.42)) - 0.75 * alivia).toFixed(4)})`;
    valorVerde.style.opacity = alivia.toFixed(3);
    sol.style.transform = `translate3d(0, ${((1 - nasce) * 90).toFixed(2)}vh, 0) rotate(${(p * 90).toFixed(2)}deg)`;
    ceu.style.opacity = (nasce * 0.85 + alivia * 0.15).toFixed(3);
    const treme = p < 0.46 ? Math.sin(p * 90) * 1.2 * cresce : 0;
    conta.style.transform = `translate3d(0, ${(-10 * nasce).toFixed(2)}px, 0) rotate(${(-5 + treme + 9 * alivia).toFixed(3)}deg) scale(${(1 + 0.04 * cresce - 0.04 * alivia).toFixed(4)})`;
  }

  new IntersectionObserver(([e]) => { perto = e.isIntersecting; quadro(); }, { rootMargin: '50% 0px' }).observe(secao);
  if (lenis) lenis.on('scroll', quadro);
  addEventListener('scroll', quadro, { passive: true });
  addEventListener('resize', () => { ultimo = -1; quadro(); });
  frase(0);
}
