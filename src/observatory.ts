import * as T from 'three'
import { type Expedition, coreZ, walkway } from './transit.ts'
import { cosmos } from './space.ts'
import { Batch, type P, Light, tau, PI, cos, sin, seeded, pick, rand } from './mesh.ts'
import { makeFolk } from './riverfolk.ts'
import { pose } from './people.ts'

const ink = 0x142236,
  blue = 0x305471,
  pale = 0x8ebcc3,
  brass = 0xcd7543,
  bronze = 0x844524,
  cyan = 0x42eafa,
  amber = 0xffaa41,
  frost = 0xd1fcff

const metalShader = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { t: { value: 0 } },
    vertexShader: `
 attribute vec3 paint;
 attribute vec2 info;
 varying vec3 p,n,col;
 flat varying float lit;
 void main(){
   p=(modelMatrix*vec4(position,1.)).xyz;
   n=mat3(modelMatrix)*normal;
   col=paint;
   lit=info.x;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 uniform float t;
 varying vec3 p,n,col;
 flat varying float lit;
 void main(){
  vec3 V=normalize(cameraPosition-p);
  vec3 N=normalize(n);
  if(dot(N,V)<0.)N=-N;
  vec3 sun=normalize(vec3(-.66,.19,-1.));
  float edge=pow(max(0.,1.-dot(V,N)),3.);
  vec3 result;
  if(lit==4.||lit==14.){
    result=col*1.16;
  }else if(abs(p.x)>9.||p.z< -27.||p.z>7.||p.y< -1.||p.y>10.){
    result=col*(vec3(.21,.32,.49)+max(0.,dot(N,sun))*vec3(1.21,.98,.65))+edge*vec3(.15,.32,.4);
  }else{
    vec3 r=vec3(0.,3.6,-10.)-p;
    float pool=1./(1.+.15*dot(r,r));
    float spec=pow(max(0.,dot(N,normalize(normalize(r)+V))),18.);
    float warm=sin(t*1.52)*.08+1.;
    vec3 light=vec3(1.,.41,.1)*pool*warm;
    float side=abs(p.x);
    float soft=exp(-abs(side-5.2)*.9);
    vec3 fill=vec3(.26,.42,.58)*(.8+N.y*.31)+vec3(.15,.67,.8)*soft;
    fill+=vec3(.81,.46,.23)*.46*max(0.,dot(N,normalize(vec3(.52,.5,.5))));
    result=col*(fill+light*(.52+2.13*max(0.,dot(N,normalize(r)))))+edge*vec3(.08,.18,.24);
    result+=spec*light+vec3(.1,.23,.31)*soft*pow(abs(N.y),3.);
    if(p.y<.08){
      vec3 mirror=reflect(-V,N);
      float glow=pow(max(0.,dot(mirror,normalize(r))),21.);
      result+=glow*vec3(.75,.33,.095)*.71;
      result+=vec3(.1,.36,.47)*exp(-4.*abs(side-4.9));
    }
    if(lit>=10.&&lit<14.)result+=col*.48;
    result+=vec3(.04,.11,.14)*smoothstep(12.,34.,length(cameraPosition-p));
  }
  gl_FragColor=vec4(result,1.);
 }`,
  })
