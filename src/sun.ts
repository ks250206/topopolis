import * as T from 'three'
import { radius } from './ring.ts'
import { Batch, type P, tau, sin, cos } from './mesh.ts'
import { common } from './sky.ts'
import { brass } from './harbor.ts'

export const sunZ = 34
// A serviceable light source on the axis, held by concentric collector rings.
// Keep its centre fixed in the cylinder, independent of the camera's height.
export function axialSun(scene: T.Scene, uniforms: Record<string, T.IUniform>) {
  const station = new T.Group()
  const star = new T.Mesh(
    new T.SphereGeometry(5.7, 48, 32),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
  varying vec3 v;
  void main(){v=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        common +
        `
  varying vec3 v;
  void main(){
    vec2 uv=v.xy+v.z*vec2(.61,.31);
    float flame=fb(uv*.81+time*.031)+.48*fb(uv*2.41-time*.045);
    vec3 hot=mix(vec3(1.,.57,.15),vec3(1.,1.,.89),smoothstep(.18,.87,flame));
    gl_FragColor=vec4(mix(hot,vec3(.55,.78,.96)*(.73+.34*flame),night),1.);
  }`,
    }),
  )
  station.add(star)
  const b = new Batch()
  for (const s of [-1, 1]) {
    const axis = (z: number): P => [0, 0, z * s]
    b.tube(axis(4), axis(85), 0.43, 0.43, 0xffedbb, 12, 14)
    for (const [z, r, w] of [
      [6.65, 3.83, 0.59],
      [7.24, 3.46, 0.26],
      [8, 1.89, 0.85],
      [8.86, 1.66, 0.26],
      [10, 1.13, 1.16],
      [17, 1.16, 0.6],
      [24, 1.16, 0.6],
      [40, 1.16, 0.6],
      [56, 1.16, 0.6],
    ]) {
      b.tube(axis(z), axis(z + w), r, r, w === 0.26 ? 0xffe873 : 0x354657, 24, w === 0.26 ? 14 : 0)
      b.tube(axis(z), axis(z + 0.1), r + 0.07, r + 0.07, brass, 24, 12)
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      const at = (r: number, z: number): P => [r * cos(a), r * sin(a), s * z]
      b.tube(at(3, 7), at(1.02, 10), 0.144, 0.09, brass)
      b.tube(at(1.12, 10), at(0.66, 17), 0.039, 0.05, 0x65412c)
      b.tube(at(3.63, 7), at(7.8, 3.5), 0.12, 0.078, 0xc89652)
      b.tube(at(7.8, 3.5), at(8.4, 1.7), 0.164, 0.095, 0xd9cb91)
    }
  }
  for (const r of [8.4, 9.4]) {
    const p = (i: number): P => [cos((i * tau) / 96) * r, sin((i * tau) / 96) * r, 0]
    for (let i = 0; i < 96; i++) {
      const col = i % 4 === 0 ? 0x303a41 : brass
      b.tube(p(i), p(i + 1), 0.089, 0.089, col, 5, 0, false)
      if (i % 4 === 0) {
        const a = (i * tau) / 96
        b.tube(
          [cos(a) * 8.25, sin(a) * 8.25, 0],
          [cos(a) * 9.74, sin(a) * 9.74, 0],
          0.158,
          0.12,
          0x734528,
        )
        b.tube(
          [cos(a) * 8.4, sin(a) * 8.4, -1.7],
          [cos(a) * 8.4, sin(a) * 8.4, 1.7],
          0.065,
          0.065,
          brass,
        )
      }
    }
  }
  const frame = b.mesh(
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
    attribute vec3 paint;
    attribute vec2 info;
    varying vec3 tint;
    void main(){
      tint=paint*(info.x==14.?1.34:(.64+.53*abs((normalMatrix*normal).z)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec3 tint;uniform float night,telescope;
    void main(){
      // A narrow viewing filter clears the glowing filament in the overhead telescope.
      if(telescope>.92&&length(tint)>1.83)discard;
      gl_FragColor=vec4(tint*(1.-night*.44),1.);}`,
    }),
  )
  station.add(frame)
  const halo = new T.Mesh(
    new T.PlaneGeometry(50, 50),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 xy;
   void main(){xy=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy;p.z+=5.8;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 xy;uniform float night,time;
   void main(){
    float d=length(xy);
    float f=atan(xy.y,xy.x);
    float halo=.68*exp(-abs(d-.097)*24.)+.24*exp(-d*5.);
    halo+=.07*pow(abs(cos(f*8.+time*.035)),20.)*exp(-d*6.);
    gl_FragColor=vec4(mix(vec3(1.,.64,.17),vec3(.37,.61,1.),night),halo*(1.-smoothstep(.28,.49,d)));
   }`,
    }),
  )
  station.add(halo)
  station.children.forEach((o) => o.layers.set(2))
  scene.add(station)
  return (time: number, x: number) => {
    station.position.set(x, radius, sunZ)
    station.rotation.z = -x / radius + time * 0.041
    star.rotation.y = time * 0.036
  }
}
