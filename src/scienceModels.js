export function createStudioMatcap(THREE) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  const base = ctx.createRadialGradient(size * 0.36, size * 0.32, size * 0.04, size * 0.5, size * 0.5, size * 0.52)
  base.addColorStop(0.0, '#ffffff')
  base.addColorStop(0.28, '#ededed')
  base.addColorStop(0.68, '#b4bdb7')
  base.addColorStop(0.92, '#7a8881')
  base.addColorStop(1.0, '#a2bbb0')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)

  const key = ctx.createRadialGradient(size * 0.32, size * 0.27, 1, size * 0.32, size * 0.27, size * 0.22)
  key.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)')
  key.addColorStop(0.48, 'rgba(255, 255, 255, 0.28)')
  key.addColorStop(1.0, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = key
  ctx.fillRect(0, 0, size, size)

  const rim = ctx.createRadialGradient(size * 0.72, size * 0.76, 1, size * 0.72, size * 0.76, size * 0.34)
  rim.addColorStop(0.0, 'rgba(220, 244, 232, 0.48)')
  rim.addColorStop(1.0, 'rgba(220, 244, 232, 0)')
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

export function createGlassMatcap(THREE) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Soft translucent center with crisp luminous Fresnel rim for laboratory glass/membranes
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.5)
  grad.addColorStop(0.0, '#d8e4de')
  grad.addColorStop(0.45, '#b6cbc0')
  grad.addColorStop(0.76, '#eef7f2')
  grad.addColorStop(0.93, '#ffffff')
  grad.addColorStop(1.0, '#ffffff')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Sharp glass specular catchlight
  const spec = ctx.createRadialGradient(size * 0.3, size * 0.26, 1, size * 0.3, size * 0.26, size * 0.16)
  spec.addColorStop(0.0, 'rgba(255, 255, 255, 0.98)')
  spec.addColorStop(0.5, 'rgba(255, 255, 255, 0.45)')
  spec.addColorStop(1.0, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = spec
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

function createRoundedHexShape(THREE, rx, ry, cornerRatio = 0.22) {
  const vertices = Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 3) * index + Math.PI / 6
    return new THREE.Vector2(Math.cos(angle) * rx, Math.sin(angle) * ry)
  })
  const shape = new THREE.Shape()
  for (let i = 0; i < 6; i += 1) {
    const prev = vertices[(i + 5) % 6]
    const curr = vertices[i]
    const next = vertices[(i + 1) % 6]
    const p1 = new THREE.Vector2().lerpVectors(curr, prev, cornerRatio)
    const p2 = new THREE.Vector2().lerpVectors(curr, next, cornerRatio)
    if (i === 0) shape.moveTo(p1.x, p1.y)
    else shape.lineTo(p1.x, p1.y)
    shape.quadraticCurveTo(curr.x, curr.y, p2.x, p2.y)
  }
  shape.closePath()
  return shape
}

function tagPart(object, partId) {
  object.traverse(child => {
    child.userData.partId = partId
  })
  return object
}

function createColorHighlighter(THREE, entries) {
  const activeMix = new THREE.Color()
  return activePartId => {
    entries.forEach(({ material, partId, baseColor, highlightHex, mixAmount }) => {
      if (activePartId === partId) {
        activeMix.setHex(highlightHex)
        material.color.copy(baseColor).lerp(activeMix, mixAmount)
      } else {
        material.color.copy(baseColor)
      }
    })
  }
}

