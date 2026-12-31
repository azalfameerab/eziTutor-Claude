/**
 * Look: a school exercise book. Bottle-green cover, white name label, ink text, ruled lines.
 * React Native reads these values directly. The build also writes them to theme.css for Tailwind.
 */
export const colors = {
  ink: '#16243d',
  'ink-soft': '#4c5a73',
  cover: '#0b4f3f',
  'cover-dark': '#083a2f',
  'cover-tint': '#e3efeb',
  pencil: '#f6c12f',
  'pencil-tint': '#fdf3d3',
  rule: '#c9d8e8',
  page: '#ffffff',
  desk: '#f2f6fa',
  margin: '#c22f45',
  'margin-tint': '#fbe9ec',
} as const;

export const radii = { sm: 4, md: 8 } as const;
export const fontFamily = 'Atkinson Hyperlegible Next';
/** Suggested pair for Urdu text. */
export const urduFontFamily = 'Noto Nastaliq Urdu';
