// O topo: o fundo chapado acompanha a seção que passa embaixo dele (cada seção diz a cor em data-nav; os números mudam
// o deles durante a passagem do hero, motion/passagem.js); o menu abre com os links entrando em fila (um atraso curto entre
// eles, pelo CSS) e fecha de uma vez, fecha no Esc e no clique de um link, e prende o foco enquanto aberto; as âncoras rolam pelo Lenis.
export function criarTopo({ lenis }) {
  const html = document.documentElement;
  const topo = document.querySelector('[data-topo]');
  const menu = document.querySelector('[data-menu]');
  const abre = document.querySelector('[data-menu-abre]');
  if (!topo) return null;

  // ---------- a cor: a seção que está embaixo da linha de baixo do topo ----------
  // As seções são medidas uma vez (e de novo quando a página muda de tamanho): a cada rolagem é só uma comparação de
  // números, sem ler o layout.
  const secoes = [...document.querySelectorAll('[data-nav]')];
  let faixas = null, alto = 0;
  const mede = () => {
    const y0 = scrollY;
    alto = topo.offsetHeight;
    faixas = secoes.map((el) => { const r = el.getBoundingClientRect(); return { el, de: r.top + y0, ate: r.bottom + y0 }; });
  };
  function cor() {
    if (!faixas) mede();
    const y = (lenis ? lenis.scroll : scrollY) + alto;
    // a última da lista ganha: a seção de baixo sobe por cima da anterior
    const s = faixas.findLast((f) => f.de <= y && f.ate > y);
    const nova = s?.el.dataset.nav || 'escuro';
    if (topo.dataset.cor !== nova) topo.dataset.cor = nova;
  }
  const suja = () => { faixas = null; };
  if (lenis) lenis.on('scroll', cor); else addEventListener('scroll', cor, { passive: true });
  addEventListener('scroll', cor, { passive: true }); // a rolagem nativa (o dedo, a barra) também
  addEventListener('resize', () => { suja(); cor(); });
  new ResizeObserver(() => { suja(); requestAnimationFrame(cor); }).observe(document.body);
  cor();

  let aberto = false, antes = null;
  function alterna(estado) {
    aberto = estado;
    abre.setAttribute('aria-expanded', String(aberto));
    abre.querySelector('.so-leitor').textContent = aberto ? 'Fechar o menu' : 'Abrir o menu';
    html.classList.toggle('menu-aberto', aberto);
    if (aberto) {
      antes = document.activeElement;
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-aberto'));
      lenis?.stop();
      menu.querySelector('a')?.focus({ preventScroll: true });
    } else {
      menu.classList.remove('is-aberto');
      lenis?.start();
      setTimeout(() => { if (!aberto) menu.hidden = true; }, 320);
      if (antes && document.contains(antes)) antes.focus({ preventScroll: true });
    }
  }
  abre.addEventListener('click', () => alterna(!aberto));
  addEventListener('keydown', (e) => {
    if (!aberto) return;
    if (e.key === 'Escape') { e.preventDefault(); alterna(false); return; }
    if (e.key !== 'Tab') return;
    // o foco gira entre o botão de fechar e os links do menu
    const focaveis = [abre, ...menu.querySelectorAll('a[href], button')];
    const i = focaveis.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); focaveis[focaveis.length - 1].focus(); }
    else if (!e.shiftKey && i === focaveis.length - 1) { e.preventDefault(); focaveis[0].focus(); }
  });

  // âncoras: rolam pelo Lenis; o menu fecha antes
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const alvo = id === '#topo' ? document.body : document.querySelector(id);
    if (!alvo) return;
    e.preventDefault();
    if (aberto) alterna(false);
    // a folga acima do alvo: o scroll-margin-top dele, que o Lenis já desconta (o dos números é negativo: o pulo cai
    // com o cartão formado), ou 20 px
    const margem = parseFloat(getComputedStyle(alvo).scrollMarginTop) || 0;
    if (lenis) {
      // a viagem leva o tempo da distância (perto é rápido, longe não passa de 2 s), saindo e chegando macio
      const destino = id === '#topo' ? 0 : alvo.getBoundingClientRect().top + lenis.scroll - margem - (margem ? 0 : 20);
      const telas = Math.abs(destino - lenis.scroll) / Math.max(1, innerHeight);
      lenis.scrollTo(destino, { duration: Math.min(2, 0.75 + telas * 0.16), easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
    } else (id === '#topo' ? scrollTo({ top: 0, behavior: 'smooth' }) : alvo.scrollIntoView({ behavior: 'smooth' }));
  });
  return { cor };
}
