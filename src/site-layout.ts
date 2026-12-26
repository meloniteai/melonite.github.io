import { site } from './site.ts';

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

export function renderHeader(base: string, logoUrl: string, currentPage?: 'partners' | 'how-it-works' | 'labs' | 'resources'): string {
  return `<header class="site-header">
    <a class="site-name" href="${escapeHtml(base)}" aria-label="${escapeHtml(site.name)} home">
      <img class="site-logo" src="${escapeHtml(logoUrl)}" width="140" height="28" alt="" />
    </a>
    <nav class="site-nav" aria-label="Main navigation">
      <a href="${escapeHtml(base + 'how-it-works/')}"${currentPage === 'how-it-works' ? ' aria-current="page"' : ''}>For Enterprises</a>
      <a href="${escapeHtml(base + 'labs/')}"${currentPage === 'labs' ? ' aria-current="page"' : ''}>For Labs</a>
      <a href="${escapeHtml(base + 'resources/')}"${currentPage === 'resources' ? ' aria-current="page"' : ''}>Resources</a>
      <a href="${escapeHtml(base + 'partners/')}"${currentPage === 'partners' ? ' aria-current="page"' : ''} class="partner-link"><span>Get in touch</span></a>
      <button type="button" hidden class="menu-toggle" aria-label="Menu" aria-controls="mobile-menu" aria-expanded="false">
        <svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true">
          <path d="M1 2H21M1 9H21M1 16H21" stroke="currentColor" stroke-width="1.5"/>
        </svg>
      </button>
      <div id="mobile-menu" hidden></div>
    </nav>
  </header>`;
}

export function renderFooter(): string {
  return `<footer class="site-footer">
    <span class="footer-brand" role="img" aria-label="${escapeHtml(site.name)}"></span>
    <h2 class="footer-social">Social</h2>
    <div class="footer-links">
      <a class="footer-linkedin" href="https://www.linkedin.com/company/melonite">LinkedIn</a>
      <span aria-hidden="true">·</span>
      <a href="https://x.com/MELONITEAI">X</a>
    </div>
    <p>${escapeHtml(site.copyright)}</p>
  </footer>`;
}
