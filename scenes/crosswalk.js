// Not That Deep 3D Studio — Video #4 (v2 Upgraded): "Why 30 People Waited At An Empty Crosswalk"
// True 2D-in-3D painted world (Three.js + ink outlines + two-tone light + atmospheric fog/skyline + lens blur).
// Upgraded: role props (headband/tie/briefcase/wristwatch/sigh puffs/music notes), wider crowd spacing,
// continuous camera micro-momentum, flicker signal, pole-clear hero shot, grounded unplugged plug.

import { stage, card } from '../lib/cw/world.js'
import { lam } from '../lib/cw/build.js'
import { ctex } from '../lib/cw/paint.js'
import { bodyFront } from '../lib/cw/toon.js'
import { street, tree, lamp, camAt } from '../lib/cw/town.js'
import { cartoonPost } from '../lib/cw/cartoon-post.js'

// Signature @notthatdeepdraws hero + diverse commuter cast
const HERO_RED = { jacket: '#dc2626', buttons: '#dc2626', pants: '#1e293b', boots: '#0f172a', hat: 'hair', hair: '#1e1b24', skin: '#f8ede3' }
const GUY_BLUE = { jacket: '#2563eb', buttons: '#2563eb', pants: '#1e293b', boots: '#18181b', hat: 'cap', cap: '#1e3a8a', skin: '#f0cfae' }
const JOGGER = { jacket: '#16a34a', buttons: '#16a34a', pants: '#334155', boots: '#f1f5f9', hat: 'curly', hair: '#3b2416', skin: '#c88c65' }
const BIZ = { jacket: '#334155', buttons: '#cbd5e1', pants: '#0f172a', boots: '#090b10', hat: 'bald', hair: '#475569', moustache: '#334155', skin: '#ffe2c2', build: 'stout' }

const PALETTES = [
  { jacket: '#0284c7', pants: '#1e293b', hat: 'hair', hair: '#27272a', skin: '#f0cfae' },
  { jacket: '#d97706', pants: '#334155', hat: 'bun', hair: '#5c3a21', skin: '#ffe2c2' },
  { jacket: '#7c3aed', pants: '#1e1b4b', hat: 'curly', hair: '#18181b', skin: '#9a6544' },
  { jacket: '#0d9488', pants: '#1f2937', hat: 'cap', cap: '#134e4a', skin: '#f0cfae' },
  { jacket: '#be123c', pants: '#1e293b', hat: 'hair', hair: '#78350f', skin: '#ffe2c2' },
  { jacket: '#4f46e5', pants: '#0f172a', hat: 'bald', hair: '#94a3b8', skin: '#d4a373', build: 'stout' },
]

// Distant painted town skyline backdrop so the street never ends in a flat green strip
function buildHorizonSkyline(THREE, scene) {
  const mat1 = lam('skyBldg1', () => ({ color: '#93a8c7' }))
  const mat2 = lam('skyBldg2', () => ({ color: '#7e93b2' }))
  const mat3 = lam('skyBldg3', () => ({ color: '#a8b7ce' }))
  const mats = [mat1, mat2, mat3]
  const blocks = [
    [-26, 22, 12], [-17, 30, 10], [-9, 19, 10], [-1, 27, 11],
    [8, 21, 10], [16, 33, 11], [26, 24, 12],
  ]
  blocks.forEach(([x, h, w], idx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), mats[idx % 3])
    m.position.set(x, h / 2 - 0.5, -104 - (idx % 2) * 5)
    scene.add(m)
  })
  // Distant rolling hills strip across horizon
  const hillMat = lam('skyHill', () => ({ color: '#6b9080' }))
  const hill = new THREE.Mesh(new THREE.BoxGeometry(160, 5.5, 6), hillMat)
  hill.position.set(0, 2.2, -112)
  scene.add(hill)
}

function buildBarricade(THREE, scene, x, z) {
  const g = new THREE.Group()
  const stripeTex = ctex('barricade_stripe', 256, 64, (c) => {
    c.fillStyle = '#f97316'; c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#f8fafc'
    for (let i = -1; i < 6; i++) {
      c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 32, 0); c.lineTo(i * 64 + 8, 64); c.lineTo(i * 64 - 24, 64); c.closePath(); c.fill()
    }
  })
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, 0.12), lam('barrBoard', () => ({ map: stripeTex })))
  board.position.y = 0.92; board.castShadow = true; g.add(board)
  const board2 = board.clone(); board2.position.y = 0.52; g.add(board2)
  const legMat = lam('barrLeg', () => ({ color: '#475569' }))
  for (const lx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.05, 0.10), legMat)
    leg.position.set(lx, 0.52, 0); leg.castShadow = true; g.add(leg)
  }
  g.position.set(x, 0, z)
  scene.add(g)
  return g
}

