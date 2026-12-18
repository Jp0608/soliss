// Serviços: o Patch espia das duas bordas (entra de fora preso à rolagem, com a cara viva, e sorri com o cursor numa
// pílula); as pílulas entram em cascata por marco; a faixa das marcas ganha uma cópia para dar a volta sem emenda.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { criarRosto } from './rosto.js';
import { hoverDeVerdade } from './rolando.js';

export function criarServicos({ reduzido }) {
  const secao = document.querySelector('.servicos');
  if (!secao) return;

  // ---------- o Patch nas bordas ----------
  const patches = [...secao.querySelectorAll('[data-espia]')];
  const caras = patches.map((p) => criarRosto(p, { tela: p.dataset.espia, reduzido }));
  if (!reduzido) {
    // a pose de espiar é a do CSS (translate e rotate na figura); aqui só o caminho de fora até ela, no corpo
    patches.forEach((p, i) => {
      gsap.fromTo(p.querySelector('.mascote__corpo'), { xPercent: i === 0 ? -95 : 95 }, {
        xPercent: 0, ease: 'none',
        scrollTrigger: { trigger: secao, start: 'top 88%', end: 'top 12%', scrub: true },
      });
    });
  }
  // Sorri só com o mouse andando: com a página rolando debaixo do cursor parado, as pílulas passavam por ele e a cara
  // trocava a cada uma (os olhos de feliz parecem fechados: piscava sem parar). A volta espera um pouco, para o cursor
  // cruzar o vão entre duas pílulas sem a cara piscar; o pointermove religa quando o mouse anda depois da rolagem.
  const pilulas = [...secao.querySelectorAll('.pilula')];
  let feliz = false, volta = 0;
  const sorri = (sim) => {
    clearTimeout(volta);
    if (sim !== feliz) { feliz = sim; caras.forEach((c) => c.expressao(sim ? 'feliz' : 'normal')); }
  };
  const desfaz = () => { clearTimeout(volta); volta = setTimeout(() => sorri(false), 160); };
  const acende = (e) => { if (hoverDeVerdade(e)) sorri(true); };
  pilulas.forEach((p) => {
    p.addEventListener('pointerenter', acende);
    p.addEventListener('pointermove', acende);
    p.addEventListener('pointerleave', desfaz);
    p.addEventListener('focus', () => sorri(true));
    p.addEventListener('blur', desfaz);
  });

  // ---------- as pílulas em cascata ----------
  const lista = secao.querySelector('.pilulas');
  const itens = [...lista.children];
  const mostra = () => gsap.to(itens, {
    opacity: 1, y: 0, scale: 1, duration: reduzido ? 0 : 0.6, ease: 'back.out(1.7)', stagger: reduzido ? 0 : 0.032, overwrite: true,
  });
  const esconde = () => gsap.set(itens, { opacity: 0, y: 16, scale: 0.9, overwrite: true });
  esconde();
  ScrollTrigger.create({ trigger: lista, start: 'top 88%', onEnter: mostra });
  ScrollTrigger.create({ trigger: lista, start: 'top bottom', onLeaveBack: esconde });

  // ---------- a faixa: duas cópias iguais, a animação anda metade ----------
  const trilho = secao.querySelector('[data-faixa]');
  if (trilho) trilho.append(...[...trilho.children].map((n) => n.cloneNode(true)));
}

// Pílulas, botões dos consertos e cartões que levam ao orçamento com o defeito já marcado (data-defeito)
export function ligarDefeitos() {
  document.addEventListener('click', (e) => {
    const alvo = e.target.closest?.('[data-defeito]');
    if (!alvo) return;
    document.dispatchEvent(new CustomEvent('patch:defeito', { detail: alvo.dataset.defeito }));
  });
}
