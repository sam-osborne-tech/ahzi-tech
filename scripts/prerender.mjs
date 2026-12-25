import { readFile, rm, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const repositoryRoot = path.resolve(import.meta.dirname, '..')
const clientDirectory = path.join(repositoryRoot, 'dist')
const serverDirectory = path.join(repositoryRoot, 'dist-ssr')
const serverEntry = path.join(serverDirectory, 'entry-server.js')
const rootPlaceholder = '<div id="root"></div>'
const { prerenderRoutes, render } = await import(pathToFileURL(serverEntry).href)

for (const { outputPath, pathname } of prerenderRoutes) {
  const htmlPath = path.join(clientDirectory, outputPath)
  const template = await readFile(htmlPath, 'utf8')

  if (!template.includes(rootPlaceholder)) {
    throw new Error(`Missing root placeholder in ${outputPath}`)
  }

  // A function, because replace() reads a dollar sign in a plain string as a pattern.
  const html = template.replace(
    rootPlaceholder,
    () => `<div id="root">${render(pathname)}</div>`,
  )

  await writeFile(htmlPath, html)
}

await rm(serverDirectory, { force: true, recursive: true })