function buildCrosswalkSignal(THREE, scene, x, z) {
  const g = new THREE.Group()
  const poleMat = lam('sigPole', () => ({ color: '#334155' }))
  const boxMat = lam('sigBox', () => ({ color: '#1e293b' }))

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.36, 12), poleMat)
  base.position.y = 0.18; base.castShadow = true; g.add(base)

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 3.8, 12), poleMat)
  pole.position.y = 1.9; pole.castShadow = true; g.add(pole)

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.54), boxMat)
  box.position.set(0, 3.25, 0.16); box.castShadow = true; g.add(box)

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.32), boxMat)
  hood.position.set(0, 3.68, 0.42); g.add(hood)

  const handTex = ctex('dontwalk_hand', 256, 300, (c) => {
    c.fillStyle = '#09090b'; c.fillRect(0, 0, 256, 300)
    c.strokeStyle = '#ef4444'; c.lineWidth = 10; c.strokeRect(10, 10, 236, 280)
    c.fillStyle = '#ff3b30'; c.shadowColor = '#ff3b30'; c.shadowBlur = 24
    c.beginPath(); c.roundRect(74, 130, 108, 110, 26); c.fill()
    const fx = [78, 104, 130, 156], fh = [72, 92, 86, 66]
    fx.forEach((p, idx) => { c.beginPath(); c.roundRect(p, 136 - fh[idx], 22, fh[idx] + 18, 11); c.fill() })
    c.save(); c.translate(64, 178); c.rotate(-0.55)
    c.beginPath(); c.roundRect(-14, -48, 26, 62, 13); c.fill(); c.restore()
    c.shadowBlur = 0
    c.fillStyle = '#fca5a5'; c.font = '900 32px Arial Black, sans-serif'
    c.textAlign = 'center'; c.fillText("DON'T", 128, 276)
  })
  const screenMat = new THREE.MeshBasicMaterial({ map: handTex })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.74), screenMat)
  screen.position.set(0, 3.25, 0.44); g.add(screen)

  const glow = new THREE.PointLight('#ff3b30', 4.5, 9)
  glow.position.set(0, 3.25, 0.9); g.add(glow)

  // Grounded unplugged power cord + red plug lying naturally flat on the brick sidewalk!
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.30, 0.16),
    new THREE.Vector3(0.36, 0.18, 0.36),
    new THREE.Vector3(0.76, 0.16, 0.26),
    new THREE.Vector3(1.10, 0.16, 0.50),
  ])
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 18, 0.046, 10, false), lam('sigCord', () => ({ color: '#09090b' })))
  cord.castShadow = true; g.add(cord)

  const plugBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.20), lam('plugBody', () => ({ color: '#ef4444' })))
  plugBody.position.set(1.19, 0.16, 0.56)
  plugBody.rotation.set(0.08, -0.45, -0.10)
  plugBody.castShadow = true; g.add(plugBody)

  const prongMat = lam('plugProng', () => ({ color: '#f8fafc' }))
  for (const po of [-0.055, 0.055]) {
    const pr = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.18), prongMat)
    pr.position.set(1.27 + po * 0.5, 0.16, 0.65 - po * 0.7)
    pr.rotation.set(0.08, -0.45, -0.10)
    g.add(pr)
  }

  g.position.set(x, 0, z)
  scene.add(g)
  return { g, glow, screenMat, plugBody }
}

