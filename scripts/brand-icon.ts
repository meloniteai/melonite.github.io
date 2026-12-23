import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const logoSource = readFileSync(new URL('../assets/inspo/header-logo.svg', import.meta.url), 'utf8');

// Center the original 60 × 51 artwork on a square transparent canvas.
const mark = logoSource.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim().replace(/>\s+</g, '><');
export const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><g transform="translate(2 6.5)">${mark}</g></svg>`;

// A new URL lets browsers retire saved tab icons when the artwork changes.
export const iconRevision = createHash('sha256').update(faviconSvg).digest('hex').slice(0, 12);
