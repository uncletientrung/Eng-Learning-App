import { useEffect } from 'react'

export default function useSpeakingSpaceShortcut(onToggle, disabled) {
  useEffect(() => {
    if (disabled) return undefined

    const handleKeyDown = (event) => {
      if (
        event.code !== 'Space' ||
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        event.defaultPrevented ||
        (event.target instanceof Element &&
          event.target.closest('button, a, input, textarea, select, [contenteditable], [role="button"]'))
      ) {
        return
      }

      event.preventDefault()
      onToggle()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onToggle, disabled])
}
