// The "cartoon world" post chain, ported to three's own post-processing from the claude-animated-shorts bridge short
// (ink.ts, lensblur.ts, grade.ts, Bridge.tsx; MIT, by the author, used with permission):
//   render -> InkPass (near-black world outlines from depth + normals, width by distance) -> thin-lens blur (pre + main
//   gather, no halos) -> bloom (only what is brighter than 1.0) -> PBR Neutral tone map + colour grade (7-knot curve,
//   saturation by zone, split tint, vignette) -> screen.
// Everything that must not be outlined (sprites, points, glass, smoke, light shafts, the toon's face decal) goes on the
// NOINK layer by itself (noInkFallback). Use: const post = cartoonPost(THREE, renderer, scene, camera, W, H); then every
// frame post.render({ focus, cInf }) instead of renderer.render.
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

export const NOINK = 3
/** Layer for flat character cards: they block the world's ink behind them and give the lens blur their depth, but get no world ink (they carry their own outline). */
export const CARDS = 4

const FS_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`
const NORMAL_VERT = /* glsl */ `
#include <common>
uniform mat3 cutUv;
varying vec3 vN; varying vec3 vV; varying vec2 vCut;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  vN = transformedNormal;
  vCut = (cutUv * vec3(uv, 1.0)).xy;
  #include <begin_vertex>
  #include <project_vertex>
  vV = mvPosition.xyz;
}`
const NORMAL_FRAG = /* glsl */ `
uniform sampler2D tCut; uniform float cut; uniform float block;
varying vec3 vN; varying vec3 vV; varying vec2 vCut;
void main() {
  if (cut > 0.0 && texture2D(tCut, vCut).a < cut) discard;
  if (block > 0.5) { gl_FragColor = vec4(0.0); return; } // a card: depth only, no ink on it
  vec3 n;
  if (dot(vN, vN) < 1e-8) n = normalize(cross(dFdx(vV), dFdy(vV)));
  else n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  gl_FragColor = vec4(n, 1.0);
}`
const MASK_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tNormal; uniform sampler2D tDepth; uniform vec2 texel;
uniform float cNear; uniform float cFar; uniform float p00; uniform float p11;
uniform float wNear; uniform float wFar; uniform float dNear; uniform float dFar; uniform float creaseScale;
uniform float depthLo; uniform float depthHi; uniform float cosLo; uniform float cosHi; uniform float concaveGain;
uniform float farOpacity; uniform float fadeNear; uniform float fadeFar; uniform float strength; uniform float pxScale;
uniform vec2 fogRange; uniform float fogStart;
varying vec2 vUv;
const vec2 STEP[4] = vec2[4](vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, -1.0));
const float SLEN[4] = float[4](1.0, 1.0, 1.41421, 1.41421);
#define RMAX 9
float dist(vec2 uv) { return -perspectiveDepthToViewZ(textureLod(tDepth, uv, 0.0).x, cNear, cFar); }
vec3 viewPos(vec2 uv, float d) { vec2 n = uv * 2.0 - 1.0; return vec3(n.x * d / p00, n.y * d / p11, -d); }
float crease(vec3 n0, vec3 P0, float zc, vec2 uq, float zq) {
  vec4 nq = textureLod(tNormal, uq, 0.0);
  if (nq.a < 0.5 || abs(zq - zc) > zc * depthLo) return 0.0;
  float k = 1.0 - smoothstep(cosHi, cosLo, dot(n0, nq.xyz));
  if (dot(viewPos(uq, zq) - P0, n0) > 0.0) k *= concaveGain;
  return k;
}
void main() {
  vec4 nc = textureLod(tNormal, vUv, 0.0);
  if (nc.a < 0.5) { gl_FragColor = vec4(0.0); return; }
  float zc = dist(vUv);
  float t = clamp(log(zc / dNear) / log(dFar / dNear), 0.0, 1.0);
  float w = mix(wNear, wFar, t) * pxScale, hc = 0.5 * w * creaseScale, Wc = 1.0 / zc;
  vec3 n0 = nc.xyz, P0 = viewPos(vUv, zc);
  float eD = 0.0, eN = 0.0;
  for (int a = 0; a < 4; a++) {
    for (int r = 1; r <= RMAX; r++) {
      vec2 o = STEP[a] * texel * float(r);
      float d = (float(r) - 0.5) * SLEN[a];
      float cw = clamp(w + 0.5 - d, 0.0, 1.0), ch = clamp(hc + 0.5 - d, 0.0, 1.0);
      if (cw <= 0.0 && ch <= 0.0) break;
      float z1 = dist(vUv - o), z2 = dist(vUv + o);
      float s = (1.0 / z1 + 1.0 / z2 - 2.0 * Wc) / Wc;
      eD = max(eD, smoothstep(depthLo, depthHi, -s) * cw);
      if (ch > 0.0) eN = max(eN, max(crease(n0, P0, zc, vUv - o, z1), crease(n0, P0, zc, vUv + o, z2)) * ch);
    }
  }
  float ink = max(eD, eN) * strength * mix(1.0, farOpacity, t) * (1.0 - smoothstep(fadeNear, fadeFar, zc));
  float f0 = max(fogRange.x, fogStart);
  float fogK = fogRange.y > f0 ? clamp((zc - f0) / (fogRange.y - f0), 0.0, 1.0) : 0.0;
  gl_FragColor = vec4(ink, fogK, 0.0, 1.0);
}`
const COMP_FRAG = /* glsl */ `
uniform sampler2D tDiffuse; uniform sampler2D tMask; uniform vec2 texel; uniform vec3 inkColor; uniform vec3 fogColor; uniform float fogInk;
varying vec2 vUv;
float m(float x, float y) { return texture2D(tMask, vUv + vec2(x, y) * texel).r; }
void main() {
  float a = (4.0 * m(0.0, 0.0) + 2.0 * (m(1.0, 0.0) + m(-1.0, 0.0) + m(0.0, 1.0) + m(0.0, -1.0)) + m(1.0, 1.0) + m(-1.0, 1.0) + m(1.0, -1.0) + m(-1.0, -1.0)) / 16.0;
  vec4 c = texture2D(tDiffuse, vUv);
  float fk = texture2D(tMask, vUv).g;
  vec3 inkC = mix(inkColor, fogColor, fk * fogInk);
  vec3 g = pow(max(c.rgb, 0.0), vec3(1.0 / 2.2));
  gl_FragColor = vec4(pow(mix(g, pow(inkC, vec3(1.0 / 2.2)), a), vec3(2.2)), c.a);
}`

