// Not That Deep 3D Studio — Video #4: "Why 30 People Waited At An Empty Crosswalk"
// True 2D-in-3D painted world (Three.js + ink outlines + two-tone light + lens blur + gliding 3D cameras).
// Reusable street, crosswalk, barricades, signal pole & @notthatdeepdraws red-hoodie cast!

import { stage, card } from '../lib/cw/world.js'
import { lam } from '../lib/cw/build.js'
import { ctex } from '../lib/cw/paint.js'
import { bodyFront } from '../lib/cw/toon.js'
import { street, tree, lamp, camAt } from '../lib/cw/town.js'
import { cartoonPost } from '../lib/cw/cartoon-post.js'

// Signature @notthatdeepdraws hero + diverse commuter cast (zero 1800s top hats or bonnets!)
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

  // Base pedestal
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.36, 12), poleMat)
  base.position.y = 0.18; base.castShadow = true; g.add(base)

  // Tall steel pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 3.8, 12), poleMat)
  pole.position.y = 1.9; pole.castShadow = true; g.add(pole)

  // Signal housing box facing +Z / camera-side
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.54), boxMat)
  box.position.set(0, 3.25, 0.16); box.castShadow = true; g.add(box)

  // Visor hood above glowing screen
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.32), boxMat)
  hood.position.set(0, 3.68, 0.42); g.add(hood)

  // Glowing crimson DON'T WALK hand canvas texture
  const handTex = ctex('dontwalk_hand', 256, 300, (c) => {
    c.fillStyle = '#09090b'; c.fillRect(0, 0, 256, 300)
    c.strokeStyle = '#ef4444'; c.lineWidth = 10; c.strokeRect(10, 10, 236, 280)
    // Bright glowing red raised STOP hand silhouette
    c.fillStyle = '#ff3b30'; c.shadowColor = '#ff3b30'; c.shadowBlur = 24
    // Palm
    c.beginPath(); c.roundRect(74, 130, 108, 110, 26); c.fill()
    // Fingers
    const fx = [78, 104, 130, 156], fh = [72, 92, 86, 66]
    fx.forEach((p, idx) => { c.beginPath(); c.roundRect(p, 136 - fh[idx], 22, fh[idx] + 18, 11); c.fill() })
    // Thumb
    c.save(); c.translate(64, 178); c.rotate(-0.55)
    c.beginPath(); c.roundRect(-14, -48, 26, 62, 13); c.fill(); c.restore()
    c.shadowBlur = 0
    c.fillStyle = '#fca5a5'; c.font = '900 32px Arial Black, sans-serif'
    c.textAlign = 'center'; c.fillText("DON'T", 128, 276)
  })
  const screenMat = new THREE.MeshBasicMaterial({ map: handTex })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.74), screenMat)
  screen.position.set(0, 3.25, 0.44); g.add(screen)

  // Glowing red spill point light
  const glow = new THREE.PointLight('#ff3b30', 4.5, 9)
  glow.position.set(0, 3.25, 0.9); g.add(glow)

  // Unplugged power cord + lying metal plug right on sidewalk beside base!
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.44, 0.16),
    new THREE.Vector3(0.38, 0.26, 0.42),
    new THREE.Vector3(0.82, 0.25, 0.24),
    new THREE.Vector3(1.12, 0.25, 0.52),
  ])
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 18, 0.046, 10, false), lam('sigCord', () => ({ color: '#09090b' })))
  cord.castShadow = true; g.add(cord)

  const plugBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.20), lam('plugBody', () => ({ color: '#ef4444' })))
  plugBody.position.set(1.20, 0.26, 0.58); plugBody.rotation.y = -0.45; plugBody.castShadow = true; g.add(plugBody)
  const prongMat = lam('plugProng', () => ({ color: '#f8fafc' }))
  for (const po of [-0.055, 0.055]) {
    const pr = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.18), prongMat)
    pr.position.set(1.28 + po * 0.5, 0.26, 0.67 - po * 0.7); pr.rotation.y = -0.45; g.add(pr)
  }

  g.position.set(x, 0, z)
  scene.add(g)
  return { g, glow, plugBody }
}

