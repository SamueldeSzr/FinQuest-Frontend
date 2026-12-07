# Prompts do Midjourney: visual pixel art do FinQuest

Objetivo: trocar os desenhos vetoriais do mapa de trilhas e do site por um visual pixel art **próprio**, sem copiar nenhum jogo existente.

## Como usar (ordem importa)

1. **Rodar primeiro o bloco 0 (exploração de estilo).** São 3 versões diferentes do mesmo mapa. Escolher a de que mais gostar.
2. **Copiar o link da imagem escolhida** e colar no lugar de `https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png` em todos os outros prompts (`--sref`). É isso que faz todas as peças saírem com a mesma paleta e o mesmo traço.
3. Depois que o personagem ficar pronto (bloco 1), o link dele vai **no começo** do prompt das outras poses (imagem de referência). A versão 8.2 do Midjourney não aceita `--oref`.
4. **Fundo:** todas as peças soltas pedem fundo magenta liso (`#FF00FF`). O Midjourney não gera fundo transparente, e o magenta é fácil de apagar (remove.bg, Photopea "Selecionar > Intervalo de cores" ou o `sharp` no Node).
5. **Redimensionar sempre com "vizinho mais próximo" (nearest neighbor)**, nunca bilinear, senão o pixel borra. No CSS, usar `image-rendering: pixelated;` nas imagens.
6. **Sempre deixar o `--ar` no prompt.** Sem ele o Midjourney usa a proporção da última imagem e a peça sai esticada (aconteceu com o personagem em 06/12). O `--sw 60` baixa a força do estilo pra ele obedecer o fundo magenta.
7. Se aparecer assinatura ou marca d'água falsa no canto, acrescentar `--no signature, watermark, letters`.
8. Gerar cada prompt umas 2 ou 3 vezes e comparar antes de escolher (dica do notebook "sites bonitos": nunca aceitar a primeira).

Formato que vou precisar de volta: PNG, um arquivo por peça, com o nome da lista "Arquivo" de cada bloco. Pode jogar tudo numa pasta `src/assets/pixel/` que eu encaixo no código.

---

## 0. Exploração de estilo (3 versões pra comparar)

Tema: **dinheiro como paisagem**. Casa da moeda, banco central, moedas, cédulas, florestas e montanhas, num mundo
claro e alegre de jogo de plataforma 16-bit visto de cima. (A rodada anterior, com A noturno, B neon e C papel, foi
descartada em 06/12: ficou sombria demais.)

**A: clássico 16-bit, cores vivas**
```
flat 2D pixel art overworld map for a money learning game, orthographic top-down view like a classic console world map, no perspective, every object drawn in flat front-facing sprites standing on a flat tile grid, a winding path with round level stops climbing from a green forest valley up to snowy mountains, a mint factory with a big coin press and chimney, a central bank building with white columns on a hill, a river of gold coins with a bridge made of a giant colorful Brazilian real banknote (blue, purple and orange, not a green dollar), rolling hills, clear blue sky with puffy clouds, saturated colors, thick dark outlines, 16-bit console era style, crisp pixels, no text --ar 9:16 --style raw --no perspective, vanishing point, 3d render, isometric, dollar bill
```

**B: traço de lápis de cor, pastel** ✅ escolhida por ele em 06/12
```
flat 2D pixel art overworld map for a finance game, orthographic top-down view, no perspective, soft hand-drawn crayon texture inside the pixels, pastel green hills with round bushes, a cute mint factory stamping coins, a little central bank with columns and a vault door, mountains made of stacked coins, a forest with colorful Brazilian real banknote leaves, a path of round stepping stones between level stops, warm sunny daylight, gentle rounded shapes, 16-bit style, crisp pixels, no text --ar 9:16 --style raw --no perspective, vanishing point, 3d render, isometric, dollar bill
```

**C: ilha do tesouro nacional, mais detalhada**
```
flat 2D pixel art island world map for a money education game, orthographic top-down view, no perspective, several themed zones connected by a dotted path: a pine forest, a rocky mountain range with a gold mine, a coin mint town with smoke chimneys, a capital city with a central bank and flag, a beach with a treasure chest, river and waterfalls, sea around the island, vivid daytime palette, 16-bit console era style, crisp pixels, no text --ar 9:16 --style raw --no perspective, vanishing point, 3d render, isometric, dollar bill
```

