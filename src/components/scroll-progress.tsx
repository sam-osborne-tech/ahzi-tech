import { useEffect, useState } from 'react'

function useScrollProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let frameId: number | null = null

    const measure = () => {
      frameId = null
      const scrollable = document.documentElement.scrollHeight - window.innerHeight

      setProgress(scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0)
    }

    const requestMeasure = () => {
      if (frameId === null) {
        frameId = window.requestAnimationFrame(measure)
      }
    }

    measure()
    window.addEventListener('scroll', requestMeasure, { passive: true })
    window.addEventListener('resize', requestMeasure)

    return () => {
      window.removeEventListener('scroll', requestMeasure)
      window.removeEventListener('resize', requestMeasure)

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId)
      }
    }
  }, [])

  return progress
}

export function ScrollProgress() {
  const progress = useScrollProgress()

  return (
    <div
      aria-label="Page scroll progress"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(progress * 100)}
      className="scroll-progress"
      role="progressbar"
    >
      <span
        className="scroll-progress__fill"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  )
}
