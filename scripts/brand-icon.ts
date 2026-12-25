import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const logoSource = readFileSync(new URL('../assets/inspo/header-logo.svg', import.meta.url), 'utf8');

export const iconSizes = [16, 32, 48] as const;
export const iconFiles = ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png',
  ...iconSizes.map(size => `favicon-${size}x${size}.png`)];
export const iconSource = (name: string) => new URL('../assets/twin/' + name, import.meta.url);
const faviconSvg = readFileSync(iconSource('favicon.svg'));

// A new URL lets browsers retire saved tab icons when the artwork changes.
export const iconRevision = createHash('sha256').update(faviconSvg).digest('hex').slice(0, 12);
