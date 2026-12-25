// The files a guide shows. They stay files so that what is on the page is what
// was run.
const examples = import.meta.glob<string>('./examples/*', {
  eager: true,
  import: 'default',
  query: '?raw',
})

export function exampleText(file: string) {
  const text = examples[`./examples/${file}`]
  if (text === undefined) throw new Error(`No example file is named ${file}`)

  return text.trimEnd()
}
