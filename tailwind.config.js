const c = (v) => `rgb(var(--${v}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts}'],
  theme: {
    extend: {
      colors: { bg: c('bg'), card: c('card'), raise: c('raise'), tx: c('tx'), mut: c('mut'), acc: c('accent'), acctx: c('acctx'), ok: c('ok'), warn: c('warn'), bad: c('bad'), line: 'var(--line)', line2: 'var(--line2)' },
      screens: { wide: '1180px' },
      fontFamily: { mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'] },
    },
  },
};
