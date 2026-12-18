// Orçamento (a chamada final): com o serviço e a faixa da conta de luz marcados, monta a mensagem do WhatsApp da Soliss (o
// número vem do data-zap do formulário). Não mostra preço: o sistema é calculado pela conta de cada um, e quem passa o
// valor é a Soliss. O mascote de mãos na cintura sorri quando as duas respostas estão marcadas. As pílulas com data-defeito
// (solar, projeto, limpeza, carregador, laudo) no resto da página chegam aqui pelo evento patch:defeito e marcam o serviço.
import gsap from 'gsap';
import { criarRosto } from './rosto.js';

// no resultado ("Orçamento de …") e na mensagem do WhatsApp
const SERVICOS = {
  solar: { tela: 'energia solar', msg: 'Quero um orçamento de energia solar.' },
  projeto: { tela: 'projeto elétrico', msg: 'Preciso de um projeto elétrico e quero um orçamento.' },
  limpeza: { tela: 'limpeza de módulos', msg: 'Quero um orçamento de limpeza dos módulos fotovoltaicos.' },
  carregador: { tela: 'carregador de carro elétrico', msg: 'Quero um orçamento de instalação de carregador para carro elétrico.' },
  laudo: { tela: 'laudo ou SPDA', msg: 'Quero um orçamento de laudo técnico ou projeto de SPDA.' },
};
const CONTAS = {
  ate300: { tela: 'Conta de até R$ 300 por mês.', msg: 'Minha conta de luz fica em até R$ 300 por mês.' },
  '300a600': { tela: 'Conta de R$ 300 a 600 por mês.', msg: 'Minha conta de luz fica entre R$ 300 e R$ 600 por mês.' },
  '600a1000': { tela: 'Conta de R$ 600 a 1.000 por mês.', msg: 'Minha conta de luz fica entre R$ 600 e R$ 1.000 por mês.' },
  mais1000: { tela: 'Conta acima de R$ 1.000 por mês.', msg: 'Minha conta de luz passa de R$ 1.000 por mês.' },
  naosei: { tela: 'Sem a conta em mãos, tudo bem.', msg: 'Ainda não sei quanto vem na minha conta de luz.' },
};
const SEM_COMPROMISSO = 'O orçamento é sem compromisso e sai pelo WhatsApp.';

export function criarOrcamento({ reduzido }) {
  const form = document.querySelector('[data-calc]');
  if (!form) return;
  const numero = form.dataset.zap;
  const valor = form.querySelector('[data-valor]');
  const nota = form.querySelector('[data-nota]');
  const mandar = form.querySelector('[data-mandar]');
  const figura = document.querySelector('[data-mascote-cintura]');
  const cara = figura ? criarRosto(figura, { tela: 'cintura', reduzido }) : null;
  const previa = form.querySelector('[data-previa]');
  const balao = previa?.parentElement;
  let digitando = null;

  // a prévia digita a mensagem nova a partir do ponto em que ela difere da anterior
  function digita(msg, anima) {
    if (!previa) return;
    clearInterval(digitando);
    const atual = previa.textContent;
    let i = 0;
    while (i < atual.length && atual[i] === msg[i]) i++;
    if (!anima || reduzido) { previa.textContent = msg; return; }
    previa.textContent = msg.slice(0, i);
    balao.classList.add('is-digitando');
    const passo = Math.max(1, Math.ceil((msg.length - i) / 60));
    digitando = setInterval(() => {
      i = Math.min(msg.length, i + passo);
      previa.textContent = msg.slice(0, i);
      if (i >= msg.length) { clearInterval(digitando); balao.classList.remove('is-digitando'); }
    }, 16);
    gsap.fromTo(balao, { scale: 0.97 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)', overwrite: true });
  }

  function atualiza(anima = true) {
    const servico = SERVICOS[form.elements.servico.value];
    const conta = CONTAS[form.elements.conta.value];
    let linha, apoio;
    if (servico && conta) {
      linha = `Orçamento de <strong>${servico.tela}</strong>`;
      apoio = `${conta.tela} Manda no zap que a Soliss responde com o orçamento, sem compromisso.`;
    } else if (servico) {
      linha = 'Agora, quanto vem na conta de luz?';
      apoio = SEM_COMPROMISSO;
    } else if (conta) {
      linha = 'Agora, do que você precisa?';
      apoio = SEM_COMPROMISSO;
    } else {
      linha = 'Escolha o serviço e a faixa da conta.';
      apoio = SEM_COMPROMISSO;
    }
    cara?.expressao(servico && conta ? 'feliz' : 'normal');
    valor.innerHTML = linha;
    nota.textContent = apoio;
    const msg = ['Oi, Soliss!', servico ? servico.msg : 'Quero um orçamento de energia solar.', conta?.msg]
      .filter(Boolean).join(' ');
    mandar.href = `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
    digita(msg, anima);
    mandar.classList.toggle('is-pronto', Boolean(servico && conta));
    if (anima && !reduzido) {
      gsap.fromTo([valor, nota], { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', stagger: 0.05, overwrite: true });
    }
  }

  form.addEventListener('change', () => atualiza());
  form.addEventListener('submit', (e) => e.preventDefault());
  document.addEventListener('patch:defeito', (e) => {
    const r = form.querySelector(`input[name="servico"][value="${e.detail}"]`);
    if (!r) return;
    r.checked = true;
    atualiza();
  });
  atualiza(false);
}
