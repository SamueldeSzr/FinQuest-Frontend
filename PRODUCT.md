# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Adultos leigos em finanças, de qualquer idade, no Brasil. Nunca aprenderam o básico (reserva de emergência, orçamento, juros, investimentos) e querem aprender sem aula chata. Usam principalmente o celular, em momentos curtos do dia.

## Product Purpose

App de educação financeira gamificado: a pessoa aprende por lições curtas e pratica o que aprendeu investindo dinheiro de mentira. Nasceu como PI do 3º semestre de DSM da FATEC Cotia, mas o sucesso que importa é uso real depois do PI: gente fora da faculdade que volta todo dia e muda como lida com o próprio dinheiro.

## Positioning

Duas coisas juntas formam o centro do produto:

1. **Mapa de lições:** as trilhas são um caminho de jogo, com personagem que anda de lição em lição.
2. **Moedas que valem reais:** cada moeda ganha nas lições vale R$ 1,00 e é o saldo usado no simulador de investimentos, com ativos reais, gráfico de preço e carteira.

Aprender gera o dinheiro que se pratica investindo. Ainda não foi pesquisado se existe concorrente igual: não afirmar exclusividade.

## Operating Context

- Uso principal no celular (navegação embaixo: Início, Mapa, Objetivos, Investir, Mais); no PC, menu lateral.
- Telas: Início (dashboard), Mapa (trilhas e lições com quiz), Objetivos, Conquistas, Missões, Simulador, Ranking, Mentor IA (beta), login, cadastro, privacidade.
- Front Angular 21 publicado na Vercel; API Spring Boot com Postgres. O servidor pode demorar pra acordar e a interface explica isso.
- Avaliação acadêmica pela banca do PI, com conteúdo de IHC do semestre (Nielsen, affordances, semiótica, acessibilidade) registrado em `docs/IHC.md`.

## Capabilities and Constraints

- Tudo em português do Brasil, sempre "você". Valores em reais. 1 moeda = R$ 1,00.
- Termos fixos: XP (⚡), moedas (moeda de R$), vidas (coração), ofensiva, trilha, lição, nível.
- Quiz único: azul = escolhida, verde = certa, vermelho = errada, sempre com ✓/✗ e frase.
- Mentor IA responde dúvidas de finanças; respostas são geradas por IA e podem errar, e a interface avisa.
- Ações destrutivas (sair da lição, apagar objetivo) pedem confirmação.

## Brand Commitments

- Nome: FinQuest.
- Logo: moeda de R$ com bandeira verde (`public/pixel/logo.png`). O personagem do mapa é a mesma moeda: marca e jogo falam a mesma língua.
- Mascote do Mentor IA: cofrinho professor (`public/pixel/mentor.png`).
- Peças de arte geradas no Midjourney, com prompts e links registrados em `docs/prompts_midjourney.md`.
- Texto nunca dentro de imagem: todo texto fica no HTML.

## Evidence on Hand

- Peças de arte em `public/pixel/` (mapa, chão, enfeites, ícones, login, logo, personagem, mentor).
- Registro de IHC em `docs/IHC.md`.
- Não há depoimentos, número de usuários, métricas de uso nem pesquisa de concorrentes: não inventar.

## Product Principles

1. Aprender vem antes de investir: o dinheiro do simulador é ganho estudando.
2. Fala de leigo: sem jargão sem explicação; cada símbolo do jogo tem significado fixo e explicado.
3. Celular primeiro, sessões curtas: a ação principal (continuar de onde parou) aparece primeiro.
4. Honestidade: IA avisa que pode errar, resultados refletem os acertos de verdade, nada de dado inventado.

## Accessibility & Inclusion

- Alvos de toque com pelo menos 44 px.
- Estado nunca só por cor (WCAG 1.4.1): ícone, texto ou traço junto.
- Mapa navegável pelo teclado (setas e Enter).
- Respeitar "reduzir movimento" (WCAG 2.3.3): animações viram mudança direta.
- Público leigo e de qualquer idade: texto legível e contraste adequado.
