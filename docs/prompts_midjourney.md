# Prompts do Midjourney: visual pixel art do FinQuest

Objetivo: trocar os desenhos vetoriais do mapa de trilhas e do site por um visual pixel art **próprio**, sem copiar nenhum jogo existente.

## Como usar (ordem importa)

1. **Rodar primeiro o bloco 0 (exploração de estilo).** São 3 versões diferentes do mesmo mapa. Escolher a de que mais gostar.
2. **Copiar o link da imagem escolhida** e colar no lugar de `<LINK_DO_ESTILO>` em todos os outros prompts (`--sref`). É isso que faz todas as peças saírem com a mesma paleta e o mesmo traço.
3. Depois que o personagem ficar pronto (bloco 1), usar o link dele em `<LINK_DO_PERSONAGEM>` (`--oref`) pras outras poses.
4. **Fundo:** todas as peças soltas pedem fundo magenta liso (`#FF00FF`). O Midjourney não gera fundo transparente, e o magenta é fácil de apagar (remove.bg, Photopea "Selecionar > Intervalo de cores" ou o `sharp` no Node).
5. **Redimensionar sempre com "vizinho mais próximo" (nearest neighbor)**, nunca bilinear, senão o pixel borra. No CSS, usar `image-rendering: pixelated;` nas imagens.
6. Gerar cada prompt umas 2 ou 3 vezes e comparar antes de escolher (dica do notebook "sites bonitos": nunca aceitar a primeira).

Formato que vou precisar de volta: PNG, um arquivo por peça, com o nome da lista "Arquivo" de cada bloco. Pode jogar tudo numa pasta `src/assets/pixel/` que eu encaixo no código.

---

## 0. Exploração de estilo (3 versões pra comparar)

**A: aconchegante e quente**
```
top-down pixel art world map for a personal finance learning game, a winding dirt path connecting round level stops across green meadows, a small river, wooden bridges, little houses shaped like piggy banks, coin trees, warm sunset palette, 16-bit era look, crisp pixels, limited 24 color palette, cozy and friendly, no text --ar 9:16 --style raw
```

**B: noturno e neon**
```
top-down pixel art world map for a money learning game, glowing path through a night landscape with small bank buildings, stacks of gold coins, rising chart shaped hills, dark navy background with emerald and amber highlights, crisp 16-bit pixels, limited palette, calm and readable, no text --ar 9:16 --style raw
```

**C: mapa de papel**
```
pixel art treasure-map style overworld for a finance education game, parchment colored ground, dotted path between numbered circular stops, tiny pixel landmarks (vault, market stall, lighthouse, mountain of coins), soft pastel palette, clean 16-bit pixels, no text --ar 9:16 --style raw
```

> O app hoje tem fundo escuro (azul marinho) com verde, azul, âmbar e roxo. A versão **B** encaixa sem mudar o resto do site; A e C pedem repintar o site inteiro.

---

## 1. Personagem: a moeda R$ que anda pelo mapa

Arquivo: `personagem_frente.png`, `personagem_lado_1.png` a `personagem_lado_4.png`, `personagem_comemora.png`

```
pixel art game mascot, a cheerful round gold coin character with a small "R$" engraved on its face, tiny arms and legs, big friendly eyes, simple outline, front view standing pose, centered, solid flat magenta background #FF00FF, 64x64 sprite look, crisp pixels, no text --sref <LINK_DO_ESTILO> --style raw
```

Folha de caminhada (depois que o de cima ficar bom):
```
pixel art sprite sheet, the same gold coin mascot walking to the right, 4 animation frames in one horizontal row, evenly spaced, same size each frame, side view, solid flat magenta background #FF00FF, crisp pixels, no text --oref <LINK_DO_PERSONAGEM> --sref <LINK_DO_ESTILO> --ar 4:1 --style raw
```

Comemorando (ao terminar lição):
```
pixel art, the same gold coin mascot jumping with both arms up, small sparkles around it, centered, solid flat magenta background #FF00FF, crisp pixels, no text --oref <LINK_DO_PERSONAGEM> --sref <LINK_DO_ESTILO> --style raw
```

---

## 2. Pontos de lição no mapa (4 estados)

Arquivo: `no_bloqueado.png`, `no_disponivel.png`, `no_atual.png`, `no_concluido.png`

