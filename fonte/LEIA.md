# fonte/ — de onde saem as imagens da Soliss

Nada daqui roda para abrir ou publicar o site: as imagens já estão prontas em `public/media/`. Esta pasta serve para
refazer ou trocar uma imagem. Tudo roda **da raiz do projeto**.

- `render/`: os modelos 3D feitos em código (Three.js) e os scripts que os renderizam no Chromium sem tela.
  - `mascote.html` + `mascote.mjs`: o mascote (o painel solar azul com o sol atrás do canto) nas cinco poses, e os
    adesivos do sol e do painel.
  - `casa.html` + `casa.mjs`: a casinha de "Como funciona", nas oito versões de antes e depois.
  - `casa-hero.mjs`: a casa do hero. Não é render: recorta a imagem gerada por IA (`originais/casa-hero.png`, fundo
    azul-claro liso) e grava em `public/media/` a casa de fundo transparente (`casa-hero.webp`, `casa-hero-900.webp`)
    e os mapas do WebGL (`casa-hero-mapas.png`: R profundidade, G painéis e janelas, B balanço das plantas). Rodar:
    `node fonte/render/casa-hero.mjs` (com `--prova <pasta>` grava imagens de conferência). As regiões (telhado,
    janelas, lajes) estão em px da imagem no alto do script, e as frações de tela das janelas no shader do
    `src/motion/casa.js`: trocar a imagem pede remedir as duas coisas. Não passa pelo `npm run imagens`.
- `imagens.mjs` (`npm run imagens`): transforma o que estiver em `fonte/originais/` (PNG, JPG ou WebP) nas imagens do
  site, em `public/media/`, e acerta o código que depende delas.
- `originais/`: o que os renders gravam e o que o `imagens.mjs` lê.
- `recorta.swift`: o recorte de fundo do kit original, pelo macOS. Com os renders daqui não é usado (eles já saem
  recortados).
- `prompts/`: as receitas de imagem do kit original (a assistência técnica "Patch": um celular azul e fotos de
  bancada). **Não são as imagens da Soliss**; ficaram só de referência para quem quiser gerar um mascote por IA em vez
  de usar o modelo 3D (ver "Um mascote gerado por IA", no fim).

Os renders precisam do `three` (está nas dependências de desenvolvimento) e de um Playwright com Chromium. Se o script
não achar o Playwright sozinho, aponte: `PLAYWRIGHT=/caminho/do/playwright node fonte/render/mascote.mjs`.

## O mascote

O mascote é um modelo 3D com a **tela apagada** (o vidro do painel, escuro e sem cor). A cara não está na imagem: é
desenhada em código por cima da tela (`src/motion/rosto.js`), e é por isso que ele olha o cursor, pisca e sorri. Para
isso o código precisa saber onde fica a tela em cada pose, e quem mede é o `imagens.mjs`: ele acha a tela sozinho (a
maior área escura e sem cor dentro do corpo), mede os quatro cantos e grava em `src/motion/telas.js`. Também grava em
`src/styles/mascote.css` a proporção de cada pose e a caixa da tela da pose `oi`, e acerta o `width`, o `height` e o
`srcset` dos `<img>` do mascote nas seções.

### Refazer ou mudar o mascote

1. Mexa em `render/mascote.html`: as cores estão no alto (`AZUL`, o corpo; `SOL`, o sol), as poses no objeto `POSES`
   (`frente`, `oi`, `cintura`, `heroi`, `pulo`) e as peças em funções (`luva`, `tenis`, `raio`...). **O vidro tem de
   continuar cinza neutro e escuro**: se a grade das células ganhar cor, a medida da tela confunde vidro com corpo.
   E o corpo tem de ser de cor forte (branco, preto e cinza confundem a medida).
2. `node fonte/render/mascote.mjs` renderiza as cinco poses e os adesivos (ou só as que você citar:
   `node fonte/render/mascote.mjs oi pulo`). Grava `originais/mascote-<pose>.png` (sobre preto) e
   `mascote-<pose>-recorte.png` (com transparência), nessa ordem: o recorte precisa ser mais novo que o original,
   senão o `imagens.mjs` tenta recortar de novo pelo macOS. Os adesivos saem direto em `public/media/adesivo-sol.webp`
   e `adesivo-painel.webp`.
