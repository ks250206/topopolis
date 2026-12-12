import * as T from 'three'

// Tileable value noise. The green channel has a wider spectrum for wisps and ripples.
export function noiseTexture() {
  const size = 512,
    data = new Uint8Array(size * size * 4)
  let seed = 83
  for (let n = 4; n <= size; n *= 2) {
    const values = Float32Array.from(
      { length: n * n },
      () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296,
    )
    const weight = 82 * Math.pow(n / 4, -0.54)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = (i * n) / size,
          y = (j * n) / size,
          ix = x | 0,
          iy = y | 0
        let u = x - ix,
          v = y - iy
        u = u * u * (3 - 2 * u)
        v = v * v * (3 - 2 * v)
        const a = (ix + 1) % n,
          b = (iy + 1) % n
        const f =
          ((1 - u) * values[iy * n + ix] + u * values[iy * n + a]) * (1 - v) +
          ((1 - u) * values[b * n + ix] + u * values[b * n + a]) * v
        const k = (i + j * size) * 4
        if (n === 16) data[k] = 255 * f
        data[k + 1] = Math.min(255, data[k + 1] + f * weight)
        if (n === size) {
          data[k + 2] = 255 * f
          data[k + 3] = 255
        }
      }
  }
  const tex = new T.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export const common = `
uniform sampler2D noiseMap;
uniform vec3 sun, haze;
uniform float dusk, night, time,rain,mistiness;
float fb(vec2 p){return texture2D(noiseMap,p).g;}
float noise2(vec2 p){return texture2D(noiseMap,p).r;}
float sat(float f){return clamp(f,0.,1.);}
vec3 fogColor(vec3 dir){
 return haze + vec3(.05,.034,.015)*pow(max(0.,dot(dir,sun)),6.)*(1.-night);
}
`

// Atmospheric scattering, distant ribs and the light strip beyond the traversable landscape.
// Bake the distant landscape into a cube so its cost is independent of frame rate.
const fragmentShader =
  common +
  `
varying vec3 ray;
const float PI=3.14159265;
float band(float x,float width,float aa){
 return 1.-smoothstep(width,width+aa,abs(x));
}
void main(){
 vec3 d=normalize(ray);
 float sunCos=max(0.,dot(d,sun));
 vec3 air=fogColor(d);
 vec3 blue=mix(vec3(.045,.44,.78),vec3(.36,.37,.62),dusk);
 blue=mix(blue,vec3(.034,.066,.155),night);
 vec3 sky=mix(air,blue,1.-exp(-max(0.,d.y)*4.5));
 float t=max(0.,2.*d.y/max(.00001,dot(d.xy,d.xy)));
 vec3 pos=t*d;
 float a=atan(pos.x,1.-pos.y);
 if(a<-.02)a+=PI*2.;

 float z=abs(pos.z);
 float aa=min(.05,t*t*.00078);

 float arch=z<1.?1.:mod(z+.39,2.56)-.39;

 // Ribbed transverse supports
 float alpha=smoothstep(.03,.4,d.y)*exp(-t*.142);
 float segment=fract(a*62./PI);
 float truss=abs(segment-.5);
 vec3 panel=vec3(.16,.295,.38);
 panel+=vec3(.22,.26,.29)*band(arch+.066,.01,aa);
 panel+=vec3(.23,.25,.29)*band(arch+.043,.002,aa);
 panel+=vec3(.52,.55,.6)*band(arch-.039,.021,aa);
 panel*=.7+.3*smoothstep(.015,.03,segment);
 panel=mix(panel,vec3(.77,.87,.89),band(arch+.016,.015,aa)*step(.16,truss));
 panel=mix(panel,vec3(.78,.94,1.),band(arch-.14,.006,aa));
 panel=mix(panel,vec3(1.,1.,.94),band(arch-.067,.005,aa));
 panel*=1.-.73*night;
 panel+=vec3(.94,.74,.36)*band(arch-.011,.004,aa)*step(.41,truss);
 float frame=band(arch,.076,aa)+band(arch+.11,.006,aa)+band(arch-.14,.01,aa);
 frame+=band(arch,.135,aa)*step(.473,truss);
 sky=mix(sky,panel,alpha*sat(frame));
 // Drifting banks of cloud seen against the distant continents
 vec2 c=vec2(a,pos.z)*vec2(.74,.23);
 float cloud=fb(c)*.74+fb(c*3.8)*.23+fb(c*15.)*.066;
 vec3 white=mix(vec3(1.05,1.04,1.),vec3(1.2,.78,.54),dusk);
 white=mix(white,vec3(.26,.36,.55),night);
 vec3 cotton=mix(blue,white,smoothstep(.46,.76,cloud+fb(c+vec2(.012,.02))*.1));
 sky=mix(sky,cotton,smoothstep(.521,.70,cloud)*smoothstep(.076,.36,d.y)*.87);
 // Axial light
 float axis=abs(d.x);
 float axial=smoothstep(.02,.27,d.y);
 float w=.006*d.y;
 sky+=vec3(1.,.89,.63)*(.12*exp(-axis*37.)+.39*exp(-axis*135.))*axial;
 sky=mix(sky,vec3(1.45,1.29,1.14),band(axis,w,.0014)*axial);
 float collar=abs(fract(d.z/max(d.y,.0001)/1.28)-.5);
 sky=mix(sky,vec3(.35,.51,.58)+.51*step(.01,collar),band(axis,.022*d.y,.001)*band(collar,.016,.003)*axial);
 float s=length(d-sun);
 sky+=mix(vec3(1.,.79,.46),vec3(.45,.65,1.),night)*(.125*pow(sunCos,8.)+ .55*exp(-s*12.)+1.1*exp(-s*39.)+1.3*band(s,.035,.003))*(1.-.67*night);
 gl_FragColor=vec4(sky,1.);
}
`

export function createSky(renderer: T.WebGLRenderer, uniforms: Record<string, T.IUniform>) {
  const space = new T.Scene()
  space.add(
    new T.Mesh(
      new T.BoxGeometry(5, 5, 5),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms,
        vertexShader: `varying vec3 ray;
 void main(){ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        fragmentShader,
      }),
    ),
  )
  return (size: number) => {
    const rt = new T.WebGLCubeRenderTarget(size, {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
    const lens = new T.CubeCamera(0.1, 10, rt)
    lens.update(renderer, space)
    return rt.texture
  }
}
