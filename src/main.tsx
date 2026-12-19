import { render } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { useMutative } from 'use-mutative'
import { createScene } from './scene'
import '@unocss/reset/tailwind.css'
import 'virtual:uno.css'
import './style.css'

function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createScene> | null>(null)
  const [state, update] = useMutative({
    paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
    sunset: false,
    unavailable: false,
  })

  useEffect(() => {
    const element = canvas.current!
    if (!element.getContext('webgl2', { antialias: false })) {
      update((draft) => {
        draft.unavailable = true
      })
      return
    }
    scene.current = createScene(element)
    return () => scene.current?.dispose()
  }, [])
  useEffect(() => scene.current?.setPaused(state.paused), [state.paused])
  useEffect(() => scene.current?.setSunset(state.sunset), [state.sunset])

  return (
    <main class="fixed inset-0 mx-auto overflow-hidden">
      <canvas ref={canvas} class="absolute inset-0 touch-none" aria-label="春日石塔庭院" />
      {state.unavailable ? (
        <p role="alert">此场景需要 WebGL 2 支持</p>
      ) : (
        <nav class="absolute flex gap-3" aria-label="场景控制">
          <button
            aria-label="暮色"
            aria-pressed={state.sunset}
            onClick={() =>
              update((draft) => {
                draft.sunset = !draft.sunset
              })
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            >
              {state.sunset ? (
                <path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              )}
            </svg>
          </button>
          <button
            aria-label={state.paused ? '继续' : '暂停'}
            onClick={() =>
              update((draft) => {
                draft.paused = !draft.paused
              })
            }
          >
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d={state.paused ? 'M6 3L21 12L6 21Z' : 'M5 4h5v16H5zM14 4h5v16h-5z'} />
            </svg>
          </button>
        </nav>
      )}
    </main>
  )
}
render(<App />, document.getElementById('app')!)
