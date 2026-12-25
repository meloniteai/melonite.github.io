import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { site } from '../src/site.ts';
import { socialImagePath } from './page-metadata.ts';
import { iconFiles, iconSource, logoSource } from './brand-icon.ts';
import type { PageMetadata } from './page-metadata.ts';

const fonts = Promise.all([400, 500, 600].map(async (weight) => ({
  name: 'Cormorant Garamond', weight: weight as 400 | 500 | 600,
  data: await readFile(new URL(import.meta.resolve(`@fontsource/cormorant-garamond/files/cormorant-garamond-latin-${weight}-normal.woff`))),
})));

async function writeChanged(path: string, data: string | Buffer): Promise<void> {
  const bytes = Buffer.from(data);
  if ((await readFile(path).catch(() => Buffer.alloc(0))).equals(bytes)) return;
  await writeFile(path, bytes);
}

export async function renderSocialCard(page: PageMetadata): Promise<Buffer> {
  if (!page.path) return readFile(new URL('../assets/social/home-skyline.png', import.meta.url));
  const title = page.title;
  const logo = `data:image/svg+xml;base64,${Buffer.from(logoSource).toString('base64')}`;
  const art = page.path === 'posts/next-quant-race/'
    ? await readFile(new URL('../assets/resources/quant-race.jpg', import.meta.url))
    : null;
  const copyWidth = art ? 610 : 1056;
  const node = {
    type: 'div', props: { style: {
      width: 1200, height: 630, display: 'flex', flexDirection: 'column',
      backgroundColor: '#fbfaf7', color: '#20211f',
      fontFamily: 'Cormorant Garamond',
    }, children: [
      { type: 'div', props: { style: { position: 'absolute', left: 72, top: 56, display: 'flex', alignItems: 'center', gap: 16 }, children: [
        { type: 'img', props: { src: logo, width: 68, height: 58 } },
        { type: 'div', props: { style: { fontSize: 42, fontWeight: 600 }, children: site.name } },
      ] } },
      ...(art ? [{ type: 'img', props: {
        src: `data:image/jpeg;base64,${art.toString('base64')}`,
        style: { position: 'absolute', right: 106, top: 142, width: 346, height: 346 },
      } }] : []),
      { type: 'div', props: { style: { position: 'absolute', left: 72, top: 170, width: copyWidth, height: 340, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 20 }, children: [
        { type: 'div', props: { style: { width: copyWidth, fontSize: art ? 60 : title.length > 110 ? 52 : title.length > 75 ? 62 : 76, fontWeight: 500, lineHeight: 1.06, lineClamp: 3 }, children: title } },
        ...(page.path && page.description !== page.title ? [{ type: 'div', props: { style: { fontSize: 28, lineHeight: 1.3, color: '#62655f', maxWidth: art ? copyWidth : 1000, lineClamp: art ? 3 : 2 }, children: page.description } }] : []),
      ] } },
      { type: 'div', props: { style: { position: 'absolute', left: 72, top: 548, width: 1056, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #d5d8d0', paddingTop: 20, color: '#62655f', fontSize: 24 }, children: [
        { type: 'div', props: { children: new URL(site.url).hostname } },
        { type: 'div', props: { children: page.type === 'article' ? 'Research & insights' : 'Finance & knowledge work' } },
      ] } },
    ] },
  };
  const svg = await satori(node, { width: 1200, height: 630, fonts: await fonts });
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
}

export async function generateBrandAssets(root: string, pages: PageMetadata[]): Promise<void> {
  const directory = join(root, 'public');
  await mkdir(join(directory, 'social'), { recursive: true });
  for (const file of iconFiles) await writeChanged(join(directory, file), await readFile(iconSource(file)));
  for (const page of pages) await writeChanged(join(directory, socialImagePath(page.path)), await renderSocialCard(page));
  // This generated directory must not retain preview cards for unpublished posts.
  const current = new Set(pages.map(page => socialImagePath(page.path).split('/').at(-1)));
  for (const file of await readdir(join(directory, 'social'))) {
    if (file.endsWith('.png') && !current.has(file)) await unlink(join(directory, 'social', file));
  }
}
