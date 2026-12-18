// Capítulo 3, entregues: as fichas sobem e ganham o selo "Entregue" quando chegam na tela (.is-visto, uma vez só), e a
// faixa de fotos só anda com a seção perto da tela (.is-perto liga a animação CSS do trilho).
export function criarEntregues() {
  const secao = document.querySelector('.entregues');
  if (!secao) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-visto');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -18% 0px' });
  secao.querySelectorAll('[data-ficha]').forEach((f) => io.observe(f));
  new IntersectionObserver(([e]) => secao.classList.toggle('is-perto', e.isIntersecting), { rootMargin: '20% 0px' }).observe(secao.querySelector('[data-galeria]'));
}