> **Perspectiva (06/12):** a 1ª rodada saiu em perspectiva (montanha encolhendo lá no fundo). Por isso os prompts pedem
> "orthographic top-down, no perspective" e o `--no` corta perspectiva e isometria. O mapa do app é montado em código
> a partir de peças soltas (chão, caminho, prédios), então tudo precisa estar na mesma vista chapada pra encaixar.
>
> O mapa claro funciona dentro do site escuro: ele vira uma "janela" colorida no meio da tela, como o mapa de um jogo.
> Se gostar de duas, misture: gere de novo com `--sref <LINK_A> <LINK_B>` que o Midjourney combina os estilos.

---

**Estilo escolhido (06/12):** as 3 imagens da opção B abaixo já estão coladas no `--sref` de todos os prompts.
`0_3.png`, `0_2.png` e `0_0.png` do job `ad75f0f5-570b-47de-af56-dcde08109a34`.

---

## 1. Personagem: a moeda R$ que anda pelo mapa

Arquivo: `personagem_frente.png`, `personagem_andando.png`, `personagem_comemora.png`

```
pixel art game mascot, a cheerful round gold coin character with a small "R$" engraved on its face, tiny arms and legs, big friendly eyes, simple outline, front view standing pose, full body centered with empty space around it, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --ar 1:1 --sw 60 --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --style raw
```

**✅ Personagem fechado em 06/12: só a imagem de frente** (`ca936077.../0_0.png`). A pose de andar abaixo foi testada e
saiu dura, com assinatura falsa no canto; não precisa. O código usa a mesma imagem pra andar (pulinho + espelhar).

~~Pose de andar (uma imagem só).~~ **Folha de 4 quadros foi descartada em 06/12:** o Midjourney perde o rosto e os
braços e quase não muda as pernas entre um quadro e outro. A caminhada é feita no código: o personagem dá pulinhos,
inclina e espelha quando vira de lado.
```
pixel art game mascot, this exact gold coin character with "$" engraved on its face between the eyes, tiny arms and legs, mid-step walking pose facing right, three-quarter view, full body centered with empty space around it, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --ar 1:1 --v 7 --oref https://cdn.midjourney.com/ca936077-7bc0-427f-97ee-16ccca688e2a/0_0.png --ow 200 --sw 60 --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --style raw
```

Comemorando (ao terminar lição):
```
https://cdn.midjourney.com/ca936077-7bc0-427f-97ee-16ccca688e2a/0_0.png pixel art, this exact gold coin mascot jumping with both arms up, small sparkles around it, centered, solid flat magenta background #FF00FF, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --style raw
```

---

## 2. Pontos de lição no mapa (4 estados)

Arquivo: `no_bloqueado.png`, `no_disponivel.png`, `no_atual.png`, `no_concluido.png`

```
pixel art game UI, 4 round level stop buttons in one row, top-down view, same size: (1) grey stone with a small padlock, (2) emerald green glowing button, (3) bright amber button with a pulsing ring, (4) gold button with a check mark and a small star, chunky 3D bottom edge so they look pressable, solid flat magenta background #FF00FF, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --ar 4:1 --style raw
```

**✅ Escolhida em 06/12:** `https://cdn.midjourney.com/3d32327f-bea9-4ee2-926b-87d22bb911af/0_2.png`

> Os estados não podem depender só da cor (heurística de acessibilidade): por isso cadeado, brilho, anel e check.

---

## 3. Chão de cada trilha (texturas que repetem)

Uma por trilha. O `--tile` faz a imagem emendar sem costura quando repete.
Arquivo: `chao_1.png` a `chao_6.png`

```
seamless pixel art ground texture, top-down, lush green grass with tiny flowers, subtle variation, crisp pixels, limited palette --tile --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --style raw
```

**✅ Chão 1 (verde) escolhido em 06/12:** `https://cdn.midjourney.com/3c50ad15-900b-444b-9d26-1c8b85c4d890/0_0.png`
(tem uma cerquinha vertical no meio que vai virar listra ao repetir: apagar com Vary Region ou no código).
**Prompt que funcionou** (base pros outros chãos, trocando só a cor e os enfeitinhos): "cartoon grass for a cute 16-bit game,
flat solid base color with small simple rounded tufts... only 3 shades, big chunky pixels, very low detail, mostly empty
flat color", `--sw 50`, `--no ... realistic, photo, grass blades, dense foliage`.

