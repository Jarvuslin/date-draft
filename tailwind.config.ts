import type { Config } from 'tailwindcss'

const config: Config = {
    darkMode: ['class'],
    content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Fraunces', 'Iowan Old Style', 'Cambria', 'Georgia', 'serif'],
        sans: ['Inter Tight', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-sunk': 'var(--surface-sunk)',
        ink: 'var(--ink)',
        'ink-muted': 'var(--ink-muted)',
        'ink-soft': 'var(--ink-soft)',
        background: 'var(--bg)',
        foreground: 'var(--ink)',
        popover: 'var(--surface)',
        'popover-foreground': 'var(--ink)',
        primary: 'var(--accent)',
        'primary-foreground': 'var(--accent-ink)',
        secondary: 'var(--surface-sunk)',
        'secondary-foreground': 'var(--ink)',
        muted: 'var(--surface-sunk)',
        'muted-foreground': 'var(--ink-muted)',
        input: 'var(--border)',
        ring: 'var(--border-strong)',
        destructive: '#991B1B',
        'destructive-foreground': '#FFFFFF',
        border: 'var(--border)',
        'border-strong': 'var(--border-strong)',
        accent: 'var(--accent)',
        'accent-foreground': 'var(--accent-ink)',
        'accent-press': 'var(--accent-press)',
        'accent-ink': 'var(--accent-ink)',
        'accent-soft': 'var(--accent-soft)',
      },
    },
  },
  plugins: [],
}

export default config