/** World ink lines (their InkPass): world normals + depth in its own target, an edge mask, then near-black lines. */
class InkPass extends Pass {
  constructor(THREE, scene, camera, o = {}) {
    super()
    o = { color: '#030303', strength: 1, widthNear: 5.1, widthFar: 3.3, distNear: 6, distFar: 90, creaseScale: 0.8, depthLo: 0.01, depthHi: 0.03, angleLo: 35, angleHi: 50, concaveGain: 0.7, farOpacity: 0.95, fadeNear: 150, fadeFar: 450, ...o }
    this.T = THREE; this.scene = scene; this.camera = camera; camera.layers.enable(NOINK)
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) })
    this.maskRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })
    this.normalMat = new THREE.ShaderMaterial({ vertexShader: NORMAL_VERT, fragmentShader: NORMAL_FRAG, side: THREE.DoubleSide,
      uniforms: { tCut: { value: null }, cut: { value: 0 }, cutUv: { value: new THREE.Matrix3() }, block: { value: 0 } } })
    camera.layers.enable(CARDS)
    // per object: keep cut-out shapes (map + alphaTest: the character cards) and mark cards as ink blockers
    this.normalMat.onBeforeRender = (_r, _s, _c, _g, object) => {
      const src = Array.isArray(object.material) ? object.material[0] : object.material, u = this.normalMat.uniforms, map = src && src.alphaTest > 0 ? src.map : null
      u.tCut.value = map; u.cut.value = map ? src.alphaTest : 0; if (map) { map.updateMatrix(); u.cutUv.value.copy(map.matrix) }
      u.block.value = object.layers.isEnabled(CARDS) && !object.layers.isEnabled(0) ? 1 : 0; this.normalMat.uniformsNeedUpdate = true
    }
    const fs = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false })
    this.texel = new THREE.Vector2(1, 1)
    this.maskMat = fs(MASK_FRAG, { tNormal: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, texel: { value: this.texel }, cNear: { value: 0.1 }, cFar: { value: 500 }, p00: { value: 1 }, p11: { value: 1 },
      wNear: { value: o.widthNear }, wFar: { value: o.widthFar }, dNear: { value: o.distNear }, dFar: { value: o.distFar }, creaseScale: { value: o.creaseScale }, depthLo: { value: o.depthLo }, depthHi: { value: o.depthHi },
      cosLo: { value: Math.cos(o.angleLo * Math.PI / 180) }, cosHi: { value: Math.cos(o.angleHi * Math.PI / 180) }, concaveGain: { value: o.concaveGain }, farOpacity: { value: o.farOpacity }, fadeNear: { value: o.fadeNear }, fadeFar: { value: o.fadeFar },
      strength: { value: o.strength }, pxScale: { value: 1 }, fogRange: { value: new THREE.Vector2() }, fogStart: { value: 60 } })
    this.compMat = fs(COMP_FRAG, { tDiffuse: { value: null }, tMask: { value: this.maskRT.texture }, texel: { value: this.texel }, inkColor: { value: new THREE.Color(o.color) }, fogColor: { value: new THREE.Color() }, fogInk: { value: 0.3 } })
    this.quad = new FullScreenQuad(this.maskMat); this.clear = new THREE.Color()
  }
  get depthTexture() { return this.rt.depthTexture }
  setSize(w, h) { this.rt.setSize(w, h); this.maskRT.setSize(w, h); this.texel.set(1 / w, 1 / h); this.maskMat.uniforms.pxScale.value = h / 1920 }
  render(renderer, writeBuffer, readBuffer) {
    const { scene, camera: cam } = this, mask = cam.layers.mask, ov = scene.overrideMaterial, bg = scene.background, shadowAuto = renderer.shadowMap.autoUpdate
    renderer.getClearColor(this.clear); const ca = renderer.getClearAlpha()
    cam.layers.disable(NOINK); scene.overrideMaterial = this.normalMat; scene.background = null; renderer.shadowMap.autoUpdate = false
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(this.rt); renderer.clear(true, true, false); renderer.render(scene, cam)
    cam.layers.mask = mask; scene.overrideMaterial = ov; scene.background = bg; renderer.shadowMap.autoUpdate = shadowAuto; renderer.setClearColor(this.clear, ca)
    const u = this.maskMat.uniforms, e = cam.projectionMatrix.elements; u.cNear.value = cam.near; u.cFar.value = cam.far; u.p00.value = e[0]; u.p11.value = e[5]
    if (scene.fog?.isFog) { u.fogRange.value.set(scene.fog.near, scene.fog.far); this.compMat.uniforms.fogColor.value.copy(scene.fog.color) } else u.fogRange.value.set(0, 0)
    this.quad.material = this.maskMat; renderer.setRenderTarget(this.maskRT); this.quad.render(renderer)
    this.compMat.uniforms.tDiffuse.value = readBuffer.texture; this.quad.material = this.compMat
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer)
  }
}

