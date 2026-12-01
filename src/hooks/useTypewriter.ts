import { useEffect, useState } from "react"

/** Types `text` out one character at a time with a little human jitter. Off: returns the full text. */
export function useTypewriter(text: string, enabled: boolean, startDelay = 180) {
  const [typed, setTyped] = useState(enabled ? "" : text)

  useEffect(() => {
    if (!enabled) {
      setTyped(text)
      return
    }
    let i = 0
    let timer = 0
    const tick = () => {
      i += 1
      setTyped(text.slice(0, i))
      if (i < text.length) timer = window.setTimeout(tick, 38 + Math.random() * 40)
    }
    setTyped("")
    timer = window.setTimeout(tick, startDelay)
    return () => window.clearTimeout(timer)
  }, [text, enabled, startDelay])

  return typed
}
