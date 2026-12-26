import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import portfolio from '@/data/portfolio.json'
import { scrollToSection } from './Navbar'

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About me' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'showcase', label: 'Showcase' },
  { id: 'contact', label: 'Contact' },
] as const

export function Footer() {
  const year = new Date().getFullYear()
  const [launching, setLaunching] = useState(false)
  const launchTimerRef = useRef<number | null>(null)

  // Smoothly fade out the fixed bottom screen vignette (#screen-contour .bottom) once past #contact
  useEffect(() => {
    const band = document.querySelector<HTMLElement>('#screen-contour .bottom')
    if (!band) return

    let raf = 0
    const update = () => {
      raf = 0
      const contact = document.getElementById('contact')
      if (!contact) return
      const rect = contact.getBoundingClientRect()
      const vh = window.innerHeight || 900
      const scrollY = window.scrollY || window.pageYOffset || 0
      const startFade = (rect.top + rect.height * 0.5 + scrollY) - vh * 0.5
      const endFade = Math.max(startFade + 1, document.documentElement.scrollHeight - vh)
      const t = Math.max(0, Math.min(1, (scrollY - startFade) / Math.max(1, endFade - startFade)))
      const eased = t * t * (3 - 2 * t)
      band.style.opacity = (1 - eased).toFixed(3)
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
      band.style.opacity = ''
    }
  }, [])

  const handleBackToTop = () => {
    if (launching) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduced) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setLaunching(true)
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 540)
    if (launchTimerRef.current) window.clearTimeout(launchTimerRef.current)
    launchTimerRef.current = window.setTimeout(() => {
      setLaunching(false)
      launchTimerRef.current = null
    }, 700)
  }

  return (
    <footer id="footer" className="site-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <button
              type="button"
              className="footer-logo"
              onClick={() => scrollToSection('home')}
            >
              <span className="footer-logo-text">Gabriel Jagueneau</span>
              <span className="footer-logo-bar" aria-hidden="true" />
            </button>
            <p className="footer-tagline">
              Future Agronomy Engineer, Student-Entrepreneur and Multi-stack developer.
            </p>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Navigation</h3>
            <ul className="footer-list">
              {NAV_LINKS.map((link) => (
                <li key={link.id} className={link.id === 'showcase' ? 'hidden md:block' : undefined}>
                  <button
                    type="button"
                    className="footer-link"
                    onClick={() => scrollToSection(link.id)}
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Connect</h3>
            <ul className="footer-list">
              {portfolio.contactSocials.map((s) => (
                <li key={s.company}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="footer-link footer-link-ext"
                  >
                    <span>{s.company}</span>
                    <ArrowUpRight className="size-3.5 opacity-60 transition-transform duration-200" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <span className="footer-copy">
            &copy; {year} Gabriel Jagueneau - All rights reserved.
          </span>

          <button
            type="button"
            className={`footer-rocket-btn${launching ? ' is-launching' : ''}`}
            onClick={handleBackToTop}
            aria-label="Back to top"
          >
            <svg className="footer-rocket-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                fill="url(#portfolio-gradient)"
                d="M12 2C14.5 4 15.7 6.5 15.7 11L15.2 19H8.8L8.3 11C8.3 6.5 9.5 4 12 2ZM11.35 8.5C11.35 8.14 11.64 7.85 12 7.85C12.36 7.85 12.65 8.14 12.65 8.5V11.5C12.65 11.86 12.36 12.15 12 12.15C11.64 12.15 11.35 11.86 11.35 11.5V8.5ZM16.4 11.3L18 12.5C19.259 13.4443 20 14.9262 20 16.5V19.4612C20 20.1849 19.2551 20.669 18.5939 20.375L15.9 19.1L16.4 11.3ZM7.6 11.3L6 12.5C4.74097 13.4443 4 14.9262 4 16.5V19.4612C4 20.1849 4.74485 20.669 5.40614 20.375L8.1 19.1L7.6 11.3Z"
              />
            </svg>
            <span>Back to top</span>
          </button>
        </div>
      </div>

      <div className="footer-watermark" aria-hidden="true">
        <span>GABRIEL.J</span>
      </div>
    </footer>
  )
}
