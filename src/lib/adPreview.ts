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
  'home-leaderboard': { gif: 'lumo-fibre-728x90.gif', w: 728, h: 90, alt: 'Lumo Fibre: unlimited home fibre', url: 'https://example.com/lumo-fibre', js: 'lumo' },
  'mobile-banner': { gif: 'jollof-rush-320x100.gif', w: 320, h: 100, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'home-under-lead': { gif: 'jollof-rush-728x90.gif', w: 728, h: 90, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'mobile-in-feed': { gif: 'jollof-rush-300x250.gif', w: 300, h: 250, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'home-mid': { gif: 'eko-lights-728x90.gif', w: 728, h: 90, alt: 'Eko Lights Festival, 27–28 December', url: 'https://example.com/eko-lights' },
  // Sidebar, every page
  'sidebar-mpu': { gif: 'eko-lights-300x250.gif', w: 300, h: 250, alt: 'Eko Lights Festival, 27–28 December', url: 'https://example.com/eko-lights', js: 'eko' },
  'sidebar-half-page': { gif: 'gidi-gadgets-300x600.gif', w: 300, h: 600, alt: 'Gidi Gadgets Christmas mega sale', url: 'https://example.com/gidi-gadgets', js: 'gidi' },
  // Story pages
  'article-inline': { gif: 'jollof-rush-320x100.gif', w: 320, h: 100, alt: 'Jollof Rush: party jollof in 30 minutes', url: 'https://example.com/jollof-rush' },
  'article-bottom': { gif: 'gidi-gadgets-728x250.gif', w: 728, h: 250, alt: 'Gidi Gadgets Christmas mega sale', url: 'https://example.com/gidi-gadgets' },
  // Section, tag, trending and search pages
  'section-in-feed': { gif: 'lumo-fibre-728x90.gif', w: 728, h: 90, alt: 'Lumo Fibre: unlimited home fibre', url: 'https://example.com/lumo-fibre', js: 'lumo' },
}

/** The sample ad for a placement, in the same shape the Ad Manager endpoint returns. */
export function sampleAd(placement: string, style: PreviewStyle) {
  const base = { id: 0, image: null, code: null, headline: null, body: null, clickUrl: null }
  if (placement === 'text-link') {
    return { ...base, type: 'text', headline: 'Move to the island: 2-bed flats in Lekki from ₦4.5m a year', clickUrl: 'https://example.com/lekki-homes' }
  }
  const s = SAMPLES[placement]
  if (!s) return null
  if (style === 'js' && s.js) return { ...base, type: 'javascript', code: SAMPLE_CODE[s.js] }
  return { ...base, type: 'banner', image: { url: `/ad-samples/${s.gif}`, alt: `Sample ad. ${s.alt}`, width: s.w, height: s.h }, clickUrl: s.url }
}