3. `npm run imagens`.
   A moldura do mascote da Soliss é prata, sem cor, e o `imagens.mjs` mede a tela pelo contraste do vidro com um corpo
   colorido. Por isso o `mascote.mjs` grava também `mascote-<pose>-guia.png`: a mesma pose com a moldura azul, usada
   só para medir (não vai para o site).
4. **Confira a medida**: o script grava `originais/mascote-<pose>-tela.png`, cada pose com a tela medida em vermelho.
   A linha tem de seguir a borda do vidro nas cinco.
5. **Confira no site** (`npm run dev`): a cara inteira dentro da tela, olhando o cursor, no cartão "1 foto" do bento,
   nos benefícios (espiando das bordas), na faixa "Quanto dá na sua conta?", no orçamento (sorri com o imóvel e a
   conta marcados), no rodapé e na fita "Chama no zap" do topo (passe o mouse: ele sobe sorrindo).
6. **Os desenhos chapados do mascote** não saem do script, são SVG simples feitos à mão: o cursor
   (`src/motion/cursor.js` e `src/styles/cursor.css`) e o ícone da aba (`public/marca.svg`). Mudou o mascote, refaça os
   dois. (A abertura não usa mais o mascote: é o nome "SOLISS" com o sol, em `src/sections/carregando.html`.)

A pose `oi` é espelhada pelo `imagens.mjs` (por isso o sol dela é modelado do lado contrário).

## As imagens de "Como funciona"

Quatro pares de antes e depois, os passos da Soliss (`conta`, `orcamento`, `instalacao`, `creditos`), deitados, 3 : 2.
O efeito de virar em ladrilhos funciona melhor quando o depois tem **o mesmo enquadramento** do antes, e é por isso
que cada par tem a sua câmera, igual no antes e no depois. Os quatro pares são cenas diferentes entre si, cada uma com
a sua cor de fundo (a conta de luz e o celular, em laranja; as duas folhas lado a lado, em verde; a ilha inteira com
a casa, em esmeralda escuro; a conta com as moedas, em azul-marinho), para a imagem não se repetir de um passo para
o outro. O clarão da foto, os anéis do balão, o brilho na folha e nos painéis e as moedas caindo não estão na imagem:
são a camada `.caso__vivo` de `src/sections/consertos.html`, posicionada pelos pontos que o `casa.mjs` imprime ao
renderizar (mudou a cena ou a câmera, copie os pontos novos para `src/sections/consertos.css`). Nenhuma imagem tem
número, valor, prazo ou percentual.

- **Refazer**: mexa em `render/casa.html` e rode `node fonte/render/casa.mjs` (as oito, 1620 × 1080) e depois
  `npm run imagens` (sai cada uma em 1080 e 720 px). Para conferir rápido antes: `node fonte/render/casa.mjs
  --rascunho <pasta> [nomes...]`.
- **Fotos de verdade da Soliss** (o melhor caminho quando houver): o telhado antes e depois da instalação, do mesmo
  ângulo. Salve como `fonte/originais/conserto-<tipo>-antes.jpg` e `conserto-<tipo>-depois.jpg` e rode
  `npm run imagens`: sai cortada em 3 : 2 pelo meio.
- **Outro passo no lugar de um dos quatro**: mude o `data-tipo`, os textos e os caminhos do cartão em
  `src/sections/consertos.html`, o botão do filtro e o nome em `CONSERTOS`, no começo de `fonte/imagens.mjs`.

## Um mascote gerado por IA

O modelo 3D em código foi o caminho usado aqui. Quem preferir gerar o mascote num gerador de imagem (o do ChatGPT, o
Gemini, o Ideogram, o Recraft) pode partir das receitas de `prompts/` (`_mascote.txt` e `mascote-*.txt`), reescrevendo
o personagem: qualquer um com **uma tela ou um visor escuro e sem cor na frente, cercado por um corpo de cor forte**,
gerado com a tela apagada e sobre fundo preto puro. As cinco poses têm de se chamar `mascote-frente`, `mascote-oi`,
`mascote-heroi`, `mascote-cintura` e `mascote-pulo`, em `fonte/originais/`, cada uma com o seu
`mascote-<pose>-recorte.png` (PNG com transparência, no mesmo tamanho; no Mac o `imagens.mjs` recorta sozinho com o
`recorta.swift`). Depois, `npm run imagens` e as conferências dos passos 4 a 6 acima.
