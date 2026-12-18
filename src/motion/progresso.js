// A barra de progresso da história: o fio verde no alto da tela acompanha a rolagem (scaleX, escrito num quadro só) e
// cada capítulo (as seções com .capitulo e o orçamento) ganha um ponto que acende quando ele chega ao meio da tela.
// Some sobre o hero, que já tem a sua cena.
const CAPITULOS = ['#susto', '#consertos', '#entregues', '#servicos', '#orcamento'];

export function criarProgresso({ lenis }) {
  const barra = document.querySelector('[data-progresso]');
  if (!barra) return;
  const fio = barra.querySelector('.progresso__fio');
  const hero = document.querySelector('.hero');
  const secoes = CAPITULOS.map((s) => document.querySelector(s)).filter(Boolean);
  const pontos = secoes.map(() => {
    const p = document.createElement('i');
    p.className = 'progresso__ponto';
    barra.append(p);
    return p;
  });
  let inicios = [], total = 1, pedido = false, ultimo = -1;

  function mede() {
    total = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    inicios = secoes.map((s) => s.getBoundingClientRect().top + scrollY);
    pontos.forEach((p, i) => { p.style.left = `${Math.min(99, (inicios[i] / total) * 100)}%`; });
    ultimo = -1;
    quadro();
  }
  function quadro() {
    pedido = false;
    const y = scrollY;
    const p = Math.round(Math.min(1, y / total) * 1000) / 1000;
    if (p === ultimo) return;
    ultimo = p;
    fio.style.transform = `scaleX(${p})`;
    barra.classList.toggle('is-on', !hero || hero.getBoundingClientRect().bottom < innerHeight * 0.5);
    pontos.forEach((pt, i) => pt.classList.toggle('is-on', y + innerHeight * 0.5 >= inicios[i]));
  }
  const pede = () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } };
  if (lenis) lenis.on('scroll', pede);
  addEventListener('scroll', pede, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(mede));
  addEventListener('load', mede);
  new ResizeObserver(() => requestAnimationFrame(mede)).observe(document.body);
  mede();
}
