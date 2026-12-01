import { useEffect, useRef } from 'react'

// Falling snowflake crystals (six-armed ❄ shapes in mixed sizes that drift and
// slowly spin), drawn on one fixed canvas. Never blocks clicks, pauses when the
// tab is hidden, and is skipped for visitors who prefer reduced motion.

// Draw one crystal into an offscreen sprite so each frame is just drawImage calls.
function makeSprite(size, dpr, variant) {
  const pad = 4
  const px = Math.ceil((size + pad * 2) * dpr)
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g = c.getContext('2d')
  g.scale(dpr, dpr)
  g.translate(size / 2 + pad, size / 2 + pad)
  const r = size / 2
  g.lineCap = 'round'
  g.strokeStyle = '#ffffff'
  g.lineWidth = Math.max(1, size / 14)
  // soft dark halo so white flakes still read on white sections
  g.shadowColor = 'rgba(40,60,90,.55)'
  g.shadowBlur = 2.5
  for (let i = 0; i < 6; i++) {
    g.save()
    g.rotate((i * Math.PI) / 3)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -r)
    // side branches: one pair for simple flakes, two pairs for fancy ones
    const spots = variant === 0 ? [0.55] : [0.38, 0.68]
    for (const s of spots) {
      const len = r * (variant === 0 ? 0.32 : 0.26)
      g.moveTo(0, -r * s)
      g.lineTo(-len, -r * s - len)
      g.moveTo(0, -r * s)
      g.lineTo(len, -r * s - len)
    }
    g.stroke()
    g.restore()
  }
  g.beginPath()
  g.arc(0, 0, Math.max(1, size / 12), 0, Math.PI * 2)
  g.fillStyle = '#ffffff'
  g.fill()
  return { img: c, box: size + pad * 2 }
}

export default function Snowfall() {
  const ref = useRef(null)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w, h, flakes, raf

    // a handful of sprites: small, medium and large crystals in two styles
    const sizes = [8, 11, 14, 18, 24, 30]
    const sprites = sizes.flatMap((s) => [makeSprite(s, dpr, 0), makeSprite(s, dpr, 1)])

    const make = (top) => {
      // mostly small/medium flakes, a few big ones
      const pick = Math.random() < 0.15 ? 8 + Math.floor(Math.random() * 4) : Math.floor(Math.random() * 8)
      const sprite = sprites[pick]
      const big = sprite.box / 38
      return {
        sprite,
        x: Math.random() * w,
        y: top ? -sprite.box : Math.random() * h,
        vy: 0.45 + Math.random() * 0.7 + big * 0.5, // bigger = closer = a bit faster
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.006 + Math.random() * 0.012,
        drift: 0.25 + Math.random() * 0.5,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.02,
        o: 0.65 + Math.random() * 0.35,
      }
    }

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(120, Math.max(35, (w * h) / 13000)))
      flakes = Array.from({ length: n }, () => make(false))
    }

    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.y += f.vy
        f.sway += f.swaySpeed
        f.x += Math.sin(f.sway) * f.drift
        f.rot += f.spin
        if (f.y > h + f.sprite.box) Object.assign(f, make(true))
        const b = f.sprite.box
        ctx.save()
        ctx.globalAlpha = f.o
        ctx.translate(f.x, f.y)
        ctx.rotate(f.rot)
        ctx.drawImage(f.sprite.img, -b / 2, -b / 2, b, b)
        ctx.restore()
      }
      raf = requestAnimationFrame(tick)
    }

    const onVisibility = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(tick)
    }

    resize()
    raf = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={ref} className="cb-xmas-snow" aria-hidden="true" />
}
