import { useEffect, useRef, useState } from 'react'

export function useViewportFill<T extends HTMLElement>(bottomGap = 24) {
  const ref = useRef<T>(null)
  const [height, setHeight] = useState<number | undefined>(undefined)
  const last = useRef({ top: -1, viewport: -1 })

  useEffect(() => {
    const element = ref.current
    if (!element) return

    function compute() {
      const top = element!.getBoundingClientRect().top
      const viewport = window.innerHeight
      if (Math.abs(top - last.current.top) < 0.5 && viewport === last.current.viewport) return
      last.current = { top, viewport }
      setHeight(Math.max(360, viewport - top - bottomGap))
    }

    compute()
    window.addEventListener('resize', compute)

    const observer = new ResizeObserver(compute)
    observer.observe(document.body)

    return () => {
      window.removeEventListener('resize', compute)
      observer.disconnect()
    }
  }, [bottomGap])

  return { ref, height }
}