import { CONFIG } from './config.js?v=__V__'
import { WEDDING_PRICING, estimate } from './pricing.js?v=__V__'

const $ = (id) => document.getElementById(id)
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props)
  n.append(...kids)
  return n
}
const { email, whatsapp, phoneDisplay, instagram } = CONFIG.contact
const waLink = (text) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const saveData = navigator.connection?.saveData === true
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches

/* ---------- contact links ---------- */
document.querySelectorAll('[data-wa]').forEach((a) => {
  a.href = waLink(a.dataset.wa)
  a.target = '_blank'
})
document.querySelectorAll('[data-social]').forEach((a) => {
  const t = a.dataset.social
  a.href = t === 'wa' ? waLink('Hola, me gustaría cotizar mi evento con armusic.') : t === 'ig' ? `https://instagram.com/${instagram}` : `mailto:${email}`
  if (t !== 'mail') Object.assign(a, { target: '_blank', rel: 'noopener' })
})
$('c-wa').href = waLink('Hola, me gustaría cotizar mi evento con armusic.')
$('c-wa-t').textContent = phoneDisplay
$('c-mail').href = `mailto:${email}`
$('c-mail-t').textContent = email
$('c-ig').href = `https://instagram.com/${instagram}`
$('c-ig-t').textContent = `@${instagram}`
$('year').textContent = new Date().getFullYear()

/* ---------- request form: Web3Forms forwards it to our email (the site has no server) ---------- */
const form = $('form')
// no past dates (local date, so late evenings don't jump to tomorrow)
form.fecha_del_evento.min = new Date().toLocaleDateString('en-CA')
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const button = form.querySelector('button')
  const status = $('form-status')
  button.disabled = true
  status.textContent = 'Enviando…'
  const data = new FormData(form)
  // several boxes share one name, so they are joined into a single line of the email
  const services = data.getAll('servicios').join(', ')
  data.delete('servicios')
  if (services) data.set('servicios', services)
  try {
    if (!CONFIG.web3formsKey) throw new Error('no access key')
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      signal: AbortSignal.timeout(30000), // the service can hang; never leave the visitor waiting forever
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: CONFIG.web3formsKey, subject: 'Nueva solicitud desde armusic.mx', from_name: 'armusic.mx', ...Object.fromEntries([...data].filter(([, value]) => value)) }),
    })
    if (!res.ok || (await res.json()).success !== true) throw new Error('not sent')
    form.reset()
    status.textContent = '¡Gracias! Recibimos tu solicitud y te contactaremos pronto.'
  } catch {
    status.textContent = 'No se pudo enviar. Escríbenos por WhatsApp o correo, por favor.'
  }
  button.disabled = false
})

/* ---------- wedding price estimator ---------- */
const guests = $('est-guests')
const options = $('est-options')
const pesos = new Intl.NumberFormat('en-US') // $75,000, as written in Mexico
Object.assign(guests, WEDDING_PRICING.guests)
// value is set after min/max/step, otherwise the browser clamps it
guests.value = WEDDING_PRICING.guests.default
// Audio y DJ is fixed; every add-on has its own checkbox, built from the pricing config
const addOption = (text, props) => options.append(el('label', {}, el('input', { type: 'checkbox', ...props }), el('span', { textContent: text })))
addOption(WEDDING_PRICING.included, { checked: true, disabled: true })
WEDDING_PRICING.addons.forEach(({ service }, i) => addOption(service, { value: i }))
function renderEstimate() {
  const selected = [...options.querySelectorAll('input:checked:not(:disabled)')].map((c) => Number(c.value))
  $('est-guests-out').textContent = guests.value
  $('est-price').textContent = `$${pesos.format(estimate(Number(guests.value), selected))} MXN`
  guests.style.setProperty('--fill', `${((guests.value - guests.min) / (guests.max - guests.min)) * 100}%`)
}
guests.addEventListener('input', renderEstimate)
options.addEventListener('change', renderEstimate)
renderEstimate()

/* ---------- lightbox (photos and videos) ---------- */
const lightbox = $('lightbox')
const lbBody = $('lb-body')
function openLightbox(node) {
  lbBody.replaceChildren(node)
  lightbox.showModal()
}
lightbox.addEventListener('close', () => lbBody.replaceChildren())
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox || e.target.classList.contains('lb-close')) lightbox.close()
})

