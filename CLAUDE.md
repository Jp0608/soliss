# Guia do projeto — Soliss Engenharia & Projetos

(O mesmo conteúdo está em `CLAUDE.md`, para o Claude Code, e em `AGENTS.md`, para o Codex, o Cursor ou outro agente. Mudou um, copie para o outro.)

Site da **Soliss Engenharia & Projetos**, de Serra-ES: energia solar, projetos e instalações elétricas, laudos, SPDA, limpeza de módulos e carregador de carro elétrico, com orçamento sem compromisso pelo WhatsApp. É a terceira versão do mesmo site (antes vieram a da Kusma Energia Solar, montada sobre o kit "Patch", e a da MV4 Energia Solar); a estrutura, os módulos e os nomes das seções no código são os mesmos. Vite sem framework, GSAP com ScrollTrigger, Lenis e fontes livres pelo Fontsource (Anybody, Outfit e, no título do hero, Instrument Serif). A régua é site de premiação: o movimento é o produto, e os tempos, as curvas e as medidas estão acertados. Se algo parece "ok", ainda não está pronto.

**A marca** é a do logo da Soliss: "SOLISS" com o primeiro S em vermelho e laranja e um sol amarelo atrás dele. No site o nome é escrito em código (Anybody 900, largura 125%), com o sol atrás do S, porque o logo que veio do Instagram tem 150 px.

**O mascote** é um painel solar 3D: moldura branco-prata de alumínio, vidro escuro com a grade das células, luvas e tênis vermelhos, e o sol laranja nascendo atrás do canto de cima. A imagem dele vem com o vidro apagado e a cara é desenhada por cima, em código, então ele olha o cursor, pisca e sorri. Ele aparece no cartão "1 foto", nos serviços, no orçamento, no rodapé, na fita do topo e no cursor.

**O hero** é claro (off-white e bege, com o amarelo do sol) e a peça principal é a casa: uma casa de dois andares com painéis no telhado, gerada por IA (`fonte/originais/casa-hero.png`, a mesma da versão da Kusma) e recortada pelo `fonte/render/casa-hero.mjs`. Ela não é uma imagem parada: o `src/motion/casa.js` desenha a foto em WebGL (um shader só, sem biblioteca) por cima do `<img>`, com os mapas de `public/media/casa-hero-mapas.png` (profundidade, painéis e janelas, plantas). Daí saem a profundidade que acompanha o mouse e a rolagem, o brilho que varre os painéis, as janelas que acendem uma a uma, as plantas que balançam e a luz que muda de lado. Sem WebGL ou com movimento reduzido fica o `<img>`. O título é a frase de um post da Soliss, "Sua conta de luz pode ser muito menor" ("muito menor" em serifa). Em volta da casa flutuam quatro peças de interface (`.hud`), cada uma no seu tempo e na sua profundidade (`src/motion/hero.js` + `sections/hero.css`): a frase "Reduza a conta de luz em até 95%" (entre aspas e com "diz a Soliss": é frase dela, não promessa do site), a conta de luz (um desenho, sem número) com "Energia solar é investimento", o arco do dia e o orçamento sem compromisso. **Nada de prazo, parcela, preço ou garantia nessas peças.** A entrada é uma sequência do GSAP (`src/motion/abertura.js`). Na rolagem, o passeio pelas peças e depois a cena inteira fecha no cartão da casa no começo das frases (`src/motion/passagem.js`). As cores do hero são só dele (`--h-*` no alto do `sections/hero.css`); o resto do site segue o vinho escuro e o laranja de `styles/tokens.css`. Sobre o hero, a marca e o menu ficam no escuro (`data-claro` no topo).

