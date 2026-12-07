---
name: FinQuest
description: Educação financeira gamificada em pixel art pastel de lápis de cor, onde cada lição feita é uma figurinha colada no álbum.
colors:
  tinta: "#452835"
  tinta-suave: "#6b4a55"
  papel: "#f4fbfc"
  creme: "#fff2c4"
  grama: "#9bd759"
  grama-escura: "#7bc454"
  ceu-fundo: "#c4e2e8"
  moldura: "#efe6d4"
  moldura-escura: "#e2d5bd"
  grama-funda: "#2f6b2a"
  moeda: "#fed36a"
  moeda-escura: "#b35739"
  ceu: "#a2d7e7"
  pessego: "#fbb585"
  rosa: "#d16a72"
  rosa-escura: "#a8485f"
  pontilhado: "#8f7a82"
typography:
  headline:
    fontFamily: "Jersey 15, Atkinson Hyperlegible, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Jersey 15, Atkinson Hyperlegible, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  numeral-display:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1
  numeral:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  body:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.33
rounded:
  none: "0px"
spacing:
  bloco: "2px"
  sm: "12px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.moeda}"
    textColor: "{colors.tinta}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "#ffdf85"
  button-secondary:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.creme}"
  button-destructive:
    backgroundColor: "{colors.rosa-escura}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
    height: "44px"
  button-destructive-hover:
    backgroundColor: "{colors.rosa}"
  card-papel:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "{spacing.md}"
  figurinha:
    backgroundColor: "{colors.ceu}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "8px"
  espaco-proxima:
    backgroundColor: "{colors.creme}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "{spacing.sm}"
  espaco-vazio:
    textColor: "{colors.tinta-suave}"
    rounded: "{rounded.none}"
    padding: "8px"
  nav-item:
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  nav-item-active:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
  chip-saldo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "44px"
  input-text:
    backgroundColor: "#ffffff"
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
---

# Design System: FinQuest

<!-- Mundo novo em migração. Já carregam este sistema: a moldura do app (cabeçalho, menu lateral, barra de baixo do celular, popup de perfil, confirmação de exclusão), o Início, o Mapa (mapa, ficha da lição, aula, quiz e resultado), Objetivos (faixa de números, abas de papel, cartão com barra de 10 blocos em moeda, verde quando concluído; campos brancos com contorno de tinta; apagar em rosa ameixa), Conquistas (álbum de troféus: ganho vira figurinha colada com fundo pastel e desenho pixel, trancado é espaço tracejado com o desenho apagado e a dica "Como ganhar"), Ranking (sua posição com número em moeda, pódio de degraus pixel: 1º moeda e mais alto, 2º céu, 3º pêssego; lista do 4º em diante com você em creme), a entrada (tela inicial só com a paisagem pixel, placa de papel com o nome e dois botões: Criar conta grátis e Já tenho conta; login e cadastro em telas próprias, cartão de papel sobre a mesma paisagem, com Voltar), o Simulador (gráfico em linha grama funda com área verde clara quando ganha e rosa ameixa com área pêssego quando perde, sem degradê; o que você colocou é linha tracejada moeda escura; marcadores quadrados; selos de risco: renda fixa verde claro, cripto rosa claro, ação moeda, fundos céu; logo dos ativos em quadro de tinta), o Mentor (placa de papel com o cofrinho professor; balões quadrados de papel pro mentor e creme pro jogador, com o avatar dele; sugestões em selos creme; digitando em três blocos de tinta pulando; resposta com negrito e lista de verdade) e Missões (faixa de saldo, ofensiva e movimento; cartões de missão com barra em blocos e prêmio em selos; extrato com + em grama funda e - em rosa ameixa, zero sem cor). No Mapa, a trilha trancada fica desbotada por um véu de papel a 40% (não escurecida), a lição atual tem um quadrado tracejado rosa ameixa parado em volta (sem pulsar), e os letreiros das trilhas são papel com contorno, sem faixa colorida nem sombra dura. Todas as telas do app já estão no álbum; só a página de Privacidade segue no visual antigo. -->

## Overview

**Creative North Star: "O Álbum de Figurinhas no Céu"**