/* ---------- hero: split headline, optional background video, parallax ---------- */
const h1 = document.querySelector('h1.split')
if (h1) {
  let i = 0
  const wrap = (node) => {
    ;[...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment()
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part.trim()) return frag.append(part)
          frag.append(el('span', { className: 'w' }, el('span', { style: `--i:${i++}`, textContent: part })))
        })
        n.replaceWith(frag)
      } else wrap(n)
    })
  }
  wrap(h1)
}

const heroMedia = $('hero-media')
const clips = CONFIG.heroVideo?.clips ?? []
if (clips.length && !reduced && !saveData) {
  // Two stacked players: while one plays, the other loads the next clip, then they cross-fade.
  const players = [0, 1].map(() => {
    const v = el('video', { muted: true, playsInline: true, preload: 'auto' })
    v.setAttribute('muted', '')
    heroMedia.prepend(v)
    return v
  })
  const FADE = 1 // seconds, same as the CSS transition
  let front = 0 // which player is on screen
  let index = 0 // which clip it shows
  let visible = true

  const load = (v, i) => {
    v.src = clips[i % clips.length]
    v.load()
  }
  const advance = () => {
    const old = players[front]
    front = 1 - front
    index = (index + 1) % clips.length
    players[front].currentTime = 0
    players[front].play().catch(() => {})
    players[front].classList.add('on')
    old.classList.remove('on')
    setTimeout(() => load(old, index + 1), FADE * 1000)
  }

  players.forEach((v, n) => {
    v.addEventListener('timeupdate', () => {
      if (n === front && v.duration - v.currentTime <= FADE) advance()
    })
    v.addEventListener('playing', () => heroMedia.classList.add('playing'))
  })
  load(players[0], 0)
  load(players[1], 1)
  players[0].classList.add('on')
  players[0].play().catch(() => {})

  // no point decoding video the visitor has scrolled past
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === visible) return
    visible = e.isIntersecting
    visible ? players[front].play().catch(() => {}) : players.forEach((v) => v.pause())
  }).observe(document.querySelector('.hero'))
}

/* ---------- equaliser bars + wave dividers ---------- */
function bars(node, n) {
  for (let k = 0; k < n; k++) {
    const i = el('i')
    i.style.cssText = `--h:${25 + Math.random() * 75};--d:${(0.5 + Math.random() * 1.1).toFixed(2)}s;--dl:${(-Math.random() * 2).toFixed(2)}s`
    node.append(i)
  }
}
const eqCount = Math.max(28, Math.round((innerWidth || 1280) / 18))
bars($('eq-foot'), eqCount)
document.querySelectorAll('.wave').forEach((w) => bars(w, Number(w.dataset.bars) || 48))

/* ---------- reveal on scroll (with stagger) ---------- */
document.querySelectorAll('[data-stagger]').forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)))
const reveal = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in')
        reveal.unobserve(e.target)
      }
    }),
  { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
)
document.querySelectorAll('[data-reveal]').forEach((n) => reveal.observe(n))

/* ---------- service cards: without a mouse, the second photo shows as the card reaches mid-screen ---------- */
if (matchMedia('(hover: none)').matches) {
  const swap = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-40% 0px -40% 0px' })
  document.querySelectorAll('.svc').forEach((c) => swap.observe(c))
}

/* ---------- colour flow: the background hue follows the section in view ---------- */
const flow = $('flow')
const hueTargets = [...document.querySelectorAll('[data-hue]')]
const hueSpy = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) flow.style.setProperty('--hue', `${e.target.dataset.hue}deg`)
    })
  },
  { rootMargin: '-45% 0px -50% 0px' },
)
hueTargets.forEach((n) => hueSpy.observe(n))

/* ---------- nav: solid-ish after scroll, highlight current section ---------- */
const nav = $('nav')
const links = [...document.querySelectorAll('.nav .links a:not(.cta)')]
const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`))
    })
  },
  { rootMargin: '-40% 0px -55% 0px' },
)
links.forEach((a) => {
  const t = document.querySelector(a.getAttribute('href'))
  if (t) spy.observe(t)
})

/* ---------- scroll-driven bits: progress bar, hero parallax, steps line ---------- */
const root = document.documentElement
const heroEl = document.querySelector('.hero')
const steps = $('steps')
let ticking = false
function onScroll() {
  ticking = false
  const y = scrollY
  nav.classList.toggle('scrolled', y > 40)
  const max = root.scrollHeight - innerHeight
  root.style.setProperty('--sp', max > 0 ? Math.min(1, y / max).toFixed(4) : 0)
  if (!reduced && y < innerHeight * 1.2) heroMedia.style.transform = `translate3d(0, ${y * 0.18}px, 0)`
  if (steps) {
    const r = steps.getBoundingClientRect()
    const p = Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.2)))
    steps.style.setProperty('--stp', p.toFixed(3))
  }
}
addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true
      requestAnimationFrame(onScroll)
    }
  },
  { passive: true },
)
onScroll()

/* ---------- pointer glow + card spotlight (desktop only) ---------- */
if (fine && !reduced) {
  const glow = $('cursor-glow')
  let gx = 0, gy = 0, raf = 0
  addEventListener('pointermove', (e) => {
    gx = e.clientX
    gy = e.clientY
    glow.style.opacity = 1
    if (!raf) raf = requestAnimationFrame(() => {
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`
      raf = 0
    })
  })
  document.addEventListener('pointerleave', () => (glow.style.opacity = 0))
  document.querySelectorAll('.glass').forEach((c) =>
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect()
      c.style.setProperty('--mx', `${e.clientX - r.left}px`)
      c.style.setProperty('--my', `${e.clientY - r.top}px`)
    }),
  )
}

