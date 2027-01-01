import { onBeforeUnmount, watch } from 'vue'
import type { Ref } from 'vue'

/**
 * Content box of the captured frame, in normalized frame coordinates (0..1).
 * `null` means "use the whole frame" — either detection is off, the sample is
 * unusable, or the picture already fills the frame.
 */
export interface VideoContentBox {
  x: number
  y: number
  width: number
  height: number
}

export interface VideoContentBoxOptions {
  /** Whether detection should run (per-target "crop borders" setting). */
  enabled: Readonly<Ref<boolean>>
  /** Frame size reported by the stream, used to detect resolution changes. */
  frame: Readonly<Ref<{ width: number; height: number } | null>>
  /** Element currently painting the capture (img / video / canvas). */
  element: () => HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | null
  /** Destination ref, shared with the scaling composable. */
  box: Ref<VideoContentBox | null>
  /** Sampling period; each sample costs one downscaled drawImage. */
  intervalMs?: number
}

/** Downscaled sampling width — ~10 px steps on a 1080p frame, tiny for the CPU. */
const SAMPLE_WIDTH = 192
/** Luma cut-off: capture cards pad with true black (a few levels of noise). */
const CONTENT_THRESHOLD = 24
/**
 * Capture devices pad symmetrically (the picture is centred), so only a
 * centred box is accepted. This keeps a dark desktop with content in one
 * corner from being cropped into a sliver.
 */
const SYMMETRY_TOLERANCE = 0.03
/** Boxes smaller than this fraction of the frame are treated as "no signal". */
const MIN_SIDE = 0.3
/** Two identical consecutive samples are required before the box is applied. */
const CONFIRM_SAMPLES = 2

function sampleBox(element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement): VideoContentBox | null {
  let sourceWidth = 0
  let sourceHeight = 0
  if (element instanceof HTMLImageElement) {
    sourceWidth = element.naturalWidth
    sourceHeight = element.naturalHeight
  } else if (element instanceof HTMLVideoElement) {
    if (element.readyState < 2) return null
    sourceWidth = element.videoWidth
    sourceHeight = element.videoHeight
  } else if (element instanceof HTMLCanvasElement) {
    sourceWidth = element.width
    sourceHeight = element.height
  }
  if (!sourceWidth || !sourceHeight) return null

  const width = SAMPLE_WIDTH
  const height = Math.max(8, Math.round(SAMPLE_WIDTH * sourceHeight / sourceWidth))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  try {
    context.drawImage(element, 0, 0, width, height)
  } catch {
    // Cross-origin or not-yet-decoded frame.
    return null
  }
  const { data } = context.getImageData(0, 0, width, height)

  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    const row = y * width * 4
    for (let x = 0; x < width; x++) {
      const index = row + x * 4
      const value = Math.max(data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0)
      if (value <= CONTENT_THRESHOLD) continue
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (maxX < 0) return null

  // Sample pixels are at least as coarse as the picture edge: the box built
  // from the outermost content pixels already contains the whole picture, so
  // no outward expansion is needed (that would keep a black band).
  const left = minX / width
  const top = minY / height
  const right = (maxX + 1) / width
  const bottom = (maxY + 1) / height
  const box: VideoContentBox = {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  }

  // Full-frame picture: nothing to crop.
  if (box.width >= 0.995 && box.height >= 0.995) return null
  if (box.width < MIN_SIDE || box.height < MIN_SIDE) return null
  const horizontalPadding = left
  const horizontalPaddingRight = 1 - right
  const verticalPadding = top
  const verticalPaddingBottom = 1 - bottom
  if (Math.abs(horizontalPadding - horizontalPaddingRight) > SYMMETRY_TOLERANCE) return null
  if (Math.abs(verticalPadding - verticalPaddingBottom) > SYMMETRY_TOLERANCE) return null
  return box
}

function sameBox(a: VideoContentBox | null, b: VideoContentBox | null): boolean {
  if (a === null || b === null) return a === b
  const near = (x: number, y: number) => Math.abs(x - y) <= 0.005
  return near(a.x, b.x) && near(a.y, b.y) && near(a.width, b.width) && near(a.height, b.height)
}

/**
 * Detect the black padding a capture device bakes around the real picture.
 *
 * Cheap USB capture dongles (e.g. "USB3 PLUS Video") always deliver a fixed
 * 1920x1080 canvas and letterbox whatever the source really outputs, so a
 * 1440x900 desktop arrives as a 1440x900 picture centred in a black frame.
 * Fitting the frame to the viewport then shows big black borders on all four
 * sides. This composable samples the live frames, finds the picture box, and
 * exposes it so the scaling composable can fit the *picture* instead.
 */
export function useVideoContentBox(options: VideoContentBoxOptions) {
  const contentBox = options.box
  const intervalMs = options.intervalMs ?? 1000
  let timer: ReturnType<typeof setInterval> | null = null
  let candidate: VideoContentBox | null = null
  let candidateCount = 0

  function reset() {
    contentBox.value = null
    candidate = null
    candidateCount = 0
  }

  function sample() {
    if (!options.enabled.value || document.hidden) return
    const element = options.element()
    const box = element ? sampleBox(element) : null
    if (sameBox(box, contentBox.value)) {
      candidate = null
      candidateCount = 0
      return
    }
    if (sameBox(box, candidate)) {
      candidateCount += 1
    } else {
      candidate = box
      candidateCount = 1
    }
    if (candidateCount >= CONFIRM_SAMPLES) {
      contentBox.value = candidate
      candidate = null
      candidateCount = 0
    }
  }

  function start() {
    if (timer !== null) return
    timer = setInterval(sample, intervalMs)
  }

  function stop() {
    if (timer === null) return
    clearInterval(timer)
    timer = null
  }

  watch(
    [options.enabled, options.frame, () => options.frame.value?.width, () => options.frame.value?.height],
    ([enabled]) => {
      reset()
      if (enabled) {
        start()
        sample()
      } else {
        stop()
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(stop)

  return { contentBox, sample }
}
