// Soliss Engenharia & Projetos. O CSS não entra por aqui: vem em <link> no index.html (importado pelo JS, a página apareceria crua).
window.__patchVivo = true; // avisa a trava do index.html que o JS subiu
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { criarScroll, REDUZIDO } from './motion/smooth.js';
import { criarGuia } from './motion/guia.js';
import { hoverDeVerdade } from './motion/rolando.js'; // também liga a trava do hover ao rolar
import { scrollbar } from './motion/scrollbar.js';
import { entradas } from './motion/entradas.js';
import { criarTopo } from './motion/topo.js';
import { criarCursor } from './motion/cursor.js';
import { criarRosto } from './motion/rosto.js';
import { carregando, adianta } from './motion/carregando.js';
import { preparaAbertura, abertura } from './motion/abertura.js';
import { criarPassagem } from './motion/passagem.js';
import { criarCasa } from './motion/casa.js';
import { criarHero } from './motion/hero.js';
import { criarHuds } from './motion/hud.js';
import { adesivos } from './motion/adesivos.js';
import { criarServicos, ligarDefeitos } from './motion/servicos.js';
import { criarConsertos } from './motion/consertos.js';
import { criarSusto } from './motion/susto.js';
import { criarEntregues } from './motion/entregues.js';
import { criarProgresso } from './motion/progresso.js';
import { criarOrcamento } from './motion/orcamento.js';
import { criarRodape } from './motion/rodape.js';
import { criarZapbar } from './motion/zapbar.js';

gsap.registerPlugin(ScrollTrigger);
// a página sempre abre no topo: a abertura e a passagem do hero começam do começo
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

const html = document.documentElement;
const lenis = criarScroll();
window.__lenis = lenis; // para os testes headless rolarem a página
if (lenis) lenis.on('scroll', ScrollTrigger.update);
criarGuia({ lenis });
scrollbar({ lenis });
const topo = criarTopo({ lenis });
criarCursor({ reduzido: REDUZIDO });

const hero = document.querySelector('[data-hero]');
// a peça do hero é a casa: desenhada em WebGL por cima da foto (motion/casa.js), com o mouse, a luz e as peças de
// interface em volta (motion/hud.js e motion/hero.js). Na rolagem, o passeio (a casa vai para o meio e as peças
// aparecem uma a uma) e depois a passagem, que leva a caixa dela até o cartão dos números (motion/passagem.js)
const casa = criarCasa(hero.querySelector('[data-casa]'), { reduzido: REDUZIDO });
const huds = criarHuds(hero, { reduzido: REDUZIDO });
const pecas = preparaAbertura(huds);
criarHero({ hero, casa, huds, reduzido: REDUZIDO });
criarPassagem({ hero, numeros: document.querySelector('#frases'), topo: document.querySelector('[data-topo]'), corTopo: topo?.cor, casa, huds, reduzido: REDUZIDO });
const frente = document.querySelector('[data-mascote-frente]');
if (frente) {
  const caraFrente = criarRosto(frente, { tela: 'frente', reduzido: REDUZIDO });
  const card = frente.closest('.bento__item');
  const sorri = (e) => { if (hoverDeVerdade(e)) caraFrente.expressao('feliz'); }; // não com a página rolando debaixo do mouse
  card?.addEventListener('pointerenter', sorri);
  card?.addEventListener('pointermove', sorri);
  card?.addEventListener('pointerleave', () => caraFrente.expressao('normal'));
}
const chamada = document.querySelector('[data-mascote-chamada]');
if (chamada) criarRosto(chamada, { tela: 'pulo', reduzido: REDUZIDO });
criarServicos({ reduzido: REDUZIDO });
ligarDefeitos();
criarSusto({ lenis, reduzido: REDUZIDO });
criarConsertos({ lenis, reduzido: REDUZIDO });
criarEntregues();
criarProgresso({ lenis });
criarOrcamento({ reduzido: REDUZIDO });
criarRodape({ reduzido: REDUZIDO });
criarZapbar();
entradas({ reduzido: REDUZIDO });
adesivos({ reduzido: REDUZIDO });

// a abertura espera só o começo da página: as fontes, o topo e a casa do hero (a foto e os mapas do WebGL)
carregando({ reduzido: REDUZIDO, lenis, espera: [casa.pronta] }).then(() => {
  ScrollTrigger.refresh();
  abertura(pecas, { reduzido: REDUZIDO, casa }).then(adianta); // o resto das imagens, no tempo livre
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('assentou')));
});
