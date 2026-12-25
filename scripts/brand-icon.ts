import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const logoSource = readFileSync(new URL('../assets/inspo/header-logo.svg', import.meta.url), 'utf8');

export const iconSizes = [16, 32, 48] as const;
export const iconFiles = ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png',
  'favicon-dark.svg',
  ...iconSizes.flatMap(size => [`favicon-${size}x${size}.png`, `favicon-dark-${size}x${size}.png`])];
export const iconSource = (name: string) => new URL('../assets/twin/' + name, import.meta.url);
const revision = createHash('sha256');
for (const file of iconFiles) revision.update(readFileSync(iconSource(file)));

// A new URL lets browsers retire saved tab icons when the artwork changes.
export const iconRevision = revision.digest('hex').slice(0, 12);
