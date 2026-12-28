import { useCallback, useEffect, useRef, useState } from 'react'
import { exampleText } from '../content/examples'
import { loginCheckContent } from '../content/login-check-content'
import { FileError, readLoginHistory, type FileFault, type LoginReport } from '../lib/login-history'

export type LoginCheck =
  | { fault: FileFault; state: 'failed' }
  | { isExample: boolean; name: string; report: LoginReport; state: 'read' }
  | { percent: number; state: 'reading' }
  | { state: 'waiting' }

const { example } = loginCheckContent
const csvType = 'text/csv'

function createExampleFile() {
  return new File([exampleText(example.file)], example.file, { type: csvType })
}

// Takes a file that is dropped anywhere on the page. Without this the browser would
// leave the page and open the file.
function usePageDrop(onFile: (file: File) => void) {
  const [isOver, setIsOver] = useState(false)

  useEffect(() => {
    const over = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      setIsOver(true)
    }
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setIsOver(false)
    }
    const drop = (event: DragEvent) => {
      setIsOver(false)
      const file = event.dataTransfer?.files[0]
      if (!file) return
      event.preventDefault()
      onFile(file)
    }

    document.addEventListener('dragover', over)
    document.addEventListener('dragleave', leave)
    document.addEventListener('drop', drop)
    return () => {
      document.removeEventListener('dragover', over)
      document.removeEventListener('dragleave', leave)
      document.removeEventListener('drop', drop)
    }
  }, [onFile])

  return isOver
}

export function useLoginCheck() {
  const [check, setCheck] = useState<LoginCheck>({ state: 'waiting' })
  const latestRun = useRef(0)

  const read = useCallback(async (file: File, isExample: boolean) => {
    latestRun.current += 1
    const run = latestRun.current
    let percent = 0
    // A file that is chosen while another is still being read takes over.
    const show = (next: LoginCheck) => {
      if (run === latestRun.current) setCheck(next)
    }

    show({ percent, state: 'reading' })
    try {
      const report = await readLoginHistory(file, (share) => {
        const next = Math.floor(share * 100)
        if (next === percent) return
        percent = next
        show({ percent, state: 'reading' })
      })
      show({ isExample, name: file.name, report, state: 'read' })
    } catch (error) {
      show({ fault: error instanceof FileError ? error.fault : 'unread', state: 'failed' })
    }
  }, [])
  const readFile = useCallback((file: File) => void read(file, false), [read])
  const readExample = useCallback(() => void read(createExampleFile(), true), [read])
  const isOver = usePageDrop(readFile)

  return { check, isOver, readExample, readFile }
}
