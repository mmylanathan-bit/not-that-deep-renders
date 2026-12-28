// Cartoon world look: the post chain (ink, lens blur, bloom, Neutral tone map, grade) runs inside the scene's render().
export default {
  kind: '3d', palette: {},
  kit() { return {} },
  setup({ THREE, renderer }) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping },
}
