'use client'

import Link from 'next/link'
import { useState } from 'react'

/**
 * The button on the confirm / unsubscribe pages. It needs a click (rather than acting when the
 * page opens) because email security scanners open links automatically.
 */
export function NewsletterAction({ action, token }: { action: 'confirm' | 'unsubscribe'; token: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'bad'>('idle')
  const copy =
    action === 'confirm'
      ? {
          title: 'Confirm your subscription',
          text: 'Tap below and The Daily Pype will land in your inbox every morning by 7am.',
          button: 'Yes, subscribe me',
          ok: 'You’re in! 🎉',
          okText: 'Your first Daily Pype arrives tomorrow morning.',
        }
      : {
          title: 'Unsubscribe from The Daily Pype',
          text: 'Tap below and we’ll stop sending you the morning newsletter.',
          button: 'Unsubscribe me',
          ok: 'You’ve been unsubscribed',
          okText: 'Sorry to see you go. You can sign up again any time at the bottom of any page.',
        }

  async function run() {
    setState('busy')
    try {
      const res = await fetch(`/api/newsletter/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      setState(res.ok ? 'ok' : 'bad')
    } catch {
      setState('bad')
    }
  }

  if (!token || state === 'bad') {
    return (
      <>
        <h1 className="font-display text-[34px] leading-none font-extrabold tracking-[-0.035em]">That link didn’t work</h1>
        <p className="mt-3 text-body">
          It may be incomplete or out of date.{' '}
          {action === 'confirm' ? 'Sign up again at the bottom of any page and we’ll send a fresh one.' : 'Copy the whole link from the email and try again.'}
        </p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white">
          Back to InfoPype
        </Link>
      </>
    )
  }

  if (state === 'ok') {
    return (
      <>
        <h1 className="font-display text-[34px] leading-none font-extrabold tracking-[-0.035em]">{copy.ok}</h1>
        <p className="mt-3 text-body">{copy.okText}</p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-orange px-6 text-sm font-semibold text-white hover:bg-orange-dark">
          Read today’s stories
        </Link>
      </>
    )
  }

  return (
    <>
      <h1 className="font-display text-[34px] leading-none font-extrabold tracking-[-0.035em]">{copy.title}</h1>
      <p className="mt-3 text-body">{copy.text}</p>
      <button
        type="button"
        onClick={run}
        disabled={state === 'busy'}
        className={`mt-6 inline-flex h-11 items-center rounded-full px-6 text-sm font-semibold text-white disabled:opacity-60 ${
          action === 'confirm' ? 'bg-orange hover:bg-orange-dark' : 'bg-ink hover:bg-ink-2'
        }`}
      >
        {state === 'busy' ? 'One moment…' : copy.button}
      </button>
    </>
  )
}
