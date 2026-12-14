import React, { useEffect, useRef, useState } from 'react'

const revealCallbacks = new WeakMap<Element, () => void>()
let sharedRevealObserver: IntersectionObserver | null = null

function getSharedRevealObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null
  if (!sharedRevealObserver) {
    sharedRevealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = revealCallbacks.get(entry.target)
            if (cb) {
              cb()
              revealCallbacks.delete(entry.target)
              sharedRevealObserver?.unobserve(entry.target)
            }
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    )
  }
  return sharedRevealObserver
}

interface RevealOnScrollProps {
  children: React.ReactNode
  className?: string
  delayMs?: number
}

/**
 * Smoothly reveals a section or card once it enters the viewport.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = getSharedRevealObserver()
    if (!observer) {
      setVisible(true)
      return
    }

    revealCallbacks.set(el, () => setVisible(true))
    observer.observe(el)

    return () => {
      revealCallbacks.delete(el)
      observer.unobserve(el)
    }
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-[0.985]'
      } ${className}`}
    >
      {children}
    </div>
  )
}

interface TiltSpotlightCardProps {
  children: React.ReactNode
  className?: string
  maxTilt?: number
}

/**
 * Interactive 3D perspective card with cursor-following radial spotlight glare.
 * Driven via CSS variables + rAF to avoid React re-renders on mousemove.
 */
export const TiltSpotlightCard: React.FC<TiltSpotlightCardProps> = ({
  children,
  className = '',
  maxTilt = 4,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const rectRef = useRef<DOMRect | null>(null)
  const rectDirtyRef = useRef(true)
  const rafRef = useRef<number | null>(null)
  const coordsRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const markDirty = () => {
      rectDirtyRef.current = true
    }
    window.addEventListener('resize', markDirty, { passive: true })
    window.addEventListener('scroll', markDirty, { passive: true })
    return () => {
      window.removeEventListener('resize', markDirty)
      window.removeEventListener('scroll', markDirty)
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  const handleMouseEnter = () => {
    if (cardRef.current) {
      rectRef.current = cardRef.current.getBoundingClientRect()
      rectDirtyRef.current = false
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    coordsRef.current.x = e.clientX
    coordsRef.current.y = e.clientY

    if (rafRef.current !== null) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      const el = cardRef.current
      if (!el) return

      if (!rectRef.current || rectDirtyRef.current) {
        rectRef.current = el.getBoundingClientRect()
        rectDirtyRef.current = false
      }
      const rect = rectRef.current
      if (!rect.width || !rect.height) return

      const xPct = Math.min(1, Math.max(0, (coordsRef.current.x - rect.left) / rect.width))
      const yPct = Math.min(1, Math.max(0, (coordsRef.current.y - rect.top) / rect.height))
      const rotateY = (xPct - 0.5) * maxTilt * 2
      const rotateX = -(yPct - 0.5) * maxTilt * 2

      el.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`)
      el.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`)
      el.style.setProperty('--mx', `${(xPct * 100).toFixed(2)}%`)
      el.style.setProperty('--my', `${(yPct * 100).toFixed(2)}%`)
      el.style.setProperty('--glow-opacity', '1')
    })
  }

  const handleMouseLeave = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    rectRef.current = null
    rectDirtyRef.current = true
    const el = cardRef.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--glow-opacity', '0')
  }

  return (
    <div
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: 'perspective(1200px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
      }}
      className={`relative transition-transform duration-300 ease-out ${className}`}
    >
      {/* Dynamic cursor spotlight overlay */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-10"
        style={{
          opacity: 'var(--glow-opacity, 0)',
          background:
            'radial-gradient(520px circle at var(--mx, 50%) var(--my, 50%), rgba(99, 102, 241, 0.14), transparent 55%)',
        }}
      />
      {children}
    </div>
  )
}

interface Ripple {
  id: number
  x: number
  y: number
}

interface InteractiveAuroraFieldProps {
  children: React.ReactNode
  className?: string
}

