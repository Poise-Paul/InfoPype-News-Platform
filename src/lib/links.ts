import type { StoryCard } from './types'

/** Canonical story address: /<primary-section>/<story-slug>, as in the Figma search preview. */
export const storyHref = (s: Pick<StoryCard, 'slug' | 'category'>) => `/${s.category?.slug ?? 'news'}/${s.slug}`

export const sectionHref = (s: { slug: string }) => `/${s.slug}`

export const tagHref = (t: { slug: string }) => `/tag/${t.slug}`

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001').replace(/\/$/, '')
