import { renderToString } from 'react-dom/server'
import App from './App'
import { landingPages } from './content/landing-content'

export const prerenderRoutes = [
  { outputPath: 'index.html', pathname: '/' },
  ...landingPages.map(({ path }) => ({
    outputPath: `${path.slice(1)}index.html`,
    pathname: path,
  })),
]

export function render(pathname: string) {
  return renderToString(<App pathname={pathname} />)
}
