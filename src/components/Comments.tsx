'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'

import { ArrowRight } from '@/components/icons'
import { TimeAgo } from '@/components/TimeAgo'
import { CommentsSkeleton } from './Skeletons'

/**
 * "Comments (148)" under a story, as in the Figma story page.
 *
 * Shows the 3 most-liked comments; "See all" opens every comment, newest or top first.
 * Readers sign in with their name and a 6-digit code emailed to them, then can post,
 * reply (one level), like and report. Everything goes through /api/comments on this site.
 */

type Comment = {
  id: number
  name: string
  body: string
  createdAt: string
  likes: number
  liked: boolean
  mine: boolean
  pending: boolean
  replies?: Comment[]
}
type Me = { id: number; name: string } | null
type List = { open: boolean; count: number; page: number; hasMore: boolean; comments: Comment[]; me: Me }

const PREVIEW = 3
const PAGE = 20
const MAX = 1000
const COLORS = ['#3366ff', '#16a34a', '#f26a1b', '#9333ea', '#0891b2', '#db2777', '#ca8a04', '#475569']

const initials = (name: string) =>
  name
    .replace(/\./g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('') || '?'
const colorOf = (name: string) => COLORS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length]

async function call<T>(path: string, init?: RequestInit): Promise<T & { ok?: boolean; message?: string }> {
  const res = await fetch(`/api/comments${path}`, {
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
    cache: 'no-store',
  })
  const data = await res.json().catch(() => ({ message: 'Something went wrong. Please try again.' }))
  if (!res.ok) throw Object.assign(new Error(data.message ?? 'Something went wrong. Please try again.'), { status: res.status })
  return data
}