// Draw painted crisp headphones right on top of hero's card canvas
function drawHeroWithPhones(pen, outfit, opts) {
  bodyFront(pen, outfit, opts)
  const g = pen.ctx ?? pen.g
  if (!g) return
  g.save()
  g.strokeStyle = '#38bdf8'; g.lineWidth = 22
  g.beginPath(); g.arc(300, 290, 128, Math.PI * 1.08, -Math.PI * 0.08); g.stroke()
  g.fillStyle = '#0f172a'; g.strokeStyle = '#38bdf8'; g.lineWidth = 10
  g.beginPath(); g.roundRect(148, 250, 44, 96, 18); g.fill(); g.stroke()
  g.beginPath(); g.roundRect(408, 250, 44, 96, 18); g.fill(); g.stroke()
  g.restore()
}

export default {
  create({ THREE, scene }) {
    const st = stage(THREE, scene, { light: 'day', az: 128, el: 38 })
    // Painted 3D town street extending far into distance
    street(THREE, scene, { from: 22, to: -100, width: 7.4, gap: 7.8, seed: 7 })
    for (let k = 0; k < 7; k++) {
      tree(THREE, scene, -6.2, 8 - k * 14, 0.92)
      lamp(THREE, scene, 6.2, 3 - k * 14)
    }

    // Crisp painted white zebra crosswalk stripes across the empty asphalt at z = -4
    const stripeMat = lam('zebra', () => ({ color: '#f8fafc' }))
    for (let s = -3; s <= 3; s++) {
      const zbar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 2.8), stripeMat)
      zbar.position.set(s * 1.02, 0.015, -4.0)
      zbar.receiveShadow = true
      scene.add(zbar)
    }

    // Orange construction barricades closing off street at both sides
    buildBarricade(THREE, scene, -1.8, -22)
    buildBarricade(THREE, scene, 1.8, -22)
    buildBarricade(THREE, scene, -1.6, 12)
    buildBarricade(THREE, scene, 1.6, 12)

    // Hero 3D glowing crosswalk signal pole on the right curb
    const signal = buildCrosswalkSignal(THREE, scene, 3.55, -1.75)

    // Cast: First stubborn guy, Jogger, Businessman, Red-hoodie headphones hero, + 14 crowd extras!
    const guy1 = card(THREE, scene, 4.3, -4.0)
    const jogger = card(THREE, scene, 5.1, -3.4)
    const biz = card(THREE, scene, 5.3, -4.7)
    const hero = card(THREE, scene, 12.0, -4.0)

    const crowd = []
    for (let i = 0; i < 14; i++) {
      const row = Math.floor(i / 3)
      const col = (i % 3) - 1
      const cx = 6.2 + row * 1.05 + (i % 2) * 0.18
      const cz = -4.0 + col * 0.95 + (row % 2) * 0.12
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

    // Signal red light pulse
    s.signal.glow.intensity = 4.2 + Math.sin(g * 5.0) * 1.1

    // Visibility & choreography per beat
    const showGuy1 = i >= 3 || i === 0
    const showJogBiz = i >= 4 || i === 0
    const showCrowd = i >= 4 || i === 0
    const heroActive = i >= 6

    s.guy1.mesh.visible = showGuy1; s.guy1.blob.visible = showGuy1
    s.jogger.mesh.visible = showJogBiz; s.jogger.blob.visible = showJogBiz
    s.biz.mesh.visible = showJogBiz; s.biz.blob.visible = showJogBiz
    s.crowd.forEach((m) => { m.c.mesh.visible = showCrowd; m.c.blob.visible = showCrowd })
    s.hero.mesh.visible = heroActive; s.hero.blob.visible = heroActive

    // Beat 4: First guy walks up to curb, looks left/right, stops dead
    if (i === 3) {
      const gx = 6.2 - Math.min(1, p * 1.8) * 1.9
      s.guy1.move(gx, -4.0)
      const walking = p < 0.55
      const look = p < 0.65 ? 0 : p < 0.80 ? -1 : 1
      s.guy1.draw(`g1_${i}_${walking ? pose % 4 : look}_${blink(0)}`, (pen) =>
        bodyFront(pen, GUY_BLUE, { mode: walking ? 'stroll' : 'stand', phase: pose / 8, expr: 'nervous', look, blink: blink(0), seed: 11 }))
    } else {
      s.guy1.move(4.3, -4.0)
      const ex = i === 7 ? 'shock' : i === 5 ? 'stern' : i >= 8 ? 'dazed' : 'nervous'
      s.guy1.draw(`g1_${i}_${ex}_${blink(0)}`, (pen) =>
        bodyFront(pen, GUY_BLUE, { mode: 'stand', expr: ex, blink: blink(0), look: i >= 6 ? -1 : 0, seed: 11 }))
    }

    s.jogger.draw(`jog_${i}_${blink(1)}`, (pen) =>
      bodyFront(pen, JOGGER, { mode: 'stand', expr: i === 7 ? 'shock' : i === 5 ? 'pained' : 'neutral', blink: blink(1), seed: 15 }))
    s.biz.draw(`biz_${i}_${blink(2)}`, (pen) =>
      bodyFront(pen, BIZ, { mode: 'stand', expr: i === 7 ? 'shock' : i === 5 ? 'stern' : 'neutral', blink: blink(2), seed: 21 }))

    s.crowd.forEach((m) => {
      const ex = i === 7 ? 'shock' : i === 5 ? 'stern' : i >= 9 ? 'nervous' : 'neutral'
      // On beat 5 (crowd_build), pop crowd rows in smoothly
      if (i === 4) {
        const show = p > (m.idx / 14) * 0.72
        m.c.mesh.visible = show; m.c.blob.visible = show
      }
      m.c.draw(`cr_${m.idx}_${i}_${ex}_${blink(m.idx + 3)}`, (pen) =>
        bodyFront(pen, m.o, { mode: 'stand', expr: ex, blink: blink(m.idx + 3), seed: 30 + m.idx }))
    })

    // Signature @notthatdeepdraws red-hoodie hero strolling casually straight across the empty road!
    if (i === 6) {
      const hx = 4.6 - p * 8.4
      s.hero.move(hx, -4.0)
      s.hero.draw(`hero_walk_${pose % 4}_${blink(9)}`, (pen) =>
        drawHeroWithPhones(pen, HERO_RED, { mode: 'stroll', phase: pose / 8, expr: 'smile', blink: blink(9), seed: 7 }))
    } else if (i >= 7) {
      s.hero.move(i === 8 ? 0.0 : -3.8, -4.0)
      s.hero.draw(`hero_stand_${i}_${blink(9)}`, (pen) =>
        drawHeroWithPhones(pen, HERO_RED, { mode: 'stand', expr: i === 8 ? 'grin' : 'smile', blink: blink(9), seed: 7 }))
    }

    // 12 DISTINCT GLIDING 3D CAMERA SHOTS (never staring at one flat wall!)
    let c
    if (i === 0) {
      // Low-angle push-in on crosswalk + glowing red DON'T WALK hand + stopped crowd
      c = camAt([
        { t: 0, pos: [-2.8, 1.45, 5.2], look: [3.8, 2.1, -3.2], fov: 40 },
        { t: beat.dur, pos: [-0.8, 1.65, 2.4], look: [3.65, 2.35, -2.5], fov: 35 },
      ], t)
    } else if (i === 1) {
      // Sweeping golden 3D drone flyover down the completely empty barricaded street!
      c = camAt([
        { t: 0, pos: [0.0, 9.5, 14.0], look: [0.0, 0.5, -18.0], fov: 46 },
        { t: beat.dur, pos: [-0.8, 6.2, 4.0], look: [0.0, 0.5, -24.0], fov: 44 },
      ], t)
    } else if (i === 2) {
      // Close-up push into glowing red DON'T WALK hand!
      c = camAt([
        { t: 0, pos: [2.9, 3.1, 2.0], look: [3.55, 3.22, -1.6], fov: 32 },
        { t: beat.dur, pos: [3.3, 3.18, 0.65], look: [3.55, 3.24, -1.55], fov: 30 },
      ], t)
    } else if (i === 3) {
      // First guy arriving & nervously checking empty road (camera clear of pole!)
      c = camAt([
        { t: 0, pos: [0.6, 1.75, -0.2], look: [4.4, 1.35, -4.0], fov: 38 },
        { t: beat.dur, pos: [1.3, 1.7, -0.8], look: [4.3, 1.4, -4.0], fov: 35 },
      ], t)
    } else if (i === 4) {
      // Side-tracking crowd build-up stretching back down sidewalk (pole completely clear!)
      c = camAt([
        { t: 0, pos: [1.8, 2.2, -5.8], look: [5.6, 1.3, -4.0], fov: 44 },
        { t: beat.dur, pos: [2.2, 2.6, -6.5], look: [6.8, 1.25, -4.0], fov: 46 },
      ], t)
    } else if (i === 5) {
      // Tense low-angle shot across impatient glaring crowd (pole clear!)
      c = camAt([
        { t: 0, pos: [1.6, 1.5, -2.6], look: [5.2, 1.4, -4.0], fov: 36 },
        { t: beat.dur, pos: [2.0, 1.5, -2.9], look: [4.9, 1.45, -4.0], fov: 33 },
      ], t)
    } else if (i === 6) {
      // Smooth 3D tracking shot following headphones hero strolling across empty road!
      const hx = 4.6 - p * 8.4
      c = { pos: [hx + 1.2, 1.65, 1.8], look: [hx, 1.35, -4.0], fov: 36 }
    } else if (i === 7) {
      // Hard silence freeze frame on shocked crowd staring wide-eyed (pole clear!)
      c = { pos: [1.3, 1.65, -2.4], look: [5.1, 1.45, -4.0], fov: 38 }
    } else if (i === 8) {
      // Act 2 moody slow orbit around signature red-hoodie hero in middle of empty road!
      const ang = -0.35 + p * 0.7
      c = { pos: [Math.sin(ang) * 4.4, 1.6, -4.0 + Math.cos(ang) * 4.4], look: [0.0, 1.35, -4.0], fov: 34 }
    } else if (i === 9) {
      // High overhead 3D intersection reveal — tiny crowd obeying red hand on empty street!
      c = camAt([
        { t: 0, pos: [-2.0, 11.5, 4.5], look: [4.2, 0.5, -4.0], fov: 44 },
        { t: beat.dur, pos: [1.5, 9.2, 3.0], look: [4.4, 0.5, -4.0], fov: 42 },
      ], t)
    } else if (i === 10) {
      // Clean wide side-view looking down sidewalk at crowd obeying red pole (zero blocked faces!)
      c = camAt([
        { t: 0, pos: [0.2, 1.9, -6.2], look: [4.5, 1.8, -3.2], fov: 42 },
        { t: beat.dur, pos: [0.8, 1.75, -5.8], look: [4.1, 1.6, -3.0], fov: 38 },
      ], t)
    } else {
      // Cold mic-drop callback: glide straight onto the unplugged black power cord & silver prongs!
      // Pole base is at (3.55, 0, -1.75); plug prongs sit right at (4.86, 0.05, -1.06)!
      c = camAt([
        { t: 0, pos: [3.2, 1.75, 1.35], look: [4.45, 0.42, -1.45], fov: 44 },
        { t: beat.dur * 0.55, pos: [4.0, 1.25, 0.85], look: [4.62, 0.26, -1.28], fov: 42 },
        { t: beat.dur, pos: [4.15, 1.15, 0.72], look: [4.72, 0.26, -1.22], fov: 40 },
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
