import { useEffect, useRef, useState } from 'react'
import {
  buildCellModel,
  buildWaterModel,
  createGlassMatcap,
  createStudioMatcap,
  disposeObject3D,
} from './scienceModels'

function SpecimenFallback() {
  return (
    <svg className="specimen-fallback" viewBox="0 0 260 220" fill="none" aria-hidden="true">
      <polygon
        points="130,22 204,64 204,148 130,190 56,148 56,64"
        fill="#d7e8dc"
        stroke="#1b6e4e"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polygon
        points="130,38 190,72 190,140 130,174 70,140 70,72"
        fill="#eff6f0"
        stroke="#5ca07d"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <ellipse cx="106" cy="112" rx="30" ry="42" transform="rotate(-18 106 112)" fill="#9fd3e8" opacity="0.8" />
      <circle cx="154" cy="88" r="24" fill="#a26079" opacity="0.85" />
      <circle cx="157" cy="85" r="9" fill="#5c2c40" />
      <ellipse cx="156" cy="136" rx="18" ry="9" transform="rotate(-24 156 136)" fill="#268254" />
      <ellipse cx="88" cy="70" rx="16" ry="8" transform="rotate(32 88 70)" fill="#268254" />
    </svg>
  )
}

export default function HeroSpecimen({ labels, onOpenLab }) {
  const canvasHostRef = useRef(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    const host = canvasHostRef.current
    if (!host) return undefined

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let cancelled = false
    let cleanup = () => {}

    const init = async () => {
      try {
        const THREE = await import('three')
        if (cancelled) return

        const renderer = new THREE.WebGLRenderer({
          alpha: false,
          antialias: true,
          powerPreference: 'high-performance',
        })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0))
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.toneMapping = THREE.NoToneMapping

        const scene = new THREE.Scene()
        scene.background = new THREE.Color(0xedf3ee)

        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30)
        camera.position.set(0.18, 2.35, 4.95)
        camera.lookAt(0, -0.05, 0)

        const matcaps = {
          studio: createStudioMatcap(THREE),
          glass: createGlassMatcap(THREE),
        }
        const rig = new THREE.Group()
        scene.add(rig)

        const cell = buildCellModel(THREE, matcaps)
        cell.group.scale.setScalar(0.86)
        cell.group.position.set(-0.18, 0.02, 0)
        cell.group.rotation.set(0.18, -0.35, 0.08)
        rig.add(cell.group)

        const water = buildWaterModel(THREE, matcaps)
        water.group.scale.setScalar(0.36)
        water.group.position.set(1.22, -0.78, 0.85)
        water.group.rotation.set(-0.15, -0.4, 0.25)
        rig.add(water.group)

        renderer.compile(scene, camera)
        host.appendChild(renderer.domElement)
        renderer.domElement.setAttribute('aria-hidden', 'true')

        let inView = true
        let raf = 0
        let lastDraw = 0
        const startTime = performance.now()

        const resize = () => {
          const width = Math.max(host.clientWidth, 1)
          const height = Math.max(host.clientHeight, 1)
          camera.aspect = width / height
          camera.updateProjectionMatrix()
          renderer.setSize(width, height)
          renderer.render(scene, camera)
        }

        const renderFrame = now => {
          raf = 0
          if (!inView || document.hidden) return
          if (!reducedQuery.matches && now - lastDraw < 42) {
            raf = window.requestAnimationFrame(renderFrame)
            return
          }
          lastDraw = now
          const elapsed = (now - startTime) * 0.001
          if (!reducedQuery.matches) {
            cell.group.rotation.y = -0.35 + Math.sin(elapsed * 0.45) * 0.24
            cell.group.position.y = 0.02 + Math.sin(elapsed * 0.8) * 0.06
            cell.animate(elapsed)

            water.group.rotation.y = -0.4 + elapsed * 0.42
            water.group.position.y = -0.78 + Math.cos(elapsed * 1.1) * 0.07
            water.animate(elapsed)
          }
          renderer.render(scene, camera)
          if (!reducedQuery.matches) raf = window.requestAnimationFrame(renderFrame)
        }

        const startLoop = () => {
          if (!raf && inView && !document.hidden) raf = window.requestAnimationFrame(renderFrame)
        }
        const stopLoop = () => {
          if (raf) window.cancelAnimationFrame(raf)
          raf = 0
        }

        const observer = new IntersectionObserver(
          entries => {
            inView = entries[0]?.isIntersecting ?? true
            if (inView) startLoop()
            else stopLoop()
          },
          { threshold: 0.05 },
        )
        observer.observe(host)

        const resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(host)

        const onVisibility = () => {
          if (document.hidden) stopLoop()
          else startLoop()
        }
        const onMotionChange = () => {
          if (reducedQuery.matches) {
            stopLoop()
            renderer.render(scene, camera)
          } else {
            startLoop()
          }
        }
        document.addEventListener('visibilitychange', onVisibility)
        reducedQuery.addEventListener('change', onMotionChange)

        resize()
        setStatus('ready')
        startLoop()

        cleanup = () => {
          stopLoop()
          observer.disconnect()
          resizeObserver.disconnect()
          document.removeEventListener('visibilitychange', onVisibility)
          reducedQuery.removeEventListener('change', onMotionChange)
          disposeObject3D(cell.group)
          disposeObject3D(water.group)
          matcaps.studio.dispose()
          matcaps.glass.dispose()
          renderer.dispose()
          renderer.domElement.remove()
        }
      } catch {
        if (!cancelled) setStatus('fallback')
      }
    }

    init()

    return () => {
      cancelled = true
      cleanup()
    }
  }, [])

  return (
    <div className="hero-specimen">
      <div className="specimen-canvas-wrap" ref={canvasHostRef}>
        {status !== 'ready' && <SpecimenFallback />}
      </div>

      <span className="specimen-pin specimen-pin-nucleus" aria-hidden="true">
        <span className="specimen-dot" />
        {labels.pins[0]}
      </span>
      <span className="specimen-pin specimen-pin-chloro" aria-hidden="true">
        <span className="specimen-dot" />
        {labels.pins[1]}
      </span>
      <span className="specimen-pin specimen-pin-water" aria-hidden="true">
        <span className="specimen-dot specimen-dot-ochre" />
        {labels.pins[2]}
      </span>

      <a
        href="#science"
        className="specimen-link"
        onClick={() => {
          onOpenLab?.('cell')
        }}
      >
        <span>{labels.cta}</span>
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </div>
  )
}
