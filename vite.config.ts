import { labs } from './scripts/generate-labs.ts';
import { resources } from './scripts/generate-resources.ts';
import { defineConfig } from 'vite';
import type { ViteDevServer } from 'vite';
import { join, resolve, sep } from 'node:path';
import { normalizeBase, projectRoot } from './scripts/generate-posts.ts';
import { howItWorks } from './scripts/generate-how-it-works.ts';
import { partnerPaths } from './scripts/generate-partners.ts';
import { generateSiteContent } from './scripts/generate-content.ts';
import { homeMetadata, renderPageMetadata } from './scripts/page-metadata.ts';

export default defineConfig(async ({ command, isPreview }) => {
  const previewDrafts = command === 'serve' && !isPreview;
  const base = normalizeBase(process.env.BASE_PATH);
  const articles = await generateSiteContent(projectRoot, base, previewDrafts);
  return {
    base,
    build: {
      rollupOptions: {
        input: [
          join(projectRoot, 'index.html'),
          ...articles.map((article) => join(projectRoot, article.path, 'index.html')),
          join(projectRoot, labs.path, 'index.html'),
          join(projectRoot, resources.path, 'index.html'),
          join(projectRoot, howItWorks.path, 'index.html'),
          ...partnerPaths.map((path) => join(projectRoot, path, 'index.html')),
        ],
      },
    },
    plugins: [{
      name: 'markdown-pages',
      transformIndexHtml: {
        order: 'pre' as const,
        handler(html: string) {
          return html.replace('<!-- site-metadata -->', renderPageMetadata(homeMetadata, base));
        },
      },
      configureServer(server: ViteDevServer) {
        const contentDirectory = join(projectRoot, 'content/posts');
        server.watcher.add(contentDirectory);
        let pending = Promise.resolve();
        const onContentChange = (event: string, file: string) => {
          if (!['add', 'change', 'unlink'].includes(event) || !resolve(file).startsWith(contentDirectory + sep) || !file.endsWith('.md')) return;
          pending = pending.then(async () => {
            await generateSiteContent(projectRoot, base, previewDrafts);
            server.ws.send({ type: 'full-reload' });
          }).catch((error: Error) => {
            server.config.logger.error(error.message);
            server.ws.send({ type: 'error', err: { message: error.message, stack: error.stack ?? '' } });
          });
        };
        server.watcher.on('all', onContentChange);
        server.httpServer?.once('close', () => server.watcher.off('all', onContentChange));
      },
    }],
  };
});