O FinQuest é um jogo de pixel art pastel com cara de lápis de cor. O fundo é céu pastel dentro de uma moldura de grama, as áreas de leitura são páginas de papel com contorno grosso de tinta, e o progresso aparece como coisa que se coleciona: lição feita é figurinha colada, a próxima lição é o espaço pontilhado que falta colar. Toda a arte vem do Midjourney (peças em `public/pixel/`, prompts registrados em `docs/prompts_midjourney.md`), e o código imita a mesma gramática: cores em poucos degraus fixos, contorno escuro de 2 a 4 px, cantos retos, nada de degradê.

A densidade é de app de celular: blocos grandes, alvos de toque de 44 a 60 px, texto curto. A leitura vem antes do enfeite. Os títulos falam a língua do jogo em Jersey 15; tudo que precisa ser lido com precisão (frases, números, saldo) fica em Atkinson Hyperlegible, feita para leitura fácil.

O mundo recusa o painel escuro de cartões de número com brilho e degradê roxo que o app usava antes.

**Key Characteristics:**
- Grama como chão, papel como página, tinta como contorno.
- Cantos retos em tudo; contorno de tinta de 2 a 4 px.
- Cores chapadas em degraus fixos, sem degradê.
- Progresso em blocos de pixel, figurinhas e espaços pontilhados.
- Títulos em Jersey 15, números e texto corrido em Atkinson Hyperlegible.
- Movimento curto, uma vez só, e nenhum quando o sistema pede menos movimento.

## Colors

Paleta pastel tirada das próprias peças do Midjourney: verdes de gramado, papel quase branco, um tom de tinta ameixa para todo contorno e texto, e acentos de moeda, céu e pêssego.

### Primary
- **Moeda Dourada** (moeda): a cor da ação. Fundo do botão principal, blocos cheios da barra de nível, selo do nível sobre o avatar, seleção de texto. É a moeda de R$ do logo, então "apertar" e "ganhar" falam a mesma cor.
- **Tijolo de Degrau** (moeda-escura): só o degrau embaixo do botão principal, a parte de baixo da moeda.

