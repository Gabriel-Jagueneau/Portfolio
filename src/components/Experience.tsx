import portfolio from '@/data/portfolio.json'

export function Experience() {
  return (
    <section id="experience">
      <div className="title">
        <div className="main">Experience & Skills</div>
        <div className="desc">
          A curated overview of my academic background, entrepreneurial ventures, and technical stack.
        </div>
      </div>

      {portfolio.expBlocks.map((block) => (
        <div className={`block ${block.key}`} key={block.key}>
          <div className="mainer" dangerouslySetInnerHTML={{ __html: block.titleHtml }} />
          {block.desc && <div className="descri">{block.desc}</div>}
          <div className="cards" id={`cards-${block.key}`}>
            {block.cards.map((item, idx) => (
              <div
                key={`${block.key}-${item.name}-${idx}`}
                className="card flex items-center gap-3 rounded-[16px] px-3.5 py-2.5"
              >
                <div className="bg" />
                {item.iconSvg ? (
                  <div
                    className="card-icon"
                    dangerouslySetInnerHTML={{ __html: item.iconSvg }}
                  />
                ) : item.imgSrc ? (
                  <img src={item.imgSrc} alt={item.name} loading="lazy" decoding="async" />
                ) : null}
                <div className="info">
                  <div className="name">{item.name}</div>
                  <div
                    className="desc"
                    dangerouslySetInnerHTML={{ __html: item.descHtml }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
