import legacyMarkup from '@/data/legacy-markup.json'

export function Showcase() {
  return (
    <section id="showcase" className="showcase-section" style={{ paddingTop: 380 }}>
      <div className="title" style={{ position: 'relative', zIndex: 5 }}>
        <div className="main">Showcase</div>
        <div className="desc">
          Interactive 3D MacBook running a custom mini OS.
        </div>
      </div>

      <div className="showcase-mac-stage" style={{ marginTop: -64 }}>
        <div className="mac-ambient-aura" aria-hidden="true">
          <div className="aura-core" />
          <div className="aura-spotlight" />
        </div>

        <div
          style={{ display: 'contents' }}
          dangerouslySetInnerHTML={{ __html: legacyMarkup.macZone }}
        />
      </div>
    </section>
  )
}
