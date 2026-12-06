/**
 * Mesma curva de nível do back (CurvaNivel.java). Não mudar uma sem mudar a outra.
 *
 * XP total para chegar ao nível N = 50 × N × (N − 1)
 *   nível 1 → 0 · nível 2 → 100 · nível 3 → 300 · nível 4 → 600 · nível 5 → 1000
 * Cada nível pede 100 XP a mais que o anterior.
 */
export function xpParaNivel(nivel: number): number {
  return nivel <= 1 ? 0 : 50 * nivel * (nivel - 1);
}

/** Dados da barra de XP de um jogador. */
export function progressoNivel(nivel: number | undefined, xp: number | undefined) {
  const n = nivel ?? 1;
  const total = xp ?? 0;
  const inicio = xpParaNivel(n);        // XP em que o nível atual começou
  const proximo = xpParaNivel(n + 1);   // XP total pra subir de nível
  const faltam = Math.max(proximo - total, 0);
  const percentual = Math.min(Math.max(Math.round(((total - inicio) / (proximo - inicio)) * 100), 0), 100);
  return { proximo, faltam, percentual };
}
