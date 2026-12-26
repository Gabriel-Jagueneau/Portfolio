import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassLayer, GlassTabs } from '@/components/liquid-glass'
import { SITE_GLASS_LOOK } from '@/config/glass'

type SectionId = 'home' | 'about' | 'experience' | 'projects' | 'showcase' | 'contact'

const NAV_OPTIONS: ReadonlyArray<{ value: SectionId; label: string }> = [
  { value: 'home', label: 'Home' },
  { value: 'about', label: 'About me' },
  { value: 'experience', label: 'Experience' },
  { value: 'projects', label: 'Projects' },
  { value: 'showcase', label: 'Showcase' },
  { value: 'contact', label: 'Contact' },
]

export function scrollToSection(id: SectionId) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' })
  }
}

export function Navbar() {
  const [active, setActive] = useState<SectionId>('home')
  const [menuOpen, setMenuOpen] = useState(false)
  const clickScrollRef = useRef(false)
  const timeoutRef = useRef<number | null>(null)
  const activeRef = useRef<SectionId>('home')
  const mobileMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    const onClickOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    const onResize = () => {
      if (window.innerWidth >= 768) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onClickOutside)
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onClickOutside)
      window.removeEventListener('resize', onResize)
    }
  }, [menuOpen])

  useEffect(() => {
    activeRef.current = active
  }, [active])

  useEffect(() => {
    const updateActive = () => {
      if (clickScrollRef.current) return
      const scrollY = window.scrollY || window.pageYOffset
      const viewportH = window.innerHeight
      const scrollHeight = document.documentElement.scrollHeight
      const isAtBottom = viewportH + scrollY >= scrollHeight - 35

      const lastEl = document.getElementById('contact')
      if (isAtBottom && lastEl && lastEl.getBoundingClientRect().top <= viewportH * 0.72) {
        setActive('contact')
        return
      }
      if (scrollY <= 60) {
        setActive('home')
        return
      }

      const focal = viewportH * 0.4
      const hysteresis = 55
      const currEl = document.getElementById(activeRef.current)
      if (currEl) {
        const cr = currEl.getBoundingClientRect()
        if (cr.top <= focal + hysteresis && cr.bottom > focal - hysteresis) return
      }

      let found: SectionId | null = null
      for (const opt of NAV_OPTIONS) {
        const el = document.getElementById(opt.value)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= focal && r.bottom > focal) {
          found = opt.value
          break
        }
      }

      if (!found) {
        let bestDist = Infinity
        for (const opt of NAV_OPTIONS) {
          const el = document.getElementById(opt.value)
          if (!el) continue
          const dist = Math.abs(el.getBoundingClientRect().top - focal)
          if (dist < bestDist) {
            bestDist = dist
            found = opt.value
          }
        }
      }

      if (found) setActive(found)
    }

    let ticking = false
    const onScroll = () => {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(() => {
          updateActive()
          ticking = false
        })
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    updateActive()

    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    }
  }, [])

  // Keep the 3 navbar Liquid Glass controls synced with both scrolling content
  // and the live 3D tree behind them (works reliably with preserveDrawingBuffer: true).
  useEffect(() => {
    const header = document.getElementById('navBar')
    if (!header) return
    let settleTimer: number | null = null
    let lastRefresh = 0

    const refreshGlass = () => {
      if (document.visibilityState !== 'visible') return
      if (!document.body.classList.contains('site-revealed')) return
      lastRefresh = performance.now()
      const hosts = header.querySelectorAll<HTMLElement>('[data-glass-host]')
      hosts.forEach((h) => h.dispatchEvent(new Event('glass-measure')))
    }

    const onScroll = () => {
      if (performance.now() - lastRefresh >= 135) {
        refreshGlass()
      }
      if (settleTimer !== null) window.clearTimeout(settleTimer)
      settleTimer = window.setTimeout(refreshGlass, 150)
    }

    // One clean calibration pass once `site-revealed` is set — no continuous polling interval
    // so scroll & tree rendering stay locked at 60 FPS.
    const timers: number[] = []
    const startSync = () => {
      timers.push(window.setTimeout(refreshGlass, 180))
      timers.push(window.setTimeout(refreshGlass, 520))
    }

    const mo = new MutationObserver(() => {
      if (document.body.classList.contains('site-revealed')) {
        mo.disconnect()
        startSync()
      }
    })
    if (document.body.classList.contains('site-revealed')) {
      startSync()
    } else {
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      mo.disconnect()
      timers.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('scroll', onScroll)
      if (settleTimer !== null) window.clearTimeout(settleTimer)
    }
  }, [])

  const handleSelect = (value: SectionId) => {
    clickScrollRef.current = true
    setActive(value)
    setMenuOpen(false)
    scrollToSection(value)
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    timeoutRef.current = window.setTimeout(() => {
      clickScrollRef.current = false
    }, 950)
  }

  const mobileNavOptions = NAV_OPTIONS.filter((opt) => opt.value !== 'showcase')

  return (
    <header
      id="navBar"
      className="lg-navbar-shell fixed top-3 inset-x-4 z-[10000] flex items-center justify-between gap-3 pointer-events-none"
    >
      {/* Left: Brand Pill (visible on both mobile & desktop) */}
      <div className="nav-brand-wrap pointer-events-auto flex">
        <GlassButton
          size="lg"
          material="clear"
          onClick={() => handleSelect('home')}
          className="text-white"
        >
          <span className="inline-flex flex-col items-center justify-center gap-[3px] leading-none font-bold tracking-tight">
            <span>My Portfolio</span>
            <span
              className="pointer-events-none h-[2px] w-full rounded-full"
              style={{ background: 'var(--brand-gradient)' }}
            />
          </span>
        </GlassButton>
      </div>

      {/* Center: Official Liquid GlassTabs with traveling WebGL2 lens (desktop only) */}
      <div className="nav-tabs-wrap pointer-events-auto hidden md:flex justify-center">
        <GlassTabs
          aria-label="Primary navigation"
          size="lg"
          value={active}
          onValueChange={handleSelect}
          options={NAV_OPTIONS}
        />
      </div>

      {/* Right (Desktop): Official Liquid GlassButtonGroup */}
      <div className="nav-socials-wrap pointer-events-auto hidden md:flex">
        <GlassButtonGroup aria-label="Social links" size="lg">
          <GlassButtonGroupItem
            aria-label="Discord"
            title="Discord"
            onClick={() => window.open('https://discord.gg/BYabrEqPE9', '_blank')}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
            </svg>
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            aria-label="GitHub"
            title="GitHub"
            onClick={() => window.open('https://github.com/Gabriel-Jagueneau', '_blank')}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            aria-label="LinkedIn"
            title="LinkedIn"
            onClick={() => window.open('https://www.linkedin.com/in/jagueneau-gabriel-834176178/', '_blank')}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
              <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
            </svg>
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            aria-label="Fiverr"
            title="Fiverr"
            onClick={() => window.open('https://fr.fiverr.com/gabrieljag', '_blank')}
          >
            <svg viewBox="50 50 125 125" className="size-5" fill="currentColor">
              <path d="M113 62 C95 62 74 68 74 80 L74 92 L64 92 L64 108 L74 108 L74 148 L64 148 L64 164 L108 164 L108 148 L97 148 L97 108 L128 108 L128 148 L119 148 L119 164 L160 164 L160 148 L151 148 L151 92 L97 92 L97 84 C97 78 102 76 113 76 Z" />
              <circle cx="139.5" cy="71.5" r="11.5" />
            </svg>
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>

      {/* Right (Mobile): Liquid Glass dropdown toggle & panel */}
      <div ref={mobileMenuRef} className="pointer-events-auto relative flex md:hidden">
        <GlassButton
          size="lg"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className="size-12! px-0! text-white"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </GlassButton>

        {menuOpen && (
          <div
            data-glass-host=""
            className="absolute right-0 top-[calc(100%+10px)] w-[220px] overflow-hidden rounded-[22px] p-2 shadow-2xl"
          >
            <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
            <nav aria-label="Mobile navigation" className="relative z-10 flex flex-col gap-1">
              {mobileNavOptions.map((opt) => {
                const isActive = active === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full cursor-pointer rounded-[14px] px-3.5 py-2.5 text-left text-[14px] font-medium transition-colors ${
                      isActive
                        ? 'bg-white/16 text-white'
                        : 'text-white/78 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
              <div className="my-1.5 h-px bg-white/12" />
              <div className="flex items-center justify-around px-1 pb-1">
                <a
                  href="https://discord.gg/BYabrEqPE9"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Discord"
                  className="inline-flex size-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                  </svg>
                </a>
                <a
                  href="https://github.com/Gabriel-Jagueneau"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="inline-flex size-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                </a>
                <a
                  href="https://www.linkedin.com/in/jagueneau-gabriel-834176178/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="inline-flex size-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                </a>
                <a
                  href="https://fr.fiverr.com/gabrieljag"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Fiverr"
                  className="inline-flex size-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white"
                >
                  <svg viewBox="50 50 125 125" className="size-[18px]" fill="currentColor">
                    <path d="M113 62 C95 62 74 68 74 80 L74 92 L64 92 L64 108 L74 108 L74 148 L64 148 L64 164 L108 164 L108 148 L97 148 L97 108 L128 108 L128 148 L119 148 L119 164 L160 164 L160 148 L151 148 L151 92 L97 92 L97 84 C97 78 102 76 113 76 Z" />
                    <circle cx="139.5" cy="71.5" r="11.5" />
                  </svg>
                </a>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
