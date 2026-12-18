// Como funciona (os quatro passos; no código, "consertos"): a escolha do passo e o antes e depois em ladrilhos.
// Nada prende a rolagem: a pessoa escolhe o passo nas abas, nas setas, no teclado ou arrastando o cartão para o lado.
// Os quatro cartões moram na mesma célula da grade; a troca anima só transformação e opacidade. Quando o cartão novo
// assenta (e o palco está na tela), a foto vira ladrilho por ladrilho, numa onda que sai do canto, do antes para o
// depois; o botão Antes/Depois vira na mão. Os ladrilhos só nascem com as duas fotos baixadas; até lá fica a imagem do
// antes, e eles só aparecem durante a virada. Por cima de um dos lados pode haver uma camada viva (.caso__vivo,
// data-vivo diz o lado): ela só aparece com esse lado assentado (.is-vivo) e só anda com a foto na tela (.is-vista).
// Com os quatro passos vistos, a faixa do prêmio (data-premio) chama para o primeiro passo de verdade.
import gsap from 'gsap';

const COLS = 6, LINHAS = 4; // a foto é 3 × 2: ladrilhos quadrados
// os caminhos de data-antes e data-depois (/media/...) passam pela base do site: o Vite só reescreve os src e srcset
// do HTML, e o dist/ numa subpasta da hospedagem pediria as fotos na raiz do domínio
const caminho = (c) => import.meta.env.BASE_URL + c.replace(/^\//, '');

function criarLadrilhos(foto, { reduzido }) {
  const botoes = [...foto.querySelectorAll('[data-lado]')];
  const ladrilhos = [];
  const base = foto.querySelector('.caso__img');
  const ladoVivo = foto.querySelector('[data-vivo]')?.dataset.vivo;
  new IntersectionObserver(([e]) => foto.classList.toggle('is-vista', e.isIntersecting)).observe(foto);
  let src = null, pronto = false, carregando = null, lado = 'antes', camada = null, fim = null;

  function pinta(t, l) {
    t._lado = l;
    t.style.backgroundImage = `url(${src[l]})`;
  }
  function mede() {
    const W = foto.clientWidth, H = foto.clientHeight;
    if (!W || !H) return;
    // bordas em px inteiros: ladrilho encostado em ladrilho, sem fresta
    const xs = Array.from({ length: COLS + 1 }, (_, i) => Math.round((i * W) / COLS));
    const ys = Array.from({ length: LINHAS + 1 }, (_, i) => Math.round((i * H) / LINHAS));
    ladrilhos.forEach((t) => {
      const x = xs[t._c], y = ys[t._l];
      t.style.cssText += `;left:${x}px;top:${y}px;width:${xs[t._c + 1] - x}px;height:${ys[t._l + 1] - y}px;`
        + `background-size:${W}px ${H}px;background-position:${-x}px ${-y}px`;
    });
  }
  function monta() {
    camada = document.createElement('div');
    camada.className = 'ladrilhos';
    camada.setAttribute('aria-hidden', 'true');
    for (let l = 0; l < LINHAS; l++) {
      for (let c = 0; c < COLS; c++) {
        const t = document.createElement('div');
        t.className = 'ladrilho';
        t._c = c; t._l = l;
        pinta(t, lado);
        camada.append(t);
        ladrilhos.push(t);
      }
    }
    gsap.set(ladrilhos, { transformPerspective: 640, rotationY: 0 });
    foto.insertBefore(camada, foto.querySelector('.caso__troca'));
    mede();
    new ResizeObserver(mede).observe(foto);
  }
  // baixa as duas fotos na largura do quadro (720 ou 1080) e só então monta os ladrilhos
  function prepara() {
    if (carregando) return carregando;
    const w = foto.clientWidth * Math.min(2, devicePixelRatio || 1) > 760 ? 1080 : 720;
    src = { antes: `${caminho(foto.dataset.antes)}-${w}.webp`, depois: `${caminho(foto.dataset.depois)}-${w}.webp` };
    carregando = Promise.all(Object.values(src).map((u) => {
      const i = new Image();
      i.src = u;
      return i.decode().catch(() => {});
    })).then(() => {
      monta();
      pronto = true;
      if (lado !== 'antes') mostra(lado);
    });
    return carregando;
  }

  // fim da virada: a foto de base passa para o lado novo e, decodificada, os ladrilhos saem de cena
  function assenta(alvo) {
    const b = caminho(foto.dataset[alvo]);
    base.srcset = `${b}-720.webp 720w, ${b}-1080.webp 1080w`;
    base.src = `${b}-720.webp`;
    base.decode().catch(() => {}).then(() => {
      if (lado !== alvo || fim) return;
      camada.classList.remove('is-virando');
      foto.classList.toggle('is-vivo', ladoVivo === alvo);
    });
  }

  function mostra(alvo, { instantaneo = false } = {}) {
    lado = alvo;
    foto.classList.remove('is-vivo'); // a camada viva sai antes de a foto virar
    botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lado === alvo)));
    if (!pronto) { prepara(); return; }
    fim?.kill();
    fim = null;
    if (instantaneo || reduzido) {
      ladrilhos.forEach((t) => { t._tl?.kill(); pinta(t, alvo); gsap.set(t, { rotationY: 0, '--s': 0 }); });
      assenta(alvo);
      return;
    }
    camada.classList.add('is-virando');
    const ida = alvo === 'depois';
    ladrilhos.forEach((t) => {
      t._tl?.kill();
      // a onda sai do canto de cima à esquerda na ida e do canto oposto na volta
      const passo = ida ? t._c + t._l : COLS - 1 - t._c + (LINHAS - 1 - t._l);
      const atraso = passo * 0.05;
      if (t._lado === alvo) {
        // já mostra o lado certo (estava na primeira metade do giro): só endireita
        t._tl = gsap.to(t, { rotationY: 0, '--s': 0, duration: 0.2, ease: 'power2.out' });
        return;
      }
      const giro = ida ? 90 : -90;
      t._tl = gsap.timeline({ delay: atraso })
        .to(t, { rotationY: giro, '--s': 0.55, duration: 0.24, ease: 'power1.in' })
        .call(() => pinta(t, alvo))
        .set(t, { rotationY: -giro })
        .to(t, { rotationY: 0, '--s': 0, duration: 0.34, ease: 'power2.out' });
    });
    // a onda inteira: o último ladrilho sai (COLS + LINHAS - 2) passos depois do primeiro
    fim = gsap.delayedCall((COLS + LINHAS - 2) * 0.05 + 0.24 + 0.34 + 0.04, () => { fim = null; assenta(alvo); });
  }

  botoes.forEach((b) => b.addEventListener('click', () => mostra(b.dataset.lado)));
  return { prepara, mostra };
}

