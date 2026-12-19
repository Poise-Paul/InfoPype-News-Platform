// Builds the sample animated GIF ads. Brands are made up for the demo.
import { createRequire } from 'module'
import fs from 'fs'
const sharp = createRequire('/Users/makanga/Documents/Projects/Websites/InfoPype-Project/InfoPype-Admin-Backend/package.json')('sharp')

const OUT = process.argv[2]
const ONLY = process.argv[3]
fs.mkdirSync(OUT, { recursive: true })

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const ease = (v) => 1 - Math.pow(1 - clamp(v), 3)
const T = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-family="${o.f || 'Avenir Next'}" font-weight="${o.w || 700}" font-size="${o.s || 16}" fill="${o.c || '#fff'}" text-anchor="${o.a || 'start'}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.o != null ? ` opacity="${o.o}"` : ''}>${o.raw ? s : esc(s)}</text>`
const tspan = (s, c, w) => `<tspan fill="${c}"${w ? ` font-weight="${w}"` : ''}>${esc(s)}</tspan>`

// A scene that slides up and fades in at `a`, then fades out before `b`.
function scene(t, a, b, inner, dy = 12) {
  if (t < a || t > b) return ''
  const i = ease((t - a) / 380)
  const o = ease((b - t) / 300)
  const y = (1 - i) * dy - (1 - o) * dy * 0.5
  return `<g opacity="${Math.min(i, o).toFixed(3)}" transform="translate(0 ${y.toFixed(2)})">${inner}</g>`
}
const pulse = (t, cx, cy, inner, amt = 0.045, period = 900) => {
  const s = 1 + amt * Math.max(0, Math.sin((t / period) * Math.PI * 2))
  return `<g transform="translate(${cx} ${cy}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})">${inner}</g>`
}
const button = (x, y, w, h, label, bg, fg, size = 14) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${bg}"/>` + T(x + w / 2, y + h / 2 + size * 0.36, label, { s: size, c: fg, a: 'middle' })

