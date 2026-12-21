'use client'

import { useState } from 'react'

type Variant = 'dark' | 'soft' | 'orange'

const STYLES: Record<Variant, { form: string; input: string; button: string; note: string }> = {
  // Footer: dark field, orange button underneath
  dark: {
    form: 'flex flex-col items-start gap-3',
    input: 'h-11 w-full min-w-0 rounded-full bg-white/10 px-5 text-sm text-white placeholder:text-white/40 outline-none focus:ring-2 focus:ring-orange/50',
    button: 'h-11 shrink-0 rounded-full bg-orange px-7 text-sm font-semibold text-white hover:bg-orange-dark',
    note: 'text-white/80',
  },
  // Homepage "The Daily Pype" card: white field, orange button underneath
  soft: {
    form: 'space-y-2',
    input: 'h-9 w-full rounded-md border border-line bg-white px-3 text-[13px] outline-none focus:border-orange',
    button: 'h-9 w-full rounded-md bg-orange text-[13px] font-semibold text-white hover:bg-orange-dark',
    note: 'text-body',
  },
  // Section page orange card: white field, dark button underneath
  orange: {
    form: 'space-y-2.5',
    input: 'h-11 w-full rounded-full bg-white px-5 text-sm text-ink outline-none placeholder:text-muted focus:ring-2 focus:ring-ink/30',
    button: 'h-11 w-full rounded-full bg-ink text-sm font-semibold text-white hover:bg-ink-2',
    note: 'text-white/85',
  },
}

/** Email sign-up for the daily briefing. */
export function NewsletterForm({ variant, cta = 'Subscribe', source }: { variant: Variant; cta?: string; source: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const s = STYLES[variant]

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email') ?? '')
    setState('busy')
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, source, website: form.get('website') }),
      })
      const data = (await res.json().catch(() => ({}))) as { message?: string }
      setMessage(data.message ?? (res.ok ? 'Almost done — check your inbox to confirm.' : 'Something went wrong. Please try again.'))
      setState(res.ok ? 'done' : 'error')
    } catch {
      setMessage('Something went wrong. Please try again.')
      setState('error')
    }
  }

  return (
    <div>
      {state === 'done' ? (
        <p role="status" className={`text-sm font-semibold ${s.note}`}>
          ✓ {message}
        </p>
      ) : (
      <form onSubmit={onSubmit} className={s.form}>
        {/* Left empty by people; bots fill it in and get ignored. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <label className="sr-only" htmlFor={`nl-${variant}`}>
          Email address
        </label>
        <input id={`nl-${variant}`} name="email" type="email" required placeholder="your@email.com" autoComplete="email" className={s.input} />
        <button type="submit" disabled={state === 'busy'} className={`${s.button} disabled:opacity-60`}>
          {state === 'busy' ? 'Sending…' : cta}
        </button>
      </form>
      )}
      {state === 'error' && (
        <p role="alert" className={`mt-2 text-xs ${s.note}`}>
          {message}
        </p>
      )}
    </div>
  )
}
