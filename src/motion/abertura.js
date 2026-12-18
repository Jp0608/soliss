// A entrada do hero, logo que a tela da abertura começa a subir, como a apresentação de um filme:
// 1. o céu clareia; 2. a marca, a fita e o menu descem do topo, discretos; 3. o selo e as
// palavras do título sobem das máscaras, linha a linha; 4. o subtítulo e os botões; 5. a casa surge (escala, opacidade
// e subida, com a câmera chegando de lado e a luz saindo do frio para o sol); 6. as janelas acendem uma a uma e o
// brilho varre os painéis; 7. as peças de interface aparecem uma por uma; 8. os indicadores começam a contar (o
// número, o anel, as barras, o arco do dia). Nas telas estreitas as peças não entram aqui: aparecem uma a uma no
// passeio da rolagem (motion/hud.js e motion/passagem.js).
// Tudo anda só por transformação e opacidade (nada de desfoque animado): a entrada não pesa no celular.
// Depois disso, o que vive é o que o motion/casa.js e o motion/hero.js fazem.
import gsap from 'gsap';

export function preparaAbertura(huds) {
  const q = (s) => document.querySelector(s);
  const qa = (s) => [...document.querySelectorAll(s)];
  const titulo = q('[data-abre-titulo]');
  const pecas = {
    ceu: q('[data-abre-ceu]'),
    topo: qa('[data-topo] .marca, [data-topo] .fita, [data-topo] .topo__menu'),
    selo: q('[data-abre-selo]'),
    linhas: [...titulo.querySelectorAll('.hero__linha')].map((l) => [...l.querySelectorAll('.palavra > span')]),
    sub: q('[data-abre-sub]'),
    botoes: qa('[data-abre-acoes] > *'),
    corpo: q('[data-abre-casa]'),
    pulso: q('.casa__pulso'),
    huds,
  };
  gsap.set(pecas.ceu, { autoAlpha: 0 });
  gsap.set(pecas.topo, { autoAlpha: 0, y: -16 });
  gsap.set(pecas.selo, { autoAlpha: 0, y: 12 });
  gsap.set(pecas.linhas.flat(), { yPercent: 118, rotate: 5, transformOrigin: '0% 100%' });
  gsap.set([pecas.sub, ...pecas.botoes], { autoAlpha: 0, y: 18 });
  // quase invisível, não escondida: a tela do WebGL já é composta debaixo da abertura, e o primeiro quadro à vista não trava
  gsap.set(pecas.corpo, { opacity: 0.01, y: 54, scale: 0.92, transformOrigin: '50% 86%' });
  gsap.set(pecas.pulso, { scale: 0 });
  if (huds) {
    if (huds.modo === 'foco') gsap.set(huds.lista.map((h) => h.el), { autoAlpha: 0, y: 26, scale: 0.9 });
    huds.lista.forEach((h) => h.zera());
  }
  return pecas;
}

export function abertura(p, { reduzido, casa }) {
  const e = casa?.estado || {};
  const hs = p.huds?.lista || [];
  const naEntrada = p.huds?.modo === 'foco';
  if (reduzido) {
    gsap.set([p.ceu, ...p.topo, p.selo, p.sub, ...p.botoes, ...hs.map((h) => h.el)], { autoAlpha: 1, y: 0, scale: 1 });
    gsap.set(p.corpo, { opacity: 1, y: 0, scale: 1 });
    gsap.set(p.linhas.flat(), { yPercent: 0, rotate: 0 });
    gsap.set(p.pulso, { scale: 1 });
    hs.forEach((h) => h.toca());
    Object.assign(e, { acende: 1, expo: 1, varre: 1.4 });
    return Promise.resolve();
  }
  // a casa chega de lado e de cima: a câmera assenta enquanto ela sobe
  Object.assign(e, { acende: 0, expo: 0, varre: -0.4, entraX: 1.5, entraY: 0.9 });
  const tl = gsap.timeline();
  // 1. o céu
  tl.to(p.ceu, { autoAlpha: 1, duration: 2.2, ease: 'power2.out' }, 0);
  // 2. o topo
  tl.to(p.topo, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: 'transform' }, 0.2);
  // 3. o selo e o título
  tl.to(p.selo, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.35);
  p.linhas.forEach((palavras, i) => {
    tl.to(palavras, { yPercent: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: 0.07 }, 0.48 + i * 0.16);
  });
  // 4. o subtítulo e os botões
  tl.to(p.sub, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 1.0)
    .to(p.botoes, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09, clearProps: 'transform' }, 1.14);
  // 5. a casa
  tl.to(p.corpo, { opacity: 1, duration: 1.1, ease: 'power1.out' }, 1.0)
    .to(p.corpo, { y: 0, scale: 1, duration: 1.9, ease: 'expo.out' }, 1.0)
    .to(e, { entraX: 0, entraY: 0, duration: 2.6, ease: 'power3.out' }, 1.0)
    .to(e, { expo: 1, duration: 1.9, ease: 'sine.inOut' }, 1.25);
  // 6. as janelas e os painéis
  tl.to(e, { acende: 1, duration: 1.9, ease: 'none' }, 1.85)
    .add(() => casa?.varrer(1700), 2.35)
    .to(p.pulso, { scale: 1, duration: 0.7, ease: 'back.out(2.4)' }, 3.0);
  // 7 e 8. as peças de interface, uma por uma, cada uma contando o seu indicador ao chegar
  if (naEntrada) {
    hs.forEach((h, i) => {
      tl.to(h.el, { autoAlpha: 1, y: 0, scale: 1, duration: 0.95, ease: 'power3.out', clearProps: 'transform' }, 2.55 + i * 0.17)
        .add(() => h.toca(), 2.75 + i * 0.17);
    });
  }
  return tl.then();
}
