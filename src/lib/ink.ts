// The drawings take their inks from the stylesheet, so every colour lives there.
export const accentInk = '--proof'
export const freeInk = '--engraving-free'
export const lineInk = '--engraving'
export const litInk = '--engraving-lit'

export function readInk(element: Element, name: string) {
  return window.getComputedStyle(element).getPropertyValue(name)
}