// Painted cyan headphones + optional bobbing musical notes around hero
function drawHeroWithPhones(pen, outfit, opts, showNotes = false, gTime = 0) {
  bodyFront(pen, outfit, opts)
  const g = pen.ctx ?? pen.g
  if (!g) return
  g.save()
  g.strokeStyle = '#38bdf8'; g.lineWidth = 22
  g.beginPath(); g.arc(300, 290, 128, Math.PI * 1.08, -Math.PI * 0.08); g.stroke()
  g.fillStyle = '#0f172a'; g.strokeStyle = '#38bdf8'; g.lineWidth = 10
  g.beginPath(); g.roundRect(148, 250, 44, 96, 18); g.fill(); g.stroke()
  g.beginPath(); g.roundRect(408, 250, 44, 96, 18); g.fill(); g.stroke()
  if (showNotes) {
    const bob1 = Math.sin(gTime * 7.5) * 18
    const bob2 = Math.cos(gTime * 6.0) * 16
    g.fillStyle = '#38bdf8'; g.strokeStyle = '#0f172a'; g.lineWidth = 5
    g.font = '900 72px Arial, sans-serif'; g.textAlign = 'center'
    g.strokeText('♪', 482, 220 + bob1); g.fillText('♪', 482, 220 + bob1)
    g.font = '900 56px Arial, sans-serif'
    g.strokeText('♫', 120, 210 + bob2); g.fillText('♫', 120, 210 + bob2)
  }
  g.restore()
}

// Jogger with unmistakable red/white athletic headband
function drawJogger(pen, outfit, opts) {
  bodyFront(pen, outfit, opts)
  const g = pen.ctx ?? pen.g
  if (!g) return
  g.save()
  g.fillStyle = '#ef4444'; g.strokeStyle = '#1e1b24'; g.lineWidth = 6
  g.beginPath(); g.roundRect(184, 240, 232, 34, 14); g.fill(); g.stroke()
  g.fillStyle = '#ffffff'; g.fillRect(192, 252, 216, 10)
  g.restore()
}

// Businessman with crisp red necktie + dark brown briefcase
function drawBusinessman(pen, outfit, opts) {
  bodyFront(pen, outfit, opts)
  const g = pen.ctx ?? pen.g
  if (!g) return
  g.save()
  // Crisp white collar shirt triangle + red tie
  g.fillStyle = '#f8fafc'
  g.beginPath(); g.moveTo(270, 422); g.lineTo(330, 422); g.lineTo(300, 495); g.closePath(); g.fill()
  g.fillStyle = '#dc2626'; g.strokeStyle = '#0f172a'; g.lineWidth = 5
  g.beginPath(); g.moveTo(291, 426); g.lineTo(309, 426); g.lineTo(316, 535); g.lineTo(300, 560); g.lineTo(284, 535); g.closePath()
  g.fill(); g.stroke()
  // Briefcase at right hand
  g.fillStyle = '#78350f'; g.strokeStyle = '#1e1b24'; g.lineWidth = 7
  g.beginPath(); g.roundRect(415, 598, 128, 96, 14); g.fill(); g.stroke()
  g.strokeStyle = '#1e1b24'; g.lineWidth = 9
  g.beginPath(); g.roundRect(455, 574, 48, 28, 8); g.stroke()
  g.fillStyle = '#fbbf24'; g.fillRect(468, 636, 22, 16)
  g.restore()
}

// Raised wristwatch + optional animated sigh puff cloud for Beat 6 ("checked their watches, sighed loudly")
function drawGuyWithProps(pen, outfit, opts, { watch = false, sighP = -1 } = {}) {
  bodyFront(pen, outfit, opts)
  const g = pen.ctx ?? pen.g
  if (!g) return
  g.save()
  if (watch) {
    // Raised forearm holding bright watch face right in view
    g.strokeStyle = '#1e1b24'; g.lineWidth = 18; g.lineCap = 'round'
    g.beginPath(); g.moveTo(205, 540); g.lineTo(265, 480); g.stroke()
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#0f172a'; g.lineWidth = 7
    g.beginPath(); g.arc(268, 476, 30, 0, Math.PI * 2); g.fill(); g.stroke()
    // Clock hands
    g.strokeStyle = '#ef4444'; g.lineWidth = 6
    g.beginPath(); g.moveTo(268, 476); g.lineTo(268, 456); g.moveTo(268, 476); g.lineTo(286, 476); g.stroke()
  }
  if (sighP >= 0 && sighP <= 1) {
    const alpha = Math.max(0, 1 - sighP * 1.1)
    const ox = 395 + sighP * 90
    const oy = 355 - sighP * 38
    const r = 22 + sighP * 26
    g.globalAlpha = alpha
    g.fillStyle = '#ffffff'; g.strokeStyle = '#64748b'; g.lineWidth = 5
    g.beginPath(); g.arc(ox, oy, r, 0, Math.PI * 2); g.fill(); g.stroke()
    g.beginPath(); g.arc(ox + r * 0.7, oy + 6, r * 0.7, 0, Math.PI * 2); g.fill()
  }
  g.restore()
}