Depois do hero, a página conta uma história em capítulos (o rótulo `.capitulo` acima de cada título): as frases da Soliss (o bento); **Capítulo 1 · O susto do mês** (`susto`: a seção alta com o palco preso, em que a conta de luz cresce, leva o carimbo "Chegou", perde moedas, o sol nasce atrás dela e ela encolhe e fica dourada, com quatro frases que trocam por marco e terminam em "Ver como funciona"); **Capítulo 2 · O caminho** ("Como funciona na prática": quatro passos, conta de luz, orçamento e projeto, instalação e créditos, que a pessoa escolhe nas abas, nas setas, no teclado ou arrastando o cartão; cada cartão tem a sua arte e o antes e depois vira em ladrilhos; com os quatro vistos, aparece a faixa "Mandar a conta no zap"); **Capítulo 3 · A prova** ("Mais uma instalação entregue": duas fichas com os dados que a Soliss publicou e uma faixa de fotos de verdade das obras, com a cidade de cada uma); **Capítulo 4 · A engenharia** (os serviços em pílulas); **Capítulo 5 · A sua vez** (o orçamento, que monta e digita na prévia a mensagem do WhatsApp; o botão pulsa quando as duas respostas estão marcadas) e o rodapé com o nome que se junta. Uma barra fixa do WhatsApp acompanha a página depois do hero, e um fio laranja no alto da tela (`progresso`) mostra quanto da história já passou, com um ponto por capítulo.

## O que é da Soliss e o que não se inventa
Publicado pela Soliss no Instagram e usado no site:
- Nome: SOLISS - Engenharia & Projetos. Cidade: Serra-ES.
- Instagram: `@soliss.eng` (`https://www.instagram.com/soliss.eng/`).
- WhatsApp: `5527997951244` (`https://wa.me/5527997951244`; na tela, "(27) 99795-1244"). E-mail: `solissengenhariaeprojetos@gmail.com`.
- Onde atende: "Atendimento em Grande Vitória/ES" (os posts citam Viana, Cariacica e Fundão; as obras entregues, Serra, Vitória, Vila Velha, Cariacica, Viana e Fundão). O carregador de carro elétrico: "Atendimento em todo o Espírito Santo".
- Serviços: projetos elétricos para sistemas fotovoltaicos (com aprovação junto à concessionária), projetos e instalações elétricas residenciais, comerciais e industriais, estudo de cargas e correção do fator de potência, projetos de SPDA, laudos e inspeções técnicas, limpeza profissional de módulos fotovoltaicos, instalação de carregador para veículo elétrico (projeto conforme o Corpo de Bombeiros do ES e as normas da ABNT e da concessionária, com emissão de ART) e kits fotovoltaicos.
- Frases: "Mais que projetos, construímos confiança", "Sua conta de luz pode ser muito menor!", "Energia solar é investimento, é qualidade de vida!", "Reduza sua conta de luz em até 95% com a energia solar", "Projeto personalizado com acompanhamento técnico do início ao fim" e os quatro ganhos (economia, sustentabilidade, valorização do seu imóvel, segurança e tranquilidade).
- Obras entregues com dados: Santa Teresa (4 módulos de 700 Wp, microinversor de 2 kW, geração média estimada de 280 kWh/mês) e Itaparica, Aracruz (13 módulos de 610 Wp, inversor de 6 kW, 7,93 kWp).

**O "até 95%"** só aparece como frase da empresa, entre aspas e com a fonte ao lado ("diz a Soliss", "a frase é da Soliss"). Nunca como promessa do site, nunca num título.

**Não usar**: endereço, tempo de mercado, quantidade de projetos ou de clientes, nome ou foto de quem aparece nos posts, avaliação no Google, depoimento, preço, financiamento, prazo, garantia. Os preços dos kits de um post (com promoção até uma data) e as marcas de inversor ficaram de fora. Também não há horário. Dado que falta fica `[preencher]` (nunca num título) ou sai da página; nunca se inventa. Os números das versões da Kusma e da MV4 não valem aqui.

O resto do texto é explicação que vale para qualquer sistema solar ligado à rede (o painel gera de dia, a sobra vira crédito na conta, o sol abastece o que liga na tomada).

