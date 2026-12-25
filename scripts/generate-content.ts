import { generateLabs, labs } from './generate-labs.ts';
import { writeFile } from 'node:fs/promises';
import { site } from '../src/site.ts';
import { escapeHtml } from '../src/site-layout.ts';
import { generateResources, resources } from './generate-resources.ts';
import { generatePosts, normalizeBase, projectRoot } from './generate-posts.ts';
import { generatePartners, partnerMetadata } from './generate-partners.ts';
import { generateHowItWorks, howItWorks } from './generate-how-it-works.ts';
import { generateBrandAssets } from './generate-brand-assets.ts';
import { homeMetadata } from './page-metadata.ts';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function generateSiteContent(root = projectRoot, base = normalizeBase(process.env.BASE_PATH), previewDrafts = false) {
  const articles = await generatePosts(root, base, previewDrafts);
  await generatePartners(root, base);
  await generateHowItWorks(root, base);
  await generateLabs(root, base);
  await generateResources(root, base, articles);
  const pages = [
    homeMetadata, howItWorks, labs, resources, partnerMetadata(), partnerMetadata(true),
    ...articles.map(article => ({ title: article.title, description: article.description ?? article.title, path: article.path, type: 'article' as const })),
  ];
  await generateBrandAssets(root, pages);
  const drafts = new Set(articles.filter(article => article.draft).map(article => article.path));
  const urls = pages.filter(page => !drafts.has(page.path)).map(page =>
    `  <url><loc>${escapeHtml(new URL(base + page.path, site.url).href)}</loc></url>`);
  await writeFile(resolve(root, 'public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`);
  return articles;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const articles = await generateSiteContent();
  console.log(`Generated ${articles.length} Markdown article(s), For Enterprises, For Labs, Resources, the Partners pages, favicons, and social preview images.`);
}