export default {
  create({ THREE, scene }) {
    const st = stage(THREE, scene, { light: 'day', az: 128, el: 38 })
    // Soft atmospheric horizon fog matching sky so world blends seamlessly
    scene.fog = new THREE.Fog('#b8d4ee', 42, 130)

    street(THREE, scene, { from: 22, to: -102, width: 7.4, gap: 7.8, seed: 7 })
    buildHorizonSkyline(THREE, scene)
    for (let k = 0; k < 7; k++) {
      tree(THREE, scene, -6.2, 8 - k * 14, 0.92)
      lamp(THREE, scene, 6.2, 3 - k * 14)
    }

    // Crisp zebra crosswalk stripes at z = -4
    const stripeMat = lam('zebra', () => ({ color: '#f8fafc' }))
    for (let s = -3; s <= 3; s++) {
      const zbar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 2.8), stripeMat)
      zbar.position.set(s * 1.02, 0.015, -4.0)
      zbar.receiveShadow = true
      scene.add(zbar)
    }

    buildBarricade(THREE, scene, -1.8, -22)
    buildBarricade(THREE, scene, 1.8, -22)
    buildBarricade(THREE, scene, -1.6, 12)
    buildBarricade(THREE, scene, 1.6, 12)

    const signal = buildCrosswalkSignal(THREE, scene, 3.55, -1.75)

    // Cast with cleaner non-clipping spacing
    const guy1 = card(THREE, scene, 4.35, -4.0)
    const jogger = card(THREE, scene, 5.45, -3.25)
    const biz = card(THREE, scene, 5.65, -4.95)
    const hero = card(THREE, scene, 12.0, -4.0)

    const crowd = []
    for (let i = 0; i < 14; i++) {
      const row = Math.floor(i / 3)
      const col = (i % 3) - 1
      const cx = 6.95 + row * 1.25 + (i % 2) * 0.16
      const cz = -4.0 + col * 1.18 + (row % 2) * 0.12
      const o = { ...PALETTES[i % PALETTES.length], buttons: PALETTES[i % PALETTES.length].jacket, boots: '#18181b' }
      crowd.push({ c: card(THREE, scene, cx, cz), o, cx, cz, idx: i })
    }

    return { st, signal, guy1, jogger, biz, hero, crowd }
  },

  update(ctx) {
    const { THREE, state: s, camera, t, beat, globalT: g } = ctx
    const i = beat.index
    const p = Math.min(1, t / Math.max(0.1, beat.dur))
    const blink = (k) => ((g + k * 0.7) % 3.2) < 0.12
    const pose = Math.floor(g * 12)

    // Subtle glitchy red neon flicker so the sign feels faulty/stuck
    const flick = (Math.sin(g * 23.0) > 0.92 || Math.sin(g * 37.0) > 0.96) ? 0.45 : 1.0
    s.signal.glow.intensity = (4.2 + Math.sin(g * 5.0) * 1.1) * flick
    s.signal.screenMat.opacity = flick < 1 ? 0.72 : 1.0
    s.signal.screenMat.transparent = true

    const showGuy1 = i >= 3 || i === 0
    const showJogBiz = i >= 4 || i === 0
    const showCrowd = i >= 4 || i === 0
    const heroActive = i >= 6

    s.guy1.mesh.visible = showGuy1; s.guy1.blob.visible = showGuy1
    s.jogger.mesh.visible = showJogBiz; s.jogger.blob.visible = showJogBiz
    s.biz.mesh.visible = showJogBiz; s.biz.blob.visible = showJogBiz
    s.crowd.forEach((m) => { m.c.mesh.visible = showCrowd; m.c.blob.visible = showCrowd })
    s.hero.mesh.visible = heroActive; s.hero.blob.visible = heroActive

    // Beat 4: First guy walks up with stride, exaggerated look left -> right, stops dead
    if (i === 3) {
      const gx = 6.2 - Math.min(1, p * 2.2) * 1.85
      s.guy1.move(gx, -4.0)
      const walking = p < 0.44
      const look = p < 0.48 ? 0 : p < 0.68 ? -1 : p < 0.85 ? 1 : 0
      s.guy1.draw(`g1_${i}_${walking ? pose % 4 : look}_${blink(0)}`, (pen) =>
        bodyFront(pen, GUY_BLUE, { mode: walking ? 'stroll' : 'stand', phase: pose / 8, expr: 'nervous', look, blink: blink(0), seed: 11 }))
    } else if (i === 5) {
      // Beat 6: Raise wristwatch + animate sigh puff!
      s.guy1.move(4.35, -4.0)
      const sighCycle = (p * 1.6) % 1.0
      s.guy1.draw(`g1_watch_${Math.floor(sighCycle * 8)}_${blink(0)}`, (pen) =>
        drawGuyWithProps(pen, GUY_BLUE, { mode: 'stand', expr: 'stern', look: 0, blink: blink(0), seed: 11 }, { watch: p < 0.65, sighP: p > 0.25 && p < 0.88 ? sighCycle : -1 }))
    } else {
      s.guy1.move(4.35, -4.0)
      const ex = i === 7 ? 'shock' : i >= 8 ? 'dazed' : 'nervous'
      s.guy1.draw(`g1_${i}_${ex}_${blink(0)}`, (pen) =>
        bodyFront(pen, GUY_BLUE, { mode: 'stand', expr: ex, blink: blink(0), look: i >= 6 ? -1 : 0, seed: 11 }))
    }

    s.jogger.draw(`jog_${i}_${blink(1)}`, (pen) =>
      drawJogger(pen, JOGGER, { mode: 'stand', expr: i === 7 ? 'shock' : i === 5 ? 'pained' : 'neutral', blink: blink(1), seed: 15 }))

    s.biz.draw(`biz_${i}_${blink(2)}`, (pen) =>
      drawBusinessman(pen, BIZ, { mode: 'stand', expr: i === 7 ? 'shock' : i === 5 ? 'stern' : 'neutral', blink: blink(2), seed: 21 }))

    s.crowd.forEach((m) => {
      const ex = i === 7 ? 'shock' : i === 5 ? 'stern' : i >= 9 ? 'nervous' : 'neutral'
      if (i === 4) {
        const show = p > (m.idx / 14) * 0.72
        m.c.mesh.visible = show; m.c.blob.visible = show
      }
      m.c.draw(`cr_${m.idx}_${i}_${ex}_${blink(m.idx + 3)}`, (pen) =>
        bodyFront(pen, m.o, { mode: 'stand', expr: ex, blink: blink(m.idx + 3), seed: 30 + m.idx }))
    })

    // Signature @notthatdeepdraws red-hoodie hero strolling casually (pole completely clear!) + music notes!
    if (i === 6) {
      const hx = 3.2 - p * 7.0
      s.hero.move(hx, -4.0)
      const noteStep = Math.floor(g * 6) % 6
      s.hero.draw(`hero_walk_${pose % 4}_${noteStep}_${blink(9)}`, (pen) =>
        drawHeroWithPhones(pen, HERO_RED, { mode: 'stroll', phase: pose / 8, expr: 'smile', blink: blink(9), seed: 7 }, true, g))
    } else if (i >= 7) {
      s.hero.move(i === 8 ? 0.0 : -3.8, -4.0)
      const noteStep = Math.floor(g * 6) % 6
      s.hero.draw(`hero_stand_${i}_${noteStep}_${blink(9)}`, (pen) =>
        drawHeroWithPhones(pen, HERO_RED, { mode: 'stand', expr: i === 8 ? 'grin' : 'smile', blink: blink(9), seed: 7 }, i === 8, g))
    }

    // 12 DYNAMIC GLIDING 3D CAMERA SHOTS (continuous micro-momentum, zero dead freezes!)
    let c
    if (i === 0) {
      c = camAt([
        { t: 0, pos: [-2.8, 1.45, 5.2], look: [3.8, 2.1, -3.2], fov: 40 },
        { t: beat.dur, pos: [-0.8, 1.65, 2.4], look: [3.65, 2.35, -2.5], fov: 35 },
      ], t)
    } else if (i === 1) {
      c = camAt([
        { t: 0, pos: [0.0, 9.5, 14.0], look: [0.0, 0.8, -22.0], fov: 46 },
        { t: beat.dur, pos: [-0.8, 6.2, 4.0], look: [0.0, 0.8, -28.0], fov: 44 },
      ], t)
    } else if (i === 2) {
      // Dynamic punch-in on flickering red DON'T hand
      c = camAt([
        { t: 0, pos: [2.7, 3.05, 2.2], look: [3.55, 3.22, -1.6], fov: 34 },
        { t: beat.dur, pos: [3.35, 3.20, 0.35], look: [3.55, 3.25, -1.55], fov: 28 },
      ], t)
    } else if (i === 3) {
      c = camAt([
        { t: 0, pos: [0.6, 1.75, -0.2], look: [4.4, 1.35, -4.0], fov: 38 },
        { t: beat.dur, pos: [1.3, 1.7, -0.8], look: [4.3, 1.4, -4.0], fov: 34 },
      ], t)
    } else if (i === 4) {
      c = camAt([
        { t: 0, pos: [1.6, 2.2, -5.8], look: [6.0, 1.3, -4.0], fov: 45 },
        { t: beat.dur, pos: [2.1, 2.6, -6.8], look: [7.4, 1.25, -4.0], fov: 47 },
      ], t)
    } else if (i === 5) {
      c = camAt([
        { t: 0, pos: [1.4, 1.5, -2.5], look: [5.0, 1.4, -4.0], fov: 37 },
        { t: beat.dur, pos: [1.9, 1.5, -2.9], look: [4.7, 1.45, -4.0], fov: 33 },
      ], t)
    } else if (i === 6) {
      // Hero completely clear of signal pole at all moments!
      const hx = 3.2 - p * 7.0
      c = { pos: [hx + 0.6, 1.65, 2.2], look: [hx, 1.35, -4.0], fov: 36 }
    } else if (i === 7) {
      // Punch-in shock zoom on hard silence beat!
      c = camAt([
        { t: 0, pos: [1.2, 1.65, -2.3], look: [5.2, 1.45, -4.0], fov: 40 },
        { t: beat.dur, pos: [1.5, 1.62, -2.7], look: [4.9, 1.45, -4.0], fov: 33 },
      ], t)
    } else if (i === 8) {
      const ang = -0.35 + p * 0.7
      c = { pos: [Math.sin(ang) * 4.4, 1.6, -4.0 + Math.cos(ang) * 4.4], look: [0.0, 1.35, -4.0], fov: 34 }
    } else if (i === 9) {
      c = camAt([
        { t: 0, pos: [-2.0, 11.5, 4.5], look: [4.2, 0.5, -4.0], fov: 44 },
        { t: beat.dur, pos: [1.5, 9.2, 3.0], look: [4.4, 0.5, -4.0], fov: 42 },
      ], t)
    } else if (i === 10) {
      c = camAt([
        { t: 0, pos: [0.1, 1.9, -6.4], look: [4.6, 1.8, -3.2], fov: 43 },
        { t: beat.dur, pos: [0.9, 1.72, -5.8], look: [4.1, 1.55, -3.0], fov: 37 },
      ], t)
    } else {
      // Grounded red plug resting naturally on brick sidewalk!
      c = camAt([
        { t: 0, pos: [3.2, 1.65, 1.35], look: [4.45, 0.22, -1.42], fov: 43 },
        { t: beat.dur * 0.55, pos: [3.95, 1.15, 0.85], look: [4.64, 0.20, -1.25], fov: 40 },
        { t: beat.dur, pos: [4.15, 1.02, 0.70], look: [4.74, 0.18, -1.18], fov: 38 },
      ], t)
    }

    camera.position.set(...c.pos)
    camera.fov = c.fov
    camera.near = 0.2
    camera.far = 1500
    camera.updateProjectionMatrix()
    camera.lookAt(...c.look)
    camera.updateMatrixWorld()

    const focus = new THREE.Vector3(...c.look)
    s.st.update(camera, focus, i)
    s.focus = camera.position.distanceTo(focus)
    s.grade = beat.light === 'golden' ? 'golden' : 'day'
    s.cInf = c.fov <= 32 ? 9 : 5

    for (const m of [s.guy1, s.jogger, s.biz, s.hero, ...s.crowd.map((x) => x.c)]) m.face(camera)
  },

  render({ THREE, renderer, scene, camera, state, W, H }) {
    state.post ??= cartoonPost(THREE, renderer, scene, camera, W, H, { grade: state.grade ?? 'day' })
    state.post.render({ focus: state.focus, cInf: state.cInf })
  },
}