function chamber() {
  const b = new Batch()
  b.box([0, -0.46, -10], 16, 0.72, 34, ink)
  b.box([0, 9.07, -10], 16, 0.52, 34, ink)
  b.box([0, 4.46, 6.35], 16, 9, 0.51, blue)
  for (const s of [-1, 1]) {
    b.box([7.67 * s, 4.46, -10], 0.4, 9, 34, ink)
    b.box([5 * s, 0.011, -10], 0.069, 0.02, 33, cyan, 0, Light)
    b.box([5.21 * s, 0.011, -10], 0.04, 0.021, 33, brass)
    for (let j = 0; j < 5; j++) {
      const q: P = [(6.2 - j * 0.55) * s, 7 + j * 0.32, -26.7]
      b.tube(q, [q[0], q[1], 6], 0.26, 0.26, j % 2 ? bronze : blue, 10)
    }
    for (let j = 0; j < 8; j++) {
      const z = 4 - 4 * j
      b.box([7.24 * s, 3.12, z], 0.27, 5.81, 3.85, blue)
      b.box([7 * s, 0.98, z], 0.42, 0.96, 3.83, ink)
      b.box([6.73 * s, 1.47, z], 0.92, 0.06, 3.8, brass)
      for (let k = 0; k < 16; k++) {
        const zz = z - 1.68 + k * 0.222
        b.box([6.97 * s, 3.2, zz], 0.45, 2.7, 0.18, ink)
        b.box([6.726 * s, 2.02, zz], 0.045, rand(0.1, 0.87), 0.09, pick([cyan, blue, amber]), 0, Light)
        b.box([6.72 * s, 4.2, zz], 0.06, 0.18, 0.088, k % 6 ? cyan : amber, 0, Light)
      }
      for (let k = 0; k < 3; k++)
        b.tube(
          [6.54 * s, 5.1 + 0.46 * k, z - 2],
          [6.54 * s, 5.1 + 0.46 * k, z + 2],
          0.19,
          0.19,
          k ? blue : bronze,
          8,
        )
      const a: P = [6.88 * s, -0.1, z - 2],
        p: P = [6.88 * s, 5.93, z - 2],
        q: P = [4.13 * s, 8.21, z - 2]
      b.tube(a, p, 0.49, 0.49, blue, 6)
      b.tube(p, q, 0.49, 0.49, blue, 6)
      b.tube([6.39 * s, 0.49, z - 2], [6.39 * s, 5.46, z - 2], 0.056, 0.056, cyan, 5, Light)
      b.tube([6.52 * s, 5.7, z - 2], [3.93 * s, 7.87, z - 2], 0.074, 0.074, amber, 6, Light)
      b.tube(q, [0, 8.21, z - 2], 0.47, 0.47, blue, 6)
      for (const zz of [-1.7, 1.7]) b.box([4.08 * s, 0.013, z + zz], 1.44, 0.016, 0.052, pale)
    }
    for (let j = 0; j < 16; j++) {
      const z = 5 - j * 2
      for (let k = 0; k < 4; k++)
        b.box(
          [(k * 1.62 + 0.81) * s, -0.057, z],
          1.584,
          0.108,
          1.977,
          pick([0x45586a, 0x435664, 0x425867]),
        )
      for (let k = 0; k < 12; k++) b.box([6 * s, 0.018, z + k * 0.15 - 0.86], 0.71, 0.04, 0.081, ink)
    }
    b.box([1.32 * s, 8.24, -10], 0.28, 0.35, 32, frost, 0, Light)
    b.box([1.95 * s, 2.42, 6.01], 0.36, 4.92, 0.24, amber, 0, Light)
    b.box([0.936 * s, 2.34, 6.024], 1.84, 4.68, 0.13, ink)
    b.box([0.81 * s, 2.14, 5.927], 1.34, 1.16, 0.08, blue)
    // Armoured window surround and low balcony along the outer hull.
    b.box([7.07 * s, 4, -26.42], 1.56, 8.7, 0.68, blue)
    b.box([6.22 * s, 4, -26.22], 0.092, 7.97, 0.14, cyan, 0, Light)
  }
  b.box([0, 8.36, -26.44], 15.3, 1.24, 0.7, blue)
  b.box([0, 7.76, -26.15], 12.4, 0.061, 0.093, frost, 0, Light)
  b.box([0, 0.32, -26.53], 14, 0.71, 0.58, ink)
  b.box([0, 0.73, -26.21], 14, 0.06, 0.06, amber, 0, Light)
  for (let i = 0; i < 7; i++) b.box([0, 8.17, -23 + i * 4], 2.1, 0.5, 2.11, ink)
  for (const [y, r, h, c] of [
    [0, 2.8, 0.34, ink],
    [0.34, 2.66, 0.12, amber],
    [0.46, 2.46, 0.48, blue],
    [0.94, 2.51, 0.09, brass],
    [1.03, 1.84, 0.09, cyan],
    [1.12, 1.29, 0.17, ink],
    [1.29, 1.04, 0.13, amber],
    [6.48, 1.36, 0.36, brass],
    [6.84, 1.83, 0.21, cyan],
    [7.05, 2.04, 1.88, blue],
  ]) {
    b.post([0, y, coreZ], h, r, r, c, 48, c === amber || c === cyan ? Light : 0)
  }
  for (let i = 0; i < 44; i++) {
    const a = (i * tau) / 44
    b.box(
      [2.21 * sin(a), 1.096, coreZ + 2.21 * cos(a)],
      0.23,
      0.12,
      0.32,
      i % 5 ? ink : cyan,
      -a,
      i % 5 ? 0 : Light,
    )
    b.box(
      [3.42 * sin(a), 0.018, coreZ + 3.42 * cos(a)],
      0.32,
      0.02,
      0.08,
      i % 4 ? brass : amber,
      -a,
      Light,
    )
  }
  for (const z of [-3, -5, -15, -17, -19, -21]) {
    for (const s of [-1, 1]) b.box([0.19 * s, 0.018, z], 0.46, 0.012, 0.057, cyan, s * 0.59, Light)
  }
  return b
}
function gimbal(index: number) {
  const b = new Batch()
  const radius = 1.49 + index * 0.29
  for (let i = 0; i < 72; i++) {
    const p = (n: number, r = radius): P => [r * sin((tau * n) / 72), r * cos((tau * n) / 72), 0]
    b.tube(p(i), p(i + 1), 0.068, 0.068, brass, 6)
    if (i % 3)
      b.tube(
        p(i, radius + 0.057),
        p(i + 1, radius + 0.057),
        0.029,
        0.029,
        index % 2 ? cyan : frost,
        5,
        Light,
      )
    if (i % 9 === 0) b.tube(p(i, radius - 0.14), p(i, radius + 0.14), 0.094, 0.092, amber, 8, Light)
  }
  return b
}
function reactor() {
  return new T.Mesh(
    new T.SphereGeometry(1.1, 48, 32),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: `varying vec3 local;
  void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 local;uniform float t;
  void main(){
    vec3 p=local*3.;
    for(int i=0;i<4;i++)p+=.47*sin(p.zxy*1.5+t*.62+float(i));
    float heat=.5+.5*sin(p.x*4.+p.y*5.+p.z*1.4);
    gl_FragColor=vec4(1.,.48+heat*.48,.13+.64*heat*heat,1.);
  }`,
    }),
  )
}
function glow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!
  const grad = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  grad.addColorStop(0, '#ffb937cc')
  grad.addColorStop(0.35, '#ff8b3266')
  grad.addColorStop(1, '#ff731400')
  c.fillStyle = grad
  c.fillRect(0, 0, 256, 256)
  return new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(canvas),
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
}
export function observatory(renderer: T.WebGLRenderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(70, 1, 0.08, 40000)
  camera.layers.enable(2)
  const metal = metalShader(),
    habitat = cosmos(scene, metal)
  const room = seeded(7412, chamber).mesh(metal)
  scene.add(room)
  const rings = [0, 1, 2].map((i) => {
    const hoop = gimbal(i).mesh(metal)
    hoop.position.set(0, 3.92, coreZ)
    scene.add(hoop)
    return hoop
  })
  const sun = reactor(),
    light = glow()
  light.scale.set(8, 8, 1)
  sun.position.set(0, 3.92, coreZ)
  light.position.copy(sun.position)
  scene.add(sun, light)
  const doors = [-1, 1].map((s) => {
    const b = new Batch()
    b.box([0, 4, -26.91], 6.39, 8, 0.31, ink)
    for (let i = 0; i < 12; i++) {
      b.box([(i - 5.5) * 0.53, 4, -26.71], 0.46, 7.08, 0.21, blue)
      b.box([(i - 5.5) * 0.53, 1.22, -26.57], 0.39, 0.14, 0.09, brass)
    }
    b.box([-3.12 * s, 4, -26.49], 0.091, 7, 0.08, amber, 0, Light)
    const door = b.mesh(metal)
    scene.add(door)
    return door
  })
  const rig = makeFolk(metal, 'traveler')
  scene.add(rig.root)
  let lastStride = 0
  return (
    v: Expedition,
    yaw: number,
    pitch: number,
    cam: T.PerspectiveCamera,
    time: number,
    third: boolean,
  ) => {
    camera.aspect = cam.aspect
    camera.fov = cam.fov
    camera.zoom = cam.zoom
    camera.near = v.outside ? 0.34 : 0.072
    camera.updateProjectionMatrix()
    metal.uniforms.t.value = time
    habitat(time)
    sun.material.uniforms.t.value = time
    rings.forEach((hoop, i) =>
      hoop.rotation.set(0.41 + time * (i + 1) * 0.13, i * 1.26 + time * 0.55, time * 0.39 - i),
    )
    doors.forEach((d, i) => (d.position.x = (i ? 1 : -1) * (3.19 + v.shutter * 6.4)))
    const walking = v.stride > lastStride
    lastStride = v.stride
    let back = 0
    const angle = Math.max(-1.22, pitch - 0.24)
    if (third && !v.outside && cam.zoom < 1.4 && pitch < 1) {
      for (let d = 0.11; d < 3.45; d += 0.11) {
        if (
          !walkway(v.x - d * sin(yaw) * cos(angle), v.z + d * cos(yaw) * cos(angle)) ||
          v.y - d * sin(angle) < 0.49
        )
          break
        back = d
      }
    }
    if (back < 1.08) back = 0
    rig.root.visible = back > 0
    rig.root.position.set(v.x, 0, v.z)
    rig.root.rotation.y = PI - yaw
    pose(rig, time, v.stride * 5, walking ? 1 : 0, 0, 0, 0)
    camera.position.set(
      v.x - back * sin(yaw) * cos(angle),
      v.y - back * sin(angle),
      v.z + back * cos(yaw) * cos(angle),
    )
    camera.rotation.set(back ? angle : pitch, -yaw, 0, 'YXZ')
    renderer.render(scene, camera)
  }
}