**✅ Chão 3 (âmbar/areia) escolhido em 06/12:** `https://cdn.midjourney.com/aafbecdc-018d-4329-b18d-f21f662369bf/0_2.png`
**Truque que resolveu:** nos chãos, o `--sref` é a grama aprovada (e não os mapas, que são paisagens com céu e faziam
sair deserto visto de lado com horizonte). `--sw 80` + `--no sky, horizon, clouds, landscape, text`.

**✅ Chão 4 (roxo) escolhido em 06/12:** `https://cdn.midjourney.com/57ee5671-8ff2-499c-b499-f0e7a9bf2586/0_1.png` (moitas grandes e escuras: clarear no código se esconderem os pontos)

**✅ Chão 5 (rosa) escolhido em 06/12:** `https://cdn.midjourney.com/7592c600-3a50-44b3-9d3c-f96f0d844bb4/0_2.png`

**✅ Chão 6 (turquesa) escolhido em 06/12:** `https://cdn.midjourney.com/47d2c60e-32f5-4e10-aaf5-cf92a342eae4/0_0.png`

**✅ Chão 2 (azul/água) escolhido em 06/12:** `https://cdn.midjourney.com/a2c5300f-d511-4d10-a56a-aef17051ca11/0_1.png`

**⚠️ Chão 1 (verde), 1ª escolha descartada:** `b2344286.../0_0.png` tinha a mesma moeda de olhinhos no meio. Refazer.

⚠️ **Chão 2 (06/12) saiu com uma moeda de olhinhos no meio da água:** o `--sref` puxa o personagem pra dentro da textura.
Em todo chão usar `--sw 30` e `--no coin, character, face, eyes, signature, watermark, letters`.

Trocar o trecho em negrito pras outras trilhas (uma cor de trilha cada, na ordem do app):
1. verde: **lush green grass with tiny flowers**
2. azul: **shallow blue water with small ripples and lily pads**
3. âmbar: **golden sand with small pebbles and dry grass**
4. roxo: **purple twilight moss with tiny glowing mushrooms**
5. rosa: **pink autumn leaves on soft soil**
6. turquesa: **teal tiled plaza stone of a small modern town**

Caminho (a trilha que o personagem segue):

**✅ Escolhido em 06/12:** `https://cdn.midjourney.com/07fe2449-34db-435c-9065-134f0992ce3f/0_3.png` (bege claro; as outras 3 sumiam no chão de areia). No código: borda escura dos dois lados.

```
seamless pixel art dirt path texture, top-down, light brown packed earth with small stones along the edges, crisp pixels --tile --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --style raw
```

---

## 4. Enfeites do mapa

Arquivo: um PNG por objeto, nome do item em português (`arvore_moeda.png`, `cofrinho_casa.png`...)

```
pixel art game asset sheet, top-down 3/4 view, 8 separate small objects in a grid with space between them: a tree with gold coin fruits, a house shaped like a piggy bank, a small bank building with columns, a pile of gold coins, a wooden signpost, a rock, a bush, a treasure chest, solid flat magenta background #FF00FF, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --ar 2:1 --style raw
```

**✅ Enfeites escolhidos em 06/12:** `https://cdn.midjourney.com/61ea126e-761b-474f-8408-3aff8b070e79/0_2.png` (9 objetos: árvore de moedas, casa, cofrinho com moeda, banco central com bandeira, casa da moeda, pilha de moedas, placa, moita, baú)

Placa de início de trilha (o nome eu escrevo por cima em HTML, então ela vem em branco):
```
pixel art wooden banner sign hanging between two posts, blank empty board with no letters, top-down 3/4 view, solid flat magenta background #FF00FF, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --ar 3:1 --style raw
```

---

## 5. Ícones da interface

Arquivo: `icone_<nome>.png`

```
pixel art icon set, 10 icons in a 5x2 grid, same size, thick outline, readable at 24 pixels: heart, gold coin with R$, lightning bolt, green flag, padlock, star, trophy, target, rising line chart, piggy bank, solid flat magenta background #FF00FF, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --ar 5:2 --style raw
```

---