```
pixel art game UI, 4 round level stop buttons in one row, top-down view, same size: (1) grey stone with a small padlock, (2) emerald green glowing button, (3) bright amber button with a pulsing ring, (4) gold button with a check mark and a small star, chunky 3D bottom edge so they look pressable, solid flat magenta background #FF00FF, crisp pixels, no text --sref <LINK_DO_ESTILO> --ar 4:1 --style raw
```

> Os estados não podem depender só da cor (heurística de acessibilidade): por isso cadeado, brilho, anel e check.

---

## 3. Chão de cada trilha (texturas que repetem)

Uma por trilha. O `--tile` faz a imagem emendar sem costura quando repete.
Arquivo: `chao_1.png` a `chao_6.png`

```
seamless pixel art ground texture, top-down, lush green grass with tiny flowers, subtle variation, crisp pixels, limited palette --tile --sref <LINK_DO_ESTILO> --style raw
```

Trocar o trecho em negrito pras outras trilhas (uma cor de trilha cada, na ordem do app):
1. verde: **lush green grass with tiny flowers**
2. azul: **shallow blue water with small ripples and lily pads**
3. âmbar: **golden sand with small pebbles and dry grass**
4. roxo: **purple twilight moss with tiny glowing mushrooms**
5. rosa: **pink autumn leaves on soft soil**
6. turquesa: **teal tiled plaza stone of a small modern town**

Caminho (a trilha que o personagem segue):
```
seamless pixel art dirt path texture, top-down, light brown packed earth with small stones along the edges, crisp pixels --tile --sref <LINK_DO_ESTILO> --style raw
```

---

## 4. Enfeites do mapa

Arquivo: um PNG por objeto, nome do item em português (`arvore_moeda.png`, `cofrinho_casa.png`...)

```
pixel art game asset sheet, top-down 3/4 view, 8 separate small objects in a grid with space between them: a tree with gold coin fruits, a house shaped like a piggy bank, a small bank building with columns, a pile of gold coins, a wooden signpost, a rock, a bush, a treasure chest, solid flat magenta background #FF00FF, crisp pixels, no text --sref <LINK_DO_ESTILO> --ar 2:1 --style raw
```

Placa de início de trilha (o nome eu escrevo por cima em HTML, então ela vem em branco):
```
pixel art wooden banner sign hanging between two posts, blank empty board with no letters, top-down 3/4 view, solid flat magenta background #FF00FF, crisp pixels, no text --sref <LINK_DO_ESTILO> --ar 3:1 --style raw
```

---

## 5. Ícones da interface

Arquivo: `icone_<nome>.png`

```
pixel art icon set, 10 icons in a 5x2 grid, same size, thick outline, readable at 24 pixels: heart, gold coin with R$, lightning bolt, green flag, padlock, star, trophy, target, rising line chart, piggy bank, solid flat magenta background #FF00FF, crisp pixels, no text --sref <LINK_DO_ESTILO> --ar 5:2 --style raw
```

---

## 6. Logo

Mantém o significado do logo atual (moeda R$ + pegadas + bandeira = "caminhar até a meta"):
```
pixel art logo emblem for a finance learning game, a gold R$ coin with a small trail of footprints leading to a green flag, simple and bold, readable at small size, solid flat magenta background #FF00FF, crisp pixels, no text --sref <LINK_DO_ESTILO> --style raw
```

---

## 7. Fundo da tela de login

```
pixel art landscape for a mobile app login screen, calm night sky with stars over rolling hills, a small path leading to a distant glowing town, lots of empty dark space in the middle for a form, crisp pixels, no text --sref <LINK_DO_ESTILO> --ar 9:16 --style raw
```

---

## O que NÃO pedir (evitar cara de "IA genérica")

- Gradiente roxo em tudo, brilho em tudo, card genérico: o notebook "sites bonitos" chama isso de *AI slop*.
- Texto dentro da imagem: o Midjourney erra letra, e texto em imagem não é lido por leitor de tela. Todo texto fica no HTML.
- Nome de jogo existente ou personagem conhecido no prompt. O estilo tem que ser nosso.

## Fonte (combina com o pixel art)

- **Títulos:** [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (pixel, mas ainda legível).
- **Texto corrido:** continua a fonte atual. Fonte pixel em parágrafo cansa a leitura e piora a acessibilidade.
