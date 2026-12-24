import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-ibm-sans)', 'var(--font-ibm-arabic)', 'system-ui', 'sans-serif'],
        arabic: ['var(--font-ibm-arabic)', 'var(--font-ibm-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-ibm-arabic)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'var(--font-ibm-arabic)', 'ui-monospace', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        'ink-primary': 'var(--ink-primary)',
        'ink-secondary': 'var(--ink-secondary)',
        'ink-muted': 'var(--ink-muted)',
        hairline: 'var(--border-hairline)',
        strong: 'var(--border-strong)',
        brand: 'var(--brand-primary)',
        'brand-hover': 'var(--brand-primary-hover)',
        'brand-soft': 'var(--brand-primary-soft)',
        signal: 'var(--brand-signal)',
        'signal-graphic': 'var(--brand-signal-graphic)',
        'signal-soft': 'var(--brand-signal-soft)',
        ergo: 'var(--accent-ergo)',
        'ergo-soft': 'var(--accent-ergo-soft)',
        cad: 'var(--accent-cad)',
        'cad-soft': 'var(--accent-cad-soft)',
        timber: 'var(--accent-timber)',
        'timber-soft': 'var(--accent-timber-soft)',
        warn: 'var(--accent-warn)',
        'warn-soft': 'var(--accent-warn-soft)',
        danger: 'var(--accent-danger)',
        'danger-soft': 'var(--accent-danger-soft)',
      },
      transitionTimingFunction: {
        qawam: 'cubic-bezier(0.22, 1, 0.36, 1)',
        atelier: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