**✅ Ícones escolhidos em 06/12:** `https://cdn.midjourney.com/c9d6f029-2c6f-4cd8-8393-f241b10ea9f1/0_2.png` (cadeado cinza, bandeira verde igual à do logo)

---

## 6. Logo

Mantém o significado do logo atual (moeda R$ + pegadas + bandeira = "caminhar até a meta"):
```
pixel art logo emblem for a finance learning game, a gold R$ coin with a small trail of footprints leading to a green flag, simple and bold, readable at small size, solid flat magenta background #FF00FF, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --style raw
```

---

**✅ Logo escolhido em 06/12:** `https://cdn.midjourney.com/ac066594-04dc-483d-805d-ea5d3133a684/0_0.png` (pegadas fracas; no cabeçalho só a moeda + bandeira contam; recortar bem justo)

---

## 7. Fundo da tela de login

```
pixel art landscape for a mobile app login screen, bright morning sky with puffy clouds over green rolling hills, a small path leading to a distant town with a mint factory and a central bank, a few gold coins sparkling along the way, lots of empty dark space in the middle for a form, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --ar 9:16 --style raw
```

---

**✅ Login celular escolhido em 06/12:** `https://cdn.midjourney.com/2466ac66-52c0-4dd7-97d4-9fbdb371c39a/0_1.png`
**✅ Login PC escolhido em 06/12:** `https://cdn.midjourney.com/506156d3-6406-43fb-94d0-970bb640c2b0/0_3.png` (mesmo prompt com `--ar 16:9` e "empty area of plain sky in the center")

---

## Mentor IA: cofrinho professor

Substitui o robozinho roxo do Mentor (cabeçalho, avatar das respostas e "digitando"). Recorte do fundo verde e da sombra verde escura: `public/pixel/mentor.png` (256 px de altura).

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game mascot, a friendly pink piggy bank teacher character, round chubby body with a coin slot on its back, small round glasses, holding an open book, gentle smile, big kind eyes, tiny arms and legs, simple dark outline, front view standing pose, full body centered with empty space around it, isolated sprite on a solid flat pure green chroma key background #00FF00, crisp pixels, no text --no signature, watermark, letters --ar 1:1 --raw --v 8.2
```

**✅ Mentor escolhido em 06/12:** `https://cdn.midjourney.com/7f89f11f-e358-41c4-9b63-e4088a33f84d/0_0.png`

---

## Ícones da interface 2 (menu, ofensiva, sair)

Arquivos: `icone_casa`, `icone_mapa`, `icone_missoes`, `icone_podio`, `icone_fogo`, `icone_porta`, `icone_album`, `icone_ajuda` (fundo rosa e sombra recortados).

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art icon set, 8 icons in a 4x2 grid, same size, thick dark outline, readable at 24 pixels: small house, folded paper map, clipboard with green checkmark, winners podium with three steps, orange flame, open wooden door, open sticker album book, round question mark bubble, solid flat magenta background #FF00FF, crisp pixels, no text --sref https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_3.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_2.png https://cdn.midjourney.com/ad75f0f5-570b-47de-af56-dcde08109a34/0_0.png --ar 2:1 --raw --v 8.2
```

**✅ Ícones 2 escolhidos em 06/12:** `https://cdn.midjourney.com/c89860f1-3f2b-4000-9391-5f5175cc67c9/0_2.png`

---


## Figurinhas das lições (licao_N.png)

Mesmo estilo da figurinha 1 (nota com a moedinha de olhos). Pode gerar todas de uma vez; salve cada escolhida em `public/pixel/licao_N.png` (N = número da lição). O fundo rosa/magenta é recortado depois.

- **1. O que é dinheiro?** ✅ escolhida: `https://cdn.midjourney.com/542b8713-f463-48d2-a4ec-adfa0fd3c1dc/0_2.png`
- **2 a 9** ✅ geradas numa folha só (grade 4x2, sem sombra) e separadas pelo script de recorte: `https://cdn.midjourney.com/a59a5d41-02c1-4830-9f0c-909f60c0c31c/0_0.png`

