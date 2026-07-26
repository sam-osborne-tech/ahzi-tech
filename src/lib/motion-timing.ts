/**
 * Motion timing that behaviour depends on, kept beside the CSS motion scale in
 * `index.css`. Anything purely visual belongs in the stylesheet tokens; only
 * values that JavaScript has to schedule against live here.
 *
 * Rotation is ambient: every self-rotating surface pauses on hover, on focus,
 * while the tab is hidden, when it scrolls out of view, and whenever reduced
 * motion is requested. These cadences only decide how slowly an unattended
 * surface advances, so they are long enough to finish reading a panel.
 */
export const panelRotationMs = 9_000

/** Headlines are quicker to read but change a larger area, so they sit slower. */
export const headlineRotationMs = 11_000

/** A surface only advances once at least half of it is on screen. */
export const autoplayIntersectionRatio = 0.5

/**
 * Safety net for releasing an outgoing cross-fade layer. The real release
 * happens on `animationend`; this only has to outlast the CSS cross-fade, which
 * is `--duration-crossfade-in` plus `--crossfade-overlap`.
 */
export const crossfadeReleaseMs = 1_200
