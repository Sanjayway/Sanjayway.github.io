// Scroll-driven morph: once the FAQ is passed, the floating "+" app button grows into the
// "Your cashback lives in the app" banner, which lands in its slot just below the FAQ.
// Two stages, both tied to scroll:
//   A  the "+" button widens into a short bar: title + intro on the left, store-badge pill on the right;
//   B  the bar grows upward into the full banner: the pill grows into the QR panel, the perks unfold.
// If the "+" has been clicked open (QR panel, qr.fig), the open panel instead grows straight into the
// full banner - no bar stage.
// Reuses the captured markup/CSS (.gw-app-fab, .gw-app-cta); sizes and colours match Figma (card.fig, qr.fig).

const section = document.querySelector('.gw-app-cta')
const card = section?.querySelector('.gw-app-cta__card')
const fab = document.querySelector('.gw-app-fab')

// Click the "+" to open the "Get the app" QR panel; the captured CSS (.is-open) animates the morph.
if (fab) {
  const plusBtn = fab.querySelector('.gw-app-fab__plus-hit')
  const panel = fab.querySelector('.gw-app-fab__panel')
  const close = fab.querySelector('.gw-app-fab__close')
  const setOpen = (open) => {
    fab.classList.toggle('is-open', open)
    plusBtn?.setAttribute('aria-expanded', String(open))
    panel?.setAttribute('aria-hidden', String(!open))
    if (close) close.tabIndex = open ? 0 : -1
    if (plusBtn) plusBtn.tabIndex = open ? -1 : 0
    ;(open ? close : plusBtn)?.focus({ preventScroll: true })
  }
  plusBtn?.addEventListener('click', () => setOpen(true))
  close?.addEventListener('click', () => setOpen(false))
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && fab.classList.contains('is-open')) setOpen(false)
  })
}

