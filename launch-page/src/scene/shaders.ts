import * as THREE from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'

/** Uniforms shared by every material on the car. */
export const shared = {
  uTime: { value: 0 },
  uCut: { value: -3 },
  uXray: { value: 0 },
}

/** Makes a standard material stop at the cut plane, with a hot edge where the light is painting it. */
export function paintable<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = shared.uCut
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCar;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCar = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCar;\nuniform float uCut;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCar.z > uCut) discard;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float edge = smoothstep(0.16, 0.0, uCut - vCar.z);
        totalEmissiveRadiance += edge * edge * vec3(0.7, 1.9, 3.6);`,
      )
  }
  material.customProgramCacheKey = () => 'paintable'
  return material
}

const ghostVertex = /* glsl */ `
  varying vec3 vCar; varying vec3 vN; varying vec3 vV;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vCar = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`

/** Written first, invisibly: only the skin nearest the eye survives, so hidden layers cannot tangle the picture. */
export const ghostDepth = new THREE.ShaderMaterial({
  uniforms: { uCut: shared.uCut },
  vertexShader: ghostVertex,
  fragmentShader: `uniform float uCut; varying vec3 vCar; void main() { if (vCar.z < uCut) discard; gl_FragColor = vec4(0.0); }`,
  colorWrite: false,
  transparent: true,
  side: THREE.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: 2,
  polygonOffsetUnits: 2,
})

/** Clear glass skin: almost nothing face-on, bright where it turns away. */
export const ghostSkin = new THREE.ShaderMaterial({
  uniforms: { uCut: shared.uCut, uXray: shared.uXray },
  vertexShader: ghostVertex,
  fragmentShader: /* glsl */ `
    uniform float uCut, uXray; varying vec3 vCar; varying vec3 vN; varying vec3 vV;
    void main() {
      if (vCar.z < uCut) discard;
      float rim = pow(max(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0), 2.6);
      gl_FragColor = vec4(mix(vec3(0.16, 0.36, 0.85), vec3(0.62, 0.86, 1.0), rim) * (0.035 + rim * 0.62) * uXray, 1.0);
    }`,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
})

/** Crisp lines of constant width along every panel edge. */
export const ghostLines = new LineMaterial({ color: 0xc4ecff, linewidth: 1.5, transparent: true, depthWrite: false })
ghostLines.onBeforeCompile = (shader) => {
  shader.uniforms.uCut = shared.uCut
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float vCarZ;\nvoid main() {\nvCarZ = position.y < 0.5 ? instanceStart.z : instanceEnd.z;')
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float uCut; varying float vCarZ;\nvoid main() {\nif (vCarZ < uCut) discard;')
}

export const HEAT = /* glsl */ `
  const vec3 WORD = vec3(0.42, 0.78, 1.0);
  // white-blue, sky, indigo, purple: the colours of the light that builds the car
  vec3 heat(float t) {
    vec3 a = vec3(0.62, 0.40, 1.0), b = vec3(0.40, 0.38, 1.0), c = vec3(0.22, 0.62, 1.0), d = vec3(0.55, 0.90, 1.0);
    return t < 0.33 ? mix(a, b, t / 0.33) : t < 0.7 ? mix(b, c, (t - 0.33) / 0.37) : mix(c, d, (t - 0.7) / 0.3);
  }`
