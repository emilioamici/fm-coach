const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  // le classi `dark:` seguono i tre blocchi del tema (automatico / scuro manuale), non solo prefers-color-scheme
  darkMode: ['variant', ['@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) & }', ':root[data-theme="dark"] &']],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'), surface: token('surface'), ink: token('ink'), muted: token('muted'), line: token('line'),
        brand: token('brand'), onbrand: token('onbrand'), inc: token('inc'), exp: token('exp'), trf: token('trf'), warn: token('warn'),
      },
      // testi e icone usano la variante leggibile del colore (4,5:1), i riempimenti il colore pieno
      textColor: { brand: token('brand-text'), inc: token('inc-text'), exp: token('exp-text'), trf: token('trf-text'), warn: token('warn-text') },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', 'Inter', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      transitionTimingFunction: { glass: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      // raggi concentrici (src/styles/tokens.css): 2xl = riquadro dentro una card, xl e lg = elementi dentro il riquadro
      borderRadius: { panel: 'var(--r-panel)', card: 'var(--r-card)', inset: 'var(--r-inset)', field: 'var(--r-field)', '2xl': 'var(--r-inset)', xl: 'var(--r-tile)', lg: '8px' },
    },
  },
}