if (section && card && fab) {
  const copy = card.querySelector('.gw-app-cta__copy')
  const intro = card.querySelector('.gw-app-cta__intro')
  const perks = card.querySelector('.gw-app-cta__perks')
  const qr = card.querySelector('.gw-app-cta__qr')
  const stores = qr?.querySelector('.gw-app-cta__stores')
  const animated = [copy, intro, perks, qr].filter(Boolean)

  // Corner radii as [big, bottom-right]; the FAB, banner and QR panel share one shape language.
  const FAB_R = [24, 8]
  const FAB_OPEN_R = [52, 16] // Figma qr.fig: 52 / 52 / 16 / 52
  const CARD_R = [60, 12] // Figma banner: 60 / 60 / 12 / 60
  const QR_R = [40, 8] // Figma QR panel: 40 / 40 / 8 / 40
  const BAR_PAD = 40 // stage-A bar: padding around the copy and the store pill
  const SPLIT = 0.5 // share of the scroll spent on stage A

  const clamp01 = (v) => Math.min(1, Math.max(0, v))
  const lerp = (a, b, t) => a + (b - a) * t
  const ease = (t) => t * t * (3 - 2 * t)
  const range = (p, from, to) => clamp01((p - from) / (to - from))

  // The "+" that rides along inside the growing shape.
  const plus = document.createElement('img')
  plus.src = fab.querySelector('.gw-app-fab__plus')?.getAttribute('src') ?? ''
  plus.alt = ''
  plus.setAttribute('aria-hidden', 'true')
  plus.style.cssText =
    'position:absolute;top:0;left:0;width:30px;height:30px;pointer-events:none;opacity:0;z-index:2'
  // The FAB's mint body: starts as the whole shape and becomes the store pill (stage A).
  const mint = document.createElement('div')
  mint.setAttribute('aria-hidden', 'true')
  mint.style.cssText =
    'position:absolute;top:0;left:0;pointer-events:none;opacity:0;background:rgb(12,240,187);z-index:1;' +
    'display:flex;align-items:center;justify-content:center;overflow:hidden'
  // Store badges ride inside the mint body from early on, centred, so they are already in place
  // when the body settles into the pill. A decorative copy: the real, clickable ones take over after.
  const badges = stores?.cloneNode(true)
  if (badges) {
    badges.setAttribute('aria-hidden', 'true')
    for (const a of badges.querySelectorAll('a')) a.removeAttribute('href')
    badges.style.cssText = 'border:0;width:auto;margin:0;padding:0;flex:none;opacity:0'
    mint.append(badges)
  }
  // Direct morph (FAB was open): the open panel's QR code flies into the banner's QR code, while a
  // copy of its "Get the app" / "Close" stack rides along and fades. Decorative copies only.
  const fabStack = fab.querySelector('.gw-app-fab__stack')?.cloneNode(true)
  if (fabStack) {
    fabStack.setAttribute('aria-hidden', 'true')
    for (const b of fabStack.querySelectorAll('button')) b.tabIndex = -1
    fabStack.querySelector('img')?.style.setProperty('visibility', 'hidden')
    fabStack.style.cssText =
      'position:absolute;top:0;left:0;margin:0;pointer-events:none;opacity:0;z-index:2;transform-origin:0 0'
  }
  const qrFly = document.createElement('img')
  qrFly.src = qr?.querySelector('.gw-app-cta__qr-img')?.getAttribute('src') ?? ''
  qrFly.alt = ''
  qrFly.setAttribute('aria-hidden', 'true')
  qrFly.style.cssText =
    'position:absolute;top:0;left:0;pointer-events:none;opacity:0;z-index:3;object-fit:cover'
  card.style.position = 'relative'
  card.append(mint, plus, qrFly, ...(fabStack ? [fabStack] : []))

  section.classList.add('is-expanded') // give the banner its slot below the FAQ

  let slot = null // geometry measured while the card sits in flow
  let state = ''
  let mode = 'staged' // or 'direct' when the morph starts from the open QR panel

  function enabled() {
    // Mobile hides the FAB and shows a full-bleed banner; respect reduced motion too.
    return (
      getComputedStyle(fab).display !== 'none' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
  }

  function reset() {
    for (const k of ['top', 'left', 'width', 'height', 'transform', 'clipPath', 'webkitClipPath', 'zIndex', 'margin', 'borderRadius'])
      card.style[k] = ''
    card.style.position = 'relative' // anchor for the riding "+" and mint body
    mint.style.opacity = plus.style.opacity = qrFly.style.opacity = '0'
    if (fabStack) fabStack.style.opacity = '0'
    for (const el of animated) for (const k of ['opacity', 'transform', 'transition', 'clipPath', 'webkitClipPath']) el.style[k] = ''
    section.style.minHeight = ''
    section.classList.remove('is-morphing')
  }

  function measure() {
    reset()
    state = ''
    const c = card.getBoundingClientRect()
    const s = section.getBoundingClientRect()
    const rel = (el) => {
      const b = (el ?? card).getBoundingClientRect()
      return { x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height }
    }
    const q = rel(qr)
    slot = {
      x: c.left - s.left,
      y: c.top - s.top,
      w: c.width,
      h: c.height,
      sectionH: s.height,
      qr: q,
      qrRight: c.width - (q.x + q.w), // final margins around the QR panel
      qrBottom: c.height - (q.y + q.h),
      qrImg: rel(qr?.querySelector('.gw-app-cta__qr-img')),
      intro: rel(intro),
      perks: rel(perks),
      pillH: stores?.offsetHeight || 115,
    }
    slot.barH = slot.pillH + 2 * BAR_PAD
  }

  function setState(next) {
    if (next === state) return
    state = next
    fab.classList.toggle('is-docked', next === 'morph' || next === 'landed')
    if (next !== 'morph') reset()
    if (next === 'idle') for (const el of [copy, qr]) if (el) el.style.opacity = '0' // nothing to reveal yet
    // A fast scroll can land mid-fade; finish quickly instead of the captured CSS's 0.42s delay.
    if (next === 'landed') for (const el of animated) el.style.transition = 'opacity .2s, transform .2s'
    if (next === 'morph') {
      mode = fab.classList.contains('is-open') ? 'direct' : 'staged'
      section.classList.add('is-morphing')
      section.style.minHeight = slot.sectionH + 'px' // keep the slot while the card is lifted out
      Object.assign(card.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        margin: '0',
        width: slot.w + 'px',
        height: slot.h + 'px',
        zIndex: '150',
        borderRadius: '0', // the clip draws the corners; the card's own 60px radius would skew the left side
      })
      for (const el of animated) el.style.transition = 'none'
      if (copy) copy.style.opacity = '1' // intro and perks fade individually
      if (qr) qr.style.transformOrigin = '0 0'
    }
  }

  function update() {
    ticking = false
    if (!enabled()) return setState('off')
    if (!slot) measure()

    const vh = innerHeight
    const s = section.getBoundingClientRect()
    // Start: the FAQ has scrolled past the bottom of the viewport (section top hits it).
    // End: the banner sits fully in view, 40px above the bottom (or 96px from the top on short screens).
    const start = vh
    const end = Math.min(start - 1, Math.max(vh - 40 - slot.h - slot.y, 96 - slot.y))
    const p = clamp01((start - s.top) / (start - end))

    if (p <= 0) return setState('idle')
    if (p >= 1) return setState('landed')
    setState('morph')

    const f = fab.getBoundingClientRect()
    const T = { x: s.left + slot.x, y: end + slot.y, w: slot.w, h: slot.h }
    if (mode === 'direct') return direct(p, s, f, T)

    const pA = range(p, 0, SPLIT)
    const pB = range(p, SPLIT, 1)
    const eA = ease(pA)
    const eB = ease(pB)

    // --- The shape. Everything is placed against where the banner rests at p = 1 (a fixed spot in
    // the viewport), so nothing drops below the screen; it grows up into the space under the FAQ.
    const tBottom = T.y + T.h
    const barTop = tBottom - slot.barH
    let bottom, right, w, top
    if (pB === 0) {
      bottom = lerp(f.bottom, tBottom, eA)
      right = lerp(f.right, T.x + T.w, eA)
      w = lerp(f.width, T.w, eA)
      top = lerp(f.top, barTop, eA)
    } else {
      bottom = tBottom
      right = T.x + T.w
      w = T.w
      top = lerp(barTop, T.y, eB)
    }
    top = Math.min(bottom - f.height, Math.max(top, s.top + slot.y)) // never over the FAQ
    const r = { x: right - w, y: top, w, h: bottom - top }
    // Cap radii at half the shorter side so corners stay even while the shape is short and wide.
    const big = Math.min(lerp(FAB_R[0], CARD_R[0], eA), r.w / 2, r.h / 2)
    const small = Math.min(lerp(FAB_R[1], CARD_R[1], eA), big)
    card.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`
    card.style.clipPath = card.style.webkitClipPath = `inset(0 ${T.w - r.w}px ${T.h - r.h}px 0 round ${big}px ${big}px ${small}px ${big}px)`

    // --- The "+" fades out early in stage A.
    const fadePlus = range(pA, 0, 0.3)
    plus.style.opacity = String(1 - fadePlus)
    plus.style.transform = `translate(${r.w / 2 - 15}px, ${r.h / 2 - 15}px) scale(${1 - fadePlus * 0.4})`

    // --- Store pill / QR panel, anchored to the shape's bottom-right.
    // Stage A: the mint body narrows to the right (k) then lifts off the edges (j) into the pill.
    // While it is flush, the shape's own clip draws those corners, so they stay even.
    const q = slot.qr
    const k = ease(range(pA, 0.05, 0.7))
    const j = ease(range(pA, 0.4, 0.95))
    const gap = BAR_PAD * j // same gap on top, right and bottom at every step
    const mRight = r.w - gap
    const mBottom = r.h - gap
    const mTop = gap
    const mLeft = Math.max(0, mRight - lerp(r.w, q.w, k))
    const mw = mRight - mLeft
    const mh = mBottom - mTop
    const cap = (v) => Math.min(v, mw / 2, mh / 2)
    const bl = 2 * (1 - k) // bleed past flush edges so anti-aliasing can't expose navy
    const bo = 2 * (1 - j)
    Object.assign(mint.style, {
      opacity: String(1 - range(pA, 0.99, 1)), // hands over to the real pill (same mint, same box)
      transform: `translate(${mLeft - bl}px, ${mTop - bo}px)`,
      width: mw + bl + bo + 'px',
      height: mh + 2 * bo + 'px',
      // Left corners start at the shape's own radius, so the navy opening on the left is an even band.
      borderRadius: [cap(lerp(big, QR_R[0], k)), cap(QR_R[0] * j), cap(QR_R[1] * j), cap(lerp(big, QR_R[0], k))]
        .map((v) => v + 'px')
        .join(' '),
    })
    if (badges) badges.style.opacity = String(range(mw, 290, 360)) // as soon as the body is wide enough

    // The real QR panel shows only its bottom (the store badges) as the pill, then grows upward
    // in stage B, revealing the QR code, while its margins ease from 40px to the final 20px.
    if (qr) {
      const vRight = r.w - lerp(BAR_PAD, slot.qrRight, eB)
      const vBottom = r.h - lerp(BAR_PAD, slot.qrBottom, eB)
      const hP = lerp(slot.pillH, q.h, eB)
      const rad = Math.min(QR_R[0], hP / 2)
      qr.style.opacity = String(range(pA, 0.95, 0.99)) // only once the mint body has reached the pill box
      qr.style.transform = `translate(${vRight - q.w - q.x}px, ${vBottom - q.h - q.y}px)`
      qr.style.clipPath = qr.style.webkitClipPath = `inset(${q.h - hP}px 0 0 0 round ${rad}px ${rad}px ${QR_R[1]}px ${rad}px)`
    }

    // --- Copy. Stage A: the intro fades in centred in the bar. Stage B: it eases to its final
    // spot and the perks unfold beneath it.
    const I = slot.intro
    const ix = lerp(BAR_PAD, I.x, eB)
    const iy = pB === 0 ? (r.h - I.h) / 2 : lerp((slot.barH - I.h) / 2, I.y, eB)
    if (intro) {
      intro.style.opacity = String(range(pA, 0.75, 1)) // once the bar is tall enough to hold it
      intro.style.transform = `translate(${ix - I.x}px, ${iy - I.y}px)`
    }
    if (perks) {
      const v = range(pB, 0.45, 1)
      perks.style.opacity = String(v)
      perks.style.transform = `translate(${ix - I.x}px, ${iy - I.y + (1 - v) * 16}px)`
    }
  }

  // FAB was open: the open QR panel stays whole until the FAQ has moved up far enough to leave room,
  // then grows straight into the full banner, filling the space as it opens (no bar stage, no shrinking).
  function direct(p, s, f, T) {
    const tBottom = T.y + T.h
    const slotTop = s.top + slot.y // the space below the FAQ starts here
    // d: how much room there is beyond the panel's own height; 0 until the panel fits, 1 at rest.
    const d = clamp01((tBottom - slotTop - f.height) / (T.h - f.height))
    const e = ease(d)
    const bottom = lerp(f.bottom, tBottom, d)
    const right = lerp(f.right, T.x + T.w, e)
    const w = lerp(f.width, T.w, e)
    const top = Math.min(bottom - f.height, Math.max(bottom - lerp(f.height, T.h, d), slotTop)) // never over the FAQ
    const r = { x: right - w, y: top, w, h: bottom - top }
    const big = Math.min(lerp(FAB_OPEN_R[0], CARD_R[0], e), r.w / 2, r.h / 2)
    const small = Math.min(lerp(FAB_OPEN_R[1], CARD_R[1], e), big)
    card.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`
    card.style.clipPath = card.style.webkitClipPath = `inset(0 ${T.w - r.w}px ${T.h - r.h}px 0 round ${big}px ${big}px ${small}px ${big}px)`
    plus.style.opacity = '0'
    if (badges) badges.style.opacity = '0'

    // Mint body: never smaller than the open panel. It grows toward the banner's QR panel and the free
    // space around it becomes one even inset (concentric corners) up to the final 20px margin.
    const q = slot.qr
    const mw = Math.min(lerp(f.width, q.w, e), r.w)
    const mh = Math.min(lerp(f.height, q.h, d), r.h)
    const gap = Math.max(0, Math.min(slot.qrRight, (r.w - mw) / 2, (r.h - mh) / 2))
    const mLeft = r.w - gap - mw
    const mTop = r.h - gap - mh
    const cap = (v) => Math.min(v, mw / 2, mh / 2)
    const rb = cap(Math.max(QR_R[0], big - gap))
    const rs = cap(Math.max(QR_R[1], small - gap))
    const b = 2 * (1 - gap / slot.qrRight) // bleed past flush edges so anti-aliasing can't expose navy
    Object.assign(mint.style, {
      opacity: String(1 - range(d, 0.97, 1)),
      transform: `translate(${mLeft - b}px, ${mTop - b}px)`,
      width: mw + 2 * b + 'px',
      height: mh + 2 * b + 'px',
      borderRadius: `${rb}px ${rb}px ${rs}px ${rb}px`,
    })

    // The QR code grows from the panel's 108px code into the banner's 280px code, centred in the mint
    // body and sized by how far the body has grown (g), so it always fits. "Get the app" / "Close"
    // scale with it and fade.
    const fq = fab.querySelector('.gw-app-fab__qr')?.getBoundingClientRect()
    const fs = fab.querySelector('.gw-app-fab__stack')?.getBoundingClientRect()
    const QI = slot.qrImg
    if (fq && fq.width) {
      const g = clamp01((mh - f.height) / (q.h - f.height))
      const topPad = lerp(fq.top - f.top, QI.y - q.y, g)
      const size = Math.min(lerp(fq.width, QI.w, g), mw - 2 * lerp(fq.left - f.left, QI.x - q.x, g))
      const qx = mLeft + (mw - size) / 2
      const qy = mTop + topPad
      Object.assign(qrFly.style, {
        opacity: String(1 - range(d, 0.97, 1)),
        transform: `translate(${qx}px, ${qy}px)`,
        width: size + 'px',
        height: size + 'px',
        borderRadius: lerp(4.36, 11.3, g) + 'px', // Figma: 4.36 (panel) -> 11.3 (banner)
      })
      if (fabStack) {
        const sc = size / fq.width
        const dy = fs ? fq.top - fs.top : 28 // the code's offset inside the stack (title + gap)
        fabStack.style.opacity = String(1 - range(d, 0, 0.3))
        fabStack.style.transform = `translate(${qx}px, ${qy - dy * sc}px) scale(${sc})`
      }
    }

    // The real QR panel takes over once the mint body has (nearly) reached it, fitted onto it exactly.
    if (qr) {
      qr.style.opacity = String(range(d, 0.85, 0.97))
      qr.style.clipPath = qr.style.webkitClipPath = 'none'
      qr.style.transform = `translate(${mLeft - q.x}px, ${mTop - q.y}px) scale(${mw / q.w}, ${mh / q.h})`
    }
    // Copy fades in at its final place as the shape opens up.
    const show = (el, from, to) => {
      if (!el) return
      const v = range(d, from, to)
      el.style.opacity = String(v)
      el.style.transform = `translateY(${(1 - v) * 16}px)`
    }
    show(intro, 0.55, 0.9)
    show(perks, 0.65, 1)
  }

  let ticking = false
  const schedule = () => {
    if (!ticking) requestAnimationFrame(update)
    ticking = true
  }
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', () => {
    slot = null
    schedule()
  })
  // Fonts/images change the banner's height after first paint.
  addEventListener('load', () => {
    slot = null
    schedule()
  })
  update()
}
