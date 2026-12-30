// A moment of a film: the name that the stylesheet knows, and its length in milliseconds.
export type Moment = readonly [name: string, length: number]

export function lengthsOf(moments: readonly Moment[]) {
  return moments.map(([, length]) => length)
}

// What the stylesheet goes by: the moments that were reached, and the present one.
export function momentProps(moments: readonly Moment[], at: number) {
  const names = moments.map(([name]) => name)

  return { 'data-done': names.slice(1, at + 1).join(' '), 'data-now': names[at] }
}