## Arquitetura
- **Uma seção por arquivo.** O `index.html` só tem o `<head>` e a ordem das seções (`<!-- @secao hero -->` etc.); o plugin `secoes` do `vite.config.js` troca cada marca pelo `src/sections/<nome>.html` no dev e no build. Os textos estão nesses HTML.
- **O CSS é uma folha só**, `src/styles/site.css` (por `@import`: as fontes, `tokens.css`, `mascote.css`, `base.css`, `cursor.css` e uma folha por seção), ligada por `<link>` no `<head>`. Antes dela, inline: o script que marca `js`, `reduzido` e `toque` no `<html>` (com a trava que tira o `js` em 4 s se o JS não subir), o fundo e a abertura. Nunca importe CSS pelo JS: no dev do Vite ele chega depois dos módulos e a página pinta crua por um instante.
- **Os nomes das seções no código são os do kit**; o conteúdo é o da Soliss:

  | no código (`src/sections/`) | na página |
  |---|---|
  | `icones` | os ícones de traço, como `<symbol>` (`<use href="#i-...">`) |
  | `carregando` | a abertura: o nome "SOLISS" com o sol atrás do S, que esmaece antes do clarão |
  | `topo` | a nav, a fita "Chama no zap" e o menu de tela cheia |
  | `hero` | o começo da página (ver acima) |
  | `numeros` | as frases (`#frases`): o lugar do cartão, o título "Mais que projetos, construímos confiança." e o bento (Até 95%, 4 ganhos, 1 foto, Com ART, Grande Vitória) |
  | `susto` | capítulo 1, "O susto do mês": a conta de luz, o sol e as quatro frases, com o palco preso |
  | `consertos` | capítulo 2, "Como funciona na prática": os quatro passos para escolher, com antes e depois |
  | `entregues` | capítulo 3, "Mais uma instalação entregue": as duas fichas (Santa Teresa e Itaparica, Aracruz) e a faixa de fotos de verdade |
  | `servicos` | capítulo 4, "Do projeto à instalação": os serviços em pílulas e a faixa de palavras |
  | `orcamento` | "Seu orçamento começa aqui" (a chamada final): o serviço e a faixa da conta, sem preço na tela |
  | `rodape` | links, quatro cartões e o nome gigante |
  | `zapbar` | a barra fixa do WhatsApp e o fio de progresso no alto da tela |
- **Módulos** (`src/motion/`, cada um explica o que faz no cabeçalho): `main.js` liga tudo; `carregando.js` (a abertura que acompanha o download de verdade e o `adianta()`, que aquece as imagens do resto da página no tempo ocioso), `abertura.js` (a entrada do hero), `hud.js` (as quatro peças em volta da casa e o passo do passeio), `passagem.js` (a cena do hero fecha até virar o cartão dos números), `rosto.js` (a cara do mascote; o desenho da cara mora nele) com `telas.js` (os cantos da tela de cada pose, escrito pelo `fonte/imagens.mjs`), `entradas.js` (texto por marco), `adesivos.js`, `servicos.js` (o mascote espiando, as pílulas e o evento `patch:defeito`, que leva o serviço ao orçamento), `susto.js` (o capítulo 1: a rolagem anda a conta, o sol e o céu; as frases e os golpes por marco), `consertos.js` (a escolha do passo, a troca do cartão, o arrastar, o prêmio e os ladrilhos), `orcamento.js` (a mensagem do WhatsApp e a prévia que digita), `progresso.js` (o fio e os pontos dos capítulos), `rodape.js` (o nome que se junta e o sol que nasce atrás do S), `entregues.js` (as fichas que entram com o carimbo e a faixa de fotos, que só anda com a seção perto), `zapbar.js` (a barra fixa: entra depois do hero e some com o formulário do orçamento na tela), `topo.js`, `cursor.js` (o mascote chapado, só com mouse), `smooth.js` e `guia.js` (o Lenis, só na roda do mouse, e o freio dele), `scrollbar.js`, `rolando.js`.
- **As medidas do mascote** moram em dois arquivos escritos pelo `npm run imagens`, nunca à mão: `src/styles/mascote.css` (a proporção de cada pose e a caixa da tela da pose `oi`, que a fita do topo usa) e `src/motion/telas.js`.

