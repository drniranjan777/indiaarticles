import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#0b5fff',
          dark: '#0847c7',
        },
        saffron: '#ff9933',
        india: '#138808',
      },
    },
  },
  plugins: [],
};

export default config;