**10 a 18** ✅ escolhida a 4ª opção da folha (job 05d7b4a7-e9d4-4c50-b137-a5f28fff0fd3, imagem 3) e recortada. Prompt usado (folha 3x3, na ordem da lição 10 à 18; recortar com `separar_folha.py folha.png public/pixel 3 3 10`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker sheet, 9 separate stickers in a 3x3 grid with wide empty space between them, same size and same style, each one a simple small scene: 10) a small balance scale with a solid gold bar on one pan and a zigzag up-and-down arrow on the other, a small round gold coin character with two simple dark eyes sitting at its base; 11) a small sand hourglass next to a round shield, a small round gold coin character with two simple dark eyes peeking from behind the shield; 12) three small woven baskets side by side, each holding one different thing: a gold coin, a tiny gold bar, a tiny green plant, a small round gold coin character with two simple dark eyes hopping between them; 13) a smartphone with a chat bubble on the screen and a fishing hook hanging into the bubble, a small round gold coin character with two simple dark eyes looking worried beside it; 14) a paper bill with a barcode pierced by a fishing hook and a small red warning triangle, a small round gold coin character with two simple dark eyes beside it; 15) a big padlock with a key and a small shield, a small round gold coin character with two simple dark eyes hugging the padlock; 16) a round red and white target with an arrow stuck in the center, a small round gold coin character with two simple dark eyes cheering next to it; 17) a small shopping cart overflowing with gift boxes and a credit card sticking out, a small round gold coin character with two simple dark eyes looking surprised; 18) a small rolled map with a dotted path leading to a little gold flag, a small round gold coin character with two simple dark eyes standing on the path, thick dark outline, flat soft colors, top-down 3/4 view, no shadows, isolated sprites on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers, shadow --sref https://cdn.midjourney.com/a59a5d41-02c1-4830-9f0c-909f60c0c31c/0_0.png --ar 1:1 --raw --v 8.2
```

**19 a 21** ✅ 19 e 20 da 2ª opção da folha (job ac4c2aca-ed90-410e-b8fd-7b6c6d3d400c); a 21 veio do prompt "21 sozinha" (job d00858ed-38c5-4781-9aef-1a555c95193e, imagem 4). Prompt da folha (trilha Saindo das dívidas; folha 3x1; recortar com `separar_folha.py folha.png public/pixel 3 1 19`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker sheet, 3 separate stickers in one row with wide empty space between them, same size and same style, each one a simple small scene: 19) a long paper receipt unrolling with a heavy iron ball and chain attached to it, a small round gold coin character with two simple dark eyes looking at it with a magnifying glass; 20) a short stack of three paper bills tied in order with a red ribbon, the top one with a big red tag, a small round gold coin character with two simple dark eyes pointing at the top one; 21) two hands shaking over a small paper contract with a green checkmark, a small shield beside it, a small round gold coin character with two simple dark eyes smiling between them, thick dark outline, flat soft colors, top-down 3/4 view, no shadows, isolated sprites on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers, shadow --sref https://cdn.midjourney.com/a59a5d41-02c1-4830-9f0c-909f60c0c31c/0_0.png --ar 3:1 --raw --v 8.2
```

**21 sozinha** (o aperto de mão da folha 19 a 21 saiu torto; sem mãos agora)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a small paper contract with a big green checkmark and a signature line, a small round gold coin character with two simple dark eyes holding a big pen and signing it, a small blue shield standing beside the paper, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, no shadows, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers, shadow, hands --sref https://cdn.midjourney.com/a59a5d41-02c1-4830-9f0c-909f60c0c31c/0_0.png --ar 1:1 --raw --v 8.2
```

**2. Renda e despesas** (salvar como `licao_2.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a small round gold coin character with two simple dark eyes standing between a small green arrow pointing up on the left and a small red arrow pointing down on the right, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```

**3. Necessidades x desejos** (salvar como `licao_3.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a small round gold coin character with two simple dark eyes between a bowl of rice and beans on one side and a shiny video game controller on the other side, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```

**4. O que é poupar?** (salvar como `licao_4.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a pink piggy bank with a small round gold coin character with two simple dark eyes dropping into the slot on its back, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```

**5. Reserva de emergência** (salvar como `licao_5.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a small sturdy wooden chest with a red cross on the lid, slightly open, with a small round gold coin character with two simple dark eyes peeking out, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```

**6. Criando um orçamento** (salvar como `licao_6.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a small open notebook with a few drawn lines and a pencil, a small round gold coin character with two simple dark eyes sitting on the page, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```

**7. O que são juros?** (salvar como `licao_7.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a small round gold coin character with two simple dark eyes next to a tiny sprout growing out of a small pile of gold coins, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```

**8. Juros simples x compostos** (salvar como `licao_8.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, two small stacks of gold coins side by side, the left one short and the right one much taller like a staircase, a small round gold coin character with two simple dark eyes on top of the tall stack, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```

**9. Uso consciente do crédito** (salvar como `licao_9.png`)

```
https://s.mj.run/ayzZsbXl8D0 https://s.mj.run/CvjZO0R3qR4 pixel art game sticker, a plain credit card with a small padlock on it, a small round gold coin character with two simple dark eyes standing next to it holding a tiny shield, simple scene centered with empty space around it, thick dark outline, flat soft colors, top-down 3/4 view, isolated sprite on a solid flat pure magenta background #FF00FF, crisp pixels, no text --no signature, watermark, letters, numbers --ar 1:1 --raw --v 8.2
```


## Avatares do jogador (avatar_1..8.png) ✅

Folha 4x2 escolhida: `https://cdn.midjourney.com/3a76cd1b-2b71-4919-a723-fa01e9142a5e/0_0.png` (cacheado, liso, rabo de cavalo ruivo, loiro espetado, tranças, raspado, óculos, hijab). Recortada pelo mesmo script das figurinhas.