export function buildCellModel(THREE, matcaps) {
  const studio = matcaps.studio || matcaps
  const glass = matcaps.glass || studio
  const group = new THREE.Group()
  const highlightTargets = []
  const track = (material, partId, highlightHex, mixAmount = 0.38) => {
    highlightTargets.push({
      material,
      partId,
      baseColor: material.color.clone(),
      highlightHex,
      mixAmount,
    })
    return material
  }

  // 1) Layered Hexagonal Cell Wall (outer cellulose + inner plasma membrane)
  const outerShape = createRoundedHexShape(THREE, 1.76, 1.5, 0.22)
  const outerHole = createRoundedHexShape(THREE, 1.54, 1.29, 0.22)
  outerShape.holes.push(outerHole)

  const wallGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.055,
    bevelSegments: 2,
    curveSegments: 10,
  })
  wallGeo.center()

  const wallMat = track(
    new THREE.MeshMatcapMaterial({
      matcap: glass,
      color: 0x56a37d,
      transparent: true,
      opacity: 0.5,
      side: THREE.FrontSide,
    }),
    'wall',
    0x1d9664,
    0.45,
  )
  const wallMesh = new THREE.Mesh(wallGeo, wallMat)
  wallMesh.rotation.x = -Math.PI / 2
  tagPart(wallMesh, 'wall')
  group.add(wallMesh)

  // Inner plasma membrane lining (solid chamfered ring)
  const innerShape = createRoundedHexShape(THREE, 1.53, 1.28, 0.22)
  const innerHole = createRoundedHexShape(THREE, 1.44, 1.2, 0.22)
  innerShape.holes.push(innerHole)
  const membraneGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 8,
  })
  membraneGeo.center()
  const membraneMesh = new THREE.Mesh(
    membraneGeo,
    track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x2b7555 }), 'wall', 0x22b576, 0.4),
  )
  membraneMesh.rotation.x = -Math.PI / 2
  membraneMesh.position.y = -0.05
  tagPart(membraneMesh, 'wall')
  group.add(membraneMesh)

  const wallEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(wallGeo, 28),
    new THREE.LineBasicMaterial({ color: 0x165c40, transparent: true, opacity: 0.42 }),
  )
  wallEdges.rotation.x = -Math.PI / 2
  group.add(wallEdges)

  // Opaque cytoplasmic floor
  const floorGeo = new THREE.ExtrudeGeometry(createRoundedHexShape(THREE, 1.46, 1.22, 0.22), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 1,
    curveSegments: 8,
  })
  floorGeo.center()
  const floorMesh = new THREE.Mesh(
    floorGeo,
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xdceade }),
  )
  floorMesh.rotation.x = -Math.PI / 2
  floorMesh.position.y = -0.26
  tagPart(floorMesh, 'wall')
  group.add(floorMesh)

  // 2) Sculpted Translucent Central Vacuole
  const vacuoleGeo = new THREE.SphereGeometry(0.57, 22, 16)
  const vPos = vacuoleGeo.attributes.position
  for (let i = 0; i < vPos.count; i += 1) {
    const vx = vPos.getX(i)
    const vy = vPos.getY(i)
    const vz = vPos.getZ(i)
    vPos.setXYZ(i, vx * 0.84 + vy * vy * 0.36 - 0.08, vy * 1.18, vz * 0.54)
  }
  vacuoleGeo.computeVertexNormals()
  const vacuole = new THREE.Mesh(
    vacuoleGeo,
    track(
      new THREE.MeshMatcapMaterial({
        matcap: glass,
        color: 0x7bc7e8,
        transparent: true,
        opacity: 0.68,
        side: THREE.FrontSide,
      }),
      'vacuole',
      0x279ad4,
      0.44,
    ),
  )
  vacuole.rotation.set(-Math.PI / 2, 0.14, -0.42)
  vacuole.position.set(-0.36, 0.04, 0.18)
  tagPart(vacuole, 'vacuole')
  group.add(vacuole)

  // 3) Cutaway Nucleus revealing nucleolus, chromatin threads, and nuclear pores
  const nucleusGroup = new THREE.Group()
  nucleusGroup.position.set(0.56, 0.16, -0.22)

  const envMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xa6627c, side: THREE.DoubleSide }),
    'nucleus',
    0xd44b80,
    0.4,
  )
  const cavityMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x80425a }),
    'nucleus',
    0xba3f6f,
    0.35,
  )
  // Cutaway outer shell leaving top-front quadrant open
  const shellGeo = new THREE.SphereGeometry(0.42, 22, 16, Math.PI * 0.3, Math.PI * 1.48, Math.PI * 0.24, Math.PI * 0.76)
  const shellMesh = new THREE.Mesh(shellGeo, envMat)
  shellMesh.rotation.y = 0.5
  nucleusGroup.add(shellMesh)

  // Inner dark chromatin core slightly smaller
  const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), cavityMat)
  innerCore.position.set(0.02, -0.04, -0.02)
  nucleusGroup.add(innerCore)

  // Prominent nucleolus inside cutaway
  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 12),
    track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x4e2034 }), 'nucleus', 0x9c3260, 0.48),
  )
  nucleolus.position.set(0.08, 0.15, 0.08)
  nucleusGroup.add(nucleolus)

  // Two coiled chromatin tubes emerging around nucleolus
  const chromatinMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xe3b8c8 }),
    'nucleus',
    0xff91ba,
    0.45,
  )
  for (let s = 0; s < 2; s += 1) {
    const pts = []
    for (let i = 0; i <= 14; i += 1) {
      const t = (i / 14) * Math.PI * 1.65 + s * Math.PI
      pts.push(new THREE.Vector3(Math.cos(t) * 0.24, 0.16 + Math.sin(t * 2.2) * 0.08, Math.sin(t) * 0.22))
    }
    const thread = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.016, 6, false), chromatinMat)
    nucleusGroup.add(thread)
  }

  // Tiny nuclear pore rings dotted on exterior
  const poreGeo = new THREE.TorusGeometry(0.026, 0.008, 6, 10)
  const poreMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x5c2c40 }), 'nucleus', 0xba3f6f, 0.4)
  ;[
    [-0.36, 0.1, 0.16],
    [-0.25, -0.14, 0.3],
    [0.34, -0.08, 0.23],
    [0.24, -0.22, -0.25],
    [-0.14, 0.08, -0.38],
    [0.14, -0.12, -0.36],
    [-0.32, -0.18, -0.18],
  ].forEach(([px, py, pz]) => {
    const pore = new THREE.Mesh(poreGeo, poreMat)
    pore.position.set(px, py, pz)
    pore.lookAt(px * 2, py * 2, pz * 2)
    nucleusGroup.add(pore)
  })
  tagPart(nucleusGroup, 'nucleus')
  group.add(nucleusGroup)

  // 4) Endoplasmic Reticulum (ER) arcs + Ribosomes + Golgi Cisternae Stack
  const erGroup = new THREE.Group()
  const erMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x568d82 }),
    'golgi',
    0x27b59a,
    0.42,
  )
  const riboMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x1d4a41 }),
    'golgi',
    0x16806c,
    0.45,
  )
  const riboGeo = new THREE.SphereGeometry(0.024, 6, 6)

  // 3 concentric rough-ER membrane ribbons curving around nucleus
  ;[0.52, 0.64, 0.76].forEach((radius, idx) => {
    const pts = []
    for (let i = 0; i <= 12; i += 1) {
      const a = Math.PI * 0.68 + (i / 12) * Math.PI * 0.72
      pts.push(new THREE.Vector3(0.56 + Math.cos(a) * radius, 0.04 + idx * 0.03, -0.22 + Math.sin(a) * radius))
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.028, 6, false), erMat)
    ribbon.scale.y = 2.4
    erGroup.add(ribbon)

    // Ribosome dots along outer curves
    for (let r = 1; r < 11; r += 2) {
      const p = curve.getPoint(r / 12)
      const dot = new THREE.Mesh(riboGeo, riboMat)
      dot.position.set(p.x, p.y + 0.055, p.z)
      erGroup.add(dot)
    }
  })

  // Compact Golgi apparatus stack + vesicles
  const golgiMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x86a66e }),
    'golgi',
    0x6cc24a,
    0.42,
  )
  for (let g = 0; g < 3; g += 1) {
    const pts = []
    const len = 0.28 + g * 0.05
    for (let i = 0; i <= 8; i += 1) {
      const u = i / 8 - 0.5
      pts.push(new THREE.Vector3(u * len * 2, 0.02 + g * 0.02, Math.sin(u * Math.PI) * 0.06 + g * 0.085))
    }
    const sac = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.025, 6, false), golgiMat)
    sac.scale.y = 2.0
    sac.position.set(-0.82, 0.02, -0.04)
    sac.rotation.y = 1.25
    erGroup.add(sac)
  }
  ;[
    [-0.64, 0.04, 0.08],
    [-0.95, 0.06, -0.18],
    [-0.72, 0.03, -0.26],
  ].forEach(([vx, vy, vz]) => {
    const vesicle = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), golgiMat)
    vesicle.position.set(vx, vy, vz)
    erGroup.add(vesicle)
  })
  tagPart(erGroup, 'golgi')
  group.add(erGroup)

  // 5) Detailed Chloroplasts with internal stacked grana discs
  const chloroShellMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x268254 }),
    'chloroplasts',
    0x20c775,
    0.42,
  )
  const granaMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x0f472c }),
    'chloroplasts',
    0x18a361,
    0.44,
  )
  const lamellaMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x3ba872 }),
    'chloroplasts',
    0x45d68e,
    0.42,
  )
  const chloroBodyGeo = new THREE.SphereGeometry(0.21, 14, 10)
  const discGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.018, 8)
  const lamellaGeo = new THREE.BoxGeometry(0.22, 0.012, 0.018)

  const chloroplastSpecs = [
    { x: -1.04, z: -0.48, rotY: 0.55, phase: 0.0 },
    { x: -0.84, z: 0.62, rotY: -0.4, phase: 1.1 },
    { x: 0.24, z: 0.84, rotY: 0.22, phase: 2.3 },
    { x: 0.96, z: 0.48, rotY: -0.78, phase: 3.4 },
    { x: 1.02, z: -0.52, rotY: 0.9, phase: 4.5 },
  ]
  const chloroplasts = chloroplastSpecs.map(spec => {
    const ch = new THREE.Group()
    const body = new THREE.Mesh(chloroBodyGeo, chloroShellMat)
    body.scale.set(1.42, 0.46, 0.82)
    ch.add(body)

    // Stromal lamella bridge + 3 stacked grana columns sitting visibly on top
    const bridge = new THREE.Mesh(lamellaGeo, lamellaMat)
    bridge.position.y = 0.088
    ch.add(bridge)
    ;[-0.1, 0, 0.1].forEach((gx, col) => {
      const stackHeight = col === 1 ? 3 : 2
      for (let d = 0; d < stackHeight; d += 1) {
        const disc = new THREE.Mesh(discGeo, granaMat)
        disc.position.set(gx, 0.085 + d * 0.022, 0)
        ch.add(disc)
      }
    })

    ch.position.set(spec.x, 0.02, spec.z)
    ch.rotation.y = spec.rotY
    ch.userData.base = spec
    tagPart(ch, 'chloroplasts')
    group.add(ch)
    return ch
  })

  // 6) Cutaway Mitochondria with serpentine folded cristae tube inside
  const mitoOuterMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xc9763c }),
    'mitochondria',
    0xf08538,
    0.42,
  )
  const mitoInnerMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xf2caa3 }),
    'mitochondria',
    0xffd19e,
    0.4,
  )
  const cristaMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x7d3d16 }),
    'mitochondria',
    0xc45819,
    0.45,
  )
  const mitoGeo = new THREE.CapsuleGeometry(0.11, 0.24, 6, 10)
  const cristaPts = []
  for (let i = 0; i <= 10; i += 1) {
    const x = -0.14 + (i / 10) * 0.28
    const z = i % 2 === 0 ? -0.048 : 0.048
    cristaPts.push(new THREE.Vector3(x, 0.095, z))
  }
  const cristaGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cristaPts), 22, 0.015, 6, false)
  const troughGeo = new THREE.CapsuleGeometry(0.082, 0.22, 4, 8)

  const mitoSpecs = [
    { x: 0.36, z: 0.42, rotY: 0.85 },
    { x: -0.4, z: -0.62, rotY: -0.45 },
    { x: 0.92, z: 0.14, rotY: 1.55 },
  ]
  const mitochondria = mitoSpecs.map(spec => {
    const mito = new THREE.Group()
    const shell = new THREE.Mesh(mitoGeo, mitoOuterMat)
    shell.rotation.z = Math.PI / 2
    shell.scale.set(0.75, 1, 1)
    mito.add(shell)

    const trough = new THREE.Mesh(troughGeo, mitoInnerMat)
    trough.rotation.z = Math.PI / 2
    trough.position.y = 0.04
    trough.scale.set(0.45, 1, 0.9)
    mito.add(trough)

    const crista = new THREE.Mesh(cristaGeo, cristaMat)
    mito.add(crista)

    mito.position.set(spec.x, 0.02, spec.z)
    mito.rotation.y = spec.rotY
    tagPart(mito, 'mitochondria')
    group.add(mito)
    return mito
  })

  const anchors = {
    wall: new THREE.Vector3(-1.42, 0.34, -0.78),
    nucleus: new THREE.Vector3(0.62, 0.62, -0.22),
    golgi: new THREE.Vector3(-0.08, 0.34, -0.72),
    vacuole: new THREE.Vector3(-0.4, 0.42, 0.26),
    chloroplasts: new THREE.Vector3(0.96, 0.28, 0.5),
    mitochondria: new THREE.Vector3(0.38, 0.28, 0.45),
  }

  return {
    group,
    anchors,
    defaultPart: 'chloroplasts',
    cameraPos: [0, 2.75, 4.75],
    initialRotation: [0.1, -0.22, 0],
    animate(elapsed) {
      chloroplasts.forEach(ch => {
        const { x, z, rotY, phase } = ch.userData.base
        ch.position.x = x + Math.sin(elapsed * 0.65 + phase) * 0.036
        ch.position.z = z + Math.cos(elapsed * 0.52 + phase) * 0.03
        ch.position.y = 0.02 + Math.sin(elapsed * 1.0 + phase) * 0.022
        ch.rotation.y = rotY + Math.sin(elapsed * 0.48 + phase) * 0.07
      })
      mitochondria.forEach((mito, idx) => {
        mito.position.y = 0.02 + Math.cos(elapsed * 0.9 + idx * 2.1) * 0.02
      })
    },
    highlight: createColorHighlighter(THREE, highlightTargets),
  }
}

