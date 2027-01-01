import { computed, nextTick, ref, watch } from 'vue'
import type { CSSProperties, Ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import type { VideoContentBox } from './useVideoContentBox'

export type VideoScaleMode = 'fit' | 'actual'
export type VideoRotation = 0 | 90 | 180 | 270

export interface VideoSize {
  width: number
  height: number
}

export function useVideoScaling(options: {
  rotation?: Readonly<Ref<VideoRotation>>
  /** Detected picture box inside the capture frame (normalized 0..1). */
  contentBox?: Readonly<Ref<VideoContentBox | null>>
} = {}) {
  const workspaceRef = ref<HTMLDivElement | null>(null)
  const scaleMode = ref<VideoScaleMode>('fit')
  const sourceSize = ref<VideoSize | null>(null)
  const rotation = options.rotation ?? ref<VideoRotation>(0)
  const contentBox = options.contentBox ?? ref<VideoContentBox | null>(null)
  const { width: workspaceWidth, height: workspaceHeight } = useElementSize(workspaceRef)

  const sourceSizeAvailable = computed(() => sourceSize.value !== null)
  const effectiveScaleMode = computed<VideoScaleMode>(() => (
    scaleMode.value === 'actual' && sourceSizeAvailable.value ? 'actual' : 'fit'
  ))

  const hasQuarterTurn = computed(() => rotation.value === 90 || rotation.value === 270)
  const rotatedSourceSize = computed<VideoSize | null>(() => {
    const source = sourceSize.value
    if (!source) return null

    return hasQuarterTurn.value
      ? { width: source.height, height: source.width }
      : source
  })

  /**
   * Picture box in *displayed* orientation, or null when the whole frame is
   * the picture. Quarter turns drop the box: the crop offsets would have to be
   * rotated with it and rotated captures are niche.
   */
  const cropBox = computed<VideoContentBox | null>(() => {
    if (hasQuarterTurn.value) return null
    const box = contentBox.value
    if (!box) return null
    return rotation.value === 180
      ? { x: 1 - box.x - box.width, y: 1 - box.y - box.height, width: box.width, height: box.height }
      : box
  })

  /** Size of the visible picture in source pixels (the frame when uncropped). */
  const pictureSize = computed<VideoSize | null>(() => {
    const source = rotatedSourceSize.value
    if (!source) return null
    const box = cropBox.value
    if (!box) return source
    return {
      width: Math.max(1, Math.round(source.width * box.width)),
      height: Math.max(1, Math.round(source.height * box.height)),
    }
  })

  const fittedSize = computed<VideoSize | null>(() => {
    const source = pictureSize.value
    if (!source || workspaceWidth.value <= 0 || workspaceHeight.value <= 0) return null

    const scale = Math.min(
      workspaceWidth.value / source.width,
      workspaceHeight.value / source.height,
    )
    return {
      width: Math.max(1, Math.floor(source.width * scale)),
      height: Math.max(1, Math.floor(source.height * scale)),
    }
  })

  const stageClass = computed(() => effectiveScaleMode.value === 'actual'
    ? 'h-max w-max min-h-full min-w-full'
    : 'h-full w-full')

  const containerStyle = computed<CSSProperties>(() => {
    const size = effectiveScaleMode.value === 'actual' ? pictureSize.value : fittedSize.value
    if (size) {
      return {
        width: `${size.width}px`,
        height: `${size.height}px`,
      }
    }

    return {
      width: '100%',
      height: '100%',
      minHeight: '120px',
    }
  })

  // A quarter turn swaps the displayed dimensions. Keep the video itself at
  // its unrotated dimensions, then rotate it inside the correctly sized frame.
  // With a crop box the media keeps the full frame size (scaled) and is pulled
  // up/left so only the picture shows inside the container.
  const contentStyle = computed<CSSProperties>(() => {
    const source = rotatedSourceSize.value
    const box = cropBox.value
    const picture = pictureSize.value
    const shown = effectiveScaleMode.value === 'actual' ? picture : fittedSize.value

    if (source && box && picture && shown) {
      const scale = shown.width / picture.width
      return {
        position: 'absolute',
        width: `${Math.max(1, Math.round(source.width * scale))}px`,
        height: `${Math.max(1, Math.round(source.height * scale))}px`,
        left: `${-Math.round(box.x * source.width * scale)}px`,
        top: `${-Math.round(box.y * source.height * scale)}px`,
        transform: `rotate(${rotation.value}deg)`,
      }
    }

    const size = shown
    const quarterTurn = hasQuarterTurn.value

    return {
      width: size ? `${quarterTurn ? size.height : size.width}px` : '100%',
      height: size ? `${quarterTurn ? size.width : size.height}px` : '100%',
      transform: `rotate(${rotation.value}deg)`,
    }
  })

  function updateSourceSize(width: number, height: number) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return

    const nextSize = { width: Math.round(width), height: Math.round(height) }
    if (sourceSize.value?.width === nextSize.width && sourceSize.value.height === nextSize.height) return
    sourceSize.value = nextSize
  }

  function clearSourceSize() {
    sourceSize.value = null
  }

  function setScaleMode(mode: VideoScaleMode) {
    if (mode === 'actual' && !sourceSizeAvailable.value) return
    scaleMode.value = mode
  }

  watch(
    [effectiveScaleMode, () => sourceSize.value?.width, () => sourceSize.value?.height],
    async ([mode]) => {
      if (mode !== 'actual') return
      await nextTick()
      workspaceRef.value?.scrollTo({ left: 0, top: 0 })
    },
  )

  return {
    workspaceRef,
    scaleMode,
    sourceSize,
    sourceSizeAvailable,
    stageClass,
    containerStyle,
    contentStyle,
    cropBox,
    updateSourceSize,
    clearSourceSize,
    setScaleMode,
  }
}