// String of festival lights along a curve; bulbs twinkle on a loop-safe cycle.
function lights(t, D, w, y0, sag, n) {
  const cols = ['#FFC94A', '#FF4FA3', '#4FD1FF', '#8CFF7A']
  let out = `<path d="M -5 ${y0} Q ${w / 2} ${y0 + sag * 2} ${w + 5} ${y0}" stroke="#ffffff" stroke-opacity=".25" fill="none" stroke-width="1"/>`
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    const x = (1 - u) * (1 - u) * -5 + 2 * u * (1 - u) * (w / 2) + u * u * (w + 5)
    const y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * (y0 + sag * 2) + u * u * y0 + 5
    const on = 0.55 + 0.45 * Math.sin((t / D) * Math.PI * 2 * 3 + i * 1.7)
    const c = cols[i % 4]
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${c}" opacity="${(on * 0.22).toFixed(2)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${c}" opacity="${(0.4 + on * 0.6).toFixed(2)}"/>`
  }
  return out
}
// Firework burst that grows and fades between a and a+dur.
function burst(t, a, cx, cy, r, color, dur = 1100) {
  const p = (t - a) / dur
  if (p < 0 || p > 1) return ''
  const rr = ease(p) * r
  const op = 1 - p
  let s = ''
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2
    const x1 = cx + Math.cos(ang) * rr * 0.55, y1 = cy + Math.sin(ang) * rr * 0.55
    const x2 = cx + Math.cos(ang) * rr, y2 = cy + Math.sin(ang) * rr
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="2" stroke-linecap="round" opacity="${op.toFixed(2)}"/>`
  }
  return s
}

// ---------- Brand marks ----------
const lumoLogo = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">
  <circle cx="22" cy="22" r="22" fill="#C6F432"/>
  <path d="M10 22 a12 12 0 0 1 24 0" stroke="#0B1736" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <path d="M15 22 a7 7 0 0 1 14 0" stroke="#0B1736" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <circle cx="22" cy="23" r="2.6" fill="#0B1736"/>
  ${T(54, 23, 'lumo', { s: 26, w: 800 })}${T(55, 39, 'FIBRE', { s: 10, c: '#C6F432', ls: 3 })}</g>`

const plate = (cx, cy, r, t) => {
  let steam = ''
  for (let i = 0; i < 3; i++) {
    const ph = ((t / 1200 + i / 3) % 1)
    const sx = cx - r * 0.35 + i * r * 0.35
    steam += `<path d="M ${sx} ${cy - r - 2 - ph * 10} q 3 -4 0 -8" stroke="#FFF4E0" stroke-width="2" fill="none" stroke-linecap="round" opacity="${(0.8 * (1 - ph)).toFixed(2)}"/>`
  }
  return `${steam}<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFF4E0"/><circle cx="${cx}" cy="${cy}" r="${r * 0.7}" fill="#E2461F"/>
  <circle cx="${cx - r * 0.25}" cy="${cy - r * 0.15}" r="${r * 0.08}" fill="#FFB703"/><circle cx="${cx + r * 0.2}" cy="${cy + r * 0.2}" r="${r * 0.08}" fill="#FFB703"/>
  <circle cx="${cx + r * 0.25}" cy="${cy - r * 0.25}" r="${r * 0.06}" fill="#5DBB63"/><circle cx="${cx - r * 0.2}" cy="${cy + r * 0.3}" r="${r * 0.06}" fill="#5DBB63"/>
  <ellipse cx="${cx + r * 0.05}" cy="${cy}" rx="${r * 0.28}" ry="${r * 0.16}" fill="#8B3A1A" opacity=".85"/>`
}
const scooter = (x, y) => `<g transform="translate(${x} ${y})">
  <rect x="-2" y="-22" width="15" height="13" rx="2" fill="#FFB703"/>
  <path d="M -4 -6 h 22 l 6 -10 h 5" stroke="#FFF4E0" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="17" cy="-27" r="4.5" fill="#FFF4E0"/><path d="M 14 -22 l -2 9" stroke="#FFF4E0" stroke-width="4" stroke-linecap="round"/>
  <circle cx="-2" cy="0" r="5" fill="none" stroke="#FFF4E0" stroke-width="2.5"/><circle cx="26" cy="0" r="5" fill="none" stroke="#FFF4E0" stroke-width="2.5"/>
  <path d="M -12 -12 h -8 M -14 -6 h -12" stroke="#FFF4E0" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></g>`

const GIDI = [
        { name: '5G Smartphone · 256GB', was: '₦450,000', now: '₦299,000', off: '-34%', art: (cx, cy) => `<rect x="${cx - 36}" y="${cy - 70}" width="72" height="140" rx="13" fill="#1E1E24"/><rect x="${cx - 30}" y="${cy - 62}" width="60" height="124" rx="8" fill="#3B5BFF"/><circle cx="${cx - 8}" cy="${cy - 20}" r="26" fill="#7C93FF"/><circle cx="${cx + 14}" cy="${cy + 22}" r="20" fill="#FF7AA8" opacity=".85"/><rect x="${cx - 10}" y="${cy - 58}" width="20" height="5" rx="2.5" fill="#1E1E24"/>` },
        { name: 'Wireless earbuds · noise cancelling', was: '₦85,000', now: '₦52,000', off: '-39%', art: (cx, cy) => `<rect x="${cx - 52}" y="${cy - 10}" width="104" height="66" rx="30" fill="#F4F4F6" stroke="#D9D9E0" stroke-width="2"/><line x1="${cx - 50}" y1="${cy + 14}" x2="${cx + 50}" y2="${cy + 14}" stroke="#D9D9E0" stroke-width="2"/><ellipse cx="${cx - 26}" cy="${cy - 36}" rx="16" ry="22" fill="#fff" stroke="#D9D9E0" stroke-width="2"/><rect x="${cx - 30}" y="${cy - 24}" width="8" height="30" rx="4" fill="#fff" stroke="#D9D9E0" stroke-width="2"/><ellipse cx="${cx + 26}" cy="${cy - 36}" rx="16" ry="22" fill="#fff" stroke="#D9D9E0" stroke-width="2"/><rect x="${cx + 22}" y="${cy - 24}" width="8" height="30" rx="4" fill="#fff" stroke="#D9D9E0" stroke-width="2"/><circle cx="${cx}" cy="${cy + 34}" r="3" fill="#1F8A4C"/>` },
        { name: '55-inch 4K Smart TV', was: '₦780,000', now: '₦529,000', off: '-32%', art: (cx, cy) => `<rect x="${cx - 92}" y="${cy - 56}" width="184" height="108" rx="6" fill="#1E1E24"/><rect x="${cx - 86}" y="${cy - 50}" width="172" height="96" rx="3" fill="#1F8A4C"/><circle cx="${cx + 40}" cy="${cy - 18}" r="18" fill="#FFB703"/><path d="M ${cx - 86} ${cy + 46} L ${cx - 30} ${cy - 4} L ${cx + 10} ${cy + 26} L ${cx + 40} ${cy + 6} L ${cx + 86} ${cy + 46} Z" fill="#14663A"/><rect x="${cx - 4}" y="${cy + 52}" width="8" height="14" fill="#1E1E24"/><rect x="${cx - 34}" y="${cy + 64}" width="68" height="6" rx="3" fill="#1E1E24"/>` },
      ]

// ---------- The ads ----------
const ads = {
  'lumo-fibre-728x90': {
    w: 728, h: 90, D: 7200, step: 100,
    frame: (t, D) => {
      let s = `<rect width="728" height="90" fill="#0B1736"/>`
      for (let k = 0; k < 3; k++) {
        const x = ((t / D) * 1000 + k * 333) % 1000 - 150
        s += `<path d="M ${x} 90 L ${x + 60} 0" stroke="#C6F432" stroke-width="${18 - k * 5}" opacity=".06"/>`
      }
      s += lumoLogo(20, 22)
      s += `<line x1="182" y1="20" x2="182" y2="70" stroke="#fff" stroke-opacity=".15"/>`
      s += scene(t, 0, 2400, T(204, 42, 'Buffering this Detty December?', { s: 21 }) + T(204, 66, 'Not on our watch.', { s: 15, c: '#C6F432', w: 600 }))
      s += scene(t, 2400, 4900, T(204, 42, 'Unlimited 100Mbps home fibre', { s: 21 }) + T(204, 66, `from ${tspan('₦18,500', '#C6F432', 700)} a month · no data caps`, { s: 14, c: '#B9C3DD', w: 500, raw: true }))
      s += scene(t, 4900, 7200, T(204, 42, 'Free installation this month', { s: 21 }) + T(204, 66, 'Lagos · Abuja · Port Harcourt', { s: 14, c: '#C6F432', w: 600 }))
      s += pulse(t, 635, 45, button(558, 27, 154, 36, 'Check your street →', '#C6F432', '#0B1736', 13))
      return s
    },
  },

  'jollof-rush-728x90': {
    w: 728, h: 90, D: 7000, step: 100,
    frame: (t) => {
      let s = `<rect width="728" height="90" fill="#0F4D32"/>`
      s += `<circle cx="690" cy="-20" r="90" fill="#0B3F28"/><circle cx="160" cy="120" r="60" fill="#0B3F28"/>`
      s += plate(46, 50, 25, t)
      s += T(86, 44, 'JOLLOF', { s: 20, w: 800, c: '#FFF4E0', ls: 1 }) + T(86, 66, 'RUSH', { s: 20, w: 800, c: '#FFB703', ls: 3 })
      // Scene 1: the scooter drives across and the promise appears behind it.
      if (t < 2600) {
        const x = 196 + ease(t / 1700) * 340
        const reveal = Math.max(0, x - 200)
        s += scene(t, 0, 2600, `<defs><clipPath id="c"><rect x="200" y="0" width="${reveal}" height="90"/></clipPath></defs>` +
          T(204, 40, 'Smoky party jollof at your door', { s: 21, c: '#FFF4E0' }) +
          `<g clip-path="url(#c)">${T(204, 66, 'in 30 minutes, hot and fresh', { s: 15, c: '#FFB703', w: 600 })}</g>` +
          (t < 1800 ? scooter(x, 78) : ''), 0)
      }
      s += scene(t, 2600, 4900, T(204, 40, 'Jollof, chicken & fried plantain', { s: 21, c: '#FFF4E0' }) + T(204, 66, `Party pack from ${tspan('₦3,500', '#FFB703', 700)}`, { s: 15, c: '#CFE3D7', w: 500, raw: true }))
      s += scene(t, 4900, 7000, T(204, 40, 'Lagos · Abuja · Ibadan', { s: 21, c: '#FFF4E0' }) + T(204, 66, 'Open till midnight, every day', { s: 15, c: '#FFB703', w: 600 }))
      s += pulse(t, 643, 45, button(578, 27, 130, 36, 'Order now →', '#FFB703', '#0F4D32', 14))
      return s
    },
  },

  'eko-lights-728x90': {
    w: 728, h: 90, D: 7500, step: 100,
    frame: (t, D) => {
      let s = `<rect width="728" height="90" fill="#1B0A35"/>`
      s += lights(t, D, 728, 2, 6, 26)
      s += T(24, 54, 'EKO LIGHTS', { s: 26, w: 800, c: '#FFC94A', ls: 1 }) + T(26, 72, 'FESTIVAL · LAGOS', { s: 10, ls: 4, o: 0.8 })
      s += burst(t, 2700, 222, 50, 20, '#4FD1FF') + burst(t, 3500, 222, 50, 16, '#FF4FA3')
      s += scene(t, 0, 2500, T(260, 52, '27–28 December', { s: 24 }) + T(260, 72, 'Two nights. One city.', { s: 14, c: '#FF4FA3', w: 600 }))
      s += scene(t, 2500, 5000, T(260, 52, '20+ artists · food village', { s: 21 }) + T(260, 72, 'Fireworks at midnight', { s: 14, c: '#4FD1FF', w: 600 }))
      s += scene(t, 5000, 7500, T(260, 52, `Tickets from ${tspan('₦15,000', '#FFC94A')}`, { s: 22, raw: true }) + T(260, 72, 'Early bird ends soon', { s: 14, c: '#FF4FA3', w: 600 }))
      s += pulse(t, 642, 50, button(580, 32, 124, 36, 'Get tickets', '#FF4FA3', '#fff', 14))
      return s
    },
  },

  'eko-lights-300x250': {
    w: 300, h: 250, D: 7500, step: 100,
    frame: (t, D) => {
      let s = `<rect width="300" height="250" fill="#1B0A35"/>`
      s += lights(t, D, 300, 4, 14, 12)
      s += burst(t, 300, 250, 46, 18, '#4FD1FF') + burst(t, 2900, 50, 48, 16, '#FF4FA3') + burst(t, 5300, 248, 46, 18, '#FFC94A')
      s += T(150, 100, 'EKO LIGHTS', { s: 38, w: 800, c: '#FFC94A', a: 'middle', ls: 1 }) + T(150, 121, 'FESTIVAL · LAGOS', { s: 11, ls: 5, o: 0.8, a: 'middle' })
      s += scene(t, 0, 2500, T(150, 160, '27–28 December', { s: 22, a: 'middle' }) + T(150, 182, 'Two nights. One city.', { s: 13, c: '#FF4FA3', w: 600, a: 'middle' }))
      s += scene(t, 2500, 5000, T(150, 160, '20+ artists · food village', { s: 17, a: 'middle' }) + T(150, 182, 'Fireworks at midnight', { s: 13, c: '#4FD1FF', w: 600, a: 'middle' }))
      s += scene(t, 5000, 7500, T(150, 160, `Tickets from ${tspan('₦15,000', '#FFC94A')}`, { s: 19, a: 'middle', raw: true }) + T(150, 182, 'Early bird ends soon', { s: 13, c: '#FF4FA3', w: 600, a: 'middle' }))
      s += pulse(t, 150, 217, button(85, 200, 130, 34, 'Get tickets', '#FF4FA3', '#fff', 14))
      return s
    },
  },

  'gidi-gadgets-300x600': {
    w: 300, h: 600, D: 10500, step: 100,
    frame: (t, D) => {
      let s = `<rect width="300" height="600" fill="#FFF6EC"/>`
      // falling confetti, loop-safe
      const cols = ['#D7263D', '#1F8A4C', '#FFB703']
      for (let i = 0; i < 14; i++) {
        const x = (i * 53 + 17) % 300
        const y = ((t / D) * 600 * (1 + (i % 2)) + i * 97) % 640 - 20
        s += `<rect x="${x}" y="${y.toFixed(1)}" width="5" height="5" rx="1" fill="${cols[i % 3]}" opacity=".35" transform="rotate(${(i * 37 + (t / D) * 360 * 2) % 360} ${x + 2.5} ${(y + 2.5).toFixed(1)})"/>`
      }
      s += `<rect width="300" height="64" fill="#D7263D"/>` + T(150, 40, 'GIDI GADGETS', { s: 21, w: 800, a: 'middle', ls: 2 })
      s += T(150, 98, 'CHRISTMAS', { s: 14, w: 700, c: '#D7263D', a: 'middle', ls: 5 })
      s += T(150, 144, 'MEGA SALE', { s: 40, w: 800, c: '#1B1B1B', a: 'middle' })
      s += T(150, 172, 'Up to 40% off', { s: 16, w: 700, c: '#D7263D', a: 'middle' })
      s += `<rect x="24" y="190" width="252" height="256" rx="16" fill="#fff" stroke="#F0E2D2"/>`

      const products = GIDI
      products.forEach((p, i) => {
        const a = i * 3500, b = a + 3500
        if (t < a || t > b) return
        const pin = ease((t - a) / 450), pout = ease((b - t) / 300)
        const dx = (1 - pin) * 60 - (1 - pout) * 60
        const op = Math.min(pin, pout)
        const strike = ease((t - a - 700) / 450)
        let g = p.art(150, 300)
        g += `<circle cx="236" cy="228" r="27" fill="#D7263D"/>` + T(236, 233, p.off, { s: 15, w: 800, a: 'middle' })
        g += T(150, 396, p.name, { s: p.name.length > 24 ? 13 : 15, w: 700, c: '#1B1B1B', a: 'middle' })
        g += T(92, 428, p.was, { s: 14, w: 500, c: '#9A9088', a: 'middle' })
        g += `<line x1="58" y1="423" x2="${58 + 68 * strike}" y2="423" stroke="#D7263D" stroke-width="2"/>`
        g += `<g opacity="${strike.toFixed(2)}">${T(196, 431, p.now, { s: 23, w: 800, c: '#D7263D', a: 'middle' })}</g>`
        s += `<g opacity="${op.toFixed(3)}" transform="translate(${dx.toFixed(1)} 0)">${g}</g>`
      })
      // carousel dots
      products.forEach((_, i) => {
        const on = Math.floor(t / 3500) === i
        s += `<circle cx="${138 + i * 12}" cy="462" r="${on ? 4 : 3}" fill="${on ? '#D7263D' : '#E3D3C2'}"/>`
      })
      s += T(150, 492, 'Free delivery in Lagos & Abuja', { s: 13, w: 600, c: '#1B1B1B', a: 'middle' })
      s += T(150, 511, 'Pay on delivery · 1-year warranty', { s: 12, w: 500, c: '#8A7F75', a: 'middle' })
      s += pulse(t, 150, 550, button(40, 528, 220, 44, 'Shop the sale →', '#1B1B1B', '#fff', 16), 0.035)
      s += T(150, 590, 'Sale ends 31 December', { s: 11, w: 500, c: '#8A7F75', a: 'middle' })
      return s
    },
  },

  'jollof-rush-320x100': {
    w: 320, h: 100, D: 6000, step: 100,
    frame: (t) => {
      let s = `<rect width="320" height="100" fill="#0F4D32"/><circle cx="300" cy="110" r="60" fill="#0B3F28"/>`
      s += plate(40, 54, 24, t)
      s += scene(t, 0, 3000, T(80, 40, 'Party jollof', { s: 18, c: '#FFF4E0' }) + T(80, 62, 'in 30 minutes', { s: 18, c: '#FFB703' }) + T(80, 82, 'Lagos · Abuja · Ibadan', { s: 11, c: '#CFE3D7', w: 500 }))
      s += scene(t, 3000, 6000, T(80, 40, 'Party pack', { s: 18, c: '#FFF4E0' }) + T(80, 62, 'from ₦3,500', { s: 18, c: '#FFB703' }) + T(80, 82, 'Chicken, plantain & coleslaw', { s: 11, c: '#CFE3D7', w: 500 }))
      s += pulse(t, 274, 50, button(236, 35, 76, 30, 'Order →', '#FFB703', '#0F4D32', 12))
      return s
    },
  },

  'jollof-rush-560x150': {
    w: 560, h: 150, D: 7000, step: 100,
    frame: (t) => {
      let s = `<rect width="560" height="150" fill="#0F4D32"/><circle cx="540" cy="-20" r="90" fill="#0B3F28"/><circle cx="20" cy="160" r="70" fill="#0B3F28"/>`
      s += plate(76, 80, 46, t)
      s += `<text x="148" y="40" font-family="Avenir Next" font-weight="800" font-size="16" letter-spacing="2" xml:space="preserve"><tspan fill="#FFF4E0">JOLLOF </tspan><tspan fill="#FFB703">RUSH</tspan></text>`
      s += scene(t, 0, 2400, T(148, 80, 'Smoky party jollof at your door', { s: 22, c: '#FFF4E0' }) + T(148, 106, 'in 30 minutes, hot and fresh', { s: 15, c: '#FFB703', w: 600 }))
      s += scene(t, 2400, 4800, T(148, 80, 'Jollof, chicken & fried plantain', { s: 22, c: '#FFF4E0' }) + T(148, 106, `Party pack from ${tspan('₦3,500', '#FFB703', 700)}`, { s: 15, c: '#CFE3D7', w: 500, raw: true }))
      s += scene(t, 4800, 7000, T(148, 80, 'Lagos · Abuja · Ibadan', { s: 22, c: '#FFF4E0' }) + T(148, 106, 'Open till midnight, every day', { s: 15, c: '#FFB703', w: 600 }))
      s += pulse(t, 476, 119, button(408, 102, 136, 34, 'Order now →', '#FFB703', '#0F4D32', 14))
      return s
    },
  },

  'eko-lights-970x90': {
    w: 970, h: 90, D: 7500, step: 100,
    frame: (t, D) => {
      let s = `<rect width="970" height="90" fill="#1B0A35"/>`
      s += lights(t, D, 970, 2, 6, 34)
      s += T(24, 54, 'EKO LIGHTS', { s: 26, w: 800, c: '#FFC94A', ls: 1 }) + T(26, 72, 'FESTIVAL · LAGOS', { s: 10, ls: 4, o: 0.8 })
      s += burst(t, 2700, 222, 50, 20, '#4FD1FF') + burst(t, 3500, 222, 50, 16, '#FF4FA3') + burst(t, 6100, 790, 48, 18, '#FFC94A')
      s += scene(t, 0, 2500, T(260, 52, '27–28 December', { s: 24 }) + T(260, 72, 'Two nights. One city.', { s: 14, c: '#FF4FA3', w: 600 }))
      s += scene(t, 2500, 5000, T(260, 52, '20+ artists · food village', { s: 21 }) + T(260, 72, 'Fireworks at midnight', { s: 14, c: '#4FD1FF', w: 600 }))
      s += scene(t, 5000, 7500, T(260, 52, `Tickets from ${tspan('₦15,000', '#FFC94A')}`, { s: 22, raw: true }) + T(260, 72, 'Early bird ends soon', { s: 14, c: '#FF4FA3', w: 600 }))
      s += `<rect x="608" y="32" width="168" height="34" rx="17" fill="none" stroke="#ffffff" stroke-opacity=".35"/>` + T(692, 54, 'Eko Atlantic City', { s: 13, w: 600, a: 'middle', o: 0.9 })
      s += pulse(t, 884, 50, button(822, 32, 124, 36, 'Get tickets', '#FF4FA3', '#fff', 14))
      return s
    },
  },

  'jollof-rush-300x250': {
    w: 300, h: 250, D: 7500, step: 100,
    frame: (t) => {
      let s = `<rect width="300" height="250" fill="#0F4D32"/><circle cx="290" cy="-10" r="80" fill="#0B3F28"/><circle cx="10" cy="250" r="70" fill="#0B3F28"/>`
      s += plate(150, 74, 40, t)
      s += `<text x="150" y="160" text-anchor="middle" font-family="Avenir Next" font-weight="800" font-size="24" letter-spacing="2" xml:space="preserve"><tspan fill="#FFF4E0">JOLLOF </tspan><tspan fill="#FFB703">RUSH</tspan></text>`
      s += scene(t, 0, 2500, T(150, 184, 'Party jollof in 30 minutes', { s: 15, c: '#FFF4E0', a: 'middle' }) + T(150, 201, 'Lagos · Abuja · Ibadan', { s: 11, c: '#CFE3D7', w: 500, a: 'middle' }))
      s += scene(t, 2500, 5000, T(150, 184, `Party pack from ${tspan('₦3,500', '#FFB703')}`, { s: 15, c: '#FFF4E0', a: 'middle', raw: true }) + T(150, 201, 'Chicken, plantain & coleslaw', { s: 11, c: '#CFE3D7', w: 500, a: 'middle' }))
      s += scene(t, 5000, 7500, T(150, 184, 'Open till midnight', { s: 15, c: '#FFF4E0', a: 'middle' }) + T(150, 201, 'Every day, including Christmas', { s: 11, c: '#CFE3D7', w: 500, a: 'middle' }))
      s += pulse(t, 150, 227, button(90, 212, 120, 30, 'Order now →', '#FFB703', '#0F4D32', 13))
      return s
    },
  },

  'gidi-gadgets-728x250': {
    w: 728, h: 250, D: 10500, step: 100,
    frame: (t, D) => {
      let s = `<rect width="728" height="250" fill="#FFF6EC"/>`
      const cols = ['#D7263D', '#1F8A4C', '#FFB703']
      for (let i = 0; i < 12; i++) {
        const x = 250 + ((i * 41 + 13) % 470)
        const y = ((t / D) * 250 * (1 + (i % 2)) + i * 47) % 270 - 10
        s += `<rect x="${x}" y="${y.toFixed(1)}" width="5" height="5" rx="1" fill="${cols[i % 3]}" opacity=".3"/>`
      }
      s += `<rect width="236" height="250" fill="#D7263D"/>`
      s += T(118, 40, 'GIDI GADGETS', { s: 17, w: 800, a: 'middle', ls: 2 })
      s += `<line x1="70" y1="56" x2="166" y2="56" stroke="#fff" stroke-opacity=".35"/>`
      s += T(118, 92, 'CHRISTMAS', { s: 12, w: 700, a: 'middle', ls: 5, c: '#FFD9DE' })
      s += T(118, 132, 'MEGA', { s: 40, w: 800, a: 'middle' }) + T(118, 170, 'SALE', { s: 40, w: 800, a: 'middle' })
      s += T(118, 198, 'Up to 40% off', { s: 15, w: 700, a: 'middle', c: '#FFC94A' })
      s += T(118, 228, 'Ends 31 December', { s: 11, w: 500, a: 'middle', c: '#FFD9DE' })
      GIDI.forEach((p, i) => {
        const a = i * 3500, b = a + 3500
        if (t < a || t > b) return
        const pin = ease((t - a) / 450), pout = ease((b - t) / 300)
        const dy = (1 - pin) * 24 - (1 - pout) * 24
        const op = Math.min(pin, pout)
        const strike = ease((t - a - 700) / 450)
        let g = `<g transform="translate(372 125) scale(.95) translate(-150 -300)">${p.art(150, 300)}</g>`
        g += `<circle cx="470" cy="46" r="26" fill="#D7263D"/>` + T(470, 51, p.off, { s: 14, w: 800, a: 'middle' })
        g += T(506, 96, p.name.replace(' · noise cancelling', ''), { s: 16, w: 700, c: '#1B1B1B' })
        g += T(506, 124, p.was, { s: 15, w: 500, c: '#9A9088' })
        g += `<line x1="506" y1="119" x2="${506 + 70 * strike}" y2="119" stroke="#D7263D" stroke-width="2"/>`
        g += `<g opacity="${strike.toFixed(2)}">${T(506, 160, p.now, { s: 32, w: 800, c: '#D7263D' })}</g>`
        s += `<g opacity="${op.toFixed(3)}" transform="translate(0 ${dy.toFixed(1)})">${g}</g>`
      })
      GIDI.forEach((_, i) => {
        const on = Math.floor(t / 3500) === i
        s += `<circle cx="${360 + i * 12}" cy="232" r="${on ? 4 : 3}" fill="${on ? '#D7263D' : '#E3D3C2'}"/>`
      })
      s += T(506, 186, 'Free delivery · Pay on delivery', { s: 12, w: 600, c: '#8A7F75' })
      s += pulse(t, 576, 214, button(506, 196, 150, 36, 'Shop the sale →', '#1B1B1B', '#fff', 14), 0.035)
      return s
    },
  },
}

for (const [name, ad] of Object.entries(ads)) {
  if (ONLY && name !== ONLY) continue
  const { w, h, D, step } = ad
  const frames = []
  for (let t = 0; t < D; t += step) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${ad.frame(t, D)}</svg>`
    frames.push(sharp(Buffer.from(svg)).resize(w, h).png().toBuffer())
  }
  const bufs = await Promise.all(frames)
  await sharp(bufs, { join: { animated: true } })
    .gif({ delay: bufs.map(() => step), loop: 0, effort: 10, colours: 96, dither: 0, interFrameMaxError: 6 })
    .toFile(`${OUT}/${name}.gif`)
  // a still of each scene for checking
  const stills = [0.25, 0.5, 0.8].map((f) => Math.floor((D * f) / step))
  for (const [k, i] of stills.entries()) await sharp(bufs[i]).toFile(`${OUT}/../check/${name}-${k}.png`).catch(() => {})
  console.log(name, bufs.length, 'frames', (fs.statSync(`${OUT}/${name}.gif`).size / 1024).toFixed(0) + ' KB')
}
