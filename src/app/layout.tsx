import type { Metadata } from 'next'
import { Bricolage_Grotesque, Inter, Source_Serif_4 } from 'next/font/google'

import { SITE_URL } from '@/lib/links'

import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], weight: 'variable', variable: '--font-bricolage', display: 'swap' })
// Serif for homepage headlines and story text. TODO: swap for the exact Figma serif once confirmed.
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif-face', display: 'swap' })

// Titles, descriptions and Google's country tags are set per edition in app/[edition]/layout.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${inter.variable} ${bricolage.variable} ${serif.variable}`}>
      {/* Header, footer and the country edition come from app/[edition]/layout.tsx. */}
      <body className="flex min-h-screen flex-col pb-16 md:pb-0">{children}</body>
    </html>
  )
}
