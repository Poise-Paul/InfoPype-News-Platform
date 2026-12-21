import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { MessageForm } from '@/components/MessageForm'
import { PageHeader } from '@/components/StoryGrid'
import { getSettings } from '@/lib/cms'

export const metadata: Metadata = {
  title: 'Contact us',
  description: 'Questions, advertising, corrections or partnerships: send the InfoPype team a message.',
  alternates: { canonical: '/contact' },
}

async function ContactForm({ params }: Pick<PageProps<'/[edition]/contact'>, 'params'>) {
  const { edition } = await params
  return <MessageForm kind="contact" edition={edition} />
}

async function OtherWays() {
  const settings = await getSettings().catch(() => null)
  const email = settings?.contactBox.email || settings?.contactEmail || null
  const whatsapp = settings?.contactBox.whatsapp || null
  return (
    <div className="space-y-4">
      {(email || whatsapp) && (
        <section className="rounded-md border border-line bg-white p-5">
          <h2 className="kicker text-orange">Other ways to reach us</h2>
          {email && (
            <p className="mt-3 text-[14px]">
              <span className="block text-[11px] font-bold tracking-[0.1em] text-muted uppercase">Email</span>
              <a href={`mailto:${email}`} className="font-semibold break-all text-ink hover:text-orange">
                {email}
              </a>
            </p>
          )}
          {whatsapp && (
            <p className="mt-3 text-[14px]">
              <span className="block text-[11px] font-bold tracking-[0.1em] text-muted uppercase">WhatsApp only</span>
              <a
                href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener"
                className="font-semibold text-ink hover:text-orange"
              >
                {whatsapp}
              </a>
            </p>
          )}
        </section>
      )}
      <section className="rounded-md border border-orange/25 border-t-[3px] border-t-orange bg-orange-soft p-5">
        <h2 className="font-serif text-[18px] font-bold">Got a story for us?</h2>
        <p className="mt-1.5 text-[14px] text-body">Seen something happen? Send the gist to our editors, with photos.</p>
        <Link href="/send-a-gist" className="mt-3 inline-block text-[14px] font-semibold text-orange hover:underline">
          Send a gist →
        </Link>
      </section>
    </div>
  )
}

/** Contact us: a form that lands in the admin Inbox, plus the email and WhatsApp from Site settings. */
export default function ContactPage({ params }: PageProps<'/[edition]/contact'>) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="We read every message" title="Contact us">
        <p className="mt-3 max-w-lg text-sm text-white/70">
          Questions, advertising, a mistake in a story or a partnership idea: tell us here and the right person will reply.
        </p>
      </PageHeader>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="max-w-[720px]">
          <Suspense fallback={<div className="h-[520px]" />}>
            <ContactForm params={params} />
          </Suspense>
        </div>
        <aside>
          <Suspense>
            <OtherWays />
          </Suspense>
        </aside>
      </div>
    </div>
  )
}
