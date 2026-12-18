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
  const [state, update] = useMutative({ paused: false, taps: 0 })

  useEffect(() => {
    scene.current = createScene(canvas.current!)
    return () => scene.current?.dispose()
  }, [])
  useEffect(() => scene.current?.setPaused(state.paused), [state.paused])

  return (
    <main class="fixed inset-0">
      <canvas ref={canvas} class="absolute inset-0 touch-none" aria-label="星球场景"
        onPointerDown={event => {
          if (!state.paused && event.isPrimary && event.button === 0)
            update(draft => { draft.taps++ })
        }}
      />
      <section class="hud absolute inset-0 flex flex-col justify-between pointer-events-none">
        <header class="flex items-center justify-between">
          <strong class="tracking-[.25em]">ORBIT <span class="text-cyan-300">01</span></strong>
          <button class="pointer-events-auto w-12 h-12 rounded-full grid place-items-center"
            aria-label={state.paused ? '继续' : '暂停'}
            onClick={() => update(draft => { draft.paused = !draft.paused })}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d={state.paused ? 'M5 2L18 10L5 18Z' : 'M4 3h4v14H4zM12 3h4v14h-4z'} />
            </svg>
          </button>
        </header>
        <footer class="text-center text-sm tracking-widest">
          <output class="block font-mono text-3xl text-cyan-200 mb-2">
            {String(state.taps).padStart(3, '0')}
          </output>
          {state.paused ? '已暂停' : '点击屏幕计数'}
        </footer>
      </section>
    </main>
  )
}

render(<App />, document.getElementById('app')!)