export function criarConsertos({ reduzido }) {
  const secao = document.querySelector('.consertos');
  if (!secao) return;
  const palco = secao.querySelector('[data-casos]');
  const casos = [...palco.querySelectorAll('.caso')];
  const abas = [...secao.querySelectorAll('[data-passos] [role="tab"]')];
  const contador = secao.querySelector('[data-passo-n]');
  const premio = secao.querySelector('[data-premio]');
  const fotos = casos.map((c) => criarLadrilhos(c.querySelector('[data-ladrilhos]'), { reduzido }));
  const vistos = new Set();
  let atual = 0, naTela = false, vira = null, troca = null;

  // as fotos começam a baixar quando a seção chega perto
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    fotos.forEach((f) => f.prepara());
    io.disconnect();
  }, { rootMargin: '700px 0px' });
  io.observe(palco);

  // o palco na tela: o passo aberto vira para o depois; fora dela, o letreiro para
  new IntersectionObserver(([e]) => {
    naTela = e.isIntersecting;
    secao.classList.toggle('is-perto', naTela);
    if (naTela) marca(atual);
  }, { rootMargin: '-25% 0px -25% 0px' }).observe(palco);

  // conta o passo como visto e, assentado, vira a foto
  function marca(n) {
    vira?.kill();
    vira = gsap.delayedCall(reduzido ? 0 : 0.5, () => {
      if (n !== atual || !naTela) return;
      fotos[n].mostra('depois');
      vistos.add(n);
      abas[n].classList.add('is-visto');
      if (vistos.size === casos.length) premio?.classList.add('is-on');
    });
  }

  function estado(n) {
    casos.forEach((c, i) => {
      const on = i === n;
      c.inert = !on;
      c.setAttribute('aria-hidden', String(!on));
    });
    abas.forEach((a, i) => {
      const on = i === n;
      a.classList.toggle('is-ativo', on);
      a.setAttribute('aria-selected', String(on));
      a.tabIndex = on ? 0 : -1;
    });
    if (contador) contador.textContent = n + 1;
  }

  function vai(n, dir = n > atual ? 1 : -1) {
    n = (n + casos.length) % casos.length;
    if (n === atual) return;
    const sai = casos[atual], entra = casos[n], fotoSai = fotos[atual];
    atual = n;
    estado(n);
    troca?.progress(1);
    entra.classList.add('is-ativo');
    if (reduzido) {
      sai.classList.remove('is-ativo');
      fotoSai.mostra('antes', { instantaneo: true });
      marca(n);
      return;
    }
    troca = gsap.timeline({ onComplete: () => { troca = null; marca(n); } })
      .to(sai, { xPercent: -dir * 14, rotation: -dir * 4, scale: 0.92, autoAlpha: 0, duration: 0.5, ease: 'power3.in' })
      .call(() => {
        sai.classList.remove('is-ativo');
        gsap.set(sai, { clearProps: 'transform,opacity,visibility' });
        fotoSai.mostra('antes', { instantaneo: true });
      })
      .fromTo(entra, { xPercent: dir * 18, rotation: dir * 5, scale: 0.9, autoAlpha: 0 },
        { xPercent: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.85, ease: 'expo.out', clearProps: 'transform,opacity,visibility' }, 0.12);
  }

  casos[0].classList.add('is-ativo');
  estado(0);

  abas.forEach((a, i) => a.addEventListener('click', () => vai(i)));
  secao.querySelector('[data-passo-ant]')?.addEventListener('click', () => vai(atual - 1, -1));
  secao.querySelector('[data-passo-prox]')?.addEventListener('click', () => vai(atual + 1, 1));
  // o teclado nas abas: setas, Home e End
  abas[0]?.parentElement.addEventListener('keydown', (e) => {
    const k = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: casos.length - 1 }[e.key];
    if (k === undefined) return;
    e.preventDefault();
    const n = (k + casos.length) % casos.length;
    vai(n, e.key === 'ArrowLeft' || e.key === 'Home' ? -1 : 1);
    abas[n].focus();
  });

  // arrastar o cartão para o lado: passa de 60 px na horizontal, troca de passo
  let x0 = null, y0 = 0, arrastou = false, id = null;
  palco.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.caso__troca, a, button') || troca) return;
    x0 = e.clientX; y0 = e.clientY; arrastou = false; id = e.pointerId;
  });
  palco.addEventListener('pointermove', (e) => {
    if (x0 === null || e.pointerId !== id) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!arrastou) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { x0 = null; return; } // está rolando a página
      if (Math.abs(dx) < 8) return;
      arrastou = true;
      palco.classList.add('is-arrastando');
      palco.setPointerCapture?.(id);
    }
    if (!reduzido) gsap.set(casos[atual], { x: dx * 0.6, rotation: dx * 0.012 });
  });
  function solta(e) {
    if (x0 === null || e.pointerId !== id) return;
    const dx = e.clientX - x0;
    x0 = null;
    palco.classList.remove('is-arrastando');
    if (!arrastou) return;
    const cartao = casos[atual];
    if (Math.abs(dx) > 60) {
      gsap.set(cartao, { x: 0, rotation: 0 });
      vai(atual + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    } else {
      gsap.to(cartao, { x: 0, rotation: 0, duration: 0.5, ease: 'back.out(2)', clearProps: 'transform' });
    }
  }
  palco.addEventListener('pointerup', solta);
  palco.addEventListener('pointercancel', solta);
  // depois de arrastar, o clique que vem junto não abre nada
  palco.addEventListener('click', (e) => { if (arrastou) { e.preventDefault(); e.stopPropagation(); arrastou = false; } }, true);
}