### Secondary
- **Gramado** (grama): blocos cheios das barras de missão e hover do menu. Não é mais fundo de página: verde demais cansava.
- **Areia da Moldura** (moldura, em teste): cabeçalho e menu lateral, a moldura em volta da página; moldura-escura no passar do mouse. Trocou a grama-escura, que brigava com o céu. O fundo das telas do álbum é o céu suave (ceu-fundo, #c4e2e8), mais cinzento que o céu, pra não brigar com a areia; o céu forte continua nos selos e no pódio. Na paisagem das telas de fora passam gaivotas pixel em V, em tinta quase preta, batendo as asas em dois quadros. No céu das telas do álbum passam nuvens pixel (papel com a base em azul bem claro), devagar e atrás do conteúdo. Nuvens, gaivotas e o ovo de Páscoa seguem se mexendo mesmo com "reduzir movimento" (pedido do Samuel: movimento lento de enfeite, sem piscar rápido); o resto do app para.
- **Grama Funda** (grama-funda): o verde legível. Aba ativa da barra de baixo, "Hoje feito", missão concluída, hover de link.

### Tertiary
- **Céu Pastel** (ceu): fundo da área principal nas telas do álbum (`tema="album"`), alternativa selecionada no quiz, fundo de figurinha em rodízio e topo do popup de perfil.
- **Pêssego** (pessego): fundos das figurinhas coladas, em rodízio com moeda, céu e grama.
- **Rosa Ameixa** (rosa-escura): o espaço da próxima lição (borda tracejada e número grande) e tudo que é destrutivo ou de erro (botão e aviso de excluir conta). **Rosa** (rosa) é só o hover do botão destrutivo.

### Neutral
- **Tinta Ameixa** (tinta): contorno de todo elemento, texto principal, divisórias, véu dos modais (a 60% e 70%).
- **Tinta Suave** (tinta-suave): texto secundário em papel, abas inativas, subtítulos de grupo.
- **Papel do Álbum** (papel): fundo de toda página de leitura, item ativo do menu, barra de baixo.
- **Creme** (creme): fundo do espaço da próxima lição, caixas internas do perfil, hover de itens em papel.
- **Pontilhado** (pontilhado): só a borda tracejada dos espaços de lições futuras.
- Branco puro aparece só como borda de figurinha, blocos vazios das barras e fundo de campo de texto.

### Named Rules
**The Degraus Fixos Rule.** Cada cor existe em poucos tons chapados, como na arte. Degradê é proibido, inclusive em fundos e barras; profundidade vem de contorno e degrau, não de transição de cor.

**The Tinta É o Único Escuro Rule.** Texto, contorno e véu usam a tinta ameixa (#452835), nunca preto nem cinza neutro. O preto quebra o lápis de cor.

**The Moeda Chama Rule.** O amarelo moeda cheio é reservado a ação principal e a progresso ganho. Um botão secundário não usa moeda.

## Typography

**Display Font:** Jersey 15 (com Atkinson Hyperlegible e sans-serif como reserva). Trocou a Pixelify Sans em dez/2026: no tamanho de botão o C da Pixelify virava O e o j parecia J. A Jersey só tem um peso e é servida com `size-adjust: 118%`, então os tamanhos das telas continuam os mesmos.
**Body Font:** Atkinson Hyperlegible (com a pilha sans do sistema)

**Character:** Jersey 15 dá a voz de jogo de 8 bits aos títulos e rótulos curtos; Atkinson, desenhada para baixa visão, carrega tudo que precisa ser lido sem engano. As duas fontes são servidas pelo próprio site (`public/fonts`, woff2 com `font-display: swap`).

### Hierarchy
- **Headline** (Jersey 15, 1.5rem no celular e 1.875rem no PC, 1.25): título da página do álbum e de modais.
- **Title** (Jersey 15, 1.25rem): título do cabeçalho, título de seção (Missões), nome da próxima lição. Rótulos da faixa de progresso (Nível, Vidas, Ofensiva) usam 1rem a 1.25rem.
- **Numeral Display** (Atkinson 700, 2.25rem no celular e 3rem no PC, 1): número da próxima lição.
- **Numeral** (Atkinson 700, 1.125rem a 1.25rem, 1, algarismos tabulares): nível, vidas, ofensiva, saldo, ordem das figurinhas.
- **Body** (Atkinson 400, 0.875rem): frases de apoio, ajudas, contagem de figurinhas.
- **Label** (Atkinson 700, 0.75rem): recompensas, nome das abas, títulos curtos de figurinha (13px no tablet), itens de menu em 15px.

### Named Rules
**The Número Não É Pixel Rule.** Todo algarismo usa Atkinson Hyperlegible, mesmo dentro de um título em Jersey 15 (como em "Nível 3", onde o 3 vai em `font-sans`). Em fonte pixel os dígitos se confundem (na antiga Pixelify o 5 parecia S); em app de dinheiro isso não pode acontecer.

**The Pixel Só Para Curto Rule.** Jersey 15 vai em títulos e rótulos de poucas palavras. Texto de botão vai em Atkinson negrito, a ação tem que ser lida sem esforço. As ligaduras da Jersey 15 ficam desligadas (`.font-pixel`), porque "fi" quebrava. Frase corrida, ajuda e qualquer coisa com mais de uma linha de leitura vai em Atkinson.

## Layout

Celular primeiro. No celular, a moldura é cabeçalho verde no topo (64 px) e barra de navegação de papel fixa embaixo (5 colunas, 60 px de altura, respeita `safe-area-inset-bottom`); o conteúdo reserva espaço para ela. A partir de 1024 px (lg) a barra de baixo some, o menu lateral fixo de 288 px aparece e o cabeçalho cresce para 80 px.

O conteúdo fica numa coluna centrada de até 64rem (max-w-5xl), com respiro de 16 px no celular, 24 px no tablet e 32 px no PC, e 20 a 24 px entre seções. No PC, a página do álbum ocupa duas de três colunas e as missões a terceira. A faixa de progresso é sempre uma grade de 3 colunas separadas por divisórias de tinta de 3 px, inclusive no celular.

A grade de figurinhas tem 3 colunas no celular e 4 a partir de 640 px, com 12 a 16 px de intervalo e `grid-auto-flow: dense`. O espaço da próxima lição ocupa a linha inteira e vem primeiro no celular; no tablet e PC ocupa um bloco 2x2. Barras de progresso são linhas de blocos com 2 px entre eles: 10 blocos para o nível, um bloco por unidade de meta (até 10) nas missões.

## Elevation & Depth

O mundo é chapado, como pixel art. Profundidade vem de contorno de tinta e de dois recursos de sombra, cada um com papel definido. Não há brilho, desfoque de fundo nem sombra colorida decorativa.

### Shadow Vocabulary
- **Sombra da página** (`box-shadow: 0 6px 12px -4px rgba(69, 40, 53, 0.35)`): embaixo de toda página de papel (cartões, popup, modal). Diz "isto é uma folha sobre o céu".
- **Degrau da moeda** (`box-shadow: 0 4px 0 0 #b35739`): só no botão principal. Ao apertar, o botão desce 3 px e o degrau encolhe para 1 px, como uma tecla.

### Named Rules
**The Só o Botão Tem Degrau Rule.** O degrau sólido embaixo é a marca do que se aperta. Cartão, figurinha e chip não ganham degrau; se ganharem, deixam de parecer papel e passam a parecer botão.

## Shapes

Cantos retos em tudo (0 px): cartões, botões, campos, chips, selos, figurinhas e até o anel de foco dentro do mundo novo. O contorno é a forma: tinta de 3 px em páginas, botões, cabeçalho e menus; 2 px em elementos pequenos (blocos de barra, botão de ajuda "?", selo BETA, caixas internas do perfil). A figurinha combina borda branca de 4 px com contorno de tinta de 3 px, e fica levemente torta (entre -2° e 2°, em rodízio) como se colada à mão. Espaços que faltam preencher usam borda tracejada de 3 px. Imagens pixel ampliadas usam `image-rendering: pixelated`, e ícones desenhados em código são SVG de grade 8x8 com `shape-rendering: crispEdges`.

## Components

### Buttons
Apertáveis e sólidos, como botão de fliperama.
- **Shape:** canto reto (0 px), contorno de tinta de 3 px, altura mínima de 48 px.
- **Primary:** fundo moeda, texto tinta em Atkinson negrito 1.125rem a 1.25rem, degrau tijolo de 4 px embaixo. Usado para Começar e Ir para o mapa.
- **Hover / Active:** hover clareia o amarelo; active desce 3 px e o degrau vira 1 px (80 ms).
- **Secondary:** fundo papel, contorno de tinta de 3 px, texto tinta em negrito 0.875rem, altura 44 px; hover em creme.
- **Destructive:** fundo rosa ameixa, texto branco, contorno de tinta; hover em rosa; desabilitado em cinza claro com texto tinta suave.
- **Link de ação:** texto em negrito sublinhado com 2 px de espessura e seta pixel 8x8 ("Ver mapa", "Ver todas"), alvo de 44 px; hover em grama funda.

### Cards / Containers
- **Corner Style:** reto (0 px).
- **Background:** papel.
- **Shadow Strategy:** sombra da página (ver Elevation & Depth).
- **Border:** tinta de 3 px.
- **Internal Padding:** 16 px no celular, 20 a 24 px no PC; caixas internas em creme com contorno de 2 px e 12 px de respiro.

### Inputs / Fields
- **Style:** fundo branco, contorno de tinta de 3 px, canto reto, altura 44 px, texto 1rem.
- **Focus:** contorno de foco de 3 px em tinta, afastado 2 px, sem arredondar.
- **Error:** mensagem em rosa ameixa e negrito abaixo do campo.

### Navigation
- **Menu lateral (PC e gaveta no celular):** fundo grama da moldura, divisórias de tinta de 3 px. Itens em Atkinson negrito 15px com ícone pixel PNG de 24 px (`public/pixel/icone_*.png`, recortados da folha "Ícones da interface 2"); hover em grama; item ativo vira um retângulo de papel com contorno de tinta de 3 px. No rodapé, cartão de papel do Mentor IA com o cofrinho professor.
- **Barra de baixo (celular):** papel com contorno superior de tinta, 5 abas (Início, Mapa, Objetivos, Investir, Mais) com ícone pixel PNG de 28 px e rótulo de 0.75rem. "Mais" são três quadradinhos de tinta. Inativa em tinta suave; ativa em grama funda com um traço de 5 px no topo, para não depender só da cor.
- **Cabeçalho:** grama da moldura, título em Jersey 15, saudação em Atkinson, chip de saldo (moeda pixel e número em papel com contorno, leva ao extrato) e avatar quadrado com selo do nível em moeda.

### Faixa de Progresso
Uma página de papel dividida em três colunas por linhas de tinta: Nível (barra de 10 blocos moeda e XP com raio pixel), Vidas (corações pixel; vazios em cinza translúcido) e Ofensiva (foguinho pixel 8x8 e "Hoje feito" em grama funda). Cada coluna tem um botão "?" quadrado de 2 px que abre uma ajuda em papel.

### Página do Álbum (componente assinatura)
- **Figurinha colada:** fundo pastel em rodízio (céu, pêssego, moeda, grama), borda branca de 4 px, contorno de tinta de 3 px, giro leve, número no canto, bandeira pixel, desenho pixel do Midjourney e título curto. Ao abrir a página, cada figurinha assenta uma vez (420 ms, `cubic-bezier(0.16, 1, 0.3, 1)`, 50 ms de atraso entre elas).
- **Espaço da próxima lição:** fundo creme, borda tracejada rosa ameixa de 3 px, número grande rosa ameixa, título em Jersey 15, prêmio em XP e moedas com ícones pixel, fantasma da figurinha a 25% em cinza, botão principal Começar embaixo.
- **Espaço vazio:** só borda tracejada pontilhado de 3 px, número e título em tinta suave.
- **Carregando:** esqueleto no formato da página com listras de 8 px em dois tons de papel, nunca a palavra "Carregando".

### Barra em Blocos
Progresso nunca é barra lisa: uma fileira de blocos com contorno de tinta de 2 px e 2 px de intervalo, cheios em moeda (nível) ou grama (missões) e vazios em branco ou papel.

### Aula jogável (aba Aulas e antes do quiz)
A aula vem do back em seções "## " e vira páginas, uma ideia por vez, com a Barra em Blocos no topo. Cada página traz um desafio gerado do próprio texto, que trava o "Próxima" até ser resolvido:
- **Encaixe as peças:** lista "**Nome:** explicação"; peça de quebra-cabeça (contorno de 3 px, sombra de 4 px, dente quadrado) vai pra vaga tracejada. Toque ou arraste.
- **Complete a frase:** o primeiro **negrito** do parágrafo vira lacuna, com distratores tirados dos outros negritos e termos.
- **Ligue os pares:** termos e definições, em duas colunas.
- **Monte a frase:** o primeiro item do resumo quebrado em 3 a 5 peças.
Acerto fica grama com blip quadrado; erro treme e fica rosado, nunca custa vida, só estrela (3 de primeira, 2 com até dois erros, 1 depois). No fim, faixa moeda com o placar de estrelas.

## Do's and Don'ts

### Do:
- **Do** usar Atkinson Hyperlegible em todo algarismo, inclusive dentro de títulos em Jersey 15.
- **Do** contornar toda superfície com tinta (#452835) de 3 px, ou 2 px em elementos pequenos, com cantos retos.
- **Do** tirar imagens do Midjourney no estilo pixel art lápis de cor pastel e registrar o prompt em `docs/prompts_midjourney.md`.
- **Do** mostrar progresso em blocos, figurinhas e espaços tracejados.
- **Do** manter alvos de toque de pelo menos 44 px (48 px no botão principal, 60 px nas abas).
- **Do** respeitar `prefers-reduced-motion`: a regra global desliga animações e transições; só o indicador de carregamento continua, devagar.
- **Do** marcar estado ativo com mais de um sinal (cor e traço, ou cor e contorno).

### Don't:
- **Don't** usar degradê, brilho ou desfoque de fundo; cada cor é um tom chapado.
- **Don't** arredondar cantos de cartões, botões, campos ou foco no mundo novo.
- **Don't** escrever números na fonte pixel; dígito pixel se confunde (na antiga Pixelify o 5 virava S).
- **Don't** usar preto ou cinza neutro para texto e contorno; use a tinta ameixa.
- **Don't** dar o degrau sólido de botão a algo que não se aperta.
- **Don't** voltar ao painel escuro de cartões de número com degradê roxo, nem copiar estilo das telas ainda não migradas.
