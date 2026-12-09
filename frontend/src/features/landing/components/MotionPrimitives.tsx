import React, { useEffect, useRef, useState } from 'react'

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

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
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
 */
export const TiltSpotlightCard: React.FC<TiltSpotlightCardProps> = ({
  children,
  className = '',
  maxTilt = 4,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [transform, setTransform] = useState('perspective(1200px) rotateX(0deg) rotateY(0deg)')
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50, active: false })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const xPct = (e.clientX - rect.left) / rect.width
    const yPct = (e.clientY - rect.top) / rect.height

    const rotateY = (xPct - 0.5) * maxTilt * 2
    const rotateX = -(yPct - 0.5) * maxTilt * 2

    setTransform(`perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`)
    setGlowPos({ x: xPct * 100, y: yPct * 100, active: true })
  }

  const handleMouseLeave = () => {
    setTransform('perspective(1200px) rotateX(0deg) rotateY(0deg)')
    setGlowPos((prev) => ({ ...prev, active: false }))
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transform }}
      className={`relative transition-transform duration-300 ease-out will-change-transform ${className}`}
    >
      {/* Dynamic cursor spotlight overlay */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-10"
        style={{
          opacity: glowPos.active ? 1 : 0,
          background: `radial-gradient(520px circle at ${glowPos.x}% ${glowPos.y}%, rgba(99, 102, 241, 0.14), transparent 55%)`,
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
 * Playable cursor-following aurora backdrop with click ripples and floating orbs.
 */
export const InteractiveAuroraField: React.FC<InteractiveAuroraFieldProps> = ({
  children,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [cursor, setCursor] = useState({ x: 50, y: 30, active: false })
  const [ripples, setRipples] = useState<Ripple[]>([])

  const updateCursor = (clientX: number, clientY: number) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 100
    const y = ((clientY - rect.top) / rect.height) * 100
    setCursor({ x, y, active: true })
  }

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const id = Date.now() + Math.random()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setRipples((prev) => [...prev.slice(-4), { id, x, y }])
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id))
    }, 950)
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => updateCursor(e.clientX, e.clientY)}
      onMouseLeave={() => setCursor((prev) => ({ ...prev, active: false }))}
      onClick={handleClick}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Subtle architectural dot matrix */}
      <div className="pointer-events-none absolute inset-0 landing-dot-grid opacity-70 -z-20" />

      {/* Drifting living aurora orbs */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-[440px] h-[440px] rounded-full bg-gradient-to-tr from-indigo-500/25 via-primary/20 to-violet-400/20 blur-[110px] animate-aurora -z-10" />
      <div className="pointer-events-none top-1/3 right-[10%] absolute w-[380px] h-[380px] rounded-full bg-gradient-to-bl from-fuchsia-500/20 via-indigo-400/15 to-cyan-400/20 blur-[110px] animate-aurora-reverse -z-10" />
      <div className="pointer-events-none bottom-0 left-[12%] absolute w-[320px] h-[320px] rounded-full bg-gradient-to-tr from-emerald-400/15 via-indigo-400/15 to-primary/20 blur-[100px] animate-aurora -z-10" />

      {/* Interactive liquid cursor glow */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 -z-10"
        style={{
          opacity: cursor.active ? 1 : 0.45,
          background: `radial-gradient(560px circle at ${cursor.x}% ${cursor.y}%, rgba(99, 102, 241, 0.16), rgba(139, 92, 246, 0.08) 38%, transparent 70%)`,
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
 * Seamless theme-blended scroll indicator + floating Back-to-Top action
 * that replaces the hidden native browser scrollbar.
 */
export const SeamlessScrollEffects: React.FC = () => {
  const [progress, setProgress] = useState(0)
  const [isScrolling, setIsScrolling] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [showBottom, setShowBottom] = useState(false)

  useEffect(() => {
    let idleTimer: number | undefined

    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight
      const viewHeight = window.innerHeight
      const max = docHeight - viewHeight
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      setProgress(pct)
      setShowTop(window.scrollY > 240)
      setShowBottom(max > 240 && window.scrollY < max - 120)
      setIsScrolling(true)

      if (idleTimer) window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => setIsScrolling(false), 750)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (idleTimer) window.clearTimeout(idleTimer)
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToBottom = () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
  }

  return (
    <>
      {/* Minimal ambient scroll-depth thumb floating on the right edge */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed right-2 top-24 bottom-6 w-1 z-40 hidden sm:block transition-opacity duration-500 ${
          isScrolling ? 'opacity-90' : 'opacity-25'
        }`}
      >
        <div className="relative h-full w-full">
          <div
            className="absolute left-0 w-full h-14 rounded-full bg-gradient-to-b from-primary via-violet-500 to-cyan-400 shadow-[0_0_12px_rgba(99,102,241,0.55)] transition-[top,transform] duration-150 ease-out"
            style={{
              top: `${(progress * 100).toFixed(2)}%`,
              transform: `translateY(-${(progress * 100).toFixed(2)}%)`,
            }}
          />
        </div>
      </div>

      {/* Floating smooth Top & Bottom scroll buttons */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-2">
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className={`h-11 w-11 rounded-2xl bg-gradient-to-tr from-primary to-violet-600 text-white shadow-lg shadow-indigo-500/30 flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-110 hover:shadow-indigo-500/50 ${
            showTop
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
          >
            <path d="m18 15-6-6-6 6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to bottom"
          className={`h-11 w-11 rounded-2xl bg-white/90 dark:bg-slate-800/90 backdrop-blur-md border border-indigo-200 dark:border-slate-700 text-primary dark:text-indigo-400 shadow-lg shadow-indigo-500/15 flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-110 hover:border-primary ${
            showBottom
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
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
    </>
  )
}
