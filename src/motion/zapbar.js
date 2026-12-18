// A barra fixa do WhatsApp: aparece quando o hero acaba (ele já tem os botões dele, e no celular a barra cobriria as
// peças do passeio) e some enquanto o formulário do orçamento está na tela, para não ficar dois "zap" juntos.
export function criarZapbar() {
  const barra = document.querySelector('[data-zapbar]');
  const hero = document.querySelector('[data-hero]');
  const form = document.querySelector('[data-calc]');
  if (!barra || !hero || !('IntersectionObserver' in window)) { barra?.classList.add('is-on'); return; }
  let passouHero = false, noForm = false;
  const acerta = () => barra.classList.toggle('is-on', passouHero && !noForm);
  // o hero é alto (o passeio e a passagem): a barra entra quando o pé dele chega perto do pé da tela
  new IntersectionObserver(([e]) => { passouHero = e.boundingClientRect.bottom < innerHeight * 1.15; acerta(); }, { threshold: [0, 0.02, 0.05, 0.1, 0.2] }).observe(hero);
  addEventListener('scroll', () => { const p = hero.getBoundingClientRect().bottom < innerHeight * 1.15; if (p !== passouHero) { passouHero = p; acerta(); } }, { passive: true });
  if (form) new IntersectionObserver(([e]) => { noForm = e.isIntersecting; acerta(); }, { rootMargin: '0px 0px -25% 0px' }).observe(form);
}
