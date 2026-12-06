# IHC aplicada no FinQuest

Registro do que mudou no front a partir do conteúdo de IHC do semestre (heurísticas de Nielsen,
affordances, inspeção semiótica, acessibilidade). Severidade na escala de Nielsen (0 a 4).

## Celular primeiro

- Barra de navegação embaixo (Início, Mapa, Objetivos, Investir, Mais), com ícone **e** rótulo.
  A aba ativa é marcada por cor, traço em cima e negrito: não depende só de cor (WCAG 1.4.1).
- Alvos de toque com pelo menos 44 px. Modais viram "folha" que sobe de baixo no celular.
- Saldo de moedas sempre visível no topo, com atalho pro extrato.
- No Início, "Continuar de onde parou" vem primeiro no celular: é a ação principal.

## Heurísticas de Nielsen

| # | Heurística | Problema | Sev. | Correção |
|---|---|---|---|---|
| 1 | Visibilidade do status | Cabeçalho dizia "Dashboard" em Objetivos e Conquistas | 2 | Título certo em toda tela |
| 2 | Mundo real | Textos em português de Portugal ("palavra-passe", "a carregar", "tens") pra público brasileiro | 3 | Tudo em PT-BR, sempre "você" |
| 2 | Mundo real | Objetivos em euro | 3 | Tudo em reais. 1 moeda = R$ 1,00 |
| 3 | Controle e liberdade | Sair da lição jogava fora o progresso sem perguntar | 3 | Janela "Sair da lição?" |
| 4 | Consistência | Dois quizzes com regras e resultados diferentes (Trilhas e Simulados) | 3 | Um quiz só; link antigo cai na lição |
| 4 | Consistência | Alternativa escolhida em verde, a mesma cor de "certa" | 3 | Azul = escolhida, verde = certa, vermelho = errada |
| 5 | Prevenção de erros | Apagar objetivo sem confirmação | 3 | Janela de confirmação |
| 5 | Prevenção de erros | Senha mínima de 4 caracteres | 2 | Mínimo 8 + medidor de força |
| 6 | Reconhecer em vez de lembrar | Mentor sem pista do que perguntar | 1 | Sugestões de pergunta |
| 7 | Flexibilidade | Mapa só por toque | 1 | Setas do teclado andam no mapa, Enter abre |
| 8 | Estética minimalista | Resultado verde mesmo errando tudo | 2 | Resultado proporcional aos acertos |
| 9 | Recuperar de erros | "Não foi possível ligar ao servidor" | 2 | Explica que o servidor pode estar acordando e o que fazer |
| 10 | Ajuda | Sem "Esqueci minha senha"; XP, vidas e ofensiva sem explicação | 2 | Link que explica o caminho que existe hoje; "?" nos cartões |

## Affordances

- **Explícita**: botões principais "apertáveis" (sombra embaixo que some ao tocar).
- **Padrão**: chevron "›" em tudo que leva pra outra tela; olho pra mostrar a senha.
- **Negativa**: lição trancada com cadeado e o motivo escrito; botão desabilitado diz o que falta
  ("Escolha uma alternativa").
- **Falsas removidas**: cartões de número e de troféu mudavam com o mouse sem ser clicáveis.
  Os de número perderam o efeito; os troféus do Início viraram links de verdade.
- **Metafórica**: o mapa de lições (caminho, pegadas, bandeira).

## Inspeção semiótica

- O logo passou a ser o signo da análise (A02): moeda de R$ (**ícone**), pegadas subindo (**índice**),
  bandeira verde com estrela (**símbolo** de meta cumprida).
- O personagem do mapa é a mesma moeda, com a mesma bandeira: marca e jogo falam a mesma língua.
- Signos fixos no app inteiro: ⚡ = XP (antes era "$", que se confunde com dinheiro),
  moeda R$ = moedas, coração = vidas, bandeira verde = concluído, cadeado = trancado.
- Signos metalinguísticos: o mapa tem legenda que explica os próprios símbolos, e o "?" explica XP,
  vidas e ofensiva.
- Feedback do quiz não depende só de cor: ✓/✗ e uma frase ("Resposta certa!").

## Mapa de lições

Caminho em zigue-zague com regiões por trilha. Tocar numa lição faz o personagem andar pelo
caminho, passando por cada lição até chegar, e abre a ficha dela (prêmio em XP e em R$, número de
questões, botão de começar). Ao concluir uma lição, ele anda sozinho até a próxima.
Quem ativa "reduzir movimento" no sistema vê o personagem pular direto (WCAG 2.3.3).
