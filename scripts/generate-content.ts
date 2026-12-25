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
  await generateResources(root, base, articles);
  await generateBrandAssets(root, [
    homeMetadata, howItWorks, resources, partnerMetadata(), partnerMetadata(true),
    ...articles.map(article => ({ title: article.title, description: article.description ?? article.title, path: article.path, type: 'article' as const })),
  ]);
  return articles;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const articles = await generateSiteContent();
  console.log(`Generated ${articles.length} Markdown article(s), How It Works, Resources, the Partners pages, favicons, and social preview images.`);
}
