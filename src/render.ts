import * as T from 'three'
import { common, createSky, noiseTexture } from './sky.ts'

import { radius, seam, circumference, wrap } from './ring.ts'

// Fold the developed strip into the camera's tangent frame. Every point on
// the wall moves through a complete circle as the walker travels one turn.
const curve = `
const float R=${radius};
vec3 bend(vec3 p){
 float a=(p.x-cameraPosition.x)/R;
 return vec3(cameraPosition.x+(R-p.y)*sin(a), R-(R-p.y)*cos(a),p.z);
}
varying vec3 curved;
`

const air = `
uniform samplerCube atmosphere;
uniform float telescope;
varying vec3 curved;
vec3 mist(vec3 color,vec3 ray,float dist){
 vec3 sky=textureCube(atmosphere,ray).rgb;
 float axial=abs(ray.z);
 float overhead=smoothstep(.62,.96,ray.y);
 float hazeAmount=(1.-exp(-dist*.0038-pow(dist*.0021,2.)))*(1.-.54*overhead);
 float opaque=max(smoothstep(175.,315.,abs(curved.z)),smoothstep(150.,320.,dist)*pow(axial,3.));
 float beam=smoothstep(105.,144.,curved.y)*(1.-smoothstep(.005,.012,abs(ray.x)));
 float glare=pow(max(dot(ray,sun),0.),105.)*smoothstep(45.,155.,dist);
 // Attenuate the luminous strip through the telescope so it doesn't obscure the dock.
 beam*=1.-telescope*.94;
 hazeAmount*=1.-telescope*overhead*.6;
 float f=max(opaque,max(beam,glare));
 vec3 skyTint=mix(fogColor(ray)*vec3(.57,.8,.94),sky,smoothstep(35.,175.,dist));
 vec3 result=mix(color,skyTint,hazeAmount);
 return mix(result,sky,f);
}
`
const vertexShader =
  curve +
  `
uniform float time;
attribute vec3 paint;
attribute vec2 info;
varying vec3 world, norm, col;
flat varying float mat;
void main(){
 vec3 p=position;
 mat=info.x;
 if(mat==5.){
  p.z+=(sin(p.x*4.-time*3.)*.16+sin(p.x*8.-time*5.+p.y)*.05)*info.y;
  p.y+=sin(p.x*5.-time*3.)*.046*info.y;
 }
 if(mat==7.||mat==3.){
  float wind=.35+sin(p.x*.83+p.z*.6-time*1.86)*.43+sin(p.z*4.+time)*.2;
  p.x+=wind*(mat==3.?.125:info.y);
 }
 world=(modelMatrix*vec4(p,1.)).xyz;norm=mat3(modelMatrix)*normal;col=paint;
 curved=bend(world); gl_Position=projectionMatrix*viewMatrix*vec4(curved,1.);
}`
const shadows = `
uniform sampler2D depths;
uniform mat4 shadowVP;
float shade(vec3 p){
 vec3 s=(shadowVP*vec4(p,1.)).xyz*.5+.5;
 float border=smoothstep(.45,.50,max(abs(s.x-.5),abs(s.y-.5)));
 if(border>=1.||s.z<0.||s.z>1.) return 1.;
 vec2 uv=s.xy*3072.-.5;
 vec2 f=fract(uv);
 vec2 coord=(floor(uv)+.5)/3072.;
 vec2 stepUV=vec2(1./3072.,0.);
 float z=s.z-.00019;
 float a=step(z,texture2D(depths,coord).x);
 float b=step(z,texture2D(depths,coord+stepUV).x);
 float c=step(z,texture2D(depths,coord+stepUV.yx).x);
 float d=step(z,texture2D(depths,coord+stepUV.xx).x);
 return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),1.,border);
}`