## Lista final pra baixar (salvar em `src/assets/pixel/` com estes nomes)

| Arquivo | Link |
|---|---|
| personagem.png | https://cdn.midjourney.com/ca936077-7bc0-427f-97ee-16ccca688e2a/0_0.png |
| pontos_licao.png | https://cdn.midjourney.com/3d32327f-bea9-4ee2-926b-87d22bb911af/0_2.png |
| chao_1_verde.png | https://cdn.midjourney.com/3c50ad15-900b-444b-9d26-1c8b85c4d890/0_0.png |
| chao_2_azul.png | https://cdn.midjourney.com/a2c5300f-d511-4d10-a56a-aef17051ca11/0_1.png |
| chao_3_ambar.png | https://cdn.midjourney.com/aafbecdc-018d-4329-b18d-f21f662369bf/0_2.png |
| chao_4_roxo.png | https://cdn.midjourney.com/57ee5671-8ff2-499c-b499-f0e7a9bf2586/0_1.png |
| chao_5_rosa.png | https://cdn.midjourney.com/7592c600-3a50-44b3-9d3c-f96f0d844bb4/0_2.png |
| chao_6_turquesa.png | https://cdn.midjourney.com/47d2c60e-32f5-4e10-aaf5-cf92a342eae4/0_0.png |
| caminho.png | https://cdn.midjourney.com/07fe2449-34db-435c-9065-134f0992ce3f/0_3.png |
| enfeites.png | https://cdn.midjourney.com/61ea126e-761b-474f-8408-3aff8b070e79/0_2.png |
| icones.png | https://cdn.midjourney.com/c9d6f029-2c6f-4cd8-8393-f241b10ea9f1/0_2.png |
| logo.png | https://cdn.midjourney.com/ac066594-04dc-483d-805d-ea5d3133a684/0_0.png |
| login_celular.png | https://cdn.midjourney.com/2466ac66-52c0-4dd7-97d4-9fbdb371c39a/0_1.png |
| login_pc.png | https://cdn.midjourney.com/506156d3-6406-43fb-94d0-970bb640c2b0/0_3.png |
| mentor.png | https://cdn.midjourney.com/7f89f11f-e358-41c4-9b63-e4088a33f84d/0_0.png |
| icones_2.png | https://cdn.midjourney.com/c89860f1-3f2b-4000-9391-5f5175cc67c9/0_2.png |

---

## O que NÃO pedir (evitar cara de "IA genérica")

- Gradiente roxo em tudo, brilho em tudo, card genérico: o notebook "sites bonitos" chama isso de *AI slop*.
- Texto dentro da imagem: o Midjourney erra letra, e texto em imagem não é lido por leitor de tela. Todo texto fica no HTML.
- Nome de jogo existente ou personagem conhecido no prompt. O estilo tem que ser nosso.

## Fonte (combina com o pixel art)

- **Títulos:** [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (pixel, mas ainda legível).
- **Texto corrido:** continua a fonte atual. Fonte pixel em parágrafo cansa a leitura e piora a acessibilidade.