/**
 * Playable cursor-following aurora backdrop with click ripples and pre-softened floating orbs.
 */
export const InteractiveAuroraField: React.FC<InteractiveAuroraFieldProps> = ({
  children,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const rectRef = useRef<DOMRect | null>(null)
  const rectDirtyRef = useRef(true)
  const rafRef = useRef<number | null>(null)
  const coordsRef = useRef({ x: 0, y: 0 })
  const rippleTimersRef = useRef<Set<number>>(new Set())
  const [ripples, setRipples] = useState<Ripple[]>([])

  useEffect(() => {
    const timers = rippleTimersRef.current
    const markDirty = () => {
      rectDirtyRef.current = true
    }
    window.addEventListener('resize', markDirty, { passive: true })
    window.addEventListener('scroll', markDirty, { passive: true })
    return () => {
      window.removeEventListener('resize', markDirty)
      window.removeEventListener('scroll', markDirty)
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
      }
      timers.forEach((timerId) => window.clearTimeout(timerId))
      timers.clear()
    }
  }, [])

  const handleMouseEnter = () => {
    if (containerRef.current) {
      rectRef.current = containerRef.current.getBoundingClientRect()
      rectDirtyRef.current = false
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    coordsRef.current.x = e.clientX
    coordsRef.current.y = e.clientY

    if (rafRef.current !== null) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      const el = containerRef.current
      if (!el) return

      if (!rectRef.current || rectDirtyRef.current) {
        rectRef.current = el.getBoundingClientRect()
        rectDirtyRef.current = false
      }
      const rect = rectRef.current
      if (!rect.width || !rect.height) return

      const x = ((coordsRef.current.x - rect.left) / rect.width) * 100
      const y = ((coordsRef.current.y - rect.top) / rect.height) * 100
      el.style.setProperty('--cx', `${x.toFixed(2)}%`)
      el.style.setProperty('--cy', `${y.toFixed(2)}%`)
      el.style.setProperty('--c-opacity', '1')
    })
  }

  const handleMouseLeave = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    rectRef.current = null
    rectDirtyRef.current = true
    containerRef.current?.style.setProperty('--c-opacity', '0.45')
  }

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current
    if (!el) return
    const rect =
      rectRef.current && !rectDirtyRef.current ? rectRef.current : el.getBoundingClientRect()
    rectRef.current = rect
    rectDirtyRef.current = false

    const id = Date.now() + Math.random()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setRipples((prev) => [...prev.slice(-4), { id, x, y }])
    const timerId = window.setTimeout(() => {
      rippleTimersRef.current.delete(timerId)
      setRipples((prev) => prev.filter((r) => r.id !== id))
    }, 950)
    rippleTimersRef.current.add(timerId)
  }

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Subtle architectural dot matrix */}
      <div className="pointer-events-none absolute inset-0 landing-dot-grid opacity-70 -z-20" />

      {/* Drifting living aurora orbs (pre-softened radial gradients — zero blur pass) */}
      <div
        className="pointer-events-none absolute -top-48 left-1/4 w-[680px] h-[680px] rounded-full animate-aurora -z-10"
        style={{
          background:
            'radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(139, 92, 246, 0.12) 40%, transparent 72%)',
        }}
      />
      <div
        className="pointer-events-none top-1/4 right-[4%] absolute w-[620px] h-[620px] rounded-full animate-aurora-reverse -z-10"
        style={{
          background:
            'radial-gradient(circle, rgba(217, 70, 239, 0.16) 0%, rgba(56, 189, 248, 0.12) 42%, transparent 72%)',
        }}
      />
      <div
        className="pointer-events-none -bottom-24 left-[6%] absolute w-[540px] h-[540px] rounded-full animate-aurora -z-10"
        style={{
          background:
            'radial-gradient(circle, rgba(52, 211, 153, 0.15) 0%, rgba(99, 102, 241, 0.14) 42%, transparent 72%)',
        }}
      />

      {/* Interactive liquid cursor glow */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 -z-10"
        style={{
          opacity: 'var(--c-opacity, 0.45)',
          background:
            'radial-gradient(560px circle at var(--cx, 50%) var(--cy, 30%), rgba(99, 102, 241, 0.16), rgba(139, 92, 246, 0.08) 38%, transparent 70%)',
        }}
      />

      {/* Interactive click wave ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          style={{ left: r.x, top: r.y }}
          className="pointer-events-none absolute w-28 h-28 rounded-full border border-indigo-400/45 bg-indigo-400/10 animate-ripple -z-10"
        />
      ))}

      {children}
    </div>
  )
}

/**
 * Seamless theme-blended scroll indicator + floating Back-to-Top/Bottom action
 * that replaces the hidden native browser scrollbar without 60fps React re-renders.
 */
export const SeamlessScrollEffects: React.FC = () => {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const thumbRef = useRef<HTMLDivElement | null>(null)
  const [buttonState, setButtonState] = useState({ show: false, up: false })

  useEffect(() => {
    let idleTimer: number | undefined
    let rafId: number | null = null

    const updateScroll = () => {
      rafId = null
      const docHeight = document.documentElement.scrollHeight
      const viewHeight = window.innerHeight
      const max = docHeight - viewHeight
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      const pctStr = `${(pct * 100).toFixed(2)}%`

      if (thumbRef.current) {
        thumbRef.current.style.top = pctStr
        thumbRef.current.style.transform = `translateY(-${pctStr})`
      }

      if (trackRef.current) {
        trackRef.current.style.opacity = '0.9'
      }

      if (idleTimer) window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => {
        if (trackRef.current) {
          trackRef.current.style.opacity = '0.25'
        }
      }, 750)

      // Show only between 180px from top and 220px from bottom so footer links stay unobstructed
      const nextShow = max > 480 && window.scrollY > 180 && window.scrollY < max - 220
      const nextUp = pct >= 0.5
      setButtonState((prev) =>
        prev.show === nextShow && prev.up === nextUp ? prev : { show: nextShow, up: nextUp }
      )
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScroll)
      }
    }

    updateScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (idleTimer) window.clearTimeout(idleTimer)
    }
  }, [])

  const handleToggleScroll = () => {
    window.scrollTo({
      top: buttonState.up ? 0 : document.documentElement.scrollHeight,
      behavior: 'smooth',
    })
  }

  return (
    <>
      {/* Minimal ambient scroll-depth thumb floating on the right edge */}
      <div
        ref={trackRef}
        aria-hidden="true"
        style={{ opacity: 0.25 }}
        className="pointer-events-none fixed right-2 top-24 bottom-6 w-1 z-40 hidden sm:block transition-opacity duration-500"
      >
        <div className="relative h-full w-full">
          <div
            ref={thumbRef}
            className="absolute left-0 w-full h-14 rounded-full bg-gradient-to-b from-primary via-violet-500 to-cyan-400 shadow-[0_0_12px_rgba(99,102,241,0.55)] transition-[top,transform] duration-150 ease-out"
            style={{
              top: '0%',
              transform: 'translateY(0%)',
            }}
          />
        </div>
      </div>

      {/* Single adaptive scroll button: points down near top, flips 180° up near bottom */}
      <button
        type="button"
        onClick={handleToggleScroll}
        aria-label={buttonState.up ? 'Scroll to top' : 'Scroll to bottom'}
        title={buttonState.up ? 'Jump to top' : 'Jump to bottom'}
        className={`fixed bottom-6 right-6 z-40 h-11 w-11 rounded-2xl bg-gradient-to-tr from-primary to-violet-600 text-white shadow-lg shadow-indigo-500/30 flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-110 hover:shadow-indigo-500/50 ${
          buttonState.show
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-3 scale-90 pointer-events-none'
        }`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform duration-300 ease-out ${
            buttonState.up ? 'rotate-180' : 'rotate-0'
          }`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </>
  )
}