const fragmentShader =
  common +
  shadows +
  air +
  `
varying vec3 world, norm, col;
flat varying float mat;
uniform bool reflecting;
void main(){
 if(reflecting&&world.y<-.02) discard;
 vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
 vec3 ray=curved-cameraPosition;
 float dist=length(ray);
 ray/=dist;
 float diff=dot(n,sun);

 vec3 base=col;
 if(mat==1.||mat==2.||mat==9.){
  vec2 p=mat==2.?vec2(world.y,world.x+world.z):mat==1.?world.xz:world.zx;
  float grain=fb(p*vec2(.39,8.)+noise2(p*.13)*.2);
  base*=.74+.43*grain+.12*fb(p*2.);
  base*=.95+.07*smoothstep(.39,.44,grain);
 }
 if(mat==8.){
  float patches=fb(world.xz*.32)*.65+.35*fb(world.xz*3.);
  base*=.62+.78*patches;
 }
 if(mat==6.)base*=.72+.54*fb(world.xz*1.5);
 if(mat==7.||mat==3.){
  diff=.44+diff*.48;
  base*=.88+.25*fb(world.xz*.37);
 }
 if(mat==5.)diff=.65+.31*abs(diff);
 float lit=mat==5.?1.:shade(world+n*.043);
 vec3 fill=mix(vec3(.36,.42,.52),vec3(.55,.61,.72),n.y*.5+.5);
 vec3 direct=vec3(.92,.76,.48);
 fill=mix(fill,vec3(.47,.42,.53),dusk);
 direct=mix(direct,vec3(1.,.46,.15),dusk);
 fill=mix(fill,vec3(.16,.23,.39),night);
 direct=mix(direct,vec3(.14,.21,.3),night);
 vec3 c=base*(fill+direct*(max(0.,diff)*.82+.17)*lit);
 c+=vec3(.024,.049,.08)*(.9-lit*.8);
 // Warm pools below the pier lights, repeating every fourth piling.
 if(abs(world.x)<5.&&world.z<24.&&world.z> -38.){
  vec3 gap=vec3(abs(world.x)-1.71,world.y-2.23,mod(world.z+4.+6.,12.)-6.);
  float falloff=exp(-.35*dot(gap,gap))*(.12+.88*smoothstep(.24,1.34,length(gap)));
  c+=vec3(1.,.56,.15)*falloff*(.07+.42*dusk+.81*night);
 }
 if(mat==4.)c=base*vec3(1.21,1.05+.104*night,.86);
 c*=mix(.63,1.,smoothstep(-.12,.55,world.y));
 c=mist(c,ray,dist);
 c+=vec3(1.,.69,.33)*pow(max(0.,dot(ray,sun)),14.)*(.03+.37*dusk)*(1.-night)*smoothstep(0.,50.,dist);
 gl_FragColor=vec4(c,1.);
}
`

const waterShader =
  common +
  shadows +
  air +
  `
uniform sampler2D lake;
varying vec3 world;
varying vec4 clip;
void main(){
 vec3 view=cameraPosition-curved;
 float dist=length(view);
 view/=dist;
 vec2 p=world.xz;
 float flow=(world.x<120.||(world.x>330.&&world.x<533.))?1.:-1.;
 float t=time*.29;
 p.y-=flow*time*1.22;
 vec2 q=p*vec2(.17,.51);
 float a=fb(q*.38-vec2(t*.052,t*.11));
 float b=noise2(q*.26+vec2(.02,t*.12)+a*.08);
 float c=fb(q*1.35+vec2(t*.07,-t*.11)+b*.113);
 float small=noise2(q*1.56+t*.32);
 float wave=(b-.5)*.48+(a-.5)*.85+(c-.5)*.72+(small-.5)*.17;
 vec3 norm=normalize(vec3(.095*(c-.5)+.033*(b-.5),1.,wave*.18));
 vec2 uv=clip.xy/clip.w*.5+.5;
 uv.y=1.-uv.y;
 uv+=vec2((a-.5)*.043,wave*.091)*min(1.,28./dist);
 vec3 reflected=texture2D(lake,clamp(uv,.001,.999)).rgb;
 float light=shade(world+vec3(wave*.61,0.,(a-.5)*1.42));
 float fresnel=.15+.8*pow(1.-max(0.,dot(norm,view)),3.);
 vec3 deep=mix(vec3(.015,.38,.454),vec3(.082,.727,.71),sat(.48+a*.67-dist*.022));
 deep*=.82+.4*wave+.2*c;
 deep*=mix(vec3(1.),vec3(.71,.61,.64),dusk);
 deep*=mix(vec3(1.),vec3(.16,.23,.36),night);
 float farWater=smoothstep(12.,47.,dist);
 vec3 color=mix(deep*(.46+.54*light),reflected,sat(fresnel)*(1.-farWater));
 color=mix(color,vec3(.045,.61,.78)*(.87+wave*.3)*(1.-night*.76-dusk*.29),farWater);
 float current=fb(p*vec2(.55,.13));
 color+=vec3(.46,.67,.69)*smoothstep(.68,.775,current)*(1.-farWater)*(1.-night*.8);
 float spec=max(dot(reflect(-view,norm),sun),0.);
 float glint=pow(spec,240.)*.39+pow(spec,1650.)*1.14;
 glint+=smoothstep(.425,.54,wave)*.66;
 color+=glint*vec3(1.,.96,.72)*light*(1.-.74*night);
 float lamps=length(vec2(abs(world.x)-1.71+wave,mod(world.z+4.+6.,12.)-6.));
 color+=vec3(.48,.26,.085)*exp(-lamps)*(dusk*.5+night)*step(-38.,world.z)*step(world.z,24.);
 color=mist(color,-view,dist);
 gl_FragColor=vec4(color,1.);
}`

