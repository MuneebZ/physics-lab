// node --input-type=module -e "import {cloud} from './langevin.mjs'; console.log(cloud(1, 0.7, 1.5).rms)"
// Exact transition of an overdamped particle in an isotropic trap, in reduced units.
const fps = 60
export function variance(k, d, t) {
  return k === 0 ? 2*d*t : -d*Math.expm1(-2*k*t)/k
}
export function cloud(k, d, t, count = 100) {
  const ticks = Math.round(t*fps), stride = ticks+1
  const x = new Float64Array(count*stride), y = new Float64Array(count*stride)
  const decay = Math.exp(-k/fps), sd = Math.sqrt(variance(k, d, 1/fps))
  let seed = 240901, sum = 0
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return (seed+.5)/4294967296
  }
  // Interleave by time so extending a run preserves every path.
  for (let j=1; j<=ticks; j++) {
    for (let i=j; i<x.length; i+=stride) {
      const radius = sd*Math.sqrt(-2*Math.log(random())), phi = 2*Math.PI*random()
      x[i] = decay*x[i-1] + radius*Math.cos(phi)
      y[i] = decay*y[i-1] + radius*Math.sin(phi)
      if (j===ticks) sum += x[i]**2+y[i]**2
    }
  }
  return {x, y, stride, count, rms:Math.sqrt(sum/count)}
}

function create() {
  let paths, previous
  return {draw(ctx,w,h,{trap,diffusion},time) {
    const tick = Math.min(8*fps,Math.round(time*fps))
    const key = trap + '/' + diffusion
    if (key !== previous) {
      paths = cloud(trap,diffusion,8)
      previous = key
    }
    const {x,y,stride,count} = paths
    const expected = Math.sqrt(2*variance(trap,diffusion,tick/fps))
    // A fixed field of view across parameters. The free cloud can leave the window.
    ctx.translate(w/2,h/2)
    const scale = Math.min(w,h)/6.7
    const ring = expected*scale
    ctx.strokeStyle = '#b9bbc4'
    ctx.setLineDash([2,5])
    ctx.beginPath()
    ctx.arc(0,0,ring,0,2*Math.PI)
    ctx.stroke()
    ctx.setLineDash([])
    let sum = 0
    for (let n=count-1;n>=0;n--) {
      const end = n*stride+tick
      sum += x[end]**2 + y[end]**2
      const tail = end - Math.min(tick,n ? 22 : 100)
      ctx.beginPath()
      for (let j=tail;j<=end;j++) ctx.lineTo(x[j]*scale,y[j]*scale)
      ctx.lineWidth = n ? .8 : 2
      ctx.strokeStyle = n ? '#e4e6f12e' : '#ff681e'
      ctx.stroke()
      ctx.fillStyle = n ? '#f2f1ea' : '#ff681e'
      ctx.beginPath()
      ctx.arc(x[end]*scale,y[end]*scale,n ? 1.5 : 4,0,2*Math.PI)
      ctx.fill()
    }
    return 'RMS radius  '+Math.sqrt(sum/count).toFixed(2)+'  ·  Theory  '+expected.toFixed(2)
  }}
}
export const lab = {
  question:'Can a particle keep moving while its cloud stops spreading?',
  intro:'Take the trap strength down to zero. Watch the broken circle. Now put the trap back and follow the orange particle.',
  alt:'One orange trail among 100 walkers. The dashed ring marks the predicted root mean square distance from the centre. Walkers outside the window still count. With 100 of them, expect the measured radius to scatter by about 5% around theory. With no trap the ring outgrows the window.',
  duration:8, startTime:1.5, coverTime:2.8,
  controls:[
    {key:'trap',label:'Trap strength',min:0,max:3,step:.1,value:1,unit:''},
    {key:'diffusion',label:'Diffusivity',min:.1,max:1.2,step:.1,value:.7,unit:''}
  ],
  layers:[
    {title:'Follow one speck',paragraphs:['A speck of dust in water gets jostled from every side. Give it a spring that pulls it back towards the centre. Even when the pulls balance on average, the speck has a perfectly good reason to move again.']},
    {title:'Look at the whole cloud',paragraphs:['I start every particle in the same place. If I average their positions, left and right largely cancel. Squaring each distance before averaging tells me how far they went. Taking the square root gives the RMS radius.','The ring can settle while every particle keeps moving. The orange one follows exactly the same rule as its neighbours.']},
    {title:'Change the restoring force',paragraphs:['In each direction, dX = −kX dt + √(2D) dW. Here k is the return rate with mobility set to one. D sets the strength of the fluctuations. The two directions have independent Brownian increments. This overdamped description leaves out inertia.']},
    {title:'Predict the radius',paragraphs:['For a start at the origin, the variance per axis obeys dV/dt = 2D − 2kV. So ⟨r²⟩ = 2D(1 − exp(−2kt))/k. Let k approach zero and the answer is 4Dt. At positive k the long-time limit is 2D/k.']},
    {title:'Keep the same kicks',paragraphs:['Over one interval h, the next coordinate is exp(−kh) times the old one plus a Gaussian of variance D(1 − exp(−2kh))/k. That transition is exact for this linear equation. The lines joining samples are a drawing convention.','The random seed stays fixed as you adjust the sliders. Compare two settings at the same time to separate a change of physics from a change of luck.']}
  ],
  challenge:'Your camera sees a constant cloud width. How could you tell whether the particles had frozen?',
  sources:[
    {title:'David Tong · Stochastic processes',url:'https://www.damtp.cam.ac.uk/user/tong/kintheory/'},
    {title:'Uhlenbeck and Ornstein · On the theory of the Brownian motion',url:'https://doi.org/10.1103/PhysRev.36.823'}
  ],
  create
}