export function buildWaterModel(THREE, matcaps) {
  const studio = matcaps.studio || matcaps
  const glass = matcaps.glass || studio
  const group = new THREE.Group()
  const highlightTargets = []
  const track = (material, partId, highlightHex, mixAmount = 0.4) => {
    highlightTargets.push({
      material,
      partId,
      baseColor: material.color.clone(),
      highlightHex,
      mixAmount,
    })
    return material
  }

  const bondLength = 1.56
  const halfAngle = ((104.5 / 2) * Math.PI) / 180
  const oPos = new THREE.Vector3(0, 0.36, 0)

  // Translucent electron density cloud
  const cloud = new THREE.Mesh(
    new THREE.SphereGeometry(1.78, 20, 14),
    track(
      new THREE.MeshMatcapMaterial({
        matcap: glass,
        color: 0x6ec2ae,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
      'cloud',
      0x1d9e7d,
      0.45,
    ),
  )
  cloud.scale.set(1.16, 0.98, 0.84)
  cloud.position.set(0, -0.05, 0)
  tagPart(cloud, 'cloud')
  group.add(cloud)

  // Oxygen atom (glossy studio crimson-terracotta)
  const oxygen = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 24, 18),
    track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xbc4637 }), 'oxygen', 0xf05640, 0.42),
  )
  oxygen.position.copy(oPos)
  tagPart(oxygen, 'oxygen')
  group.add(oxygen)

  // Two sp³ lone-pair teardrop orbitals above Oxygen with orbiting electron beads
  const lobeMat = track(
    new THREE.MeshMatcapMaterial({
      matcap: glass,
      color: 0x6cc2af,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
    'cloud',
    0x1d9e7d,
    0.45,
  )
  const electronMat = track(
    new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x1b6e4e }),
    'cloud',
    0x20cf8b,
    0.5,
  )
  const lobeGeo = new THREE.SphereGeometry(0.28, 16, 12)
  const eGeo = new THREE.SphereGeometry(0.055, 8, 6)
  const lonePairElectrons = []

  ;[
    { x: -0.48, y: 0.94, z: 0.42, rx: -0.48, rz: 0.54, phase: 0 },
    { x: 0.48, y: 0.94, z: -0.42, rx: 0.48, rz: -0.54, phase: Math.PI },
  ].forEach(cfg => {
    const lobePivot = new THREE.Group()
    lobePivot.position.set(cfg.x, cfg.y, cfg.z)
    lobePivot.rotation.set(cfg.rx, 0, cfg.rz)

    const lobe = new THREE.Mesh(lobeGeo, lobeMat)
    lobe.scale.set(0.82, 1.38, 0.72)
    tagPart(lobe, 'cloud')
    lobePivot.add(lobe)

    for (let e = 0; e < 2; e += 1) {
      const electron = new THREE.Mesh(eGeo, electronMat)
      tagPart(electron, 'cloud')
      lobePivot.add(electron)
      lonePairElectrons.push({ mesh: electron, offset: cfg.phase + e * Math.PI })
    }
    group.add(lobePivot)
  })

  // Hydrogens, tapered covalent bonds, and shared-electron rings at exact 104.5°
  const hMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xf2eee5 }), 'hydrogen', 0x37a87d, 0.34)
  const bondMat = new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x87998f })
  const ringMat = new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x569c84 })
  const hGeo = new THREE.SphereGeometry(0.35, 18, 14)
  const bondGeo = new THREE.CylinderGeometry(0.095, 0.145, 1, 12)
  const ringGeo = new THREE.TorusGeometry(0.165, 0.018, 6, 16)
  const up = new THREE.Vector3(0, 1, 0)
  const tmpDir = new THREE.Vector3()

  const hydrogens = []
  const bonds = []
  const bondRings = []
  ;[-1, 1].forEach(sign => {
    tmpDir.set(Math.sin(sign * halfAngle), -Math.cos(halfAngle), 0)
    const hMesh = new THREE.Mesh(hGeo, hMat)
    hMesh.position.copy(oPos).addScaledVector(tmpDir, bondLength)
    tagPart(hMesh, 'hydrogen')
    group.add(hMesh)
    hydrogens.push(hMesh)

    const bMesh = new THREE.Mesh(bondGeo, bondMat)
    bMesh.scale.y = bondLength
    bMesh.position.copy(oPos).addScaledVector(tmpDir, bondLength * 0.5)
    bMesh.quaternion.setFromUnitVectors(up, tmpDir)
    tagPart(bMesh, 'angle')
    group.add(bMesh)
    bonds.push(bMesh)

    const rMesh = new THREE.Mesh(ringGeo, ringMat)
    rMesh.position.copy(oPos).addScaledVector(tmpDir, bondLength * 0.56)
    rMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmpDir)
    tagPart(rMesh, 'angle')
    group.add(rMesh)
    bondRings.push(rMesh)
  })

  // Crisp graduated 104.5° bond-angle arc + midpoint tick
  const arcPoints = []
  const arcRadius = 0.94
  for (let i = 0; i <= 18; i += 1) {
    const t = -halfAngle + (i / 18) * halfAngle * 2
    arcPoints.push(new THREE.Vector3(Math.sin(t) * arcRadius, oPos.y - Math.cos(t) * arcRadius, 0))
  }
  const arcMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xb26038 }), 'angle', 0xeb6e30, 0.45)
  const arcMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPoints), 22, 0.025, 6, false), arcMat)
  tagPart(arcMesh, 'angle')
  group.add(arcMesh)

  // Dipole moment arrow along vertical symmetry axis pointing toward δ− Oxygen
  const arrowStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 6), arcMat)
  arrowStem.position.set(0, -1.06, 0.35)
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), arcMat)
  arrowHead.position.set(0, -0.74, 0.35)
  tagPart(arrowStem, 'angle')
  tagPart(arrowHead, 'angle')
  group.add(arrowStem, arrowHead)

  const anchors = {
    oxygen: new THREE.Vector3(0.5, 0.92, 0),
    hydrogen: new THREE.Vector3(-1.42, -0.58, 0.12),
    angle: new THREE.Vector3(0, -0.78, 0.16),
    cloud: new THREE.Vector3(1.52, 0.62, 0),
  }

  return {
    group,
    anchors,
    defaultPart: 'oxygen',
    cameraPos: [0, 0.25, 5.2],
    initialRotation: [-0.08, 0.22, 0],
    animate(elapsed) {
      const stretch = 1 + Math.sin(elapsed * 1.4) * 0.022
      const bend = Math.sin(elapsed * 1.0) * 0.016
      for (let idx = 0; idx < 2; idx += 1) {
        const angle = (idx === 0 ? -1 : 1) * (halfAngle + bend)
        tmpDir.set(Math.sin(angle), -Math.cos(angle), 0)
        hydrogens[idx].position.copy(oPos).addScaledVector(tmpDir, bondLength * stretch)
        bonds[idx].scale.y = bondLength * stretch
        bonds[idx].position.copy(oPos).addScaledVector(tmpDir, bondLength * stretch * 0.5)
        bonds[idx].quaternion.setFromUnitVectors(up, tmpDir)
        bondRings[idx].position.copy(oPos).addScaledVector(tmpDir, bondLength * stretch * 0.56)
      }
      for (let i = 0; i < lonePairElectrons.length; i += 1) {
        const { mesh, offset } = lonePairElectrons[i]
        const a = elapsed * 2.1 + offset
        mesh.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.19, Math.sin(a * 0.5) * 0.07)
      }
      cloud.scale.set(1.16 + Math.sin(elapsed * 1.2) * 0.018, 0.98 + Math.cos(elapsed * 1.1) * 0.018, 0.84)
    },
    highlight: createColorHighlighter(THREE, highlightTargets),
  }
}

