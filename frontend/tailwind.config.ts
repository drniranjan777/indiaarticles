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
        // Masthead / primary accent (news-portal crimson).
        crimson: {
          DEFAULT: '#c8102e',
          dark: '#a00c22',
          light: '#e11d33',
        },
        ink: '#0f172a', // footer / dark surfaces
        saffron: '#ff9933',
        india: '#138808',
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        marquee: 'marquee 40s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
