import { useCallback, useRef, type PointerEvent as ReactPointerEvent, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

interface SliderProps {
  id?: string
  min: number
  max: number
  step?: number
  value: number
  onChange: (value: number) => void
  ariaLabel: string
  ariaValueText?: string
  disabled?: boolean
  className?: string
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function snap(value: number, min: number, step: number) {
  const steps = Math.round((value - min) / step)
  return min + steps * step
}

export function Slider({
  id,
  min,
  max,
  step = 1,
  value,
  onChange,
  ariaLabel,
  ariaValueText,
  disabled = false,
  className,
}: SliderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)

  const percent = max === min ? 0 : ((clamp(value, min, max) - min) / (max - min)) * 100

  const commitFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current
      if (!track) return

      const rect = track.getBoundingClientRect()
      if (rect.width === 0) return

      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
      const raw = min + ratio * (max - min)
      const next = clamp(snap(raw, min, step), min, max)

      if (next !== value) onChange(next)
    },
    [max, min, onChange, step, value],
  )

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (disabled) return
    event.currentTarget.setPointerCapture(event.pointerId)
    draggingRef.current = true
    commitFromClientX(event.clientX)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current || disabled) return
    commitFromClientX(event.clientX)
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return

    const bigStep = step * 10
    let next: number | null = null

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = value + step
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        next = value - step
        break
      case 'PageUp':
        next = value + bigStep
        break
      case 'PageDown':
        next = value - bigStep
        break
      case 'Home':
        next = min
        break
      case 'End':
        next = max
        break
      default:
        return
    }

    event.preventDefault()
    onChange(clamp(next, min, max))
  }

  return (
    <div
      id={id}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={ariaValueText}
      aria-disabled={disabled || undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative flex h-5 w-full touch-none items-center select-none',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className,
      )}
    >
      <div ref={trackRef} className="relative mx-2 h-1.5 w-[calc(100%-1rem)] rounded-full bg-track">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-brand-strong"
          style={{ width: `${percent}%` }}
        />
        <div
          className={cn(
            'absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-strong bg-background',
            'transition-[box-shadow,transform] duration-150 ease-out',
            'group-hover:scale-110',
            'group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background',
          )}
          style={{ left: `${percent}%` }}
        />
      </div>
    </div>
  )
}

interface RangeSliderProps {
  min: number
  max: number
  step?: number
  value: [number, number]
  ariaLabels: [string, string]
  onChange: (value: [number, number]) => void
  disabled?: boolean
  className?: string
}

export function RangeSlider({
  min,
  max,
  step = 1,
  value,
  ariaLabels,
  onChange,
  disabled = false,
  className,
}: RangeSliderProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const activeIndexRef = useRef<0 | 1 | null>(null)
  const [lo, hi] = value

  const percent = (value: number) =>
    max === min ? 0 : ((clamp(value, min, max) - min) / (max - min)) * 100

  const commitFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current
      const index = activeIndexRef.current
      if (!track || index === null) return

      const rect = track.getBoundingClientRect()
      if (rect.width === 0) return

      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
      const raw = min + ratio * (max - min)
      const next = clamp(snap(raw, min, step), min, max)
      const nextValue: [number, number] =
        index === 0 ? [Math.min(next, hi), hi] : [lo, Math.max(next, lo)]

      if (nextValue[0] !== lo || nextValue[1] !== hi) onChange(nextValue)
    },
    [hi, lo, max, min, onChange, step],
  )

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (disabled) return
    const track = trackRef.current
    if (!track) return

    const rect = track.getBoundingClientRect()
    const ratio = clamp((event.clientX - rect.left) / rect.width, 0, 1)
    const target = min + ratio * (max - min)
    activeIndexRef.current = Math.abs(target - lo) <= Math.abs(target - hi) ? 0 : 1

    event.currentTarget.setPointerCapture(event.pointerId)
    commitFromClientX(event.clientX)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (activeIndexRef.current === null || disabled) return
    commitFromClientX(event.clientX)
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    activeIndexRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handleThumbKeyDown(index: 0 | 1) {
    return (event: KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return
      const current = index === 0 ? lo : hi
      const bigStep = step * 10
      let next: number | null = null

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          next = current + step
          break
        case 'ArrowLeft':
        case 'ArrowDown':
          next = current - step
          break
        case 'PageUp':
          next = current + bigStep
          break
        case 'PageDown':
          next = current - bigStep
          break
        case 'Home':
          next = index === 0 ? min : lo
          break
        case 'End':
          next = index === 0 ? hi : max
          break
        default:
          return
      }

      event.preventDefault()
      if (index === 0) onChange([clamp(next, min, hi), hi])
      else onChange([lo, clamp(next, lo, max)])
    }
  }

  return (
    <div
      ref={rootRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={cn(
        'group relative flex h-5 w-full touch-none items-center select-none',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className,
      )}
    >
      <div ref={trackRef} className="relative mx-2 h-1.5 w-[calc(100%-1rem)] rounded-full bg-track">
        <div
          className="absolute inset-y-0 rounded-full bg-brand-strong"
          style={{ left: `${percent(lo)}%`, width: `${percent(hi) - percent(lo)}%` }}
        />
        {([0, 1] as const).map((index) => {
          const thumbValue = index === 0 ? lo : hi
          return (
            <div
              key={index}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-label={ariaLabels[index]}
              aria-valuemin={index === 0 ? min : lo}
              aria-valuemax={index === 0 ? hi : max}
              aria-valuenow={thumbValue}
              aria-disabled={disabled || undefined}
              onKeyDown={handleThumbKeyDown(index)}
              className={cn(
                'absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-strong bg-background',
                'transition-[box-shadow,transform] duration-150 ease-out',
                'group-hover:scale-110',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none',
              )}
              style={{ left: `${percent(thumbValue)}%` }}
            />
          )
        })}
      </div>
    </div>
  )
}