## Design system
- **Cores em papéis** (`src/styles/tokens.css`), nunca pelo nome solto no CSS das seções. Os nomes são os do kit: `--preto` é o **vinho quase preto** `#1c0806` (fundo das seções escuras); os cartões no escuro vão de `--cartao` `#110403` a `--cartao-fim` `#6a1711`, com fio `--fio` `#6e2c22`; texto `--texto` `#fff3ea` e apoio `--apoio` `#e2b8a4`. A marca é o **laranja** das artes da Soliss: `--marca` `#ff9d1c`, com `--marca-funda` `#c8161d` (o vermelho do S, no cartão sobre o laranja), `--marca-fio`, `--marca-texto` (escuro), `--marca-apoio` e `--marca-escura` `#b84300` (o laranja em texto sobre o branco ou o claro). `--mascote` `#f1f5f6` é o corpo do mascote nos desenhos chapados e `--sol` `#ffc21a` o sol. A cara: `--tela-luz` e `--tela-halo`. O escuro também está no estilo inline e no `theme-color` do `index.html`: mudou um, mude os outros.
- **Contraste sobre o laranja**: o texto é sempre escuro (`--marca-texto`, `--preto`), nunca branco (o branco sobre `#ff9d1c` não chega a 3 : 1). O destaque dos títulos nas seções laranja é uma tarja escura com a letra laranja. Sobre o branco, o laranja em texto é o `--marca-escura`. No cartão vermelho (`--marca-funda`) o texto é branco.
- **Tipo**: Anybody variável, peso 900 e largura 125%, em caixa alta nos títulos e nos números; Outfit variável no texto, na nav e nos botões.
- **Escala**: `--su` é 1 px de verdade até 1280 de largura e só encolhe abaixo. O texto corrido, a nav e os botões vão em px fixos (nada abaixo de 12 px).
- **Forma**: cartões com raio de 25 px, pílulas e botões de 100 px; o adesivo 3D do sol colado no cartão "Com ART"; o sol atrás do S do logo.
- **Tom**: direto e simpático, frases curtas, sem tecniquês nem exclamação; o humor fica no mascote. Nada de promessa em número.

## Regras do mascote
- **A cara não está na imagem.** As poses têm o vidro apagado, e a cara (`rosto.js`) é uma camada SVG encaixada nos quatro cantos da tela de cada pose por uma matriz afim. Não troque por uma imagem do mascote com cara: some o olhar, a piscada e o sorriso.
- **Calmo de propósito**: os olhos seguem o cursor numa curva só, ele pisca uma vez a cada 3,6 a 7,2 s e a única expressão é a feliz. No toque, olha para a frente.
- **Quando ele sorri**: no hover do cartão "1 foto", com o cursor numa pílula de serviço e com o serviço e a conta marcados no orçamento. Sorriso por hover só com o mouse andando.
- **As cinco poses**: `frente` (o cartão "1 foto" e o último cartão do rodapé), `oi` (a borda direita dos serviços e a fita do topo), `heroi` (a borda esquerda dos serviços, com o raio na mão), `pulo` (sem uso nesta versão) e `cintura` (o orçamento).
- **O sol fica em cima do corpo**, então a tela começa uns 17% abaixo do topo da imagem: onde ele espia do pé de um cartão (`.bento__mascote`, `.rodape__mascote`), o `bottom` já conta com isso.

