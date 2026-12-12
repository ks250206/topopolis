import * as T from 'three'

// Recycle a moving volume of rain around the eye. Remainders keep drops
// anchored in the local world when the camera translates.
export function rainField(scene: T.Scene, uniforms: Record<string, T.IUniform>) {
  const seeds = []
  for (let i = 0; i < 2600; i++) {
    const x = Math.random(),
      y = Math.random(),
      z = Math.random()
    seeds.push(x, y, z, x, y + 1, z)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const drops = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time, rain, night;
  varying float alpha;
  void main(){
   vec3 size=vec3(24.,16.,24.);
   float tail=floor(position.y);
   vec3 wind=vec3(1.6,-14.-position.x*4.,.6);
   vec3 p=mod(position*size+time*wind-cameraPosition,size)-size*.5;
   p+=tail*wind*.024;
   alpha=(1.-smoothstep(7.,12.,length(p)))*rain*(.46-.27*night)*step(.02,p.y+cameraPosition.y);
   gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
  }`,
      fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.76,.9,1.,alpha);}`,
    }),
  )
  drops.frustumCulled = false
  drops.layers.set(1)
  scene.add(drops)
  return drops
}
