'use client'

import { useEffect, useState } from 'react'

const TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'advertising', label: 'Advertising' },
  { value: 'correction', label: 'Report a mistake in a story' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'other', label: 'Something else' },
]

const MAX_PHOTOS = 3
const field =
  'mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-[15px] outline-none placeholder:text-muted/70 focus:border-orange focus:ring-2 focus:ring-orange/20'
const label = 'block text-[13px] font-semibold text-ink'

type Photo = { name: string; type: string; data: string; preview: string }

/** Shrinks a photo to at most 1600px wide/high as a JPEG, so three fit in one request. */
async function shrink(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const preview = canvas.toDataURL('image/jpeg', 0.82)
  return { name: file.name, type: 'image/jpeg', data: preview.split(',')[1] ?? '', preview }
}

/** The Contact page form (kind "contact") and the Send a gist form (kind "gist"). Both land in the admin Inbox. */
export function MessageForm({ kind, edition }: { kind: 'contact' | 'gist'; edition: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [photoNote, setPhotoNote] = useState('')
  const gist = kind === 'gist'
  const [topic, setTopic] = useState('general')
  useEffect(() => {
    const pick = () => {
      const hash = window.location.hash.slice(1)
      if (TOPICS.some((t) => t.value === hash)) setTopic(hash)
    }
    pick()
    window.addEventListener('hashchange', pick)
    return () => window.removeEventListener('hashchange', pick)
  }, [])

  async function addPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    setPhotoNote('')
    const room = MAX_PHOTOS - photos.length
    if (files.length > room) setPhotoNote(`You can add ${MAX_PHOTOS} photos at most.`)
    const picked = files.filter((f) => f.type.startsWith('image/')).slice(0, Math.max(0, room))
    try {
      const shrunk = await Promise.all(picked.map(shrink))
      setPhotos((p) => [...p, ...shrunk].slice(0, MAX_PHOTOS))
    } catch {
      setPhotoNote('One of those photos could not be read. Please try a JPG or PNG.')
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const get = (k: string) => String(f.get(k) ?? '')
    setState('busy')
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind,
          edition,
          website: get('website'),
          name: get('name'),
          email: get('email'),
          phone: get('phone'),
          topic: get('topic'),
          subject: get('subject'),
          message: get('message'),
          location: get('location'),
          happenedAt: get('happenedAt'),
          keepPrivate: f.get('keepPrivate') === 'on',
          photos: photos.map(({ name, type, data }) => ({ name, type, data })),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { message?: string }
      if (res.ok) {
        setState('done')
        setPhotos([])
      } else {
        setMessage(data.message ?? 'Something went wrong. Please try again.')
        setState('error')
      }
    } catch {
      setMessage('Something went wrong. Please check your connection and try again.')
      setState('error')
    }
  }

  if (state === 'done')
    return (
      <div role="status" className="rounded-md border border-orange/25 border-t-[3px] border-t-orange bg-orange-soft p-6">
        <p className="font-serif text-[22px] font-bold">{gist ? 'Thanks for the gist!' : 'Message sent. Thank you!'}</p>
        <p className="mt-2 text-[15px] text-body">
          {gist
            ? 'Our editors will look into it. If we need more details, we will get in touch.'
            : 'Someone from the team will reply to you by email, usually within two working days.'}
        </p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-4 text-[14px] font-semibold text-orange hover:underline"
        >
          {gist ? 'Send another gist' : 'Send another message'}
        </button>
      </div>
    )

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {/* Bots fill in every field; people never see this one. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      {gist ? (
        <>
          <div>
            <label htmlFor="mf-subject" className={label}>
              Headline <span className="text-orange">*</span>
            </label>
            <input id="mf-subject" name="subject" required maxLength={150} placeholder="In a few words, what happened?" className={field} />
          </div>
          <div>
            <label htmlFor="mf-message" className={label}>
              The gist <span className="text-orange">*</span>
            </label>
            <textarea
              id="mf-message"
              name="message"
              required
              minLength={20}
              maxLength={5000}
              rows={7}
              placeholder="Tell us what happened, who was involved and how you know."
              className={field}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="mf-location" className={label}>
                Where
              </label>
              <input id="mf-location" name="location" maxLength={100} placeholder="e.g. Ikeja, Lagos" className={field} />
            </div>
            <div>
              <label htmlFor="mf-when" className={label}>
                When
              </label>
              <input id="mf-when" name="happenedAt" maxLength={60} placeholder="e.g. This morning" className={field} />
            </div>
          </div>
          <div>
            <p className={label}>Photos (up to {MAX_PHOTOS})</p>
            <div className="mt-1.5 flex flex-wrap gap-3">
              {photos.map((p, i) => (
                <div key={i} className="relative size-24 overflow-hidden rounded-md border border-line bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt="" className="size-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((all) => all.filter((_, j) => j !== i))}
                    aria-label={`Remove photo ${i + 1}`}
                    className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-ink/80 text-[13px] text-white hover:bg-ink"
                  >
                    ×
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <label className="grid size-24 cursor-pointer place-items-center rounded-md border border-dashed border-line bg-white text-center text-[12px] font-semibold text-muted hover:border-orange hover:text-orange">
                  <span>
                    <span className="block text-[22px] leading-none">+</span>
                    Add photo
                  </span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addPhotos} className="sr-only" />
                </label>
              )}
            </div>
            {photoNote && <p className="mt-2 text-[13px] text-orange">{photoNote}</p>}
          </div>
          <fieldset className="rounded-md border border-line bg-white/60 p-4">
            <legend className="px-1 text-[13px] font-semibold">Your details (optional)</legend>
            <p className="text-[13px] text-muted">Leave a way to reach you if our editors need to check something.</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <input name="name" maxLength={100} placeholder="Name" aria-label="Name" autoComplete="name" className={field} />
              <input name="email" type="email" maxLength={200} placeholder="Email" aria-label="Email" autoComplete="email" className={field} />
              <input name="phone" type="tel" maxLength={30} placeholder="Phone / WhatsApp" aria-label="Phone or WhatsApp" autoComplete="tel" className={field} />
            </div>
            <label className="mt-4 flex items-start gap-2.5 text-[14px]">
              <input type="checkbox" name="keepPrivate" className="mt-1 size-4 accent-orange" />
              <span>Keep my name private if InfoPype publishes this story.</span>
            </label>
          </fieldset>
        </>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="mf-name" className={label}>
                Name <span className="text-orange">*</span>
              </label>
              <input id="mf-name" name="name" required maxLength={100} autoComplete="name" className={field} />
            </div>
            <div>
              <label htmlFor="mf-email" className={label}>
                Email <span className="text-orange">*</span>
              </label>
              <input id="mf-email" name="email" type="email" required maxLength={200} autoComplete="email" className={field} />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="mf-topic" className={label}>
                What is it about?
              </label>
              <select id="mf-topic" name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={field}>
                {TOPICS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mf-phone" className={label}>
                Phone (optional)
              </label>
              <input id="mf-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" className={field} />
            </div>
          </div>
          <div>
            <label htmlFor="mf-subject" className={label}>
              Subject
            </label>
            <input id="mf-subject" name="subject" maxLength={150} className={field} />
          </div>
          <div>
            <label htmlFor="mf-message" className={label}>
              Message <span className="text-orange">*</span>
            </label>
            <textarea id="mf-message" name="message" required minLength={10} maxLength={5000} rows={7} className={field} />
          </div>
        </>
      )}

      {state === 'error' && (
        <p role="alert" className="text-[14px] font-semibold text-red-700">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={state === 'busy'}
        className="h-12 rounded-full bg-orange px-8 text-[15px] font-semibold text-white hover:bg-orange-dark disabled:opacity-60"
      >
        {state === 'busy' ? 'Sending…' : gist ? 'Send the gist' : 'Send message'}
      </button>
    </form>
  )
}
