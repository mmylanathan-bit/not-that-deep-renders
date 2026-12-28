// Set pieces for the cartoon world (all two-tone materials via build.js lam(), painted textures via paint.js ctex()):
// a street with houses, market stalls, bunting, clock faces and a clock tower, a steam train on rails, a platform,
// trees and lamps, plus a crowd of flat cards and the camera grammar (eased glides between keys, a slow push-in on holds).
import { Batch, house, lam, boxGeo, V } from './build.js'
import { cobbleHD, stoneHD, grassHD, rep, ctex } from './paint.js'
import { card } from './world.js'
import { bodyFront, townsfolk, KID } from './toon.js'

const add = (scene, m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m }
const mesh = (THREE, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m }
const col = (key, c) => lam(key, () => ({ color: c }))

/** Street along z: cobbles, pavements, grass beyond, two rows of houses (gap = half width of the open space). */
export function street(THREE, scene, { gap = 7.1, from = 14, to = -110, width = 9, seed = 0, rows = [-1, 1] } = {}) {
  const plane = (w, d, mat, x, z, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m) }
  const len = from - to
  plane(width, len, lam('street' + width, () => ({ map: rep(cobbleHD(), width / 3, len / 3) })), 0, (from + to) / 2)
  for (const sx of [-1, 1]) plane(gap - width / 2 - 0.3, len, lam('pave' + gap, () => ({ map: rep(stoneHD(), 1, len / 2.8) })), sx * (width / 2 + (gap - width / 2) / 2), (from + to) / 2, 0.12)
  plane(600, 600, lam('grass', () => ({ map: rep(grassHD(), 90, 90) })), 0, -40, -0.02)
  const b = new Batch(); let si = seed
  for (const sx of rows) { let z = from; while (z > to) { const w = 6 + ((si * 7) % 4), h = 5.2 + ((si * 5) % 3) * 1.4; house(b, sx * (gap + 3), z - w / 2, sx < 0 ? Math.PI / 2 : -Math.PI / 2, w, 6, h, si++); z -= w + 0.2 } }
  b.build(scene)
}
export function tree(THREE, scene, x, z, s = 1) { add(scene, mesh(THREE, new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 2.6 * s, 10), col('trunk', '#8a5a3c'), x, 1.3 * s, z)); const c = add(scene, mesh(THREE, new THREE.IcosahedronGeometry(1.5 * s, 1), col('leaf', '#5aa84a'), x, 3.6 * s, z)); c.scale.set(1, 1.1, 1) }
export function lamp(THREE, scene, x, z) { const iron = col('iron', '#3a3f4a'); add(scene, mesh(THREE, new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8), iron, x, 1.8, z)); add(scene, mesh(THREE, new THREE.BoxGeometry(0.42, 0.55, 0.42), col('lampglass', '#f5e7b8'), x, 3.75, z)); const c = add(scene, mesh(THREE, new THREE.ConeGeometry(0.36, 0.3, 4), iron, x, 4.17, z)); c.rotation.y = Math.PI / 4 }
/** A painted sign texture (text on a coloured board). */
export const signTex = (text, bg = '#f4e7c8', fg = '#3a2230') => ctex('sign' + text + bg, 512, 160, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(8, 8, 496, 144); g.fillStyle = fg; g.font = 'bold 84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 86) })
/** Market stall facing +z: counter, posts, a striped awning, a sign; returns the group. */
export function stall(THREE, scene, x, z, { stripe = '#d6453c', sign = 'ICE CREAM', yaw = 0, wood = '#b07a4a' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g)
  const W = col('stallwood' + wood, wood), put = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  put(new THREE.BoxGeometry(2.6, 1.0, 0.9), W, 0, 0.5, 0); put(new THREE.BoxGeometry(2.8, 0.08, 1.05), col('counterTop', '#e8d2a8'), 0, 1.04, 0.02)
  for (const sx of [-1.25, 1.25]) for (const sz of [-0.4, 0.4]) put(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), W, sx, 1.2, sz)
  const aw = ctex('awning' + stripe, 512, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6efe0' : stripe; c.fillRect(i * 64, 0, 64, 256) } c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 230, 512, 26) })
  const a = put(new THREE.PlaneGeometry(3.0, 1.4), lam('awning' + stripe, () => ({ map: aw, side: THREE.DoubleSide })), 0, 2.55, 0.35); a.rotation.x = -1.05
  for (let i = 0; i < 10; i++) { const f = put(new THREE.ConeGeometry(0.1, 0.16, 3), col('aw' + stripe, stripe), -1.35 + i * 0.3, 2.12, 0.92); f.rotation.set(Math.PI, 0, 0) } // a small scalloped fringe
  const s = put(new THREE.PlaneGeometry(2.0, 0.62), lam('signm' + sign, () => ({ map: signTex(sign) })), 0, 3.05, 0.05)
  return g
}
/** Flags on a sagging string from a to b ([x,y,z]). */
export function bunting(THREE, scene, a, b, n = 18, cols = ['#d6453c', '#f2c94c', '#3f6fb5', '#5aa84a', '#f6efe0']) {
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, y = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 0.5
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 3), col('flag' + cols[i % cols.length], cols[i % cols.length])); f.position.set(a[0] + (b[0] - a[0]) * k, y - 0.2, a[2] + (b[2] - a[2]) * k); f.rotation.x = Math.PI; f.castShadow = true; scene.add(f) }
}
/** A clock face texture at h:m. */
export const clockTex = (h, m, key = '') => ctex(`clock${h}_${m}${key}`, 256, 256, (g) => {
  g.fillStyle = '#f7f1e1'; g.strokeStyle = '#221f2e'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.stroke(); g.lineCap = 'round'
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = 8; g.beginPath(); g.moveTo(128 + 80 * Math.cos(a), 128 + 80 * Math.sin(a)); g.lineTo(128 + 96 * Math.cos(a), 128 + 96 * Math.sin(a)); g.stroke() }
  const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2 - Math.PI / 2, ma = m / 60 * Math.PI * 2 - Math.PI / 2
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 55 * Math.cos(ha), 128 + 55 * Math.sin(ha)); g.stroke()
  g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 82 * Math.cos(ma), 128 + 82 * Math.sin(ma)); g.stroke()
})
/** Stone clock tower with a clock on its front (+z); returns the clock face mesh (swap its map to move the hands). */
export function clockTower(THREE, scene, x, z, { h = 14, time = [12, 0] } = {}) {
  const st = lam('towerStone', () => ({ map: rep(stoneHD(), 2, 6) }))
  add(scene, mesh(THREE, new THREE.BoxGeometry(4, h, 4), st, x, h / 2, z))
  add(scene, mesh(THREE, new THREE.BoxGeometry(4.6, 0.5, 4.6), col('towerTrim', '#efe3c8'), x, h, z))
  const r = add(scene, mesh(THREE, new THREE.ConeGeometry(3.4, 4.2, 4), col('towerRoof', '#7a5a8c'), x, h + 2.35, z)); r.rotation.y = Math.PI / 4
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), lam('clockface' + time.join(), () => ({ map: clockTex(...time) }))); face.position.set(x, h - 2.2, z + 2.02); face.receiveShadow = true; scene.add(face)
  return face
}
/** Railway along x at z: sleepers and two rails, and a platform on the +z side. */
export function railway(THREE, scene, z, { from = -40, to = 40, platform = true } = {}) {
  const len = to - from, cx = (from + to) / 2
  for (let x = from; x < to; x += 0.9) add(scene, mesh(THREE, new THREE.BoxGeometry(0.28, 0.12, 2.4), col('sleeper', '#6a4a35'), x, 0.06, z), false)
  for (const dz of [-0.72, 0.72]) add(scene, mesh(THREE, new THREE.BoxGeometry(len, 0.14, 0.1), col('rail', '#5a5f6a'), cx, 0.19, z + dz))
  if (platform) add(scene, mesh(THREE, new THREE.BoxGeometry(len, 0.9, 4), lam('platform', () => ({ map: rep(stoneHD(), len / 4, 1) })), cx, 0.45, z + 3.4))
}
/** A little steam engine on the rails (front toward +x); returns its group (move it along x). */
export function train(THREE, scene, x, z, { body = '#2f5f6a', trim = '#d6453c' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g)
  const put = (geo, mat, px, py, pz, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  const B = col('trainBody' + body, body), T = col('trainTrim' + trim, trim), K = col('trainBlack', '#2a2a33')
  put(new THREE.CylinderGeometry(0.85, 0.85, 4.2, 24), B, 0.6, 1.75, 0, 0, Math.PI / 2) // boiler
  put(new THREE.BoxGeometry(2.0, 2.6, 2.1), B, -2.2, 2.05, 0); put(new THREE.BoxGeometry(2.3, 0.2, 2.4), K, -2.2, 3.45, 0) // cab + roof
  put(new THREE.CylinderGeometry(0.3, 0.42, 1.3, 14), K, 2.1, 3.1, 0) // chimney
  put(new THREE.BoxGeometry(5.6, 0.35, 2.0), K, -0.3, 0.75, 0)
  for (const wx of [-2.0, -0.6, 0.8, 2.1]) for (const sz of [-0.95, 0.95]) put(new THREE.CylinderGeometry(wx > 0.5 ? 0.45 : 0.6, wx > 0.5 ? 0.45 : 0.6, 0.18, 20), T, wx, wx > 0.5 ? 0.62 : 0.78, sz, Math.PI / 2)
  put(new THREE.BoxGeometry(0.6, 0.6, 1.4), T, 3.0, 0.9, 0) // cow-catcher block
  return g
}
/** A crowd of flat townsfolk cards at positions [[x, z, variant, opts], ...]. Each gets draw(t, opts) via update. */
export function crowd(THREE, scene, spots) { return spots.map(([x, z, v = 0, o = {}]) => ({ c: card(THREE, scene, x, z), v, o })) }
export function drawCrowd(list, camera, t, over = {}) {
  for (const { c, v, o } of list) { const kid = o.kid, blink = ((t + v * 0.71) % 3.4) < 0.12, expr = over.expr ?? o.expr ?? 'neutral', look = o.look ?? 0, bob = Math.floor(t * 6 + v) % 2
    const outfit = kid ? { ...KID, jacket: ['#f08a2c', '#3f9a5a', '#c25a7a', '#3f6fb5'][v % 4], cap: ['#e2453c', '#f2c94c', '#3f6fb5', '#5aa84a'][v % 4] } : townsfolk(v)
    c.draw(`${v}|${expr}|${blink}|${o.prop ?? ''}|${over.wave ? bob : ''}`, (p) => bodyFront(p, outfit, { mode: 'stand', expr, blink, look, prop: o.prop ?? null, wave: over.wave ? 0.5 + 0.4 * bob : 0, seed: v }))
    c.face(camera) }
}
/** Camera grammar from the reference: eased glides between keys, a slow push-in while holding. keys = [{ t, pos, look, fov, glide }] */
export function camAt(keys, t) {
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1].t) i++
  const a = keys[i], b = keys[i + 1], ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))
  const held = (tt) => { const dir = a.look.map((v, j) => v - a.pos[j]), n = Math.hypot(...dir), push = Math.min(0.06 * Math.max(0, tt - a.t), 0.5) / n; return a.pos.map((v, j) => v + dir[j] * push) }
  if (b && b.glide && t > b.t - b.glide) { const t0 = b.t - b.glide, k = ease((t - t0) / b.glide), L = (p, q) => p.map((v, j) => v + (q[j] - v) * k); return { pos: L(held(t0), b.pos), look: L(a.look, b.look), fov: a.fov + (b.fov - a.fov) * k } }
  return { pos: held(t), look: a.look, fov: a.fov }
}

