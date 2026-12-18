/** InfoPype logo: orange "i" mark + "Info" + orange "Pype", set in Bricolage Grotesque. */
export function Wordmark({ size = 30, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <span
      className="inline-flex items-center font-display font-extrabold leading-none tracking-[-0.03em] whitespace-nowrap"
      style={{ fontSize: size, gap: size * 0.18 }}
      role="img"
      aria-label="InfoPype"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/infopype-icon-circle.svg" alt="" width={size * 1.1} height={size * 1.1} />
      <span aria-hidden>
        <span className={onDark ? 'text-white' : 'text-ink'}>Info</span>
        <span className="text-orange">Pype</span>
      </span>
    </span>
  )
}
