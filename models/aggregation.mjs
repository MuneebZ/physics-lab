// node --input-type=module -e "import {cluster} from './aggregation.mjs'; console.log(cluster(7, 1).grow(900).radius)"
// Diffusion-limited aggregation on Z², one walker at a time. The lattice
// extends beyond the release and replacement circles, independent of zoom.
export function cluster(seed,stick) {
  if (!(stick>0 && stick<=1)) throw new RangeError('Contact probability must lie in (0,1]')
  const side=256, origin=side/2
  const occupied=new Uint8Array(side*side)
  const centre=origin*(side+1)
  const points=[[0,0]], radiusAt=[0]
  occupied[centre]=1
  let radius=0
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return (seed+.5)/4294967296
  }
  function add() {
    const release=radius+4, cutoff=(release+12)**2
    if (release+14>=origin) throw new RangeError('Increase the lattice size')
    for (;;) {
      const a=random()*2*Math.PI
      let x=Math.round(release*Math.cos(a)), y=Math.round(release*Math.sin(a))
      while (x*x+y*y<cutoff) {
        const i=centre+y*side+x
        if ((occupied[i+1]||occupied[i-1]||occupied[i+side]||occupied[i-side]) && random()<stick) {
          occupied[i]=1
          points.push([x,y])
          radius=Math.max(radius,Math.hypot(x,y))
          radiusAt.push(radius)
          return
        }
        const dir=Math.floor(4*random())
        const dx=dir===0 ? 1 : dir===1 ? -1 : 0
        const dy=dir===2 ? 1 : dir===3 ? -1 : 0
        if (!occupied[i+dx+dy*side]) {x+=dx; y+=dy}
      }
    }
  }
  return {grow(n) {
    while (points.length<n) add()
    return {points:points.slice(0,n),radius:radiusAt[n-1]}
  }}
}
function create() {
  let tree,key
  return {draw(ctx,w,h,{seed,stick},time) {
    const id=seed+'/'+stick
    if (id!==key) {key=id;tree=cluster(seed,stick)}
    const n=1+Math.round(time*100)
    const {points,radius}=tree.grow(n)
    // Zoom out with the number of sites. Distances in the
    // readout are always in lattice units, regardless of the magnification.
    const scale=Math.min(w,h)/(2*Math.max(12,radius+2,1.1*n**.57))
    ctx.translate(w/2,h/2)
    ctx.scale(scale,scale)
    const recent=Math.max(1,n-18)
    for (const hot of [false,true]) {
      ctx.beginPath()
      for (let j=hot ? recent : 1; j<(hot ? n : recent); j++) {
        const [x,y]=points[j]
        ctx.moveTo(x+.57,y)
        ctx.arc(x,y,.57,0,2*Math.PI)
      }
      ctx.fillStyle=hot ? '#ff681e' : '#ecebe7'
      ctx.fill()
    }
    ctx.fillStyle='#ff681e'
    ctx.beginPath()
    ctx.arc(0,0,.82,0,2*Math.PI)
    ctx.fill()
    return n+(n===1?' site':' sites')+'  ·  Radius '+radius.toFixed(1)
  }}
}
export const lab = {
  question:'Why does a random walk grow branches?',
  intro:'Watch where the orange tips appear. Reduce the chance of sticking to 0.1 and compare the radius at the same number of sites.',
  alt:'A cluster grown one walker at a time. Orange marks the seed and the last 18 arrivals. The view zooms out as it grows. The radius counts lattice spacings to the furthest site.',
  duration:12, startTime:2.4, fps:20,
  controls:[
    {key:'stick',label:'Chance of sticking',min:.1,max:1,step:.1,value:1,unit:''},
    {key:'seed',label:'Random seed',min:1,max:12,step:1,value:7,unit:''}
  ],
  layers:[
    {title:'Look between two branches',paragraphs:['If every new particle arrived in a straight line, a gap might be easy to fill. A walker wanders. To reach the back of a narrow gap, it has to get past both sides without sticking to either.']},
    {title:'Give a walker another chance',paragraphs:['At a sticking probability of one, the first neighbouring site ends the walk. At 0.1 a walker can brush past a tip and continue into a gap. You often get a denser cluster. Try several seeds before trusting a single comparison.']},
    {title:'Separate growth from time',paragraphs:['Every visit to a site beside the cluster gives the walker a fresh chance to stick. Otherwise it attempts a step in one of four equally likely directions. Steps into occupied sites leave it where it is.','The film advances by 100 attachments per second. A long walk and a short walk each contribute one site. The slider measures growth order, so you cannot infer a diffusion coefficient from the playback speed.']},
    {title:'Where will the next dot land?',paragraphs:['For perfect sticking, the arrival probabilities give a discrete harmonic measure for this source and boundary rule. In a continuum picture with a fixed concentration on a surrounding circle, the steady concentration between that circle and the absorbing cluster solves Laplace’s equation. The inward flux tends to be largest at exposed tips.']},
    {title:'Could you measure a fractal dimension?',paragraphs:['A scaling estimate would compare mass with radius over many sizes and seeds. The outermost site is noisy. The radius of gyration uses every particle and measures distances from the centre of mass.','Here each walker starts on a rounded circle four sites beyond the outer radius. Walkers that stray twelve more sites are replaced. That approximation, the square lattice and the small sample can all bias a fitted exponent.']}
  ],
  challenge:'If I only showed you the finished cluster, where would you put a detector to see the next arrival?',
  sources:[
    {title:'Witten and Sander · Diffusion-Limited Aggregation, a Kinetic Critical Phenomenon',url:'https://doi.org/10.1103/PhysRevLett.47.1400'},
    {title:'Witten and Sander · Diffusion-limited aggregation',url:'https://doi.org/10.1103/PhysRevB.27.5686'}
  ],
  create
}
