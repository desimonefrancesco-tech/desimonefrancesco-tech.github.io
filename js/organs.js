/* Heart and brain: real anatomy reduced to a net of nodes, in the style of the hands. Also the dark faces behind every drawn thing.
   Source: BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International. Changed: joined, smoothed, simplified, coloured. */
import * as THREE from 'three';
const organs = {};
export const organ = name => organs[name];
// file: number of points, number of corners, place and size in millimetres; then points (3 × 16 bit, shade, colour) and triangles
export async function load(names) {
  const done = await Promise.allSettled(names.map(async name => {
    const answer = await fetch(new URL(`../models/${name}.bin`, import.meta.url)); if (!answer.ok) throw new Error(name + ' ' + answer.status);
    const b = await answer.arrayBuffer(), v = new DataView(b), n = v.getUint32(0, true), corners = v.getUint32(4, true), size = v.getFloat32(20, true), box = [0, 1, 2].map(k => v.getFloat32(24 + k * 4, true)), mid = [0, 1, 2].map(k => v.getFloat32(8 + k * 4, true) + box[k] / 2);
    const p = new Float32Array(n * 3), look = new Uint8Array(n * 2), at = 36;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = v.getUint16(at + i * 8 + k * 2, true) / 65535 * 2 - box[k] / size; look[i * 2] = v.getUint8(at + i * 8 + 6); look[i * 2 + 1] = v.getUint8(at + i * 8 + 7); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('aLook', new THREE.BufferAttribute(look, 2, true)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(b, at + n * 8, corners), 1)); geo.computeVertexNormals();
    organs[name] = { geo, mid, half: size / 2 }; // from -1 to 1 along its longest side
  }));
  for (const { reason } of done) if (reason) console.warn('model missing:', reason); // its picture is left out
}
// the dark faces of a drawn Shape (js/figure.js)
export function register(name, shape, tone = 0) { organs[name]?.geo.dispose(); const geo = new THREE.BufferGeometry(), n = shape.pos.length / 3; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shape.pos), 3)); geo.setAttribute('aLook', new THREE.BufferAttribute(Uint8Array.from({ length: n * 3 }, (_, i) => { const v = Math.floor(i / 3), skin = shape.tint?.[v]; return [(shape.far?.(v) ?? 0) * 127.5, (skin ?? tone) * 255, skin === undefined ? 0 : 255][i % 3]; }), 3, true)); geo.setIndex(shape.idx); geo.computeVertexNormals(); organs[name] = { geo, skin: !!shape.tint?.length }; }
// its net: every edge a line, every corner a node
export function net(name) {
  const { geo } = organs[name], p = geo.attributes.position.array, q = geo.attributes.normal.array, look = geo.attributes.aLook.array, ix = geo.index.array, lines = [], seen = new Set();
  const at = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], dot = i => (seen.has(i) ? 0 : (seen.add(i), -1));
  for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const a = ix[i + k], b = ix[i + (k + 1) % 3]; if (a < b) lines.push({ a: at(p, a), b: at(p, b), na: at(q, a), nb: at(q, b), o: [look[a * 2 + 1] / 255, look[b * 2 + 1] / 255], r0: dot(a), r1: dot(b) }); }
  return { lines, pos: [...p], idx: [...ix] };
}
// the head of the person turns on its neck, so that the face still looks at you from above. uNeck: the neck, and the size of the head (0: nobody here)
export const NOD = `uniform mat3 uTurn; uniform vec4 uNeck; float neck(vec3 p) { if (uNeck.w == 0.) return 0.; vec2 q = vec2(abs(p.x), p.y - uNeck.y) / uNeck.w; return smoothstep(-.27, -.01, q.y - max(0., q.x - .24) * 3. * (1. - smoothstep(.09, .25, q.y))); }
  vec3 nod(vec3 p) { return mix(p, uNeck.xyz + uTurn * (p - uNeck.xyz), neck(p)); }`;
