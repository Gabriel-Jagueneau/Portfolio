import { useEffect, useRef, type CSSProperties } from 'react'
import { GlassButton, GlassLayer } from '@/components/liquid-glass'
import { scrollToSection } from './Navbar'

const ORBIT_CARDS = [
  { title: 'Fun fact', body: 'I spent 5 days doing Forestry (under 34°C).', note: 'Summer 2025' },
  { title: 'Pro tip', body: 'Try moving the cards around!', note: "You will see, it's fun" },
  { title: 'About Me', body: 'I recently started to establish my own company', note: 'I hope it holds on well.' },
  { title: 'Pro tip', body: 'Scroll down for the Mac', note: "You will see it's cool" },
] as const

export function Hero() {
  const quickDescRef = useRef<HTMLDivElement>(null)
  const orbitZoneRef = useRef<HTMLDivElement>(null)

  // Smoothly slide, blur & fade out the Hero intro block & orbiting cards on scroll in harmony with the moving tree
  useEffect(() => {
    const el = quickDescRef.current
    const orbitEl = orbitZoneRef.current
    if (!el) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduced) return

    let raf = 0
    const update = () => {
      raf = 0
      if (!document.body.classList.contains('site-revealed')) return
      const scrollY = window.scrollY || window.pageYOffset || 0
      const span = Math.max(1, window.innerHeight * 0.52)
      const t = Math.max(0, Math.min(1, scrollY / span))
      const eased = t * t * (3 - 2 * t)
      const dx = eased * 130
      const op = 1 - eased
      const blur = eased * 16

      el.style.transform = t <= 0.001 ? '' : `translate3d(${dx.toFixed(1)}px, 0, 0)`
      el.style.opacity = t <= 0.001 ? '' : op.toFixed(3)
      el.style.filter = t <= 0.001 ? '' : `blur(${blur.toFixed(1)}px)`
      el.style.webkitFilter = t <= 0.001 ? '' : `blur(${blur.toFixed(1)}px)`
      el.style.pointerEvents = op < 0.15 ? 'none' : ''
      el.style.visibility = op <= 0.04 ? 'hidden' : ''

      // Ensure Projects & Contact Liquid Glass buttons never collide or interact with #navBar while scrolling
      const heroActions = el.querySelector<HTMLElement>('.hero-actions')
      if (heroActions) {
        const navEl = document.getElementById('navBar')
        const navBottom = navEl ? navEl.getBoundingClientRect().bottom + 8 : 76
        const nearNav = scrollY > 12 && heroActions.getBoundingClientRect().top <= navBottom
        const hideBtns = nearNav || op <= 0.25
        heroActions.style.visibility = hideBtns ? 'hidden' : ''
        heroActions.style.pointerEvents = hideBtns ? 'none' : ''
      }

      if (orbitEl) {
        orbitEl.style.opacity = t <= 0.001 ? '' : op.toFixed(3)
        orbitEl.style.filter = t <= 0.001 ? '' : `blur(${(eased * 12).toFixed(1)}px)`
        orbitEl.style.webkitFilter = t <= 0.001 ? '' : `blur(${(eased * 12).toFixed(1)}px)`
        orbitEl.style.pointerEvents = op < 0.15 ? 'none' : ''
        orbitEl.style.visibility = op <= 0.04 ? 'hidden' : ''
      }
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section id="home">
      <div ref={quickDescRef} className="quick-desc">
        <div className="names">
          <div className="name">
            <span className="hero-word" style={{ '--w-i': 0 } as CSSProperties}>Gabriel</span>
          </div>
          <div className="name">
            <span className="hero-word" style={{ '--w-i': 1 } as CSSProperties}>JAGUENEAU</span>
          </div>
        </div>
        <div className="description">
          <span className="hero-word" style={{ '--w-i': 2 } as CSSProperties}>Future</span>{' '}
          <span className="hero-word" style={{ '--w-i': 3 } as CSSProperties}>Agronomy</span>{' '}
          <span className="hero-word" style={{ '--w-i': 4 } as CSSProperties}>Engineer,</span>{' '}
          <span className="hero-word" style={{ '--w-i': 5 } as CSSProperties}>Student-Entrepreneur</span>{' '}
          <span className="hero-word" style={{ '--w-i': 6 } as CSSProperties}>and</span>{' '}
          <span className="hero-word" style={{ '--w-i': 7 } as CSSProperties}>Multi-stack</span>{' '}
          <span className="hero-word" style={{ '--w-i': 8 } as CSSProperties}>developer</span>
        </div>

        <div className="hero-actions">
          <div className="hero-btn-stagger" style={{ '--btn-i': 0 } as CSSProperties}>
            <GlassButton
              size="lg"
              material="tinted"
              className="bg-[#0a6cff] text-white"
              onClick={() => scrollToSection('projects')}
            >
              Projects
            </GlassButton>
          </div>
          <div className="hero-btn-stagger" style={{ '--btn-i': 1 } as CSSProperties}>
            <GlassButton size="lg" onClick={() => scrollToSection('contact')}>
              Contact
            </GlassButton>
          </div>
        </div>
      </div>

      {/* Interactive physics-based Liquid Glass orbiting cards framing the 3D tree inside #home */}
      <div ref={orbitZoneRef} className="image-zone hero-tree-orbit">
        <div className="cards" id="cards-spinner">
          {ORBIT_CARDS.map((card, i) => (
            <div key={i} data-glass-host="" data-glass-melt-source="" className="card cardage rounded-[18px]">
              <GlassLayer material="clear" surface="hybrid" live swell={false} pull={false} />
              <div className="title relative z-10">{card.title}</div>
              <div className="body relative z-10">{card.body}</div>
              <div className="note relative z-10">{card.note}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
