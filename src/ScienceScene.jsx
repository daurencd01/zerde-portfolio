import { useEffect, useId, useRef, useState } from 'react'
import {
  buildCellModel,
  buildDnaModel,
  buildWaterModel,
  createGlassMatcap,
  createStudioMatcap,
  disposeObject3D,
} from './scienceModels'

const MODEL_IDS = ['cell', 'water', 'dna']
const MODEL_BUILDERS = {
  water: buildWaterModel,
  cell: buildCellModel,
  dna: buildDnaModel,
}

const MIN_ZOOM = 0.78
const MAX_ZOOM = 2.15
const ZOOM_STEP = 0.28

function DragIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 3v14M3 10h14M10 3l-2 2M10 3l2 2M10 17l-2-2M10 17l2-2M3 10l2-2M3 10l2 2M17 10l-2-2M17 10l-2 2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function MicroscopeReticle() {
  return (
    <svg className="lab-reticle" viewBox="0 0 420 420" fill="none" aria-hidden="true">
      <circle className="reticle-outer" cx="210" cy="210" r="168" stroke="currentColor" strokeWidth="1" strokeDasharray="8 10" />
      <circle className="reticle-inner" cx="210" cy="210" r="118" stroke="currentColor" strokeWidth="0.9" strokeDasharray="24 14 4 14" />
      <g stroke="currentColor" strokeWidth="1" opacity="0.55">
        <line x1="210" y1="22" x2="210" y2="38" />
        <line x1="210" y1="382" x2="210" y2="398" />
        <line x1="22" y1="210" x2="38" y2="210" />
        <line x1="382" y1="210" x2="398" y2="210" />
      </g>
    </svg>
  )
}

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    if (!ext) return false
    const name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
    return /SwiftShader|llvmpipe|WARP|Basic Render|Software/i.test(name)
  } catch {
    return false
  }
}

