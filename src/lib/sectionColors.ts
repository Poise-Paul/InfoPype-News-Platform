/**
 * Each section has its own colour in the Figma designs (blue News & Politics pill, lime Street Gists
 * header, green Business & Investment, cyan Sports…). Known sections are matched by name; any new
 * section gets a stable colour from the same palette.
 */

export type SectionColor = { bg: string; fg: string }

const PALETTE = {
  orange: { bg: '#F26A1B', fg: '#FFFFFF' },
  blue: { bg: '#2F6BFF', fg: '#FFFFFF' },
  green: { bg: '#1FAE6B', fg: '#FFFFFF' },
  cyan: { bg: '#22C3DD', fg: '#17120E' },
  lime: { bg: '#C9F06B', fg: '#17120E' },
  pink: { bg: '#EC4F8B', fg: '#FFFFFF' },
  yellow: { bg: '#F6C744', fg: '#17120E' },
  purple: { bg: '#7C5CFF', fg: '#FFFFFF' },
  red: { bg: '#E5484D', fg: '#FFFFFF' },
} satisfies Record<string, SectionColor>

const RULES: [RegExp, keyof typeof PALETTE][] = [
  [/trend|hot/, 'orange'],
  [/politic|news/, 'blue'],
  [/business|invest|money|financ/, 'green'],
  [/sport/, 'cyan'],
  [/gist|street/, 'lime'],
  [/movie|film|nollywood/, 'pink'],
  [/confirm|rumou?r/, 'yellow'],
  [/tech/, 'purple'],
  [/music|entertain/, 'red'],
  [/event/, 'orange'],
]

export function sectionColor(slug: string | null | undefined): SectionColor {
  const s = (slug ?? '').toLowerCase()
  for (const [re, key] of RULES) if (re.test(s)) return PALETTE[key]
  const keys = Object.keys(PALETTE) as (keyof typeof PALETTE)[]
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return PALETTE[keys[h % keys.length]]
}

export const isUnconfirmed = (slug: string | null | undefined) => /un-?confirm/.test(slug ?? '')
export const isSports = (slug: string | null | undefined) => /sport/.test(slug ?? '')