## Regras de movimento
- **Presos à rolagem só imagem e forma**: a cena do hero fechando até o cartão, a conta e o sol do capítulo 1, o mascote espiando nos serviços e as metades do nome no rodapé. "Como funciona" não prende a rolagem: quem troca o passo é a pessoa. **Texto entra por marco**, nunca revelado pela rolagem.
- **A passagem** (`passagem.js`): o palco do hero fica preso; depois de `--hero-texto` de rolagem, a cena (`.hero__cena`) fecha por `clip-path: inset()` em linha reta até o lugar do cartão (`.numeros__cartao`, invisível e medido) e o laranja aparece em volta. As três medidas (`--tela`, `--hero-texto`, `--passagem`) ficam no alto de `sections/hero.css`. Serve a qualquer peça: uma imagem de fundo transparente numa caixa, com a pose de repouso em `--repouso-*`.
- **Os ladrilhos** (`consertos.js`) viram quando o cartão escolhido assenta com o palco na tela, com duração fixa; parada, a foto é uma imagem só.
- **O susto** (`susto.js`): a seção tem 430svh e o palco é `sticky`. `MARCOS` diz onde cada frase entra; as faixas de rolagem de cada forma estão em `quadro()`. Nada de número na conta: as barras e o total são desenho.
- **A abertura** (`carregando.js`): o nome "SOLISS" entra letra a letra com o sol atrás do S, um fio acompanha o download de verdade (só das imagens do hero e do topo, das fontes e da casa em WebGL; curva mínima de 1,6 s, teto de 8 s), as letras esmaecem, o sol vai para o centro e um disco creme toma a tela; aí entra o hero. O resto das imagens carrega depois, sob demanda. Não troque por vídeo, por contador nem por uma frase.
- **O passeio do hero** (`passagem.js` + `hud.js`): antes de a cena fechar, o palco fica preso por `--hero-texto` (170svh; 175svh no celular). O texto sobe, a casa vai para o centro e cresce até caber, e as quatro peças têm cada uma o seu marco (`MARCOS`), com a casa reagindo (o brilho varre os painéis, a luz muda de lado, as janelas esquentam). Acima de 1100 px as peças já entram na abertura e o marco só põe uma em destaque (`foco`); abaixo, elas nascem escondidas e aparecem uma a uma, duas acima e duas abaixo da casa (`revela`). Só depois de `SOLTA` começa o fechamento.
- **A rolagem**: Lenis só na roda do mouse (`lerp` 0,11), com freio (`FOLGA` 0,7); no toque, a nativa. As âncoras viajam com duração proporcional à distância. Hover só com mouse, travado enquanto a página rola sob o cursor parado.
- **60 quadros**: o que anda a cada quadro anda só por `transform` e `opacity` escritos direto no elemento. Nada de variável CSS trocada a cada quadro numa peça com muitos filhos, de `backdrop-filter`, de máscara ou `mix-blend-mode` em camada grande, de animação infinita em camada de tela cheia, nem de `offset-path`. O shader da casa faz quatro leituras de textura e baixa a resolução sozinho se os quadros atrasarem.
- `prefers-reduced-motion`: sem Lenis, abertura sem animação, a passagem pulando da tela cheia para o cartão, os ladrilhos trocando sem virar, os marcos instantâneos, a faixa parada, o capítulo 1 solto (as quatro frases em fila e a conta no estado final), a troca de passo sem animação e a faixa de "Entregues" parada, como uma fila que rola com o dedo.

## Desempenho e celular
- Primeira pintura nunca crua: a página nasce na cor do fundo (inline no `<head>`), a folha vem por `<link>`.
- Imagens em WebP, com versão menor no `srcset` (mascote) e em 720 e 1080 (como funciona).
- Nada de `backdrop-filter`, `filter: blur` ou `drop-shadow` em peça que anda com a rolagem.
- Nunca rolar para o lado. Alturas em `svh`, nunca `100vh` sozinho nem `dvh`. Alvos de toque de 40 px ou mais. Sem cursor próprio no toque.
- Conferir em 1440 × 900, 1440 × 810, 1280 × 720 e 1920 × 1080; no celular em 390 × 844, 393 × 659, 375 × 553 e 360 × 640; e num tablet em pé (768 × 1024).

## As imagens: de onde vêm
As fotos de "Entregues" são de obras da Soliss, recortadas dos posts do Instagram (400 a 500 px, as das fichas menores ainda); o resto é ilustração, e o rodapé avisa. Quando mandarem as fotos originais, troque em `public/media/entregue-*.webp`. Tudo o que está aí pode ser trocado:
- **O mascote e os adesivos** são modelos 3D feitos em código (`fonte/render/mascote.html`, Three.js) e renderizados no Chromium sem tela: `node fonte/render/mascote.mjs [pose…]` grava `fonte/originais/mascote-<pose>.png` e `-recorte.png` (e os adesivos do sol e do painel direto em `public/media/`). Depois, `npm run imagens`.
- **As oito imagens de "Como funciona"** são quatro cenas diferentes (a conta de luz e o celular, a conta e a folha do orçamento, o telhado ganhando os painéis, a conta com as moedas dos créditos) e saem de `fonte/render/casa.html`; por cima do lado "depois" há uma camada viva em CSS (`.caso__vivo`: o visto do balão, o selo do orçamento, o brilho nos painéis, as moedas caindo), ligada só com a foto parada e à vista: `node fonte/render/casa.mjs` grava `fonte/originais/conserto-{conta,orcamento,instalacao,creditos}-{antes,depois}.png`. Depois, `npm run imagens`.
- **`npm run imagens`** (`fonte/imagens.mjs`) transforma o que estiver em `fonte/originais/` nos WebP de `public/media/`, mede a tela do mascote e acerta `telas.js`, `mascote.css` e os `<img>` das seções. Os tipos de "Como funciona" estão em `CONSERTOS`, no começo do arquivo.
- Os renders precisam do `three` (dependência de desenvolvimento) e de um Playwright com Chromium (`PLAYWRIGHT=/caminho`, se não achar sozinho). Detalhes em `fonte/LEIA.md`.
- Mais fotos de obras entram em "Entregues" (`sections/entregues.html`): um `li.foto` na faixa com a cidade do post, e a mesma foto de novo no fim, com `aria-hidden`, para a faixa dar a volta sem pulo.

