const contactEmailParts = ['admin', 'ahzi.tech'] as const

export function buildMailTo(subject: string, body?: string) {
  const params = new URLSearchParams({ subject })

  if (body) params.set('body', body)

  // Mail programs show a plus sign as it is, so spaces have to be written as %20.
  return `mailto:${contactEmailParts.join('@')}?${params.toString().replaceAll('+', '%20')}`
}
