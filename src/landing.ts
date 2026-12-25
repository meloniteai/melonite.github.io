import { workbook } from '../scripts/resource-art.ts';
import { siteContent } from './content.ts';
import { escapeHtml, renderHeader, renderFooter } from './site-layout.ts';
import { bindPlaceholderLinks } from './navigation.ts';
import logoUrl from '../assets/twin/melonite-lockup.svg';

export const skylineDescription = 'A New York skyline with an Empire State Building silhouette and lower buildings tapering toward the left, formed from paragraphs inspired by E. B. White’s Here is New York. A finely grained sky blends from blue through turquoise to a warm sunset, fading softly to white at the edges. Text scrolls automatically on touch screens and follows cursor movement on desktop, unless reduced motion is enabled.';

export function renderSkyline(showCredit = false, description = skylineDescription): string {
  return `<figure class="skyline-figure">
    <div id="skyline" class="skyline" role="img" aria-label="${escapeHtml(description)}"></div>
    <p id="render-error" class="render-error" role="alert" hidden></p>
    ${showCredit ? '<figcaption class="skyline-credit">A love letter to New York, inspired by E. B. White’s <a href="https://cpb-us-w2.wpmucdn.com/campuspress.yale.edu/dist/b/3011/files/2018/08/Here-is-NY_EB-White1-yk0d8g.pdf"><cite>Here Is New York</cite></a>.</figcaption>' : ''}
  </figure>`;
}

export function mountLanding(root: HTMLElement): () => void {
  const { headline, introduction } = siteContent;
  const description = skylineDescription
    .replace('blends from blue through turquoise to a warm sunset', 'blends from azure to icy blue with soft white wisps')
    .replace('scrolls automatically on touch screens and follows cursor movement on desktop', 'moves during the roofline reveal and follows cursor movement');
  root.innerHTML = `
    <div class="site-shell site-shell--landing">
      ${renderHeader(import.meta.env.BASE_URL, logoUrl)}
      <main id="main-content">
        <div class="landing-hero">
          <div>
            <h1 class="hero-title">${escapeHtml(headline)}</h1>
            <p class="introduction">${escapeHtml(introduction)}</p>
          </div>
          ${renderSkyline(true, description)}
        </div>
        <section class="research-spotlight" aria-labelledby="research-title">
          <a href="${import.meta.env.BASE_URL}posts/blue-cell-bench/" aria-labelledby="research-title">
            <div class="resource-art" aria-hidden="true">${workbook()}</div>
            <div>
              <!-- The undated article first shipped in the Nov 15, 2026 publication commit. -->
              <time datetime="2026-11-15">Nov 15, 2026</time>
              <h2 id="research-title">Blue Cell Bench</h2>
              <p>How well can AI underwrite commercial real estate?</p>
            </div>
          </a>
        </section>
      </main>
      ${renderFooter()}
    </div>`;
  const unbind = bindPlaceholderLinks(root);
  const credit = root.querySelector<HTMLElement>('.skyline-credit')!;
  const skyline = root.querySelector<HTMLElement>('#skyline')!;
  const spotlight = root.querySelector<HTMLElement>('.research-spotlight')!;
  let replayArmed = false;
  let canScroll = false;
  function measurePage() {
    // When everything fits, there is no scroll event to reveal the article.
    canScroll = document.documentElement.scrollHeight > window.innerHeight + 1;
    updateCredit();
  }
  function updateCredit() {
    const away = window.scrollY > 1;
    spotlight.toggleAttribute('data-pending', canScroll && !away);
    if (credit.inert !== away) credit.inert = away;
    // Ignore small trackpad movements and elastic overscroll at the top.
    if (window.scrollY >= 24) replayArmed = true;
    if (!away && replayArmed) {
      replayArmed = false;
      skyline.dispatchEvent(new Event('skyline-return'));
    }
  }
  measurePage();
  const observer = new ResizeObserver(measurePage);
  observer.observe(root);
  window.addEventListener('resize', measurePage);
  window.addEventListener('scroll', updateCredit, { passive: true });
  window.addEventListener('pageshow', updateCredit);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', measurePage);
    window.removeEventListener('scroll', updateCredit);
    window.removeEventListener('pageshow', updateCredit);
    unbind();
  };
}