export function painter(renderer, camera, { uSize, uGrey, uOrange, uBack, uTown, uTurn, uNeck, uShow }) {
  const uniforms = { uSize, uGrey, uOrange, uBack, uTown, uTurn, uNeck, uShow, uEdge: { value: 0 }, uM: { value: new THREE.Matrix4() }, uAlpha: { value: 1 }, uDay: { value: 0 } };
  const vertexShader = `${NOD} uniform mat4 uM; uniform vec2 uSize; attribute vec3 aLook; varying vec3 vN, vLook; varying float vUp; uniform float uEdge;
    void main() { vLook = aLook; vUp = position.y; bool own = aLook.x < .24; vN = mat3(uM) * (own && neck(position) > .5 ? uTurn * normal : normal); vec4 q = uM * vec4(own ? nod(position) : position, 1.); 
      #ifdef RIM
      q.xy += vN.xy / max(length(vN.xy), 1e-9) * uEdge; q.z -= 3.;
      #endif
      gl_Position = vec4(q.xy / uSize * 2., -q.z / 6000., 1.); }`;
  const veil = `precision highp float; uniform float uTown; uniform vec4 uShow; varying vec3 vLook; varying float vUp; void veil() { if (vUp < uShow.x || vUp > uShow.y - .5) discard; float far = floor(vLook.x * 2. + .5); if (far > 0. && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) >= smoothstep(far - 1., far - .5, uTown)) discard; if (far < .5 && vLook.x * 5. > mix(2., .3, smoothstep(0., .5, uTown))) discard; }`; // the layers still to come dissolve in, ahead of their lines; the jacket takes over from the portrait at the chest
  const base = { uniforms, vertexShader, side: THREE.DoubleSide };
  const depth = new THREE.ShaderMaterial({ ...base, fragmentShader: `${veil} void main() { veil(); gl_FragColor = vec4(0.); }`, colorWrite: false });
  const ink = new THREE.ShaderMaterial({ ...base, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, fragmentShader: `${veil} uniform vec3 uGrey, uOrange, uBack; uniform float uAlpha, uDay; varying vec3 vN;
    void main() { veil(); float head = step(vLook.x, .24), warm = mix(vLook.y, 1., head * vLook.z * smoothstep(0., .8, uTown)); vec3 n = normalize(vN); if (n.z < 0.) n = -n; float sun = max(dot(n, normalize(vec3(-.5, .62, .6))), 0.), rim = pow(1. - n.z, 2.6), shade = (1. - .7 * max(head, vLook.z)) * mix(.03 + .13 * sun + rim * .07, .03 + .12 * (1. - sun) + rim * .06, uDay); // almost black: the lines do the drawing
      gl_FragColor = vec4(mix(uBack, mix(uGrey, uOrange, warm * (1. - vLook.z * .85)), shade), uAlpha * (vLook.x < .24 ? mix(1. - vLook.x * 5., 1., smoothstep(0., .5, uTown)) : 1.)); }` });
  // the same shape a little larger, behind itself: what sticks out of its far side is its outline. It keeps its depth, so that what is further back does not paint over it
  const rim = new THREE.ShaderMaterial({ ...base, defines: { RIM: 1 }, transparent: true, fragmentShader: `${veil} uniform vec3 uGrey, uOrange; uniform float uAlpha; varying vec3 vN; void main() { if (vLook.z < .5 || vLook.x > .24 && vN.z > 0.) discard; veil(); gl_FragColor = vec4(mix(uGrey, uOrange, mix(vLook.y, 1., step(vLook.x, .24) * smoothstep(0., .8, uTown))), uAlpha * .92); }` });
  const scene = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), depth); mesh.frustumCulled = false; scene.add(mesh);
  return { uniforms, draw(name, matrix, alpha, show = [-99, 99, 0, 0]) {
    if (!organs[name] || alpha <= .004) return;
    const was = uShow.value.toArray(); uShow.value.set(...show); // it is also the lines' own
    uniforms.uM.value.copy(matrix); uniforms.uAlpha.value = alpha; mesh.geometry = organs[name].geo;
    renderer.clearDepth(); mesh.material = depth; renderer.render(scene, camera); if (organs[name].skin) { uniforms.uEdge.value = Math.min(1.5, matrix.getMaxScaleOnAxis() * .0014); mesh.material = rim; renderer.render(scene, camera); } mesh.material = ink; renderer.render(scene, camera); uShow.value.set(...was);
  } };
}
