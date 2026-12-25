import { useEffect, useState, type RefObject } from 'react'
import { accentInk, lineInk, readInk } from '../lib/ink'
import { isPaused } from '../lib/motion'
import { onScrollFrame } from '../lib/scroll-frame'
import {
  documentAt,
  drawLight,
  drawMarks,
  layoutMarks,
  litRange,
  type MarkInk,
  type MarkLayout,
} from '../lib/step-marks'

const lightPause = 600
const lightSpeed = 0.42
const longestStep = 100
const maxPixelRatio = 2
const noDocument = -1
const notWritten = -1
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const startLine = 0.94
const endLine = 0.8

type Board = {
  canvas: HTMLCanvasElement
  context: CanvasRenderingContext2D
  document: number
  drawn: number
  ink: MarkInk
  layout: MarkLayout
  light: number
  width: number
}

function fitBoard(board: Board, counts: readonly number[]) {
  const { canvas, context } = board
  const ratio = Math.min(window.devicePixelRatio || 1, maxPixelRatio)
  const width = canvas.clientWidth

  board.width = width
  board.layout = layoutMarks(counts, width)
  canvas.style.height = `${board.layout.height}px`
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(board.layout.height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
}

function paintBoard({ canvas, context, document, drawn, ink, layout }: Board) {
  context.clearRect(0, 0, canvas.width, canvas.height)
  drawMarks(context, layout, { from: 0, to: drawn }, document, ink)
  canvas.toggleAttribute('data-live', drawn > 0)
}

// Moves the light on and paints only the lines it was on and is on now.
function moveLight({ context, document, drawn, ink, layout, light, width }: Board, next: number) {
  const to = Math.floor(next)
  const { from } = litRange(layout, Math.floor(light))
  const { to: end } = litRange(layout, to)
  const top = layout.ys[from]
  context.clearRect(0, top, width, layout.ys[end - 1] + layout.rowHeight - top)
  drawMarks(context, layout, { from, to: Math.min(end, drawn) }, document, ink)
  drawLight(context, layout, to, drawn, ink)
}

// While no document is pointed at, a light reads through all of them, over and over.
function readOn(board: Board, elapsed: number) {
  if (isPaused() || board.document !== noDocument) return

  const round = board.layout.xs.length + lightPause
  const next = (board.light + elapsed * lightSpeed) % round
  if (next < board.light) paintBoard(board)
  else moveLight(board, next)
  board.light = next
}

function runLight(board: Board) {
  let frame = 0
  let last = 0
  const step = (now: number) => {
    readOn(board, last === 0 ? 0 : Math.min(now - last, longestStep))
    last = now
    frame = window.requestAnimationFrame(step)
  }
  const observer = new IntersectionObserver((entries) => {
    window.cancelAnimationFrame(frame)
    last = 0
    if (entries[entries.length - 1].isIntersecting) frame = window.requestAnimationFrame(step)
  })

  observer.observe(board.canvas)
  return () => {
    observer.disconnect()
    window.cancelAnimationFrame(frame)
  }
}

// How much of the board has been written: from its top entering the screen until
// its foot is well inside it.
function writtenShare(canvas: HTMLCanvasElement) {
  const { bottom, top } = canvas.getBoundingClientRect()
  const start = window.innerHeight * startLine
  const travel = bottom - top + start - window.innerHeight * endLine
  return Math.min(Math.max((start - top) / travel, 0), 1)
}

function trackDocument(board: Board, onChange: (document: number) => void) {
  const pick = (document: number) => {
    if (document === board.document) return
    board.document = document
    paintBoard(board)
    onChange(document)
  }
  const move = ({ offsetX, offsetY }: PointerEvent) =>
    pick(documentAt(board.layout, offsetX, offsetY))
  const leave = () => pick(noDocument)

  board.canvas.addEventListener('pointermove', move)
  board.canvas.addEventListener('pointerleave', leave)
  return () => {
    board.canvas.removeEventListener('pointermove', move)
    board.canvas.removeEventListener('pointerleave', leave)
  }
}

function createBoard(canvas: HTMLCanvasElement, counts: readonly number[]): Board | null {
  const context = canvas.getContext('2d')
  if (!context) return null
  return {
    canvas,
    context,
    document: noDocument,
    drawn: notWritten,
    ink: { active: readInk(canvas, accentInk), mark: readInk(canvas, lineInk) },
    layout: layoutMarks(counts, 0),
    light: 0,
    width: 0,
  }
}

// Marks are written as the reader scrolls and never taken back.
function writeMarks(board: Board, still: boolean) {
  const share = still ? 1 : writtenShare(board.canvas)
  const reached = Math.round(board.layout.xs.length * share)
  if (reached <= board.drawn) return

  board.drawn = reached
  paintBoard(board)
}

function trackScroll(board: Board, counts: readonly number[], still: boolean) {
  const write = () => {
    if (board.canvas.clientWidth !== board.width) {
      fitBoard(board, counts)
      paintBoard(board)
    }
    writeMarks(board, still)
  }

  write()
  return onScrollFrame(write)
}

// Reports which document the pointer is over.
export function useStepMarks(
  ref: RefObject<HTMLCanvasElement | null>,
  counts: readonly number[],
) {
  const [document, setDocument] = useState(noDocument)

  useEffect(() => {
    const board = ref.current ? createBoard(ref.current, counts) : null
    if (!board) return

    const still = window.matchMedia(reducedMotionQuery).matches
    const cleanups = [trackScroll(board, counts, still), trackDocument(board, setDocument)]
    if (!still) cleanups.push(runLight(board))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [counts, ref])

  return document
}
