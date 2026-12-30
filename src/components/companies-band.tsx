import type { CSSProperties } from 'react'
import { siteContent } from '../content/site-content'

const { items, title } = siteContent.companies

function placeStyle(index: number) {
  return { '--i': index } as CSSProperties
}

export function CompaniesBand() {
  return (
    <div className="companies">
      <h2 className="companies__title">{title}</h2>
      <ul className="companies__list">
        {items.map(({ file, height, name, product, width }, index) => (
          <li key={file} style={placeStyle(index)}>
            <img
              alt={name}
              className="companies__logo"
              data-logo={file}
              height={height}
              src={`/logos/${file}.svg`}
              width={width}
            />
            <span className="companies__product">{product}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
