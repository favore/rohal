import { SystemSettings } from '../types';

/**
 * Dynamically updates or creates meta tags and link tags in document.head
 */
export interface SeoPluginOptions {
  openGraphEnabled?: boolean;
  twitterCards?: boolean;
}

export function applyDynamicMetaTags(
  settings: Partial<SystemSettings>,
  pluginOptions?: SeoPluginOptions
): void {
  if (typeof document === 'undefined') return;

  const siteTitle =
    settings.seoTitle ||
    (settings.storeName && settings.tagline
      ? `${settings.storeName} - ${settings.tagline}`
      : 'Rohal Online - Kenya Tech & Electronics');

  const metaDesc =
    settings.seoDescription ||
    'A premier Kenyan e-commerce platform mirroring Rohal Technologies catalog with Jumia-inspired layout, advanced search filtering, Kenyan Shillings pricing, and Lipa na M-Pesa integration.';

  const hasExplicitKeywords =
    settings.metaKeywords !== undefined || settings.seoKeywords !== undefined;
  const keywords = hasExplicitKeywords
    ? (settings.metaKeywords ?? settings.seoKeywords ?? '')
    : 'laptops kenya, refurbished hp, dell latitude eldoret, mpesa electronics, jumia kenya laptops, pos machine kenya';

  const ogTitle = settings.ogTitle || siteTitle;
  const ogDescription = settings.ogDescription || metaDesc;
  const ogImage = settings.ogImage || './rohal-logo.jpg';
  const twitterCard = settings.twitterCard || 'summary_large_image';
  const canonicalUrl = settings.canonicalUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://rohal.co.ke');
  const robots = settings.metaRobots || 'index, follow';

  const enableOg = pluginOptions?.openGraphEnabled !== false;
  const enableTwitter = pluginOptions?.twitterCards !== false;

  // 1. Update Document Title
  document.title = siteTitle;

  // Helper to set or update <meta name="..." content="...">
  const setMetaName = (name: string, content: string) => {
    let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // Helper to set or update <meta property="..." content="...">
  const setMetaProperty = (property: string, content: string) => {
    let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', property);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // 2. Standard Search Engine Meta Tags
  setMetaName('description', metaDesc);
  setMetaName('keywords', keywords);
  setMetaName('robots', robots);

  // 3. Open Graph / Facebook / WhatsApp Meta Tags (Plugin-controlled)
  if (enableOg) {
    setMetaProperty('og:title', ogTitle);
    setMetaProperty('og:description', ogDescription);
    setMetaProperty('og:image', ogImage);
    setMetaProperty('og:url', canonicalUrl);
    setMetaProperty('og:type', 'website');
    setMetaProperty('og:site_name', settings.storeName || 'Rohal Technologies');
  }

  // 4. Twitter Card Meta Tags (Plugin-controlled)
  if (enableTwitter) {
    setMetaName('twitter:card', twitterCard);
    setMetaName('twitter:title', ogTitle);
    setMetaName('twitter:description', ogDescription);
    setMetaName('twitter:image', ogImage);
  }

  // 5. Canonical Link Tag
  let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);
}

export interface SeoAuditScore {
  titleLength: number;
  titleStatus: 'optimal' | 'short' | 'long';
  descLength: number;
  descStatus: 'optimal' | 'short' | 'long';
  keywordsCount: number;
  hasOgImage: boolean;
  scorePercent: number;
}

export function auditSeoSettings(title: string, desc: string, keywords: string, ogImage?: string): SeoAuditScore {
  const tLen = (title || '').trim().length;
  const dLen = (desc || '').trim().length;
  const kwList = (keywords || '').split(',').map((k) => k.trim()).filter(Boolean);

  let tStatus: 'optimal' | 'short' | 'long' = 'optimal';
  if (tLen < 30) tStatus = 'short';
  else if (tLen > 65) tStatus = 'long';

  let dStatus: 'optimal' | 'short' | 'long' = 'optimal';
  if (dLen < 70) dStatus = 'short';
  else if (dLen > 165) dStatus = 'long';

  let score = 0;
  if (tStatus === 'optimal') score += 30;
  else if (tLen > 15) score += 15;

  if (dStatus === 'optimal') score += 35;
  else if (dLen > 40) score += 20;

  if (kwList.length >= 3) score += 20;
  else if (kwList.length > 0) score += 10;

  const hasValidOgImage = Boolean(ogImage && (ogImage.startsWith('http') || ogImage.startsWith('/')));
  if (hasValidOgImage) score += 15;

  return {
    titleLength: tLen,
    titleStatus: tStatus,
    descLength: dLen,
    descStatus: dStatus,
    keywordsCount: kwList.length,
    hasOgImage: hasValidOgImage,
    scorePercent: Math.min(score, 100),
  };
}