/* ---------- video rail: vertical and horizontal cards ---------- */
const videos = CONFIG.videos ?? []
if (videos.length) {
  $('videos').hidden = false
  $('nav-videos').hidden = false
  const rail = $('rail')
  const playable = []
  for (const v of videos) {
    const card = el('figure', { className: `vcard ${v.format === 'vertical' ? 'vertical' : 'horizontal'}` })
    if (v.poster) card.append(el('img', { src: v.poster, alt: v.title ?? '', loading: 'lazy' }))
    if (v.src) {
      const vid = el('video', { muted: true, loop: true, playsInline: true, preload: 'none' })
      vid.setAttribute('muted', '')
      vid.dataset.src = v.src
      card.append(vid, el('span', { className: 'play', innerHTML: '<svg class="ico"><use href="#i-play"/></svg>' }))
      playable.push(vid)
      card.onclick = () => {
        const big = el('video', { src: v.src, poster: v.poster ?? '', controls: true, autoplay: true, playsInline: true })
        openLightbox(big)
      }
    } else if (v.poster) {
      card.onclick = () => openLightbox(el('img', { src: v.poster, alt: v.title ?? '' }))
    }
    if (v.title) card.append(el('figcaption', { textContent: v.title }))
    rail.append(card)
  }
  // play muted previews only while on screen
  if (!reduced && !saveData) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const vid = e.target
          if (e.isIntersecting) {
            if (!vid.src) vid.src = vid.dataset.src
            vid.play().catch(() => {})
          } else vid.pause()
        }),
      { threshold: 0.6 },
    )
    playable.forEach((p) => io.observe(p))
  }
  const step = () => Math.max(260, rail.clientWidth * 0.6)
  $('rail-prev').onclick = () => rail.scrollBy({ left: -step(), behavior: 'smooth' })
  $('rail-next').onclick = () => rail.scrollBy({ left: step(), behavior: 'smooth' })
}

/* ---------- Instagram feed (section stays hidden until connected) ---------- */
const box = $('gallery')
const addTile = (node, i) => {
  node.setAttribute('data-reveal', '')
  node.style.setProperty('--i', i % 4)
  box.append(node)
  reveal.observe(node)
}

function showInstagram(posts) {
  $('galeria').hidden = false
  $('nav-gallery').hidden = false
  // The sections below move down one number when the feed is shown.
  document.querySelector('#cobertura .eyebrow').textContent = '05 · Cobertura'
  document.querySelector('#calendario .eyebrow').textContent = '06 · Calendario'
  document.querySelector('#contacto .eyebrow').textContent = '07 · Contacto'
  const handle = el('a', { href: `https://instagram.com/${instagram}`, target: '_blank', rel: 'noopener', textContent: `@${instagram}` })
  $('galeria-title').replaceChildren('Síguenos en ', handle)
  box.classList.add('insta')
  posts.forEach((p, i) => {
    const img = el('img', { src: p.image, alt: p.caption || 'Publicación de armusic en Instagram', loading: 'lazy' })
    const tile = el('a', { href: p.url, target: '_blank', rel: 'noopener', className: 'post', title: p.caption }, img)
    if (p.type === 'VIDEO') tile.append(el('span', { className: 'play', innerHTML: '<svg class="ico"><use href="#i-play"/></svg>' }))
    addTile(tile, i)
  })
}

// instagram.json only exists once the daily job has a token.
fetch('instagram.json', { cache: 'no-cache' })
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null)
  .then((feed) => feed?.posts?.length && showInstagram(feed.posts))
