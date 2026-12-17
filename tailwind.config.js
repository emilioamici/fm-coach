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
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', 'Inter', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      transitionTimingFunction: { glass: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      borderRadius: { panel: '28px', card: '22px', inset: '16px', field: '14px' },
      keyframes: {
        sheet: { from: { transform: 'translateY(48px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        float1: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(40px,30px,0)' } },
        float2: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(-50px,40px,0)' } },
        float3: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(30px,-40px,0)' } },
      },
      animation: {
        sheet: 'sheet .32s cubic-bezier(0.22, 1, 0.36, 1)', fade: 'fade .2s cubic-bezier(0.22, 1, 0.36, 1)',
        // deriva lentissima delle macchie di colore sotto il vetro
        float1: 'float1 48s ease-in-out infinite', float2: 'float2 60s ease-in-out infinite', float3: 'float3 72s ease-in-out infinite',
      },
    },
  },
}
