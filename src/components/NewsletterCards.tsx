import { NewsletterForm } from './NewsletterForm'

/** Homepage sidebar: "THE DAILY PYPE — Start your day informed." */
export function DailyPypeCard() {
  return (
    <section className="rounded-md border border-orange/25 border-t-[3px] border-t-orange bg-orange-soft p-4">
      <p className="kicker text-orange">The Daily Pype</p>
      <h2 className="mt-1 font-serif text-[17px] font-bold">Start your day informed.</h2>
      <p className="mt-1 text-[12px] leading-relaxed text-body">Nigeria’s biggest stories and gists in your inbox by 7am.</p>
      <div className="mt-3">
        <NewsletterForm variant="soft" cta="Subscribe — it’s free" source="homepage" />
      </div>
    </section>
  )
}

/** Section page sidebar: orange "Your morning gist, sorted." */
export function MorningGistCard() {
  return (
    <section className="rounded-2xl bg-orange p-6 text-white">
      <span className="inline-block rounded-full bg-ink px-2.5 py-1 text-[9.5px] font-bold tracking-[0.08em] uppercase">The Daily Pype · 7AM</span>
      <h2 className="mt-3 font-display text-[24px] leading-[1.05] font-extrabold tracking-[-0.03em]">
        Your morning gist,
        <br />
        sorted.
      </h2>
      <p className="mt-2 text-[12.5px] leading-relaxed text-white/90">
        The 10 stories Nigeria is talking about — in 3 minutes, every morning.
      </p>
      <div className="mt-4">
        <NewsletterForm variant="orange" cta="Subscribe — it’s free" source="section-page" />
      </div>
    </section>
  )
}
