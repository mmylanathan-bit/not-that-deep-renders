// The cartoon world's stage for our engine, after the bridge short's world.ts / cast.ts (claude-animated-shorts, MIT,
// with the author's permission): their 5-stop sky and horizon fog, the sun placed relative to the camera (LIGHTS
// az/el from the shot's view direction, frozen per shot), the two-tone and card uniforms from the light preset, and
// flat character cards drawn with their Pen (toon.js) and shaded with cardShade.
import { LIGHTS, LOOK } from './lights.js'
import { TONE, CHAR, untone } from './shade.js'
import { cardShade } from './cardshade.js'
import { Pen } from './toon.js'
import { cloudHD, CLOUD_DAY, CLOUD_GOLD } from './paint.js'
import { NOINK, CARDS } from './cartoon-post.js'

export const SU = 0.00216 // metres per design unit: a 1000-unit card is 2.16 m tall (soles at y = 975)

/** Sky dome, horizon fog, hemisphere + sun with shadows, clouds. Returns { update(camera, focus) } to call every frame. */
export function stage(THREE, scene, { light = 'day', clouds = 6, az = null, el = null } = {}) {
  const L = { ...LIGHTS[light], ...(az != null ? { az } : {}), ...(el != null ? { el } : {}) }, K = LOOK[light] // az/el: move the sun for a shot (degrees from the camera's forward axis)
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
      void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
        vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  })
  K.sky.c.forEach((h, i) => untone(h, skyMat.uniforms['c' + i].value))
  const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); skyMat.uniforms.e.value.set(e[1], e[2], e[3], e[4])
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), skyMat); sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky)
  scene.fog = new THREE.Fog(untone(L.fog), L.fogNear, L.fogFar); scene.background = null
  const hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI); scene.add(hemi)
  const sun = new THREE.DirectionalLight(L.sunCol, L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); scene.add(sun, sun.target)
  TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term
  TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat
  CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint)
  const cl = []; const pal = light === 'golden' ? CLOUD_GOLD : CLOUD_DAY
  for (let i = 0; i < clouds; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, pal), transparent: true, depthWrite: false, fog: false, toneMapped: false }))
    const a = -1.2 + i * 0.45, r = 520; m.position.set(Math.sin(a) * r, 80 + (i % 3) * 45, -Math.cos(a) * r); m.scale.setScalar(180 + (i % 3) * 60); m.layers.set(NOINK); scene.add(m); cl.push(m) }
  let frozen = null
  return {
    sun, sky,
    /** Call every frame after the camera moved. key = the shot's id: the sun direction is frozen per shot (their rule). */
    update(camera, focus, key = 0) {
      if (!frozen || frozen.key !== key) { const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize()
        const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el), hx = f.x * Math.cos(az) - f.z * Math.sin(az), hz = f.z * Math.cos(az) + f.x * Math.sin(az)
        frozen = { key, dir: new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize() } }
      const dist = camera.position.distanceTo(focus), R = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95)
      sun.position.copy(focus).addScaledVector(frozen.dir, 220); sun.target.position.copy(focus)
      const sc = sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix()
      sun.shadow.bias = L.bias; sun.shadow.normalBias = L.normalBias * (R / 12)
      sky.position.copy(camera.position); for (const m of cl) m.lookAt(camera.position.x, m.position.y, camera.position.z)
    },
  }
}

/** A flat character card standing at (x, z): draw(pen) paints it on a 600 x 1000 design canvas (soles at y 975).
 *  card.draw(key, fn) repaints only when key changes; card.face(camera) turns it to the camera (yaw only). */
export function card(THREE, scene, x, z, { scale = 1.5 } = {}) {
  const cv = document.createElement('canvas'); cv.width = 600 * scale; cv.height = 1000 * scale
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, (975 - 500) * SU, 0) // soles (design y 975) on the ground
  const mat = cardShade(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }))
  const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, 0, z); mesh.layers.set(CARDS); mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.rotation.order = 'YXZ'
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide })
  scene.add(mesh)
  // a soft contact shadow under the feet
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ color: '#2a1d2e', transparent: true, opacity: 0.28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.scale.set(1, 0.45, 1); blob.position.set(x, 0.01, z); blob.layers.set(NOINK); scene.add(blob)
  let last = null
  return {
    mesh, blob,
    draw(key, fn) { if (key === last) return; last = key; const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(scale, 0, 0, scale, 0, 0); fn(new Pen(g)); tex.needsUpdate = true },
    face(camera) { mesh.rotation.y = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z) },
    move(x2, z2) { mesh.position.set(x2, 0, z2); blob.position.set(x2, 0.01, z2) },
  }
}
