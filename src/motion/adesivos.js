// Os adesivos soltos em volta dos títulos ([data-adesivo]): pipocam um depois do outro quando o título entra (por
// marco) e só voltam a se esconder quando o bloco sai por baixo da tela.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function adesivos({ reduzido }) {
  const grupos = new Map();
  document.querySelectorAll('[data-adesivo]').forEach((a) => {
    const g = a.parentElement;
    if (!grupos.has(g)) grupos.set(g, []);
    grupos.get(g).push(a);
  });
  grupos.forEach((itens, g) => {
    // o giro de cada adesivo vem do CSS (rotate). O GSAP absorve as propriedades soltas de transform no transform dele,
    // e com o scale(0) do CSS a matriz zera e o giro se perde: por isso o giro vai explícito, lido antes
    itens.forEach((a) => gsap.set(a, { x: 0, y: 0, rotation: parseFloat(getComputedStyle(a).rotate) || 0, scale: 0 }));
    ScrollTrigger.create({
      trigger: g, start: 'top 82%',
      onEnter: () => gsap.to(itens, { scale: 1, duration: reduzido ? 0 : 0.7, ease: 'back.out(2.2)', stagger: 0.14, delay: reduzido ? 0 : 0.35, overwrite: true }),
    });
    ScrollTrigger.create({ trigger: g, start: 'top bottom', onLeaveBack: () => gsap.set(itens, { scale: 0, overwrite: true }) });
  });
}
