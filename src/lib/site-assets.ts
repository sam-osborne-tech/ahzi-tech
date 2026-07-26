export type SitePhoto = {
  /**
   * What a screen reader hears. Photographs that carry people and their work
   * describe themselves; abstract backdrops stay decorative and omit this.
   */
  alt?: string
  file: string
  height: number
  /**
   * `object-position` for the crop. Section backdrops are cropped hard by
   * `object-fit: cover`, and the amount varies with section height, so the
   * subject to keep in frame belongs with the photo rather than in a
   * section-scoped stylesheet rule.
   */
  position?: string
  sizes?: string
  src: string
  variants?: readonly {
    file: string
    src: string
    width: number
  }[]
  width: number
}

function photo(file: string, width: number, height: number): SitePhoto {
  return {
    file,
    height,
    src: `${import.meta.env.BASE_URL}${file}`,
    width,
  }
}

export const sectionPhotos = {
  hero: {
    ...photo('photos/hero-san-francisco.webp', 936, 1024),
    sizes: '100vw',
    variants: [
      {
        file: 'photos/hero-san-francisco-480.webp',
        src: `${import.meta.env.BASE_URL}photos/hero-san-francisco-480.webp`,
        width: 480,
      },
      {
        file: 'photos/hero-san-francisco-720.webp',
        src: `${import.meta.env.BASE_URL}photos/hero-san-francisco-720.webp`,
        width: 720,
      },
    ],
  },
  // People doing the work, with the agent present as the work on their screens.
  designSession: {
    ...photo('photos/agents-design-session.webp', 1024, 683),
    alt:
      'Three colleagues at a glass wall, hand-drawing a process flow of boxes and arrows while one of them explains a step.',
    position: 'center 40%',
  },
  runReview: {
    ...photo('photos/agents-run-review.webp', 1024, 683),
    alt:
      'Two colleagues at a desk, one pointing at a monitor showing a queue of task rows with status indicators beside a small node diagram.',
    position: 'center 38%',
  },
  oversight: {
    ...photo('photos/agents-oversight.webp', 1024, 683),
    alt:
      'A person sitting back with a coffee, watching a dashboard on a second monitor where work moves through stages.',
    position: 'center 36%',
  },
  audiences: photo('photos/operations-containers.webp', 1600, 1067),
  // Kept declared with no section so a swap back is a one-line change.
  benefits: photo('photos/document-archive.webp', 1600, 1034),
  approach: photo('photos/pipeline-circuit.webp', 1024, 684),
  why: photo('photos/enterprise-racks.webp', 1600, 1067),
  outputs: photo('photos/outputs-linotype.webp', 1024, 683),
  firstSprint: photo('photos/first-sprint-blueprints.webp', 1024, 685),
  contact: {
    ...photo('photos/contact-cranes.webp', 1024, 679),
    position: 'center 52%',
  },
} as const

export const insetPhotos = {
  firstSprint: photo('photos/build-terminal.webp', 1600, 1112),
} as const

export const metadataImageFiles = [
  'favicon.svg',
  'ahzi-logo.png',
  'ahzi-social-v2.png',
] as const

export const siteImageFiles = [
  ...metadataImageFiles,
  ...Object.values(sectionPhotos).flatMap(({ file, variants }) => [
    file,
    ...(variants?.map((variant) => variant.file) ?? []),
  ]),
  ...Object.values(insetPhotos).flatMap(({ file, variants }) => [
    file,
    ...(variants?.map((variant) => variant.file) ?? []),
  ]),
]