export function buildDnaModel(THREE, matcaps) {
  const studio = matcaps.studio || matcaps
  const group = new THREE.Group()
  const highlightTargets = []
  const track = (material, partId, highlightHex, mixAmount = 0.42) => {
    highlightTargets.push({
      material,
      partId,
      baseColor: material.color.clone(),
      highlightHex,
      mixAmount,
    })
    return material
  }

  const height = 3.7
  const radius = 0.9
  const turns = 1.25
  const totalAngle = turns * Math.PI * 2
  const sampleCount = 50
  // Authentic Watson-Crick groove asymmetry (~140° offset creates real major/minor grooves)
  const strandOffset = 2.45

  const ptsA = []
  const ptsB = []
  for (let i = 0; i <= sampleCount; i += 1) {
    const t = i / sampleCount
    const y = (t - 0.5) * height
    const theta = t * totalAngle
    ptsA.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius))
    ptsB.push(new THREE.Vector3(Math.cos(theta + strandOffset) * radius, y, Math.sin(theta + strandOffset) * radius))
  }

  const backboneMatA = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x1b6e4e }), 'backbone', 0x20bd80, 0.42)
  const backboneMatB = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xb26038 }), 'backbone', 0xf07e42, 0.42)
  const sugarMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xdce4df }), 'backbone', 0x3bb886, 0.4)
  const tubeA = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 58, 0.078, 8, false), backboneMatA)
  const tubeB = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 58, 0.078, 8, false), backboneMatB)
  tagPart(tubeA, 'backbone')
  tagPart(tubeB, 'backbone')
  group.add(tubeA, tubeB)

  const phosphateGeo = new THREE.SphereGeometry(0.11, 10, 8)
  const sugarGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.036, 5)
  const atPurineMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x2a996d }), 'at', 0x24d68f, 0.44)
  const atPyrimMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xd99b52 }), 'at', 0xffb84d, 0.44)
  const gcPurineMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x357f99 }), 'gc', 0x38bef0, 0.44)
  const gcPyrimMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0x9c5a77 }), 'gc', 0xe6659e, 0.44)
  const hBondMat = track(new THREE.MeshMatcapMaterial({ matcap: studio, color: 0xc2d0c7 }), 'helix', 0x2cc490, 0.48)

  const rungCount = 12
  const rungGeo = new THREE.CylinderGeometry(0.056, 0.056, 1, 8)
  const beadGeo = new THREE.SphereGeometry(0.028, 6, 6)
  const up = new THREE.Vector3(0, 1, 0)

  for (let i = 0; i < rungCount; i += 1) {
    const t = 0.06 + (i / (rungCount - 1)) * 0.88
    const y = (t - 0.5) * height
    const theta = t * totalAngle
    const pA = new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius)
    const pB = new THREE.Vector3(Math.cos(theta + strandOffset) * radius, y, Math.sin(theta + strandOffset) * radius)
    const dir = new THREE.Vector3().subVectors(pB, pA)
    const totalLen = dir.length()
    const unit = dir.clone().normalize()
    const isAT = i % 2 === 0
    const flip = i % 4 >= 2
    const partId = isAT ? 'at' : 'gc'
    const mA = isAT ? (flip ? atPyrimMat : atPurineMat) : flip ? gcPyrimMat : gcPurineMat
    const mB = isAT ? (flip ? atPurineMat : atPyrimMat) : flip ? gcPurineMat : gcPyrimMat

    // Phosphate nodes on strands
    const phA = new THREE.Mesh(phosphateGeo, backboneMatA)
    phA.position.copy(pA)
    const phB = new THREE.Mesh(phosphateGeo, backboneMatB)
    phB.position.copy(pB)
    tagPart(phA, 'backbone')
    tagPart(phB, 'backbone')
    group.add(phA, phB)

    // Pentagonal deoxyribose sugar rings linking strand to base
    const sA = new THREE.Mesh(sugarGeo, sugarMat)
    sA.position.copy(pA).addScaledVector(unit, 0.14)
    sA.quaternion.setFromUnitVectors(up, unit)
    const sB = new THREE.Mesh(sugarGeo, sugarMat)
    sB.position.copy(pB).addScaledVector(unit, -0.14)
    sB.quaternion.setFromUnitVectors(up, unit)
    tagPart(sA, 'backbone')
    tagPart(sB, 'backbone')
    group.add(sA, sB)

    // Purine (longer) vs Pyrimidine (shorter) base rungs
    const lenA = totalLen * (flip ? 0.34 : 0.5)
    const lenB = totalLen * (flip ? 0.5 : 0.34)
    const baseA = new THREE.Mesh(rungGeo, mA)
    baseA.scale.y = lenA - 0.12
    baseA.position.copy(pA).addScaledVector(unit, 0.12 + (lenA - 0.12) * 0.5)
    baseA.quaternion.setFromUnitVectors(up, unit)

    const baseB = new THREE.Mesh(rungGeo, mB)
    baseB.scale.y = lenB - 0.12
    baseB.position.copy(pB).addScaledVector(unit, -(0.12 + (lenB - 0.12) * 0.5))
    baseB.quaternion.setFromUnitVectors(up, unit)
    tagPart(baseA, partId)
    tagPart(baseB, partId)
    group.add(baseA, baseB)

    // 2 hydrogen-bond beads for A=T, 3 for G≡C inside the gap
    const gapStart = pA.clone().addScaledVector(unit, lenA)
    const gapEnd = pB.clone().addScaledVector(unit, -lenB)
    const bondCount = isAT ? 2 : 3
    for (let b = 0; b < bondCount; b += 1) {
      const f = (b + 1) / (bondCount + 1)
      const bead = new THREE.Mesh(beadGeo, hBondMat)
      bead.position.lerpVectors(gapStart, gapEnd, f)
      tagPart(bead, 'helix')
      group.add(bead)
    }
  }

  const anchors = {
    backbone: new THREE.Vector3(0.98, 1.15, 0),
    at: new THREE.Vector3(-0.22, 0.36, 0.25),
    gc: new THREE.Vector3(0.18, -0.52, -0.18),
    helix: new THREE.Vector3(-0.92, -1.24, 0.2),
  }

  return {
    group,
    anchors,
    defaultPart: 'backbone',
    cameraPos: [0, 0.15, 6.2],
    initialRotation: [0.06, 0.35, 0.22],
    animate(elapsed) {
      group.position.y = Math.sin(elapsed * 0.9) * 0.08
    },
    highlight: createColorHighlighter(THREE, highlightTargets),
  }
}

export function disposeObject3D(root) {
  const geometries = new Set()
  const materials = new Set()

  root.traverse(obj => {
    if (obj.geometry) geometries.add(obj.geometry)
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material]
      list.forEach(mat => materials.add(mat))
    }
  })

  geometries.forEach(geo => geo.dispose())
  // Shared matcap textures are disposed explicitly by the scene owner.
  materials.forEach(mat => mat.dispose())
}
