import { writeFileSync } from 'node:fs';
import { colors, radii } from '../dist/index.js';

const lines = [
  ...Object.entries(colors).map(([k, v]) => `  --color-${k}: ${v};`),
  ...Object.entries(radii).map(([k, v]) => `  --radius-${k}: ${v}px;`),
];
writeFileSync(
  new URL('../dist/theme.css', import.meta.url),
  `/* Made by scripts/css.mjs. Edit src/index.ts instead. */\n@theme {\n${lines.join('\n')}\n}\n`,
);
