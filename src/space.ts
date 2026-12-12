import * as T from 'three'
import { Batch, type P, tau, cos, sin, Light } from './mesh.ts'
import { noiseTexture } from './sky.ts'

// The far sky is direction based. The ring plane and planet are intersected
// separately so the bands pass behind the limb as well as over it.
function heavens() {
  const sky = new T.Mesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { dust: { value: noiseTexture() } },
      vertexShader: `
 varying vec3 direction;
 void main(){
 direction=position;
 vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);
 gl_Position=p.xyww;
 }`,
      fragmentShader: `
 varying vec3 direction;
 uniform sampler2D dust;
 float noiseAt(vec2 p){return texture2D(dust,p).g;}
 float hash(vec2 id){vec3 u=fract(id.xyx*vec3(.1031,.103,.0973));u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);}
 float stars(vec2 p,float threshold){
   vec2 id=floor(p);
   float h=hash(id);
   float r=length(fract(p)-.25-.5*vec2(fract(h*124.3),fract(h*832.7)));
   return smoothstep(threshold,1.,h)*(.9*exp(-r*r*119.)+.21*exp(-r*r*24.));
 }
 void main(){
   vec3 d=normalize(direction);
   vec3 light=normalize(vec3(-.66,.19,-1.));
   vec2 st=vec2(atan(d.x,-d.z),asin(d.y));
   vec2 p=st*.34+vec2(.25,.18);
   float cloud=noiseAt(p*.61)*.64+.36*noiseAt(p);
   float lane=exp(-3.3*abs(dot(d,vec3(-.32,1.,.07))+(cloud-.65)*.76));
   float n=pow(max(0.,cloud-.28),2.)*lane;
   vec3 col=vec3(.008,.015,.045)+mix(vec3(.085,.52,.79),vec3(.99,.32,.2),smoothstep(.48,.96,noiseAt(p*.28+3.1)))*n*1.6;
   col+=vec3(.31,.54,.93)*lane*pow(noiseAt(p*1.66),4.)*.69;
   float s=stars(st*74.,.935)+stars(st*183.,.89)*.75+stars(st*324.,.68)*.42;
   col+=s*mix(vec3(.57,.81,1.),vec3(1.,.86,.59),noiseAt(p*21.))*(.72+lane*.86);
   float l=length(d-light);
   col+=vec3(1.,.53,.22)*(.039/(l+.021)+exp(-l*7.)*.32);
   col+=vec3(1.,.87,.54)*(exp(-l*39.)*2.+.38*exp(-abs(d.y-light.y)*630.-l*4.));
   col+=vec3(1.)*(1.-smoothstep(.023,.026,l));
   vec3 c=normalize(vec3(.225,.08,-1.))*5.25;
   vec3 u=normalize(vec3(-.32,.938,.31));
   float w=dot(d,c),a=length(d*w-c);
   float t=dot(c,u)/dot(d,u);
   float r=length(t*d-c);
   float front=w-sqrt(max(0.,1.-a*a));
   if(w>0.){
     if(a<1.){
       vec3 m=d*front-c;
       float h=dot(m,u);
       float lit=dot(m,light);
       float lat=h+noiseAt(m.xz*.31+vec2(.0,h*.4))*.095+.013*sin(h*19.);
       float clouds=.52*noiseAt(vec2(lat*1.1,.5))+.48*noiseAt(vec2(lat*5.2,.47));
       float band=smoothstep(.42,.85,clouds+.064*cos(49.*lat));
       vec3 gas=mix(vec3(.54,.21,.163),vec3(1.,.811,.531),band);
       gas=mix(gas,vec3(.87,.94,.98),smoothstep(.68,.95,clouds)*.53);
       float rim=pow(1.-abs(dot(m,d)),2.5);
       col=mix(vec3(.065,.082,.163),gas,smoothstep(-.5,.87,lit));
       col+=vec3(.4,.62,.85)*rim*(.42+max(0.,lit));
     }else col+=vec3(.48,.68,1.)*exp((1.-a)*62.)*.42;
     if(t>0.&&r>1.28&&r<2.08&&(a>1.||t<front)){
       float grain=noiseAt(vec2(r*3.,.21));
       float dustAmount=(.32+.51*grain+.11*sin(r*121.))*smoothstep(1.28,1.41,r)*(1.-smoothstep(1.95,2.08,r));
       if(r>1.76&&r<1.83)dustAmount*=.16;
       vec3 pt=t*d-c;
       float eclipse=dot(pt,light)<0.&&length(cross(pt,light))<1.?.21:1.;
       col=mix(col,mix(vec3(.44,.33,.44),vec3(1.,.86,.61),grain)*eclipse,dustAmount);
     }
   }
   gl_FragColor=vec4(col,1.);
 }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 10
  return sky
}
const shellMaterial = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { phase: { value: 0 } },
    vertexShader: `varying vec3 p,n;varying vec2 grid;
 void main(){
   p=position;n=normal;grid=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 p,n;
 varying vec2 grid;
 uniform float phase;
 float hash(vec2 uv){vec3 v=fract(vec3(uv.xyx)*.1031);v+=dot(v,v.zxy+33.33);return fract((v.x+v.y)*v.z);}
 void main(){
   vec3 view=normalize(cameraPosition-p),sun=normalize(vec3(-.66,.19,-1.));
   vec3 m=normalize(n);
   float facing=max(0.,dot(m,sun));
   float rim=pow(1.-abs(dot(view,m)),3.);
   vec2 coord=grid+vec2(phase,0.);
   vec2 tile=coord*vec2(86.,1./19.);
   vec2 cell=fract(tile)-.5;
   float random=hash(floor(tile));
   vec3 panel=mix(vec3(.188,.238,.314),vec3(.7,.76,.736),random);
   if(mod(floor(tile.x),7.)<1.)panel=mix(vec3(.28,.127,.042),vec3(1.,.51,.13),random);
   float detail=1.-smoothstep(.21,1.,max(fwidth(tile.x),fwidth(tile.y)));
   panel*=1.-.39*detail*smoothstep(.446,.482,max(abs(cell.x),abs(cell.y)));
   float deck=abs(fract(grid.y/128.)-.5);
   if(deck<.043)panel=vec3(.116,.15,.19);
   vec3 col=panel*(vec3(.24,.31,.44)+facing*vec3(1.05,.91,.74));
   col+=rim*vec3(.23,.56,.8)*.82+vec3(.95,.71,.37)*pow(max(0.,dot(reflect(-view,m),sun)),28.)*.5;
   vec2 dots=vec2(coord.x*260.,grid.y/5.);
   float strip=step(.86,fract(tile.x/4.));
   float lamps=step(.45,hash(floor(dots)))*step(.36,fract(dots.y));
   col+=mix(vec3(1.,.599,.139),vec3(.32,.91,1.),step(.78,random))*strip*(.22+lamps*.88);
   col+=vec3(.44,.91,1.)*(1.-smoothstep(.005,.013,deck));
   gl_FragColor=vec4(col,1.);
 }`,
  })
// Model the nearby loop at habitat scale. Farther windings provide parallax
// and show the extent of the coiled tube even from the airlock.
const R = 12500
function point(a: number, r: number, b: number, offset: number): P {
  const x = R - (R + r * sin(b)) * cos(a),
    y = r * cos(b) + offset + (a * 1700) / tau
  return [0.848 * x + 0.53 * y, -156 - 0.53 * x + 0.848 * y, -(R + r * sin(b)) * sin(a)]
}
function winding(offset: number, mat: T.Material) {
  const pos: number[] = [],
    norm: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const sides = offset ? 14 : 56
  const angles: number[] = []
  for (let z = -Math.PI * R; z < Math.PI * R; z += Math.abs(z) < 3600 && !offset ? 50 : 450)
    angles.push(z / R)
  angles.push(Math.PI)
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i],
      center = point(a, 0, 0, offset)
    for (let j = 0; j <= sides; j++) {
      const f = j / sides,
        at = point(a, 148, f * tau, offset)
      pos.push(...at)
      norm.push(...at.map((c, k) => (c - center[k]) / 148))
      uv.push(f, a * R)
      if (i && j) {
        const h = i * (sides + 1) + j
        indices.push(h, h - 1, h - sides - 1, h - sides - 1, h - 1, h - sides - 2)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return new T.Mesh(g, mat)
}
function truss() {
  const b = new Batch()
  const m = (r: number, a: number, z: number): P => [r * sin(a), r * cos(a), z]
  for (let i = 0; i < 56; i++) {
    const a = (tau * i) / 56,
      c = (tau * (i + 1)) / 56
    b.quad(m(149, a, -7), m(149, c, -7), m(149, c, 7), m(149, a, 7), 0x182332)
    b.quad(m(156, a, -3), m(156, c, -3), m(156, c, 3), m(156, a, 3), 0xbb8254)
    b.quad(m(157, a, -0.7), m(157, c, -0.7), m(157, c, 0.7), m(157, a, 0.7), 0xffb853, Light)
    for (const side of [-1, 1]) {
      b.quad(
        m(149, a, side * 7),
        m(149, c, side * 7),
        m(156, c, side * 3),
        m(156, a, side * 3),
        0x768996,
      )
      b.tube(m(155, a, side * 3), m(148, c, side * 24), 1.35, 0.86, 0xe0ccb0, 4)
      if (i % 7 === 0) b.tube(m(154, a, side * 4), m(161, a, side * 4), 2, 1.25, 0x8fffff, 6, Light)
    }
  }
  return b
}
export function cosmos(scene: T.Scene, metal: T.Material) {
  const mat = shellMaterial()
  scene.add(heavens(), winding(0, mat))
  for (const j of [-2, -1, 1, 2]) scene.add(winding(j * 1700, mat))
  const hoop = truss().mesh(metal)
  for (let j = -14; j < 31; j++) {
    const a = (j * 256 + 64) / R
    const arch = hoop.clone()
    arch.position.set(...point(a, 0, 0, 0))
    arch.rotation.set(0, -a, -0.559, 'ZYX')
    scene.add(arch)
  }
  return (t: number) => {
    mat.uniforms.phase.value = t * 0.0014
  }
}
