import { ArrowUpRight } from 'lucide-react'
import { GlassButton, GlassLayer } from '@/components/liquid-glass'
import { SITE_GLASS_LOOK } from '@/config/glass'
import portfolio from '@/data/portfolio.json'

export function About() {
  return (
    <section id="about">
      <div className="title">
        <div className="main">About Me</div>
        <div className="desc">
          A timeline of my journey through agronomy, entrepreneurship, and software development.
        </div>
      </div>

      <div className="contained">
        <div className="line" />
        <div className="parags">
          {portfolio.timeline.map((item) => (
            <div className="inner" key={item.year}>
              {/* Real transparent Liquid Glass date pill revealing the thicker timeline line behind */}
              <div
                data-glass-host=""
                className="date relative flex shrink-0 items-center justify-center rounded-full px-3 py-1.5 text-[13px] font-semibold text-white"
              >
                <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
                <span className="relative z-10">{item.year}</span>
              </div>

              {/* Plain borderless text — no card frame */}
              <div className="parag flex-1">
                <div
                  className="text"
                  dangerouslySetInnerHTML={{ __html: item.textHtml }}
                />
                {item.mentions.length > 0 && (
                  <div className="events">
                    {item.mentions.map((m) => (
                      <div className="mention smaller lg-frosted-pill" key={m}>
                        {m}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sub-section">
        <div className="secondary" id="formations-title">
          <span className="highlight">My</span>Formations
        </div>
        <div className="formations">
          {portfolio.formations.map((f) => (
            <div
              key={f.id}
              id={f.id}
              className="formation-card cursor-pointer overflow-hidden rounded-[22px] p-0"
              onClick={() => window.open(f.url, '_blank')}
            >
              <img className="bg" src={f.bg} alt={f.bgAlt} />
              <div className="head">
                <div
                  data-glass-host=""
                  className="school-tag relative inline-flex items-center gap-2.5 rounded-full px-3 py-1.5"
                >
                  <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
                  <img src={f.logo} alt={f.logoAlt} className="school-logo relative z-10" />
                  <span className="school-dates relative z-10">{f.dates}</span>
                </div>
                <GlassButton
                  size="sm"
                  aria-label={`Visit ${f.name}`}
                  className="pointer-events-auto size-9! shrink-0 px-0! text-white"
                  onClick={(e) => {
                    e.stopPropagation()
                    window.open(f.url, '_blank')
                  }}
                >
                  <ArrowUpRight className="size-4" />
                </GlassButton>
              </div>
              <div
                data-glass-host=""
                className="desc relative m-2.5 flex flex-col gap-1.5 rounded-[18px] px-3.5 py-3"
              >
                <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
                <div className="school-name relative z-10">{f.name}</div>
                <div className="school-field relative z-10">{f.field}</div>
                <div className="school-location relative z-10">{f.location}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sub-section">
        <div className="secondary" id="diplomas-title">
          <span className="highlight">My</span>Diplomas
        </div>
        <div className="diplomas">
          {portfolio.diplomas.map((d) => (
            <div
              key={d.id}
              id={d.id}
              className="diploma-card rounded-[22px] p-5"
            >
              <div className="diploma-top">
                <div className="diploma-title">{d.title}</div>
                <div
                  data-glass-host=""
                  className="diploma-year relative inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[12px] font-semibold text-white"
                >
                  <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
                  <span className="relative z-10">{d.year}</span>
                </div>
              </div>
              <div className="diploma-institution">{d.institution}</div>
              <div className="diploma-tags">
                {d.tags.map((t) => (
                  <span
                    data-glass-host=""
                    className="tag relative inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium text-white"
                    key={t}
                  >
                    <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
                    <span className="relative z-10">{t}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
