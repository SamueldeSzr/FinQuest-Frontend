/** @type {import('tailwindcss').Config} */
const defaultTheme = require('tailwindcss/defaultTheme');

module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      // Mundo "álbum de figurinhas" em pixel art (cores tiradas das peças do Midjourney).
      // Cada cor tem poucos tons fixos, sem degradê, como na arte.
      colors: {
        fq: {
          tinta: '#452835',          // contorno e texto
          'tinta-suave': '#6b4a55',  // texto secundário em papel
          papel: '#f4fbfc',          // página do álbum
          grama: '#9bd759',          // fundo
          'grama-escura': '#7bc454', // moldura (antes; em teste a areia)
          'ceu-fundo': '#c4e2e8',    // céu suave atrás das telas do álbum (combina com a moldura areia)
          moldura: '#efe6d4',        // areia: cabeçalho e menu (teste, trocou o cinza)
          'moldura-escura': '#e2d5bd', // passar o mouse no menu
          'grama-funda': '#2f6b2a',  // aba ativa, texto verde legível
          ceu: '#a2d7e7',
          'ceu-escuro': '#7fc4dc',
          moeda: '#fed36a',
          'moeda-escura': '#b35739', // sombra do botão
          pessego: '#fbb585',
          rosa: '#d16a72',
          'rosa-escura': '#a8485f',
          creme: '#fff2c4',
          pontilhado: '#8f7a82',     // espaço vazio do álbum
        },
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', ...defaultTheme.fontFamily.sans],
        pixel: ['"Jersey 15"', '"Atkinson Hyperlegible"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
