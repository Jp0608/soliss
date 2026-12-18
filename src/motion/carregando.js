// A abertura, no escuro: o nome "SOLISS" aparece letra a letra, com o sol nascendo atrás do S, e o fio
// embaixo enche conforme o começo da página baixa de verdade (a foto e os mapas da casa do hero, o topo e as fontes),
// limitado por uma curva mínima para não piscar, com teto de rede de 8 s. Com tudo na mão, o nome esmaece; o sol vai
// para o meio da tela e abre num clarão no claro do hero; a tela some e o hero monta.
// Só o que aparece primeiro segura a abertura: o resto da página baixa sozinho quando chega perto (loading="lazy") e,
// depois da entrada do hero, vai sendo adiantado no tempo livre, uma imagem por vez.
import gsap from 'gsap';

const FONTES = ['900 1em "Anybody Variable"', '400 1em "Outfit Variable"', '600 1em "Outfit Variable"', 'italic 400 1em "Instrument Serif"'];
const CURVA = { espera: 0.35, dura: 1.25 }; // s: o fio leva pelo menos isso para encher
const TETO = 8000; // ms

function precarga(extras = []) {
  // as imagens do começo da página (o hero e o topo); as outras ficam para depois
  const imgs = [...document.querySelectorAll('[data-hero] img, [data-topo] img')];
  const total = imgs.length + 1 + extras.length;
  let feitos = 0;
  const conta = () => { feitos = Math.min(total, feitos + 1); };
  const promessas = imgs.map((img) => {
    if (img.getAttribute('loading') === 'lazy') img.loading = 'eager';
    if (img.complete && img.currentSrc) { conta(); return Promise.resolve(); }
    return new Promise((ok) => {
      const fim = () => { conta(); ok(); };
      img.addEventListener('load', fim, { once: true });
      img.addEventListener('error', fim, { once: true });
    });
  });
  promessas.push(Promise.all(FONTES.map((f) => document.fonts.load(f).catch(() => {}))).then(conta));
  extras.forEach((e) => promessas.push(Promise.resolve(e).catch(() => {}).then(conta)));
  const pronto = Promise.race([Promise.all(promessas), new Promise((ok) => setTimeout(ok, TETO))]);
  return { pronto, progresso: () => feitos / total };
}

// o resto das imagens: adiantado no tempo livre, uma por vez (baixa e decodifica), sem disputar com o hero.
// Quem pediu economia de dados fica só com o que o navegador baixa ao chegar perto.
export function adianta() {
  if (navigator.connection?.saveData) return;
  const fila = [...document.images].filter((i) => i.getAttribute('loading') === 'lazy' && !i.complete);
  const espera = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 200));
  const proxima = () => {
    const img = fila.shift();
    if (!img) return;
    if (img.complete) { espera(proxima); return; }
    const segue = () => { (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).finally(() => espera(proxima)); };
    img.addEventListener('load', segue, { once: true });
    img.addEventListener('error', () => espera(proxima), { once: true });
    img.loading = 'eager';
  };
  espera(proxima);
}

// devolve uma promessa que resolve quando o clarão já cobre a tela (o hero monta nesse instante, por baixo)
export function carregando({ reduzido, lenis, espera = [] }) {
  const el = document.querySelector('[data-carregando]');
  if (!el) return Promise.resolve();
  const letras = [...el.querySelectorAll('.carregando__letra')];
  const sol = el.querySelector('[data-abre-sol]');
  const fio = el.querySelector('[data-abre-fio] i');
  const disco = el.querySelector('[data-abre-disco]');
  const { pronto, progresso } = precarga(espera);
  lenis?.stop();
  const fonte = document.fonts.load(FONTES[0]).catch(() => {});

  if (reduzido) {
    fonte.then(() => el.classList.add('is-pronta'));
    return pronto.then(() => { el.remove(); lenis?.start(); });
  }

  gsap.set(letras, { opacity: 0, yPercent: 34 });
  gsap.set(sol, { scale: 0, rotation: -120, transformOrigin: '50% 50%' });

  return new Promise((sai) => {
    // o nome só aparece com a fonte dele na mão
    fonte.then(() => {
      el.classList.add('is-pronta');
      gsap.to(letras, { opacity: 1, yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06 });
      gsap.to(sol, { scale: 1, rotation: 0, duration: 0.75, ease: 'back.out(2.2)', delay: 0.42 });
      const curva = { v: 0 };
      gsap.to(curva, { v: 1, duration: CURVA.dura, delay: CURVA.espera, ease: 'power1.inOut' });
      let terminou = false, saindo = false, mostrado = 0;
      pronto.then(() => { terminou = true; });
      const tick = () => {
        const real = terminou ? 1 : progresso() * 0.94;
        const v = Math.min(real, curva.v);
        if (v !== mostrado) { mostrado = v; fio.style.transform = `scaleX(${v.toFixed(4)})`; }
        if (v >= 1 && !saindo) {
          saindo = true;
          gsap.ticker.remove(tick);
          fecha();
        }
      };
      gsap.ticker.add(tick);
    });

    function fecha() {
      // o sol sai do canto do a e vai para o meio da tela (a conta é feita agora, com o nome no lugar)
      const r = sol.getBoundingClientRect();
      const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight / 2 - (r.top + r.height / 2);
      // o clarão cobre a tela quando o miolo dele (60% do raio de 80 px) passa da meia diagonal
      const cobre = (Math.hypot(innerWidth, innerHeight) / 2 / 48) * 1.06;
      gsap.timeline({ delay: 0.3, onComplete: () => { el.remove(); lenis?.start(); } })
        .call(() => el.classList.add('is-saindo'))
        // 1. o nome esmaece
        .to(letras, { opacity: 0, duration: 0.5, ease: 'power2.inOut', stagger: 0.035 }, 0)
        .to(fio.parentElement, { opacity: 0, duration: 0.35, ease: 'power1.out' }, 0)
        // 2. o sol vai para o meio, girando
        .to(sol, { x: dx, y: dy, rotation: 180, scale: 1.5, duration: 0.8, ease: 'power3.inOut' }, 0.22)
        // 3. e abre: o clarão cresce do sol até cobrir a tela
        .set(disco, { opacity: 1 }, 0.92)
        .to(disco, { scale: cobre, duration: 0.95, ease: 'power3.in' }, 0.92)
        .to(sol, { scale: 2.6, opacity: 0, rotation: 260, duration: 0.5, ease: 'power2.in' }, 0.98)
        // 4. com a tela coberta pelo claro do hero, o hero monta por baixo e a abertura some
        .call(sai, null, 1.72)
        .to(el, { opacity: 0, duration: 0.45, ease: 'power1.out' }, 1.9);
    }
  });
}