const LENS_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 texelSize; uniform vec2 resolution;
uniform float cNear; uniform float cFar; uniform float focus; uniform float cInf; uniform float nearScale; uniform float maxCoC;
varying vec2 vUv;
#define GOLDEN 2.39996323
float cocAt(float d, float s) { float c = cInf * s * (1.0 - focus / max(d, 1e-3)); if (c < 0.0) c *= nearScale; return clamp(c, -maxCoC * s, maxCoC * s); }
float distAt(vec2 uv) { float z = textureLod(tDepth, uv, 0.0).x; return z >= 1.0 ? 1e4 : -perspectiveDepthToViewZ(z, cNear, cFar); }
void main() {
  vec4 inputColor = texture2D(tDiffuse, vUv);
  if (cInf < 0.25) { gl_FragColor = inputColor; return; }
  float s = resolution.y / 1920.0, d0 = distAt(vUv), r0 = abs(cocAt(d0, s)), R = r0 * SPREAD;
  vec3 acc = inputColor.rgb; float wsum = 1.0;
  if (R > 0.5) for (int i = 0; i < TAPS; i++) {
    float rr = sqrt((float(i) + 0.5) / float(TAPS)) * R, a = float(i) * GOLDEN + ROT;
    vec2 suv = vUv + vec2(cos(a), sin(a)) * rr * texelSize;
    float ds = distAt(suv), rs = abs(cocAt(ds, s)) * SPREAD;
    if (ds > d0) rs = min(rs, R);
    float w = clamp(rs - rr + 0.5, 0.0, 1.0);
    acc += texture2D(tDiffuse, suv).rgb * w; wsum += w;
  }
  vec3 col = acc / wsum;
#if NEAR_TAPS > 0
  float M = maxCoC * s; vec3 fg = vec3(0.0); float fw = 0.0, cov = 0.0;
  for (int i = 0; i < NEAR_TAPS; i++) {
    float rr = sqrt((float(i) + 0.5) / float(NEAR_TAPS)) * M; if (rr <= R) continue;
    float a = float(i) * GOLDEN + 1.0; vec2 suv = vUv + vec2(cos(a), sin(a)) * rr * texelSize;
    float ds = distAt(suv); if (ds >= d0 * 0.97) continue;
    float rs = abs(cocAt(ds, s)), w = clamp(rs - rr + 0.5, 0.0, 1.0);
    fg += texture2D(tDiffuse, suv).rgb * w; fw += w; cov += w * (M * M) / max(rs * rs, 1.0);
  }
  if (fw > 0.0) col = mix(col, fg / fw, clamp(cov / float(NEAR_TAPS), 0.0, 1.0));
#endif
  gl_FragColor = vec4(col, inputColor.a);
}`
class FullPass extends Pass { // a full-screen shader pass reading the previous image as tDiffuse
  constructor(material) { super(); this.material = material; this.quad = new FullScreenQuad(material) }
  render(renderer, writeBuffer, readBuffer) { this.material.uniforms.tDiffuse.value = readBuffer.texture; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer) }
}

// PBR Neutral tone map, then their colour grade in display space, written straight out as sRGB (the last pass)
const GRADE_FRAG = /* glsl */ `
uniform sampler2D tDiffuse; uniform float exposure;
uniform float gradeKy[7]; uniform float gradeKm[7]; uniform vec3 gradeSat; uniform vec3 gradeTintS; uniform vec3 gradeTintM; uniform vec3 gradeTintH; uniform vec2 gradeVig; uniform float gradeAmount;
varying vec2 vUv;
vec3 neutral(vec3 color) {
  const float start = 0.76, desat = 0.15;
  float x = min(color.r, min(color.g, color.b)), off = x < 0.08 ? x - 6.25 * x * x : 0.04; color -= off;
  float peak = max(color.r, max(color.g, color.b)); if (peak < start) return color;
  float d = 1.0 - start, np = 1.0 - d * d / (peak + d - start); color *= np / peak;
  float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0); return mix(color, vec3(np), g);
}
vec3 enc(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
float herm(float v, float x0, float x1, float y0, float y1, float m0, float m1) { float h = x1 - x0, t = (v - x0) / h, t2 = t * t, t3 = t2 * t; return (2.0 * t3 - 3.0 * t2 + 1.0) * y0 + (t3 - 2.0 * t2 + t) * h * m0 + (-2.0 * t3 + 3.0 * t2) * y1 + (t3 - t2) * h * m1; }
float curve(float v) { v = clamp(v, 0.0, 1.0);
  if (v < 0.1) return herm(v, 0.0, 0.1, gradeKy[0], gradeKy[1], gradeKm[0], gradeKm[1]);
  if (v < 0.25) return herm(v, 0.1, 0.25, gradeKy[1], gradeKy[2], gradeKm[1], gradeKm[2]);
  if (v < 0.5) return herm(v, 0.25, 0.5, gradeKy[2], gradeKy[3], gradeKm[2], gradeKm[3]);
  if (v < 0.75) return herm(v, 0.5, 0.75, gradeKy[3], gradeKy[4], gradeKm[3], gradeKm[4]);
  if (v < 0.9) return herm(v, 0.75, 0.9, gradeKy[4], gradeKy[5], gradeKm[4], gradeKm[5]);
  return herm(v, 0.9, 1.0, gradeKy[5], gradeKy[6], gradeKm[5], gradeKm[6]); }
void main() {
  vec3 src = enc(neutral(texture2D(tDiffuse, vUv).rgb * exposure));
  vec3 c = vec3(curve(src.r), curve(src.g), curve(src.b));
  const vec3 W = vec3(0.2126, 0.7152, 0.0722); float y = dot(c, W);
  float wS = 1.0 - smoothstep(0.0, 0.55, y), wH = smoothstep(0.45, 1.0, y), wM = 1.0 - wS - wH;
  float s = gradeSat.y + (gradeSat.x - gradeSat.y) * wS + (gradeSat.z - gradeSat.y) * wH;
  c = vec3(y) + s * (c - vec3(y)); c += wS * gradeTintS + wM * gradeTintM + wH * gradeTintH;
  float r = length(vUv * 2.0 - 1.0) * 0.70710678; c *= 1.0 - gradeVig.x * smoothstep(gradeVig.y, 1.0, r);
  gl_FragColor = vec4(mix(src, clamp(c, 0.0, 1.0), gradeAmount), 1.0);
}`
export const GRADES = { // their shipped presets (grade.ts GRADE_DAY2 / GRADE_GOLDEN2), plus a night one for interiors
  day: { ky: [0, 0.1, 0.28, 0.6, 0.835, 0.945, 1], sat: [1.0, 1.05, 1.0], tintS: [0.01, 0.002], tintM: [0, 0], tintH: [0.006, 0], vig: [0.12, 0.45] },
  golden: { ky: [0, 0.09, 0.245, 0.54, 0.8, 0.93, 1], sat: [1.0, 1.12, 1.15], tintS: [0.02, 0.002], tintM: [0, 0], tintH: [-0.012, 0.006], vig: [0.2, 0.4] },
  night: { ky: [0, 0.11, 0.3, 0.58, 0.82, 0.94, 1], sat: [1.05, 1.15, 1.05], tintS: [0.035, 0.0], tintM: [0.01, 0.0], tintH: [-0.01, 0.008], vig: [0.2, 0.42] },
}
const KX = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]
function tangents(ky) { const n = 7, h = [], d = [], m = new Array(n).fill(0); for (let k = 0; k < n - 1; k++) { h.push(KX[k + 1] - KX[k]); d.push((ky[k + 1] - ky[k]) / h[k]) } m[0] = d[0]; m[n - 1] = d[n - 2]
  for (let k = 1; k < n - 1; k++) { if (d[k - 1] * d[k] <= 0) continue; const w1 = 2 * h[k] + h[k - 1], w2 = h[k] + 2 * h[k - 1]; m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k]) } return m }
const tint = (THREE, cb, cr) => new THREE.Vector3(cr * 1.5748, cb * -0.18733 + cr * -0.46813, cb * 1.8556)

/** Anything that must not get world ink: sprites, points, lines, glass, smoke, light shafts, decals (no depth write). */
export function noInkFallback(root) {
  root.traverse((o) => {
    if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    if (o.isSprite || o.isPoints || o.isLine || mats.some((m) => m && (m.depthWrite === false || m.transparent))) o.layers.set(NOINK)
  })
}

export function cartoonPost(THREE, renderer, scene, camera, W, H, { grade = 'night', exposure = 1.0, ink = {} } = {}) {
  noInkFallback(scene)
  const comp = new EffectComposer(renderer); comp.setPixelRatio(1); comp.setSize(W, H)
  comp.addPass(new RenderPass(scene, camera))
  const inkPass = new InkPass(THREE, scene, camera, ink); comp.addPass(inkPass); inkPass.setSize(W, H)
  const lens = (taps, spread, near, rot) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: LENS_FRAG, depthTest: false, depthWrite: false,
    defines: { TAPS: taps, SPREAD: spread.toFixed(4), NEAR_TAPS: near, ROT: rot.toFixed(4) },
    uniforms: { tDiffuse: { value: null }, tDepth: { value: inkPass.depthTexture }, texelSize: { value: new THREE.Vector2(1 / W, 1 / H) }, resolution: { value: new THREE.Vector2(W, H) }, cNear: { value: 0.1 }, cFar: { value: 500 }, focus: { value: 5 }, cInf: { value: 0 }, nearScale: { value: 1.2 }, maxCoC: { value: 24 } } })
  const pre = lens(16, 0.287, 0, 0.61), main = lens(64, 0.958, 32, 0)
  comp.addPass(new FullPass(pre)); comp.addPass(new FullPass(main))
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.5, 2.2)) // only real light sources glow (glossy highlights stay below the threshold)
  const P = GRADES[grade] ?? GRADES.night
  const gm = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: GRADE_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tDiffuse: { value: null }, exposure: { value: exposure }, gradeKy: { value: P.ky.slice() }, gradeKm: { value: tangents(P.ky) }, gradeSat: { value: new THREE.Vector3(...P.sat) },
      gradeTintS: { value: tint(THREE, ...P.tintS) }, gradeTintM: { value: tint(THREE, ...P.tintM) }, gradeTintH: { value: tint(THREE, ...P.tintH) }, gradeVig: { value: new THREE.Vector2(...P.vig) }, gradeAmount: { value: 1 } } })
  comp.addPass(new FullPass(gm))
  return {
    /** focus: distance (m) to what must be sharp; cInf: blur radius (px at 1080x1920) of things at infinity (0 = none, ~6-16 typical) */
    render({ focus = 5, cInf = 8 } = {}) {
      for (const m of [pre, main]) { m.uniforms.focus.value = focus; m.uniforms.cInf.value = cInf; m.uniforms.cNear.value = camera.near; m.uniforms.cFar.value = camera.far }
      const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; comp.render(); renderer.toneMapping = tm
    },
  }
}
