// node --input-type=module -e "import {mixture,step,measure} from './phase-separation.mjs'; const s=mixture(0); step(s,1,480); console.log(measure(s,1))"
// Periodic Cahn-Hilliard dynamics. Unit mobility and grid spacing.
const nx=96, ny=64, size=nx*ny, kappa=.44, dt=.024
const left=new Int32Array(size), right=left.slice(), up=left.slice(), down=left.slice()
for (let i=0;i<size;i++) {
  left[i]=i%nx===0 ? i+nx-1 : i-1
  right[i]=i%nx===nx-1 ? i-nx+1 : i+1
  up[i]=(i+size-nx)%size
  down[i]=(i+nx)%size
}
export function mixture(mean) {
  let seed=111, sum=0
  const field=Float64Array.from({length:size},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const r=.38*(seed/4294967296-.5)
    sum+=r
    return r
  })
  for (let i=0;i<size;i++) field[i]+=mean-sum/size
  return {field, mu:new Float64Array(size)}
}
function lap(f,i) {
  return f[left[i]]+f[right[i]]+f[up[i]]+f[down[i]]-4*f[i]
}
export function step({field:f,mu},a,n=1) {
  for (let j=0;j<n;j++) {
    for (let i=0;i<size;i++) mu[i]=f[i]*(f[i]*f[i]-a)-kappa*lap(f,i)
    for (let i=0;i<size;i++) f[i]+=dt*lap(mu,i)
  }
}
// Step to any moment. A copy every 100 steps means going back doesn't start from nothing.
export function timeline() {
  let state, frame=0, key, saved
  return (mean,a,target)=>{
    const id=mean+'/'+a
    if (id!==key) {
      key=id
      state=mixture(mean)
      frame=0
      saved=[]
    } else if (target<frame) {
      frame=100*Math.floor(target/100)
      state.field.set(saved[frame/100])
    }
    while (frame<target) {
      if (frame%100===0) saved[frame/100]??=state.field.slice()
      const n=Math.min(target-frame,100-frame%100)
      step(state,a,n)
      frame+=n
    }
    return state
  }
}
export function measure({field:f},a) {
  let mean=0, energy=0
  for (let i=0;i<size;i++) {
    mean+=f[i]
    energy+=(f[i]*f[i]-a)**2/4 + kappa/2*((f[i]-f[right[i]])**2+(f[i]-f[down[i]])**2)
  }
  return {mean:mean/size,energy:energy/size}
}
function create() {
  const at=timeline()
  let state, texture, pixels
  const zoom=4, width=nx*zoom, height=ny*zoom
  // Interpolate for the picture only. All measurements use the original grid.
  function paint(ctx,w,h,f) {
    if (!texture) {
      const surface=ctx.canvas.ownerDocument?.createElement('canvas') ?? new ctx.canvas.constructor(width,height)
      surface.width=width
      surface.height=height
      texture=surface.getContext('2d')
      if (texture) pixels=texture.createImageData(width,height)
    }
    if (!texture) return
    const data=pixels.data
    for (let y=0;y<height;y++) {
      const fy=(y%zoom)/zoom
      for (let x=0;x<width;x++) {
        const i=(y>>2)*nx+(x>>2), r=right[i], fx=(x%zoom)/zoom
        const a=f[i]+fx*(f[r]-f[i]), b=f[down[i]]+fx*(f[down[r]]-f[down[i]])
        const v=a+fy*(b-a)
        const p=4*(y*width+x)
        const ink=Math.max(0,Math.min(1,.5+v*1.3))
        const edge=Math.max(0,1-10*Math.abs(v))
        const tone=(15+ink*203)*(1-edge)
        data[p]=tone+255*edge
        data[p+1]=tone+104*edge
        data[p+2]=tone+3+28*edge
        data[p+3]=255
      }
    }
    texture.putImageData(pixels,0,0)
    const s=Math.min(w/width,h/height)
    ctx.drawImage(texture.canvas,(w-width*s)/2,(h-height*s)/2,width*s,height*s)
  }
  return {draw(ctx,w,h,{mean,depth},t) {
    state=at(mean,depth,Math.round(t*100))
    paint(ctx,w,h,state.field)
    const obs=measure(state,depth)
    return 'Mean '+(Math.abs(obs.mean)<1e-9?'0.00':obs.mean.toFixed(2))+'  ·  Free energy / site '+obs.energy.toFixed(4)
  }}
}
export const lab = {
  question:'How do islands grow if neither ingredient can multiply?',
  intro:'Leave the average composition at zero and watch the channels widen. Then try 0.4 from the start. Which colour ends up in islands?',
  alt:'Light and dark show positive and negative composition. Orange marks the neighbourhood of zero. The opposite edges of the grid meet.',
  duration:16, startTime:4.8, fps:18,
  controls:[
    {key:'mean',label:'Mean composition',min:-.4,max:.4,step:.05,value:0,unit:''},
    {key:'depth',label:'Quench depth',min:.4,max:1.2,step:.05,value:1,unit:''}
  ],
  layers:[
    {title:'Watch the boundaries',paragraphs:['Imagine oil and water just after a good shake. The ingredients have room to move, but neither can disappear. In this model the mixture can lower its energy by forming fewer, larger regions. Once the regions have formed, watch the orange lines shorten.']},
    {title:'Start with a bias',paragraphs:['A roughly equal mix tends to make connected channels. Give one ingredient a head start and the minority can end up in droplets. The readout tracks the average composition even where the two colours meet.','Move the time control back to see the small fluctuations that started it all. Each setting uses the same initial variations.']},
    {title:'Why a mixture breaks up',paragraphs:['Let φ measure the local excess of one ingredient. The energy density (φ² − a)²/4 has two minima at ±√a. The quench sets a. A gradient penalty κ|∇φ|²/2 makes a sharp boundary expensive. The competition sets a preferred early length scale.']},
    {title:'Follow the chemical potential',paragraphs:['The chemical potential is μ = φ³ − aφ − κ∇²φ. Material flows down its gradient, giving ∂φ/∂t = ∇²μ for unit mobility. Periodic boundaries conserve the mean. In the continuum dF/dt = −∫|∇μ|² dA ≤ 0.','Around a uniform mean m, a mode with wave number q grows at rate q²(a − 3m² − κq²). If a ≤ 3m², no infinitesimal mode grows. Try the shallowest quench at m = 0.4. Just above the threshold, growth is too slow to see in this run.']},
    {title:'Interrogate the grid',paragraphs:['This is deterministic Model B, with no fluid flow or ongoing thermal noise. A five-point Laplacian on a 96 × 64 lattice advances by explicit Euler with Δt = 0.024, κ = 0.44. One playback second spans 100 steps. At a = 1 the interface is only about one grid spacing wide, so the lattice lowers its energy by up to 7% and can pin flat boundaries.','Summed flux cancels discretely. Energy decrease needs a sufficiently small time step. Extracting a late-time growth exponent would also require larger grids and an interval before the box size matters.']}
  ],
  challenge:'Why would simply relaxing φ towards the nearest energy minimum break the conservation law?',
  sources:[
    {title:'Cahn and Hilliard · Free Energy of a Nonuniform System. I. Interfacial Free Energy',url:'https://doi.org/10.1063/1.1744102'},
    {title:'Bray · Theory of phase-ordering kinetics',url:'https://arxiv.org/abs/cond-mat/9501089'}
  ],
  create
}
