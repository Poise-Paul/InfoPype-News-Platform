import { SAMPLE_CODE } from './adSampleCode'

/**
 * Ad preview mode: shows sample ads in every ad space, only in the browser that turned it on
 * (via /api/ad-preview?key=…). Nothing is counted in Ad Manager and real readers see nothing.
 */
export const PREVIEW_COOKIE = 'ip_ad_preview'
export type PreviewStyle = 'gif' | 'js'

export function previewStyle(cookieHeader: string | null): PreviewStyle | null {
  const m = cookieHeader?.match(/(?:^|;\s*)ip_ad_preview=(gif|js)(?:;|$)/)
  return (m?.[1] as PreviewStyle) ?? null
}

type Sample = { gif: string; w: number; h: number; alt: string; url: string; js?: keyof typeof SAMPLE_CODE }

const SAMPLES: Record<string, Sample> = {
  // Homepage
  'home-leaderboard': { gif: 'lumo-fibre-banner.gif', w: 728, h: 90, alt: 'Lumo Fibre: unlimited home fibre', url: 'https://example.com/lumo-fibre', js: 'lumo' },
  'mobile-banner': { gif: 'jollof-rush-phone.gif', w: 320, h: 100, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'home-under-lead': { gif: 'jollof-rush-card.gif', w: 560, h: 150, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'mobile-in-feed': { gif: 'jollof-rush-box.gif', w: 300, h: 250, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'home-mid': { gif: 'eko-lights-long.gif', w: 970, h: 90, alt: 'Eko Lights Festival, 27–28 December', url: 'https://example.com/eko-lights' },
  'home-lower-mpu': { gif: 'jollof-rush-box.gif', w: 300, h: 250, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  // Sidebar, every page
  'sidebar-mpu': { gif: 'eko-lights-box.gif', w: 300, h: 250, alt: 'Eko Lights Festival, 27–28 December', url: 'https://example.com/eko-lights', js: 'eko' },
  'sidebar-half-page': { gif: 'gidi-gadgets-tall.gif', w: 300, h: 600, alt: 'Gidi Gadgets Christmas mega sale', url: 'https://example.com/gidi-gadgets', js: 'gidi' },
  // Story pages
  'article-inline': { gif: 'jollof-rush-phone.gif', w: 320, h: 100, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'article-bottom': { gif: 'gidi-gadgets-wide.gif', w: 728, h: 250, alt: 'Gidi Gadgets Christmas mega sale', url: 'https://example.com/gidi-gadgets' },
  // Section, tag, trending and search pages
  'section-in-feed': { gif: 'lumo-fibre-banner.gif', w: 728, h: 90, alt: 'Lumo Fibre: unlimited home fibre', url: 'https://example.com/lumo-fibre', js: 'lumo' },
}

/** The sample ad for a placement, in the same shape the Ad Manager endpoint returns. */
// Files live in public/preview-art with neutral names: ad blockers block paths like /ad-…/…-728x90.gif.
export function sampleAd(placement: string, style: PreviewStyle) {
  const base = { id: 0, image: null, code: null, headline: null, body: null, clickUrl: null }
  if (placement === 'text-link') {
    return { ...base, type: 'text', headline: 'Move to the island: 2-bed flats in Lekki from ₦4.5m a year', clickUrl: 'https://example.com/lekki-homes' }
  }
  const s = SAMPLES[placement]
  if (!s) return null
  if (style === 'js' && s.js) return { ...base, type: 'javascript', code: SAMPLE_CODE[s.js] }
  return { ...base, type: 'banner', image: { url: `/preview-art/${s.gif}`, alt: `Sample ad. ${s.alt}`, width: s.w, height: s.h }, clickUrl: s.url }
}
