import { ArrowUpRight } from 'lucide-react'
import { GlassButton, GlassLayer } from '@/components/liquid-glass'
import { SITE_GLASS_LOOK } from '@/config/glass'
import portfolio from '@/data/portfolio.json'

export function Contact() {
  return (
    <section id="contact">
      <div className="title">
        <div className="main">Get in Touch</div>
        <div className="desc">
          Feel free to reach out for collaborations, opportunities, or just a friendly chat.
        </div>
      </div>

      <div
        data-glass-host=""
        className="head relative w-full max-w-[960px] rounded-[24px] p-8"
      >
        <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
        <canvas
          id="head-confetti-canvas"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 20,
            borderRadius: 24,
          }}
        />
        <div className="top relative z-10">
          <img
            src="images/photo-perso.webp"
            alt="Gabriel Jagueneau"
            className="photo-de-profile"
            loading="lazy"
            decoding="async"
          />
          <div className="info">
            <div className="name">Gabriel JAGUENEAU</div>
            <div className="work">
              Future Agronomy Engineer, Student-Entrepreneur and Multi-stack developer
            </div>
          </div>
        </div>
        <div className="bottom relative z-10">
          <div data-glass-host="" className="info special relative rounded-[14px]">
            <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
            <div className="logo relative z-10">
              <svg className="icon-svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </div>
            <div className="type relative z-10">21, He/Him</div>
          </div>
          <div data-glass-host="" className="info special relative rounded-[14px]">
            <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
            <div className="logo relative z-10">
              <svg className="icon-svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
              </svg>
            </div>
            <div className="type relative z-10">Europe, France</div>
          </div>
          <div data-glass-host="" className="info special relative rounded-[14px]">
            <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
            <img
              src="images/school/bsa.webp"
              alt="Bordeaux Sciences Agro"
              className="image relative z-10"
              loading="lazy"
              decoding="async"
            />
            <div className="type relative z-10">Bordeaux Science Agro</div>
          </div>
          <div data-glass-host="" className="info relative rounded-[14px]">
            <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
            <div className="service relative z-10" id="dynamic-engineer-status">Future Agronomy Engineer</div>
            <div className="type relative z-10">
              2028
              <div className="logo">
                <svg className="icon-svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.89-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z" />
                </svg>
              </div>
            </div>
          </div>
          <div data-glass-host="" className="info relative rounded-[14px]">
            <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
            <div className="service relative z-10">Developer</div>
            <div className="type relative z-10">
              <span id="dynamic-coding-exp">7+ yrs</span>
              <div className="logo">
                <svg className="icon-svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        data-glass-host=""
        className="body relative rounded-full px-7 py-3.5"
      >
        <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
        <span className="relative z-10">Hi, glad to meet</span>
        <div id="confetti-generator" className="highlight relative z-10">
          <span className="confetti-inner">you !</span>
        </div>
        <span className="relative z-10">Contact me via my socials below !</span>
      </div>

      <div className="feet">
        {portfolio.contactSocials.map((s) => (
          <div
            key={s.company}
            data-glass-host=""
            className="card relative flex cursor-pointer items-center gap-3 rounded-[20px] p-4"
            onClick={() => window.open(s.url, '_blank')}
          >
            <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
            <div
              className="links-logo-badge relative z-10"
              style={{
                background: s.color,
                color: '#fff',
                width: 48,
                height: 48,
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              dangerouslySetInnerHTML={{ __html: s.iconSvg }}
            />
            <div className="infos relative z-10">
              <div className="name pointer-events-auto">
                <div className="company">{s.company}</div>
                <GlassButton
                  size="sm"
                  aria-label={`Open ${s.company}`}
                  className="pointer-events-auto size-8! shrink-0 px-0! text-white"
                  onClick={(e) => {
                    e.stopPropagation()
                    window.open(s.url, '_blank')
                  }}
                >
                  <ArrowUpRight className="size-4" />
                </GlassButton>
              </div>
              <div className="username">
                <div className="logo">
                  <svg className="icon-svg" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10h5v-2h-5c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8v1.43c0 .79-.71 1.57-1.5 1.57s-1.5-.78-1.5-1.57V12c0-2.76-2.24-5-5-5s-5 2.24-5 5 2.24 5 5 5c1.38 0 2.64-.56 3.54-1.46.65.89 1.7 1.46 2.96 1.46 1.93 0 3.5-1.57 3.5-3.57V12c0-5.52-4.48-10-10-10zm0 13c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z" />
                  </svg>
                </div>
                <div className="namer">{s.handle}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
