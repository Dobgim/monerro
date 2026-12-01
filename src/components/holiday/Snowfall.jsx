import { useEffect, useRef } from 'react'

// Light snowfall drawn on one fixed canvas. It never blocks clicks, pauses when
// the tab is hidden, and is skipped for visitors who prefer reduced motion.
export default function Snowfall() {
  const ref = useRef(null)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let w, h, flakes, raf
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const make = (top) => ({
      x: Math.random() * w,
      y: top ? -10 : Math.random() * h,
      r: 1.2 + Math.random() * 2.6,
      vy: 0.35 + Math.random() * 0.9,
      sway: Math.random() * Math.PI * 2,
      o: 0.55 + Math.random() * 0.4,
    })

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(110, (w * h) / 14000))
      flakes = Array.from({ length: n }, () => make(false))
    }

    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.shadowColor = 'rgba(90,110,130,.5)'
      ctx.shadowBlur = 3
      for (const f of flakes) {
        f.y += f.vy
        f.sway += 0.012
        f.x += Math.sin(f.sway) * 0.4
        if (f.y > h + 5) Object.assign(f, make(true))
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${f.o})`
        ctx.fill()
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