export default function ScienceScene({ labels, preferredMode }) {
  const lab = labels.scienceLab
  const [mode, setMode] = useState('cell')
  const [selectedPart, setSelectedPart] = useState(lab.models.cell.defaultPart)
  const [showLabels, setShowLabels] = useState(true)
  const [playing, setPlaying] = useState(true)
  const [status, setStatus] = useState('loading')
  const [zoomLevel, setZoomLevel] = useState(1)
  const [reducedMotion, setReducedMotion] = useState(false)

  const frameRef = useRef(null)
  const sceneCtxRef = useRef(null)
  const pinElsRef = useRef({})
  const pinPosCacheRef = useRef({})
  const modeRef = useRef(mode)
  const playingRef = useRef(true)
  const reducedMotionRef = useRef(false)
  const showLabelsRef = useRef(true)
  const selectedPartRef = useRef(selectedPart)
  const descriptionId = useId()

  useEffect(() => {
    if (preferredMode && MODEL_BUILDERS[preferredMode]) {
      setMode(preferredMode)
    }
  }, [preferredMode])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setReducedMotion(query.matches)
      reducedMotionRef.current = query.matches
    }
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    playingRef.current = playing && !reducedMotion
    sceneCtxRef.current?.requestRender()
  }, [playing, reducedMotion])

  useEffect(() => {
    showLabelsRef.current = showLabels
    sceneCtxRef.current?.updatePins(true)
  }, [showLabels])

  useEffect(() => {
    selectedPartRef.current = selectedPart
    const ctx = sceneCtxRef.current
    if (ctx) {
      ctx.models[modeRef.current]?.highlight(selectedPart)
      ctx.requestRender()
    }
  }, [selectedPart])

  useEffect(() => {
    const modelMeta = lab.models[mode]
    if (!modelMeta.parts[selectedPartRef.current]) {
      setSelectedPart(modelMeta.defaultPart)
    }
  }, [lab, mode])

  // Initialize ONE opaque dual-MatCap WebGLRenderer + 1:1 drag + pinch/button zoom
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return undefined
    let cancelled = false
    let cleanup = () => {}

    const setup = async () => {
      try {
        const THREE = await import('three')
        if (cancelled) return

        const renderer = new THREE.WebGLRenderer({
          alpha: false,
          antialias: true,
          powerPreference: 'high-performance',
        })
        const isSoftware = detectSoftwareRenderer(renderer.getContext())
        const baseDpr = isSoftware ? 0.9 : Math.min(window.devicePixelRatio || 1, 1.35)
        const dragLowDpr = 0.78
        let currentDpr = baseDpr
        let emaRenderMs = isSoftware ? 28 : 4

        renderer.setPixelRatio(currentDpr)
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.toneMapping = THREE.NoToneMapping
        renderer.domElement.setAttribute('aria-hidden', 'true')
        frame.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        scene.background = new THREE.Color(0xeef3ec)

        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30)
        const matcaps = {
          studio: createStudioMatcap(THREE),
          glass: createGlassMatcap(THREE),
        }
        const modelRoot = new THREE.Group()
        scene.add(modelRoot)

        const models = {}
        MODEL_IDS.forEach(id => {
          const entry = MODEL_BUILDERS[id](THREE, matcaps)
          entry.group.rotation.set(
            entry.initialRotation[0],
            entry.initialRotation[1],
            entry.initialRotation[2],
          )
          entry.group.visible = id === modeRef.current
          modelRoot.add(entry.group)
          models[id] = entry
        })

        renderer.compile(scene, camera)

        const initialEntry = models[modeRef.current]
        const baseCamVec = new THREE.Vector3(
          initialEntry.cameraPos[0],
          initialEntry.cameraPos[1],
          initialEntry.cameraPos[2],
        )
        let currentZoom = 1
        let targetZoom = 1
        camera.position.copy(baseCamVec)
        camera.lookAt(0, 0, 0)
        initialEntry.highlight(selectedPartRef.current)

        const raycaster = new THREE.Raycaster()
        const pointer = new THREE.Vector2()
        const projVec = new THREE.Vector3()
        let viewportW = Math.max(frame.clientWidth, 1)
        let viewportH = Math.max(frame.clientHeight, 1)

        // Direct 1:1 drag + pinch zoom state
        const activePointers = new Map()
        let pinchStartDist = 0
        let pinchStartZoom = 1
        let rotX = 0
        let rotY = 0
        let velX = 0
        let velY = 0
        let userDragging = false
        let downX = 0
        let downY = 0
        let lastX = 0
        let lastY = 0
        let resetActive = false
        const transition = { scale: 1, start: 0 }
        let inView = true
        let raf = 0
        let prevNow = performance.now()
        const startTime = prevNow

        const applyDpr = nextDpr => {
          if (Math.abs(currentDpr - nextDpr) < 0.01) return
          currentDpr = nextDpr
          renderer.setPixelRatio(currentDpr)
          renderer.setSize(viewportW, viewportH, false)
        }

        const updatePins = (force = false) => {
          if (!showLabelsRef.current) return
          const activeModel = models[modeRef.current]
          if (!activeModel) return
          activeModel.group.updateMatrixWorld()
          const padX = Math.min(48, viewportW * 0.15)
          const padY = 24

          Object.entries(activeModel.anchors).forEach(([partId, localPos]) => {
            const el = pinElsRef.current[partId]
            if (!el) return
            projVec.copy(localPos)
            activeModel.group.localToWorld(projVec)
            projVec.project(camera)
            const rawX = (projVec.x * 0.5 + 0.5) * viewportW
            const rawY = (-projVec.y * 0.5 + 0.5) * viewportH
            const x = Math.min(Math.max(rawX, padX), viewportW - padX)
            const y = Math.min(Math.max(rawY, padY), viewportH - padY)

            const prev = pinPosCacheRef.current[partId]
            if (force || !prev || Math.abs(prev.x - x) >= 1 || Math.abs(prev.y - y) >= 1) {
              pinPosCacheRef.current[partId] = { x, y }
              el.style.transform = `translate3d(${x.toFixed(0)}px, ${y.toFixed(0)}px, 0)`
            }
          })
        }

        const renderOnce = (forcePins = false) => {
          const t0 = performance.now()
          renderer.render(scene, camera)
          emaRenderMs = emaRenderMs * 0.85 + (performance.now() - t0) * 0.15
          updatePins(forcePins)
        }

        const tick = now => {
          raf = 0
          if (!inView || document.hidden) return
          const dt = Math.min((now - prevNow) * 0.001, 0.05)
          prevNow = now
          const elapsed = (now - startTime) * 0.001
          let needsNext = false

          if (transition.scale < 0.999) {
            const progress = Math.min((now - transition.start) / 300, 1)
            const eased = 1 - Math.pow(2, -10 * progress)
            transition.scale = 0.86 + 0.14 * eased
            modelRoot.scale.setScalar(transition.scale)
            if (progress < 1) needsNext = true
            else transition.scale = 1
          }

          // Smooth zoom interpolation along camera direction
          if (Math.abs(targetZoom - currentZoom) > 0.003) {
            const zLerp = Math.min(dt * 11, 0.35)
            currentZoom += (targetZoom - currentZoom) * zLerp
            camera.position.copy(baseCamVec).multiplyScalar(1 / currentZoom)
            camera.lookAt(0, 0, 0)
            needsNext = true
          } else if (currentZoom !== targetZoom) {
            currentZoom = targetZoom
            camera.position.copy(baseCamVec).multiplyScalar(1 / currentZoom)
            camera.lookAt(0, 0, 0)
          }

          if (resetActive) {
            const lerpFactor = Math.min(dt * 9, 0.35)
            rotX += (0 - rotX) * lerpFactor
            rotY += (0 - rotY) * lerpFactor
            velX = 0
            velY = 0
            if (Math.abs(rotX) < 0.004 && Math.abs(rotY) < 0.004) {
              rotX = 0
              rotY = 0
              resetActive = false
            } else {
              needsNext = true
            }
          } else if (!userDragging) {
            if (Math.abs(velX) > 0.0004 || Math.abs(velY) > 0.0004) {
              rotY += velY
              rotX = Math.max(-1.15, Math.min(1.15, rotX + velX))
              const decay = Math.pow(0.88, dt * 60)
              velX *= decay
              velY *= decay
              needsNext = true
            } else {
              velX = 0
              velY = 0
            }
          }

          const activeModel = models[modeRef.current]
          if (!userDragging && playingRef.current && !reducedMotionRef.current && activeModel) {
            activeModel.animate(elapsed)
            rotY += dt * 0.16
            needsNext = true
          }

          modelRoot.rotation.set(rotX, rotY, 0)

          const shouldDropDpr = (userDragging || Math.abs(velY) > 0.002) && (isSoftware || emaRenderMs > 18)
          applyDpr(shouldDropDpr ? dragLowDpr : baseDpr)

          renderOnce(false)
          if (needsNext || userDragging) raf = window.requestAnimationFrame(tick)
        }

        const requestRender = () => {
          if (!raf && inView && !document.hidden) {
            prevNow = performance.now()
            raf = window.requestAnimationFrame(tick)
          }
        }
        const stopLoop = () => {
          if (raf) window.cancelAnimationFrame(raf)
          raf = 0
        }

        const getPinchDistance = () => {
          const pts = [...activePointers.values()]
          if (pts.length < 2) return 0
          return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
        }

        const canvas = renderer.domElement

        const onPointerDown = event => {
          if (event.pointerType === 'mouse' && event.button !== 0) return
          activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
          canvas.setPointerCapture?.(event.pointerId)

          if (activePointers.size === 2) {
            pinchStartDist = getPinchDistance()
            pinchStartZoom = targetZoom
            userDragging = false
            return
          }

          userDragging = true
          resetActive = false
          velX = 0
          velY = 0
          downX = event.clientX
          downY = event.clientY
          lastX = event.clientX
          lastY = event.clientY
          requestRender()
        }

        const onPointerMove = event => {
          if (!activePointers.has(event.pointerId)) return
          activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })

          if (activePointers.size === 2 && pinchStartDist > 0) {
            const dist = getPinchDistance()
            const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, pinchStartZoom * (dist / pinchStartDist)))
            targetZoom = nextZoom
            setZoomLevel(Number(nextZoom.toFixed(2)))
            requestRender()
            return
          }

          if (!userDragging) return
          const dx = event.clientX - lastX
          const dy = event.clientY - lastY
          lastX = event.clientX
          lastY = event.clientY

          const dRotY = dx * 0.0085
          const dRotX = dy * 0.0065
          rotY += dRotY
          rotX = Math.max(-1.15, Math.min(1.15, rotX + dRotX))
          velY = dRotY * 0.72
          velX = dRotX * 0.72
          modelRoot.rotation.set(rotX, rotY, 0)
          requestRender()
        }

        const onPointerUp = event => {
          if (!activePointers.has(event.pointerId)) return
          const wasSingleTap =
            activePointers.size === 1 &&
            userDragging &&
            Math.hypot(event.clientX - downX, event.clientY - downY) < 6

          activePointers.delete(event.pointerId)
          if (canvas.hasPointerCapture?.(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId)
          }
          if (activePointers.size < 2) pinchStartDist = 0
          if (activePointers.size === 0) userDragging = false

          if (wasSingleTap) {
            const activeModel = models[modeRef.current]
            if (activeModel) {
              const rect = canvas.getBoundingClientRect()
              pointer.set(
                ((event.clientX - rect.left) / rect.width) * 2 - 1,
                -((event.clientY - rect.top) / rect.height) * 2 + 1,
              )
              raycaster.setFromCamera(pointer, camera)
              const hits = raycaster.intersectObject(activeModel.group, true)
              const matched = hits.find(hit => hit.object?.userData?.partId)
              if (matched) setSelectedPart(matched.object.userData.partId)
            }
          }
          requestRender()
        }

        canvas.addEventListener('pointerdown', onPointerDown)
        canvas.addEventListener('pointermove', onPointerMove)
        canvas.addEventListener('pointerup', onPointerUp)
        canvas.addEventListener('pointercancel', onPointerUp)

        const resize = () => {
          viewportW = Math.max(frame.clientWidth, 1)
          viewportH = Math.max(frame.clientHeight, 1)
          camera.aspect = viewportW / viewportH
          camera.updateProjectionMatrix()
          renderer.setSize(viewportW, viewportH, false)
          pinPosCacheRef.current = {}
          renderOnce(true)
        }
        const resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(frame)

        const viewObserver = new IntersectionObserver(
          entries => {
            inView = entries[0]?.isIntersecting ?? true
            if (inView) requestRender()
            else stopLoop()
          },
          { threshold: 0.05 },
        )
        viewObserver.observe(frame)

        const onVisibility = () => {
          if (document.hidden) stopLoop()
          else requestRender()
        }
        document.addEventListener('visibilitychange', onVisibility)

        sceneCtxRef.current = {
          models,
          requestRender,
          updatePins,
          setZoom(nextZoom) {
            const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom))
            targetZoom = clamped
            setZoomLevel(Number(clamped.toFixed(2)))
            requestRender()
          },
          zoomBy(delta) {
            this.setZoom(targetZoom + delta)
          },
          switchModel(nextId, partId) {
            MODEL_IDS.forEach(id => {
              models[id].group.visible = id === nextId
            })
            const targetModel = models[nextId]
            baseCamVec.set(
              targetModel.cameraPos[0],
              targetModel.cameraPos[1],
              targetModel.cameraPos[2],
            )
            currentZoom = 1
            targetZoom = 1
            setZoomLevel(1)
            rotX = 0
            rotY = 0
            velX = 0
            velY = 0
            resetActive = false
            modelRoot.rotation.set(0, 0, 0)
            camera.position.copy(baseCamVec)
            camera.lookAt(0, 0, 0)
            targetModel.highlight(partId)
            pinPosCacheRef.current = {}
            if (reducedMotionRef.current) {
              transition.scale = 1
              modelRoot.scale.setScalar(1)
            } else {
              transition.scale = 0.86
              transition.start = performance.now()
              modelRoot.scale.setScalar(0.86)
            }
            renderOnce(true)
            requestRender()
          },
          resetCamera() {
            resetActive = true
            targetZoom = 1
            setZoomLevel(1)
            requestRender()
          },
          rotateBy(deltaRad) {
            resetActive = false
            velY = 0
            velX = 0
            rotY += deltaRad
            modelRoot.rotation.set(rotX, rotY, 0)
            renderOnce(true)
            requestRender()
          },
        }

        resize()
        setStatus('ready')
        requestRender()

        cleanup = () => {
          stopLoop()
          viewObserver.disconnect()
          resizeObserver.disconnect()
          document.removeEventListener('visibilitychange', onVisibility)
          canvas.removeEventListener('pointerdown', onPointerDown)
          canvas.removeEventListener('pointermove', onPointerMove)
          canvas.removeEventListener('pointerup', onPointerUp)
          canvas.removeEventListener('pointercancel', onPointerUp)
          MODEL_IDS.forEach(id => disposeObject3D(models[id].group))
          matcaps.studio.dispose()
          matcaps.glass.dispose()
          renderer.dispose()
          canvas.remove()
          sceneCtxRef.current = null
        }
      } catch {
        if (!cancelled) setStatus('fallback')
      }
    }

    const loadObserver = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          loadObserver.disconnect()
          setup()
        }
      },
      { rootMargin: '350px' },
    )
    loadObserver.observe(frame)

    return () => {
      cancelled = true
      loadObserver.disconnect()
      cleanup()
    }
  }, [])

  useEffect(() => {
    modeRef.current = mode
    const modelMeta = lab.models[mode]
    const nextPart = modelMeta.defaultPart
    setSelectedPart(nextPart)
    selectedPartRef.current = nextPart
    pinPosCacheRef.current = {}

    if (status === 'ready' && sceneCtxRef.current) {
      sceneCtxRef.current.switchModel(mode, nextPart)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, status])

  useEffect(() => {
    if (status !== 'ready' || !sceneCtxRef.current) return undefined
    const frame = window.requestAnimationFrame(() => {
      sceneCtxRef.current?.updatePins(true)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [mode, status, showLabels])

  const activeTabIndex = Math.max(0, lab.tabs.findIndex(tab => tab.id === mode))
  const modelMeta = lab.models[mode]
  const activePartMeta = modelMeta.parts[selectedPart] || modelMeta.parts[modelMeta.defaultPart]

  return (
    <div className="science-layout">
      <div className="science-copy" data-reveal>
        <div className="science-header">
          <span className="section-index" aria-hidden="true">02 / 05</span>
          <h2 id="science-title">{labels.scienceTitle}</h2>
          <p className="science-lead">{labels.science}</p>
        </div>

        <div
          key={`${mode}-${selectedPart}`}
          className="specimen-info-card"
          aria-live="polite"
        >
          <span className="specimen-info-eyebrow">{lab.selectedEyebrow}</span>
          <h3>{activePartMeta.title}</h3>
          <p>{activePartMeta.description}</p>
        </div>

        <div className="specimen-chip-list" role="group" aria-label={modelMeta.title}>
          {Object.entries(modelMeta.parts).map(([partId, part]) => (
            <button
              key={partId}
              type="button"
              className={`specimen-chip ${partId === selectedPart ? 'is-active' : ''}`}
              aria-pressed={partId === selectedPart}
              onClick={() => setSelectedPart(partId)}
            >
              {part.pin}
            </button>
          ))}
        </div>

        <small className="science-badge">{lab.badge}</small>
      </div>

      <div className="science-viewer" data-reveal>
        <div
          className="science-tabs"
          role="tablist"
          aria-label={labels.scienceTitle}
          style={{ '--tab-index': activeTabIndex, '--tab-count': lab.tabs.length }}
        >
          <span className="science-tab-thumb" aria-hidden="true" />
          {lab.tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              className={mode === tab.id ? 'selected' : ''}
              aria-selected={mode === tab.id}
              onClick={() => setMode(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="science-frame"
          ref={frameRef}
          role="group"
          aria-label={modelMeta.title}
          aria-describedby={descriptionId}
        >
          <MicroscopeReticle />

          {status === 'ready' && (
            <div
              className="lab-labels-layer"
              style={{ opacity: showLabels ? 1 : 0 }}
              aria-hidden={!showLabels}
            >
              {Object.entries(modelMeta.parts).map(([partId, part]) => (
                <div
                  key={`${mode}-${partId}`}
                  className="lab-pin-anchor"
                  ref={el => {
                    if (el) pinElsRef.current[partId] = el
                    else delete pinElsRef.current[partId]
                  }}
                >
                  <button
                    type="button"
                    className={`lab-pin ${partId === selectedPart ? 'is-active' : ''}`}
                    aria-pressed={partId === selectedPart}
                    tabIndex={showLabels ? 0 : -1}
                    onClick={() => setSelectedPart(partId)}
                  >
                    {part.pin}
                  </button>
                </div>
              ))}
            </div>
          )}

          {status !== 'ready' && (
            <div className="science-placeholder">
              <strong>{mode === 'water' ? 'H₂O' : modelMeta.title}</strong>
              <span>{status === 'fallback' ? lab.fallbackModel : lab.loadingModel}</span>
              <small>{modelMeta.summary}</small>
            </div>
          )}
        </div>

        <span id={descriptionId} hidden>
          {modelMeta.summary}
          {status === 'fallback' ? ` ${lab.fallbackModel}` : ''}
        </span>

        <div className="science-controls">
          <span className="science-drag-hint">
            <DragIcon />
            {lab.dragHint}
          </span>
          <div className="science-buttons">
            <div className="science-icon-group">
              <button
                type="button"
                className="science-icon-btn"
                disabled={status !== 'ready'}
                aria-label={lab.rotateLeft}
                onClick={() => sceneCtxRef.current?.rotateBy(-0.42)}
              >
                ←
              </button>
              <button
                type="button"
                className="science-icon-btn"
                disabled={status !== 'ready'}
                aria-label={lab.rotateRight}
                onClick={() => sceneCtxRef.current?.rotateBy(0.42)}
              >
                →
              </button>
              <button
                type="button"
                className="science-icon-btn"
                disabled={status !== 'ready' || zoomLevel <= MIN_ZOOM + 0.01}
                aria-label={lab.zoomOut}
                onClick={() => sceneCtxRef.current?.zoomBy(-ZOOM_STEP)}
              >
                −
              </button>
              <button
                type="button"
                className="science-icon-btn"
                disabled={status !== 'ready' || zoomLevel >= MAX_ZOOM - 0.01}
                aria-label={lab.zoomIn}
                onClick={() => sceneCtxRef.current?.zoomBy(ZOOM_STEP)}
              >
                +
              </button>
            </div>
            <div className="science-action-group">
              <button
                type="button"
                disabled={status !== 'ready'}
                onClick={() => sceneCtxRef.current?.resetCamera()}
              >
                {lab.resetView}
              </button>
              <button
                type="button"
                disabled={status !== 'ready'}
                aria-pressed={showLabels}
                onClick={() => setShowLabels(value => !value)}
              >
                {showLabels ? lab.labelsOn : lab.labelsOff}
              </button>
              {!reducedMotion && (
                <button
                  type="button"
                  disabled={status !== 'ready'}
                  aria-pressed={playing}
                  onClick={() => setPlaying(value => !value)}
                >
                  {playing ? lab.pause : lab.play}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