export function Comments({ slug }: { slug: string }) {
  const [list, setList] = useState<List | null>(null)
  const [failed, setFailed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [sort, setSort] = useState<'new' | 'top'>('top')
  const [loadingMore, setLoadingMore] = useState(false)
  const [notice, setNotice] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  // Just signed in from "Join the conversation": open the comment box straight away.
  const [justSignedIn, setJustSignedIn] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  const load = useCallback(
    async (opts: { sort: 'new' | 'top'; limit: number; page?: number; append?: boolean }) => {
      const q = new URLSearchParams({ story: slug, sort: opts.sort, limit: String(opts.limit), page: String(opts.page ?? 1) })
      const data = await call<List>(`?${q}`)
      setList((prev) => (opts.append && prev ? { ...data, comments: [...prev.comments, ...data.comments] } : data))
      setFailed(false)
    },
    [slug],
  )

  // Load once the section is close to the screen, so the story itself loads first.
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        io.disconnect()
        load({ sort: 'top', limit: PREVIEW }).catch(() => setFailed(true))
      },
      { rootMargin: '600px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [load])

  const showAll = async (nextSort: 'new' | 'top' = 'new') => {
    setExpanded(true)
    setSort(nextSort)
    await load({ sort: nextSort, limit: PAGE }).catch(() => setFailed(true))
  }

  const loadMore = async () => {
    if (!list) return
    setLoadingMore(true)
    await load({ sort, limit: PAGE, page: list.page + 1, append: true }).catch(() => setFailed(true))
    setLoadingMore(false)
  }

  const me = list?.me ?? null

  const update = (id: number, change: (c: Comment) => Comment) =>
    setList((prev) =>
      prev && {
        ...prev,
        comments: prev.comments.map((c) =>
          c.id === id ? change(c) : { ...c, replies: c.replies?.map((r) => (r.id === id ? change(r) : r)) },
        ),
      },
    )

  const added = (comment: Comment, status: 'live' | 'pending', parent: number | null) => {
    setList((prev) => {
      if (!prev) return prev
      if (parent) {
        return { ...prev, comments: prev.comments.map((c) => (c.id === parent ? { ...c, replies: [...(c.replies ?? []), comment] } : c)) }
      }
      return { ...prev, count: prev.count + (status === 'live' ? 1 : 0), comments: [comment, ...prev.comments] }
    })
    setNotice(
      status === 'pending'
        ? 'Thanks! Your comment will appear for everyone once a moderator has checked it. Only you can see it for now.'
        : '',
    )
  }

  const signedOut = () => setList((prev) => prev && { ...prev, me: null })

  const needSignIn = () => {
    setSigningIn(true)
    setNotice('')
  }

  return (
    <section ref={sectionRef} id="comments" aria-labelledby="comments-title" className="mt-12 border-t border-line pt-8 font-sans">
      <div className="flex items-center justify-between gap-4">
        <h2 id="comments-title" className="font-display text-[26px] font-extrabold tracking-[-0.03em]">
          Comments{list && list.open ? ` (${list.count.toLocaleString('en-NG')})` : ''}
        </h2>
        {list?.open && !expanded && list.count > PREVIEW && (
          <button type="button" onClick={() => showAll('new')} className="flex items-center gap-1 text-sm font-bold text-orange hover:text-orange-dark">
            See all <ArrowRight size={14} />
          </button>
        )}
      </div>

      {failed && !list && <p className="mt-4 text-sm text-muted">Comments couldn’t load. Please refresh the page to try again.</p>}
      {!list && !failed && <CommentsSkeleton />}

      {list && !list.open && <p className="mt-4 text-sm text-muted">Comments are closed on this story.</p>}

      {list?.open && (
        <>
          <div className="mt-5">
            {signingIn && !me ? (
              <SignIn
                onDone={(reader) => {
                  setSigningIn(false)
                  setJustSignedIn(true)
                  setList((prev) => prev && { ...prev, me: reader })
                }}
                onCancel={() => setSigningIn(false)}
              />
            ) : (
              <Composer
                slug={slug}
                me={me}
                placeholder="Join the conversation…"
                startOpen={justSignedIn}
                onNeedSignIn={needSignIn}
                onPosted={(c, status) => added(c, status, null)}
                onSignedOut={signedOut}
              />
            )}
          </div>

          {notice && (
            <p role="status" className="mt-3 rounded-xl bg-orange-soft px-4 py-3 text-sm text-ink">
              {notice}
            </p>
          )}

          {expanded && list.count > 1 && (
            <div className="mt-6 flex gap-2" role="tablist" aria-label="Sort comments">
              {(['new', 'top'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={sort === s}
                  onClick={() => sort !== s && showAll(s)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${sort === s ? 'bg-ink text-white' : 'border border-line bg-white text-body hover:border-ink'}`}
                >
                  {s === 'new' ? 'Newest' : 'Top'}
                </button>
              ))}
            </div>
          )}

          {list.comments.length === 0 ? (
            <p className="mt-5 text-sm text-muted">No comments yet. Be the first to share your view.</p>
          ) : (
            <ul className="mt-6 space-y-6">
              {list.comments.map((c) => (
                <CommentItem
                  key={c.id}
                  comment={c}
                  slug={slug}
                  me={me}
                  onChange={update}
                  onNeedSignIn={needSignIn}
                  onReplied={(r, status) => added(r, status, c.id)}
                  onSignedOut={signedOut}
                />
              ))}
            </ul>
          )}

          {expanded && list.hasMore && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="mt-6 w-full rounded-xl border border-line bg-white py-3 text-sm font-bold hover:border-ink disabled:opacity-60"
            >
              {loadingMore ? 'Loading…' : 'Load more comments'}
            </button>
          )}
          {!expanded && list.count > PREVIEW && (
            <button type="button" onClick={() => showAll('new')} className="mt-6 text-sm font-bold text-orange hover:text-orange-dark">
              See all {list.count.toLocaleString('en-NG')} comments
            </button>
          )}
        </>
      )}
    </section>
  )
}

function Avatar({ name, small }: { name: string; small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-bold text-white ${small ? 'size-8 text-[11px]' : 'size-11 text-sm'}`}
      style={{ background: colorOf(name) }}
    >
      {initials(name)}
    </span>
  )
}

function CommentItem({
  comment: c,
  slug,
  me,
  onChange,
  onNeedSignIn,
  onReplied,
  onSignedOut,
  isReply,
}: {
  comment: Comment
  slug: string
  me: Me
  onChange: (id: number, change: (c: Comment) => Comment) => void
  onNeedSignIn: () => void
  onReplied: (c: Comment, status: 'live' | 'pending') => void
  onSignedOut: () => void
  isReply?: boolean
}) {
  const [replying, setReplying] = useState(false)
  const [reported, setReported] = useState(false)
  const [error, setError] = useState('')

  const like = async () => {
    if (!me) return onNeedSignIn()
    // Show it straight away, then settle on the server's count.
    onChange(c.id, (x) => ({ ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) }))
    try {
      const r = await call<{ liked: boolean; likes: number }>(`/${c.id}/like`, { method: 'POST', body: '{}' })
      onChange(c.id, (x) => ({ ...x, liked: r.liked, likes: r.likes }))
    } catch (e) {
      onChange(c.id, (x) => ({ ...x, liked: c.liked, likes: c.likes }))
      if ((e as { status?: number }).status === 401) {
        onSignedOut()
        onNeedSignIn()
      } else setError((e as Error).message)
    }
  }

  const report = async () => {
    if (!me) return onNeedSignIn()
    if (!window.confirm('Report this comment to the InfoPype moderators?')) return
    try {
      await call(`/${c.id}/report`, { method: 'POST', body: '{}' })
      setReported(true)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <li className="flex gap-3">
      <Avatar name={c.name} small={isReply} />
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-bold text-ink">{c.name}</span>
          <span className="text-muted">
            {' · '}
            <TimeAgo iso={c.createdAt} />
          </span>
          {c.pending && <span className="ml-2 rounded-full bg-orange-soft px-2 py-0.5 text-[11px] font-bold text-orange-dark">Waiting for approval</span>}
        </p>
        <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-line text-ink [overflow-wrap:anywhere]">{c.body}</p>
        {!c.pending && (
          <div className="mt-1.5 flex items-center gap-1 text-[13px] text-muted">
            <button
              type="button"
              onClick={like}
              aria-pressed={c.liked}
              aria-label={c.liked ? 'Unlike' : 'Like'}
              className={`flex items-center gap-1 rounded px-0.5 hover:text-orange ${c.liked ? 'text-orange' : ''}`}
            >
              <Heart filled={c.liked} />
              {c.likes > 0 && <span>{c.likes.toLocaleString('en-NG')}</span>}
            </button>
            {!isReply && (
              <>
                <span aria-hidden>·</span>
                <button type="button" onClick={() => (me ? setReplying((v) => !v) : onNeedSignIn())} className="rounded px-0.5 hover:text-ink">
                  Reply
                </button>
              </>
            )}
            {!c.mine && (
              <>
                <span aria-hidden>·</span>
                {reported ? (
                  <span>Reported</span>
                ) : (
                  <button type="button" onClick={report} className="rounded px-0.5 hover:text-ink">
                    Report
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {error && <p className="mt-1 text-xs text-breaking">{error}</p>}

        {replying && me && (
          <div className="mt-3">
            <Composer
              slug={slug}
              me={me}
              parent={c.id}
              autoFocus
              placeholder={`Reply to ${c.name}…`}
              onNeedSignIn={onNeedSignIn}
              onPosted={(r, status) => {
                setReplying(false)
                onReplied(r, status)
              }}
              onCancel={() => setReplying(false)}
              onSignedOut={onSignedOut}
            />
          </div>
        )}

        {c.replies && c.replies.length > 0 && (
          <ul className="mt-4 space-y-4">
            {c.replies.map((r) => (
              <CommentItem
                key={r.id}
                comment={r}
                slug={slug}
                me={me}
                onChange={onChange}
                onNeedSignIn={onNeedSignIn}
                onReplied={onReplied}
                onSignedOut={onSignedOut}
                isReply
              />
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
      <path d="M12 21s-7.5-4.6-9.5-9.2C1 8.4 3.2 4.5 7 4.5c2.1 0 3.6 1.1 5 2.9 1.4-1.8 2.9-2.9 5-2.9 3.8 0 6 3.9 4.5 7.3C19.5 16.4 12 21 12 21Z" />
    </svg>
  )
}

function Composer({
  slug,
  me,
  parent,
  placeholder,
  autoFocus,
  startOpen,
  onNeedSignIn,
  onPosted,
  onCancel,
  onSignedOut,
}: {
  slug: string
  me: Me
  parent?: number
  placeholder: string
  autoFocus?: boolean
  startOpen?: boolean
  onNeedSignIn: () => void
  onPosted: (c: Comment, status: 'live' | 'pending') => void
  onCancel?: () => void
  onSignedOut: () => void
}) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(Boolean(parent) || Boolean(startOpen && me))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!me) return onNeedSignIn()
    const body = text.trim()
    if (body.length < 2) return setError('Please write a comment first.')
    setBusy(true)
    setError('')
    try {
      const r = await call<{ status: 'live' | 'pending'; comment: Comment }>('', {
        method: 'POST',
        body: JSON.stringify({ story: slug, body, parent }),
      })
      setText('')
      setOpen(Boolean(parent))
      onPosted(r.comment, r.status)
    } catch (err) {
      if ((err as { status?: number }).status === 401) {
        onSignedOut()
        onNeedSignIn()
      } else setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const signOut = async () => {
    await fetch('/api/comments/session', { method: 'DELETE' }).catch(() => {})
    onSignedOut()
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => (me ? setOpen(true) : onNeedSignIn())}
        className="w-full rounded-2xl border border-line bg-white px-5 py-4 text-left text-[15px] text-muted transition hover:border-ink/30"
      >
        {placeholder}
      </button>
    )
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-3 focus-within:border-ink/40">
      <label className="sr-only" htmlFor={`comment-${parent ?? 'new'}`}>
        {parent ? 'Your reply' : 'Your comment'}
      </label>
      <textarea
        id={`comment-${parent ?? 'new'}`}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX))}
        placeholder={placeholder}
        rows={parent ? 2 : 3}
        maxLength={MAX}
        autoFocus={autoFocus ?? !parent}
        className="block w-full resize-y bg-transparent px-2 py-1.5 text-[15px] leading-relaxed outline-none placeholder:text-muted"
      />
      {error && <p className="px-2 text-xs text-breaking">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2">
        <p className="text-xs text-muted">
          {me && (
            <>
              Commenting as <span className="font-semibold text-ink">{me.name}</span> ·{' '}
              <button type="button" onClick={signOut} className="underline hover:text-ink">
                Sign out
              </button>
            </>
          )}
          {text.length > MAX - 100 && <span className="ml-2">{MAX - text.length} left</span>}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setText('')
              setError('')
              if (onCancel) onCancel()
              else setOpen(false)
            }}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || text.trim().length < 2}
            className="rounded-lg bg-orange px-4 py-2 text-sm font-bold text-white hover:bg-orange-dark disabled:opacity-50"
          >
            {busy ? 'Posting…' : parent ? 'Reply' : 'Post comment'}
          </button>
        </div>
      </div>
    </form>
  )
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; 'expired-callback'?: () => void }) => string
      reset: (id?: string) => void
    }
  }
}

const TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

/** Name + email → 6-digit code → signed in. */
function SignIn({ onDone, onCancel }: { onDone: (reader: NonNullable<Me>) => void; onCancel: () => void }) {
  const [step, setStep] = useState<'details' | 'code'>('details')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [website, setWebsite] = useState('') // hidden; only bots fill it in
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [human, setHuman] = useState('')
  const widget = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | undefined>(undefined)

  // Cloudflare's "I'm human" check, only when the site key is set.
  useEffect(() => {
    if (!TURNSTILE_KEY || step !== 'details') return
    const render = () => {
      if (widget.current && window.turnstile && !widgetId.current) {
        widgetId.current = window.turnstile.render(widget.current, {
          sitekey: TURNSTILE_KEY,
          callback: setHuman,
          'expired-callback': () => setHuman(''),
        })
      }
    }
    if (window.turnstile) return render()
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = render
    document.head.appendChild(s)
  }, [step])

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await call<{ message?: string }>('/login/start', {
        method: 'POST',
        body: JSON.stringify({ name, email, website, turnstileToken: human }),
      })
      setInfo(r.message ?? 'We’ve emailed you a 6-digit code.')
      widgetId.current = undefined // the check is drawn again if they go back
      setStep('code')
    } catch (err) {
      setError((err as Error).message)
      if (widgetId.current) window.turnstile?.reset(widgetId.current)
      setHuman('')
    } finally {
      setBusy(false)
    }
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await call<{ reader: NonNullable<Me> }>('/login/verify', {
        method: 'POST',
        body: JSON.stringify({ name, email, code }),
      })
      onDone(r.reader)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const input = 'w-full rounded-xl border border-line bg-white px-4 py-3 text-[15px] outline-none focus:border-ink/40'

  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      {step === 'details' ? (
        <form onSubmit={sendCode} className="space-y-3">
          <div>
            <p className="font-display text-lg font-extrabold tracking-[-0.02em]">Join the conversation</p>
            <p className="mt-1 text-sm text-body">We’ll email you a 6-digit code. No password needed.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-muted">Your name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" required className={input} placeholder="Tunde Olawale" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-muted">Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className={input} placeholder="you@example.com" />
            </label>
          </div>
          <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          {TURNSTILE_KEY && <div ref={widget} />}
          <p className="text-xs text-muted">Other readers see your first name and initial, e.g. “Tunde O.”. Your email is never shown.</p>
          {error && <p className="text-sm text-breaking">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-ink">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || (Boolean(TURNSTILE_KEY) && !human)}
              className="rounded-lg bg-orange px-4 py-2 text-sm font-bold text-white hover:bg-orange-dark disabled:opacity-50"
            >
              {busy ? 'Sending…' : 'Email me a code'}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <div>
            <p className="font-display text-lg font-extrabold tracking-[-0.02em]">Check your email</p>
            <p className="mt-1 text-sm text-body">
              {info} Sent to <span className="font-semibold text-ink">{email}</span>.
            </p>
          </div>
          <label className="block max-w-xs">
            <span className="mb-1 block text-xs font-semibold text-muted">6-digit code</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              className={`${input} font-mono text-lg tracking-[0.4em]`}
              placeholder="000000"
            />
          </label>
          {error && <p className="text-sm text-breaking">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              No email? Check spam, or{' '}
              <button type="button" onClick={() => setStep('details')} className="underline hover:text-ink">
                try again
              </button>
              .
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-ink">
                Cancel
              </button>
              <button type="submit" disabled={busy || code.length !== 6} className="rounded-lg bg-orange px-4 py-2 text-sm font-bold text-white hover:bg-orange-dark disabled:opacity-50">
                {busy ? 'Checking…' : 'Sign in'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
