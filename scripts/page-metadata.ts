import { site } from '../src/site.ts';
import { escapeHtml } from '../src/site-layout.ts';
import { iconRevision, iconSizes } from './brand-icon.ts';

export interface PageMetadata {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
}

export const homeMetadata: PageMetadata = {
  title: 'Melonite | Sovereign AI for finance', description: site.introduction, path: '',
};

export function socialImagePath(path: string): string {
  return `social/${path.replace(/\/$/, '').replaceAll('/', '-') || 'home-skyline-v1'}.png`;
}

export function renderPageMetadata(page: PageMetadata, base: string): string {
  const absolute = (path: string) => new URL(base + path, site.url).href;
  const image = absolute(socialImagePath(page.path));
  const imageAlt = page.path ? `${site.name} — ${page.title}`
    : `${site.name} — ${site.headline}. The New York skyline formed from text beneath a blue and green sky.`;
  const meta = (attribute: 'name' | 'property', key: string, value: string) =>
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`;
  return [
    ...(!page.path ? [`<title>${escapeHtml(page.title)}</title>`] : []),
    meta('name', 'description', page.description),
    `<link rel="canonical" href="${escapeHtml(absolute(page.path))}" />`,
    `<link rel="icon" media="not all and (prefers-color-scheme: dark)" href="${base}favicon.ico?v=${iconRevision}" sizes="16x16 32x32 48x48" />`,
    ...['light', 'dark'].flatMap(scheme => {
      const prefix = base + (scheme === 'dark' ? 'favicon-dark' : 'favicon');
      const media = `(prefers-color-scheme: ${scheme})`;
      return [
        ...iconSizes.map(size => `<link rel="icon" media="${media}" type="image/png" href="${prefix}-${size}x${size}.png?v=${iconRevision}" sizes="${size}x${size}" />`),
        `<link rel="icon" media="${media}" type="image/svg+xml" href="${prefix}.svg?v=${iconRevision}" sizes="any" />`,
      ];
    }),
    `<link rel="apple-touch-icon" href="${base}apple-touch-icon.png?v=${iconRevision}" sizes="180x180" />`,
    meta('property', 'og:type', page.type ?? 'website'),
    meta('property', 'og:site_name', site.name),
    meta('property', 'og:locale', 'en_US'),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', absolute(page.path)),
    meta('property', 'og:image', image),
    meta('property', 'og:image:secure_url', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
  ].join('\n    ');
}
