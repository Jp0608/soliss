// As peças de interface em volta da casa do hero (.hud): quem são, em que ordem aparecem e o que cada uma conta
// quando aparece (o número e o anel da vida útil, as barras da conta, o arco do dia).
// Dois jeitos de mostrar, conforme a largura da tela:
// - "foco" (telas largas): as quatro entram na abertura do hero, uma por uma (motion/abertura.js), e no passeio da
//   rolagem (motion/passagem.js) cada uma ganha o destaque por um trecho;
// - "revela" (até 1100 px): elas não cabem ao lado do título, então ficam guardadas e aparecem uma a uma no passeio,
//   quando o texto já subiu e a casa foi para o meio da tela.
import gsap from 'gsap';

const ORDEM = ['vida', 'geracao', 'conta', 'zap'];
const ESTREITO = matchMedia('(max-width: 1100px)');

export function criarHuds(hero, { reduzido } = {}) {
  const caixa = hero.querySelector('[data-huds]');
  const lista = ORDEM.map((nome) => {
    const el = hero.querySelector(`[data-hud="${nome}"]`);
    if (!el) return null;
    const conta = el.querySelector('[data-hud-conta]');
    const anel = el.querySelector('[data-hud-anel]');
    const barras = [...el.querySelectorAll('[data-hud-barras] i')];
    const arco = el.querySelector('[data-hud-arco]');
    const fim = Number(conta?.dataset.hudConta) || 0;
    const n = { v: 0 };
    let tl = null;
    return {
      nome, el, par: el.querySelector('.hud__par'), prof: Number(el.dataset.prof) || 1,
      zera() {
        tl?.kill();
        if (conta) conta.textContent = '0';
        if (anel) gsap.set(anel, { strokeDashoffset: 100 });
        if (barras.length) gsap.set(barras, { scaleY: 0 });
        if (arco) gsap.set(arco, { strokeDashoffset: 100 });
      },
      toca(atraso = 0) {
        tl?.kill();
        if (reduzido) {
          if (conta) conta.textContent = String(fim);
          if (anel) gsap.set(anel, { strokeDashoffset: 6 });
          if (barras.length) gsap.set(barras, { scaleY: 1 });
          if (arco) gsap.set(arco, { strokeDashoffset: 0 });
          return;
        }
        tl = gsap.timeline({ delay: atraso });
        if (conta) { n.v = 0; tl.to(n, { v: fim, duration: 1.5, ease: 'power2.out', onUpdate: () => { conta.textContent = String(Math.round(n.v)); } }, 0.05); }
        if (anel) tl.fromTo(anel, { strokeDashoffset: 100 }, { strokeDashoffset: 6, duration: 1.6, ease: 'power3.inOut' }, 0);
        if (barras.length) tl.fromTo(barras, { scaleY: 0 }, { scaleY: 1, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.07 }, 0.1);
        if (arco) tl.fromTo(arco, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.1);
      },
    };
  }).filter(Boolean);

  const api = {
    caixa, lista,
    get modo() { return ESTREITO.matches ? 'revela' : 'foco'; },
    // quantas já apareceram (revela) ou qual está em destaque (foco): n de 0 a lista.length; solta = sem destaque
    passo(n, solta) {
      if (api.modo === 'revela') {
        lista.forEach((h, i) => {
          const on = reduzido || i < n;
          if (on === h.el.classList.contains('is-on')) return;
          h.el.classList.toggle('is-on', on);
          if (on) h.toca(0.15); else h.zera();
        });
      } else {
        const foco = solta ? 0 : n;
        if (caixa) caixa.toggleAttribute('data-foco', foco > 0);
        lista.forEach((h, i) => h.el.classList.toggle('is-foco', i === foco - 1));
      }
    },
  };
  const marca = () => {
    hero.dataset.passeio = api.modo;
    // trocou de jeito com a janela aberta: tudo à vista e contado
    lista.forEach((h) => { h.el.classList.remove('is-foco'); h.el.classList.toggle('is-on', api.modo === 'revela' && !!reduzido); });
    caixa?.removeAttribute('data-foco');
  };
  marca();
  ESTREITO.addEventListener('change', () => { marca(); lista.forEach((h) => h.toca()); api.aoTrocar?.(); });
  return api;
}