/** An antique motor car (1890s-1900s) facing +x: open body, bench seat, big spoked wheels, a tiller. Returns the group;
 *  .seat is where a driver card stands (add the card's y offset), .wheels spin with .roll(distance). */
export function oldCar(THREE, scene, x, z, { body = '#2f5f4a', trim = '#d8a845' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g)
  const put = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  const B = col('carBody' + body, body), T = col('carTrim' + trim, trim), K = col('carBlack', '#25252c'), S = col('carSeat', '#7a3a2a')
  put(new THREE.BoxGeometry(2.4, 0.6, 1.3), B, 0, 0.95, 0); put(new THREE.BoxGeometry(0.9, 0.5, 1.3), B, 0.95, 1.2, 0) // body + front box
  put(new THREE.BoxGeometry(0.7, 0.18, 1.2), S, -0.55, 1.35, 0); put(new THREE.BoxGeometry(0.16, 0.7, 1.2), S, -0.95, 1.65, 0) // bench seat + back
  put(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), K, 0.1, 1.55, 0.2, 0, 0, -0.5) // tiller
  const wheels = []
  for (const [wx, r] of [[-0.85, 0.55], [0.9, 0.42]]) for (const sz of [-0.72, 0.72]) {
    const w = new THREE.Group(); w.position.set(wx, r, sz); g.add(w); wheels.push(w)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 28), K); rim.castShadow = true; w.add(rim)
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2 * r, 5), T); sp.rotation.z = (k / 6) * Math.PI; w.add(sp) } }
  g.userData = { wheels, roll(d) { for (const w of wheels) w.rotation.z = -d / 0.5 } }
  return g
}
/** A bicycle facing +x, wheels on the ground; .roll(distance) spins the wheels. A rider card stands at the group's position, raised. */
export function bicycle(THREE, scene, x, z, { frame = '#1f2a4a' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g)
  const F = col('bikeFrame' + frame, frame), K = col('carBlack', '#25252c'), wheels = []
  for (const wx of [-0.55, 0.55]) { const w = new THREE.Group(); w.position.set(wx, 0.36, 0); g.add(w); wheels.push(w); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 24), K); rim.castShadow = true; w.add(rim)
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.68, 4), K); sp.rotation.z = (k / 4) * Math.PI; w.add(sp) } }
  for (const [a, b] of [[[-0.55, 0.36], [0, 0.8]], [[0, 0.8], [0.55, 0.36]], [[0, 0.8], [0.5, 0.95]], [[-0.55, 0.36], [0.05, 0.4]], [[0.05, 0.4], [0, 0.8]]]) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, d, 6), F); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; m.castShadow = true; g.add(m) }
  g.userData = { wheels, roll(d) { for (const w of wheels) w.rotation.z = -d / 0.34 } }
  return g
}