export function display(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.048, 1900)
  const mirror = camera.clone()
  camera.layers.enable(1)
  const shadow = new T.WebGLRenderTarget(3072, 3072)
  shadow.depthTexture = new T.DepthTexture(3072, 3072)
  const lake = new T.WebGLRenderTarget(1, 1)
  const sun = new T.Vector3(),
    haze = new T.Vector3()
  const uniforms = {
    telescope: { value: 0 },
    atmosphere: { value: null as T.CubeTexture | null },
    sun: { value: sun },
    haze: { value: haze },
    time: { value: 0 },
    night: { value: 0 },
    dusk: { value: 0 },
    noiseMap: { value: noiseTexture() },
    lake: { value: lake.texture },
    depths: { value: shadow.depthTexture },
    shadowVP: { value: new T.Matrix4() },
    reflecting: { value: false },
  }
  const material = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: T.DoubleSide })
  const water = new T.Mesh(
    new T.PlaneGeometry(circumference, 640, 800, 16)
      .rotateX(-Math.PI / 2)
      .translate(seam + circumference / 2, 0, 0),
    new T.ShaderMaterial({
      uniforms,
      vertexShader:
        curve +
        `
 varying vec3 world;
 varying vec4 clip;
 void main(){world=position;curved=bend(world);clip=projectionMatrix*viewMatrix*vec4(curved,1.);gl_Position=clip;}`,
      fragmentShader: waterShader,
    }),
  )
  water.frustumCulled = false
  scene.add(water)
  const sky = createSky(renderer, uniforms)
  const depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide })
  function lighting(mode: number) {
    reflectedAt = -1
    const dusk = mode === 1 ? 1 : 0,
      night = mode === 2 ? 1 : 0
    uniforms.dusk.value = dusk
    uniforms.night.value = night
    sun.set(0.62, dusk ? 0.19 : 0.445, -0.83).normalize()
    haze.set(
      ...((dusk ? [1, 0.703, 0.502] : night ? [0.119, 0.211, 0.34] : [0.798, 0.904, 0.947]) as [
        number,
        number,
        number,
      ]),
    )
    scene.background = uniforms.atmosphere.value = sky()
    shadowAt = NaN
  }
  let shadowAt = NaN
  function updateShadow() {
    shadowAt = wrap(camera.position.x)
    const light = new T.OrthographicCamera(-65, 65, 65, -65, 0.1, 290)
    light.position.copy(sun).multiplyScalar(145)
    light.position.x += shadowAt
    light.lookAt(shadowAt, 0, 0)
    light.updateMatrixWorld()
    uniforms.shadowVP.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    water.visible = false
    // The shadow atlas uses developed coordinates, so use the flat cell bounds.
    const restored = new Map<T.Mesh & { boundingSphere: T.Sphere }, T.Sphere>()
    scene.traverse((o) => {
      if (o instanceof T.Mesh && 'boundingSphere' in o && o.boundingSphere instanceof T.Sphere) {
        const mesh = o as T.Mesh & { boundingSphere: T.Sphere }
        restored.set(mesh, mesh.boundingSphere)
        mesh.boundingSphere = mesh.geometry.boundingSphere!
      }
    })
    scene.overrideMaterial = depthMat
    renderer.setRenderTarget(shadow)
    renderer.render(scene, light)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
    for (const [mesh, bound] of restored) mesh.boundingSphere = bound
    water.visible = true
  }
  function resize(scale: number, fov: number) {
    reflectedAt = -1
    const w = innerWidth,
      h = innerHeight
    const ratio = Math.min(devicePixelRatio, Math.sqrt(2500000 / (w * h))) * scale
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    lake.setSize(Math.ceil(w * ratio * 0.55), Math.ceil(h * ratio * 0.55))
    camera.aspect = w / h
    camera.fov = fov + (w < h ? 10 : 0)
    camera.updateProjectionMatrix()
  }
  const dir = new T.Vector3()
  const prevView = new T.Matrix4()
  let reflectedAt = -1
  // Never queue multiple expensive frames when the GPU is still catching up.
  const gl = renderer.getContext() as WebGL2RenderingContext
  let fence: WebGLSync | null = null
  function busy() {
    if (!fence) return false
    return gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED
  }
  function render(time: number) {
    if (!Number.isFinite(shadowAt) || Math.abs(camera.position.x - shadowAt) > 33) updateShadow()
    uniforms.telescope.value = Math.min(1, (camera.zoom - 1) / 2.5)
    uniforms.time.value = time
    camera.getWorldDirection(dir)
    dir.y *= -1
    // Still water needs a new reflection immediately after movement, less often at rest.
    if (time - reflectedAt > 0.095 || !prevView.equals(camera.matrixWorld)) {
      prevView.copy(camera.matrixWorld)
      reflectedAt = time
      mirror.position.copy(camera.position)
      mirror.position.y *= -1
      mirror.lookAt(dir.add(mirror.position))
      mirror.projectionMatrix.copy(camera.projectionMatrix)
      mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
      water.visible = false
      uniforms.reflecting.value = true
      renderer.setRenderTarget(lake)
      renderer.render(scene, mirror)
      renderer.setRenderTarget(null)
      uniforms.reflecting.value = false
      water.visible = true
    }
    renderer.render(scene, camera)
    if (fence) gl.deleteSync(fence)
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  }
  return { scene, camera, material, lighting, resize, render, busy }
}
