import { ArrowUpRight } from 'lucide-react'
import { GlassBadge, GlassButton, GlassLayer } from '@/components/liquid-glass'
import { SITE_GLASS_LOOK } from '@/config/glass'
import portfolio from '@/data/portfolio.json'

export function Projects() {
  return (
    <section id="projects">
      <div className="title">
        <div className="main">Selected Projects</div>
        <div className="desc">
          Platforms, web applications, and research initiatives designed and built from the ground up.
        </div>
      </div>

      <div className="cards" id="cards-projects">
        {portfolio.projects.map((p) => (
          <div
            key={p.name}
            className={`carder card ${p.span} relative isolate cursor-pointer overflow-hidden rounded-[22px] bg-[#0d1016] p-0`}
            onClick={() => window.open(p.url, '_blank')}
          >
            <img className="bg" src={p.bg} alt={p.bgAlt} />
            {p.name === 'Corfovia' && (
              <GlassBadge className="absolute top-3 left-1/2 z-10 -translate-x-1/2 bg-[#0a6cff]">
                New
              </GlassBadge>
            )}
            <div className="head">
              <div
                data-glass-host=""
                className="name relative inline-flex items-center justify-center rounded-full px-3.5 py-1.5 text-[15px] font-bold text-white"
              >
                <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
                <span className="relative z-10">{p.name}</span>
              </div>
              <GlassButton
                size="sm"
                aria-label={`Open ${p.name}`}
                className="pointer-events-auto size-9! shrink-0 px-0! text-white"
                onClick={(e) => {
                  e.stopPropagation()
                  window.open(p.url, '_blank')
                }}
              >
                <ArrowUpRight className="size-4" />
              </GlassButton>
            </div>
            <div
              data-glass-host=""
              className="desc pointer-events-none relative m-2.5 flex flex-col gap-2 rounded-[18px] px-4 py-3 text-white"
            >
              <GlassLayer material="clear" surface="frosted" look={SITE_GLASS_LOOK} swell={false} pull={false} />
              <div className="knoledge relative z-10">
                {p.tags.map((t) => (
                  <div
                    className="comp rounded-full border border-white/18 bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    key={t}
                  >
                    {t}
                  </div>
                ))}
              </div>
              <div className="text relative z-10">{p.text}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
