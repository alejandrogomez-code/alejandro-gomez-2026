import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        // Neutros con un toque lila: el fondo nunca es blanco puro y las
        // Neutros cálidos (crema): fondos suaves y tarjetas blancas que se despegan sin sombra.
        sand: {
          50: '#faf8f4',
          100: '#f3f0e9',
          200: '#e8e3d9',
          300: '#d6cfc2',
          400: '#9c968b',
          500: '#6b665d',
          600: '#57534b',
          700: '#423f39',
          800: '#2d2b27',
          900: '#22251f',
          950: '#161512',
        },
        // Verde salvia: el único color de acción de toda la app.
        brand: {
          50: '#eef4f0',
          100: '#dde9e1',
          200: '#c3d8ca',
          300: '#9fc0ab',
          400: '#6f9a7f',
          500: '#3f6b55',
          600: '#335846',
          700: '#2a4839',
          800: '#213a2e',
          900: '#182b22',
        },
        // Amarillo manteca (Objetivos), en tonos suaves.
        amber: {
          50: '#fbf6e8',
          100: '#f6ebcb',
          200: '#efdca6',
          300: '#e6cb85',
          400: '#d4ad52',
          500: '#86610f',
          600: '#704f0a',
          700: '#5c4108',
          800: '#4a3407',
          900: '#3a2906',
        },
        // Durazno (Personal), en tonos suaves.
        clay: {
          50: '#fbf1ec',
          100: '#f6e0d5',
          200: '#efcbb9',
          300: '#e5b097',
          400: '#d48a68',
          500: '#a8461d',
          600: '#8c3a18',
          700: '#723014',
          800: '#5a2610',
          900: '#471e0d',
        },
        // Menta (Salud), en tonos suaves.
        ocean: {
          50: '#eef7f4',
          100: '#d9eee7',
          200: '#bfe2d6',
          300: '#9dd1bf',
          400: '#5fae96',
          500: '#2c7a63',
          600: '#246652',
          700: '#1d5343',
          800: '#184437',
          900: '#13372d',
        },
        // Verde hoja (Economía y Finanzas), en tonos suaves.
        leaf: {
          50: '#f2f7ec',
          100: '#e3eed6',
          200: '#cfe2b8',
          300: '#b6d295',
          400: '#88b25e',
          500: '#4a7a22',
          600: '#3d651c',
          700: '#315217',
          800: '#284313',
          900: '#20360f',
        },
        // Lavanda (Trabajo), en tonos suaves.
        plum: {
          50: '#f4f1fb',
          100: '#e9e3f7',
          200: '#d9d0f0',
          300: '#c3b6e6',
          400: '#9d8bd6',
          500: '#5f4bb0',
          600: '#4e3d93',
          700: '#403278',
          800: '#332862',
          900: '#28204e',
        },
        // Rosa viejo (Reflexiones), en tonos suaves.
        rose: {
          50: '#faf1f5',
          100: '#f3e2ea',
          200: '#e9cbd8',
          300: '#dcaec2',
          400: '#c4849f',
          500: '#94446f',
          600: '#7c385c',
          700: '#66304c',
          800: '#52273e',
          900: '#412032',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(34 37 31 / 0.04), 0 0 0 1px rgb(34 37 31 / 0.05)',
        float: '0 8px 30px -12px rgb(15 23 42 / 0.18)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
    },
  },
  plugins: [],
};

export default config;
