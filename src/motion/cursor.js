// O cursor próprio, só com mouse: o mascote chapado (o painel azul de cara acesa, com o sol nascendo atrás do canto)
// centrado no ponteiro, que segue com um atraso curto (sem mola, sem inclinar). Não muda no hover: quem reage é o que
// está embaixo dele. Só nos campos de digitar some e volta o I do sistema (rádio, caixa de marcar e select são botões:
// o mascote fica); fora da janela, some.
import gsap from 'gsap';

// a mesma lista do I de seleção em styles/base.css
const CAMPO = 'textarea, [contenteditable="true"], input:is([type=text], [type=email], [type=tel], [type=search], [type=url], [type=number], [type=password], :not([type]))';

export function criarCursor({ reduzido }) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
  const html = document.documentElement;
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 32 46">
      <g class="cursor__sol">
        <circle cx="27" cy="6" r="5.2"/>
        <path d="M27 -3.4v2.2M34.2 -1.2l-1.6 1.6M36.4 6h-2.2M19.8 -1.2l1.6 1.6"/>
      </g>
      <rect class="cursor__corpo" x="1.5" y="5.5" width="29" height="39" rx="6.5"/>
      <rect class="cursor__tela" x="4.6" y="8.6" width="22.8" height="32.8" rx="3.6"/>
      <path class="cursor__grade" d="M12.2 8.6v32.8M19.8 8.6v32.8M4.6 16.8h22.8M4.6 25h22.8M4.6 33.2h22.8"/>
      <ellipse class="cursor__olho" cx="12" cy="20.6" rx="2.5" ry="3.4"/>
      <ellipse class="cursor__olho" cx="20" cy="20.6" rx="2.5" ry="3.4"/>
      <path class="cursor__boca" d="M11.6 28 Q16 31.8 20.4 28"/>
    </svg>`;
  document.body.append(el);
  html.classList.add('cursor-proprio');

  const p = { x: innerWidth / 2, y: innerHeight / 2 };
  const a = { x: p.x, y: p.y };
  let ativo = false;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    p.x = e.clientX; p.y = e.clientY;
    if (!ativo) { ativo = true; a.x = p.x; a.y = p.y; el.classList.add('is-on'); }
    const alvo = e.target instanceof Element ? e.target : null;
    el.classList.toggle('is-campo', !!alvo?.closest(CAMPO));
  }, { passive: true });
  html.addEventListener('pointerleave', () => { ativo = false; el.classList.remove('is-on'); });
  addEventListener('blur', () => { ativo = false; el.classList.remove('is-on'); });

  gsap.ticker.add((t, dms) => {
    if (!ativo) return;
    // atraso curto: ~70% do caminho a cada 50 ms
    const k = reduzido ? 1 : 1 - Math.pow(0.3, Math.min(dms, 50) / 50);
    a.x += (p.x - a.x) * k; a.y += (p.y - a.y) * k;
    el.style.transform = `translate3d(${(a.x - 16).toFixed(1)}px, ${(a.y - 23).toFixed(1)}px, 0)`;
  });
  return el;
}
