export interface ClientSeoUpdate {
  title: string;
  description: string;
  canonicalPath?: string | null;
  ogType?: 'website' | 'article';
  robots?: string;
  jsonLd: Record<string, unknown>;
}

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attrName: 'name' | 'property', attrValue: string): void {
  const el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (el) el.remove();
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function removeCanonical(): void {
  const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]');
  links.forEach((link) => link.remove());
}

function upsertJsonLd(data: Record<string, unknown>): void {
  let script = document.head.querySelector<HTMLScriptElement>('script#seo-structured-data');
  if (!script) {
    script = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
  }
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'seo-structured-data';
    document.head.appendChild(script);
  }
  script.id = 'seo-structured-data';
  script.textContent = JSON.stringify(data);
}

/**
 * Safely updates document title, meta tags, self-referencing canonical URL,
 * OpenGraph/Twitter tags, robots directive, and Schema.org JSON-LD in the browser head.
 */
export function applyClientSeo(update: ClientSeoUpdate): void {
  try {
    const origin = window.location.origin;
    const logoUrl = `${origin}/share-logo.jpg?v=2`;

    document.title = update.title;

    if (typeof update.canonicalPath === 'string' && update.canonicalPath.length > 0) {
      const normalizedPath = update.canonicalPath.startsWith('/')
        ? update.canonicalPath
        : `/${update.canonicalPath}`;
      const canonicalUrl = `${origin}${normalizedPath}`;
      upsertCanonical(canonicalUrl);
      upsertMeta('property', 'og:url', canonicalUrl);
    } else {
      removeCanonical();
      removeMeta('property', 'og:url');
    }

    upsertMeta('name', 'description', update.description);
    upsertMeta(
      'name',
      'robots',
      update.robots ||
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );

    upsertMeta('property', 'og:type', update.ogType || 'website');
    upsertMeta('property', 'og:title', update.title);
    upsertMeta('property', 'og:description', update.description);
    upsertMeta('property', 'og:image', logoUrl);
    upsertMeta('property', 'og:image:url', logoUrl);
    upsertMeta('property', 'og:image:secure_url', logoUrl);

    upsertMeta('name', 'twitter:title', update.title);
    upsertMeta('name', 'twitter:description', update.description);
    upsertMeta('name', 'twitter:image', logoUrl);

    upsertJsonLd(update.jsonLd);
  } catch {
    // Ignore restricted DOM environments
  }
}