## O que muda e onde
Os caminhos são de `src/` salvo quando escrito.

| o quê | onde |
|---|---|
| WhatsApp | o `data-zap` e o `href` do "Mandar no zap" (`sections/orcamento.html`), o botão e a peça do zap do hero (`sections/hero.html`), a barra fixa (`sections/zapbar.html`), o menu (`sections/topo.html`), o passo 1 de `sections/consertos.html` e os links do rodapé (`sections/rodape.html`): só dígitos, `55` + DDD + número (hoje `5527997951244`) |
| Instagram | `sections/numeros.html` e `sections/rodape.html` |
| A mensagem do WhatsApp | `motion/orcamento.js` (`SERVICOS` e `CONTAS`); a mensagem pronta dos links diretos está no `?text=` de cada `href` |
| Serviços | as pílulas de `sections/servicos.html` (`data-defeito`: `solar`, `projeto`, `laudo`, `limpeza`, `carregador`) e as opções de `sections/orcamento.html`, com os nomes e as mensagens em `motion/orcamento.js` |
| As frases do bento e do rodapé | `sections/numeros.html` e `sections/rodape.html` (só o que a Soliss publicou) |
| Como funciona | os quatro cartões de `sections/consertos.html` e as imagens (acima) |
| Obras entregues | as fichas e a faixa de `sections/entregues.html`, com as fotos em `public/media/entregue-*.webp` |
| A cidade | Serra-ES e a Grande Vitória: o selo e o subtítulo do hero, o cartão do bento, o menu, o rodapé e o `<title>` |
| Logo | o S com o sol atrás + "OLISS" (`sections/topo.html`), as metades "SOL" + "ISS" do rodapé (`sections/rodape.html`) e a abertura (`sections/carregando.html`); o ícone da aba é `public/marca.svg` |
| Cores | `styles/tokens.css` (e o escuro no `index.html`) |

## Como checar
- `npm run build` sem erro e sem aviso; `npx vite preview` com o console limpo.
- A abertura, o hero, o passeio e a passagem até o cartão; o mascote olhando o cursor no cartão "1 foto", nos serviços, no orçamento e no rodapé; a fita "Chama no zap" mostrando o mascote no hover.
- O capítulo 1 do começo ao fim (as frases trocando, o carimbo, as moedas, o sol, o selo), as pílulas de serviço (levam ao orçamento com o serviço marcado), as abas, as setas, o teclado, o arrastar, o antes e depois e a faixa do prêmio de "Como funciona", as fichas e a faixa de "Entregues", a prévia digitando no orçamento, o fio de progresso, o orçamento (a mensagem do "Mandar no zap" para `wa.me/5527997951244`), a barra fixa do WhatsApp (entra depois do hero, some no formulário), o menu (Esc fecha) e "Voltar ao topo"; o nome do rodapé se junta e o sol nasce atrás do S.
- Celular nos tamanhos acima, sem rolar para o lado, e o `dist/` numa subpasta com um servidor estático de verdade: sem 404.

## Regras ao mexer
- Nada de dado inventado como se fosse da Soliss (ver a lista lá em cima). Depoimento só de cliente real, com autorização.
- Mantenha o que dá o efeito: a cara em código sobre a tela apagada, a cena que fecha até o cartão presa à rolagem, texto por marco e imagem presa à rolagem, os ladrilhos só durante a virada, o freio da rolagem, a primeira pintura sem página crua, CSS só por `<link>`, imagens pedidas pelo HTML em `/media/...`.
- Ainda falta a Soliss mandar ou confirmar: o logo em alta resolução, as fotos originais das obras (as do site saíram dos posts), o endereço (se quiser mostrar), horário de atendimento, as marcas dos equipamentos, se quer o "até 95%" no site, se quer os preços dos kits e qualquer outro número que queira publicar.
