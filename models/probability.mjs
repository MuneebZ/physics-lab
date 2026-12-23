// node --input-type=module -e "import {landscape} from './probability.mjs'; console.log(landscape(4, 1).transition)"
// Two equal unit-mass fractions, spreading with diffusion coefficient D = 1/2.
export function landscape(distance, age) {
  const variance = age + .25, a = distance/2
  function profile(x) {
    return (Math.exp(-((x-a)**2)/(2*variance))+Math.exp(-((x+a)**2)/(2*variance)))/(4*Math.PI*variance)
  }
  return {profile, variance, density:(x,y)=>profile(x)*Math.exp(-y*y/(2*variance)),
    transition:a*a-.25, split:a*a-variance>1e-12}
}

function draw(ctx,w,h,{age,distance}) {
  const {profile,variance,split,transition} = landscape(distance,age)
  const scale = Math.min((w-16)/11, h*.70/6.5)
  const high = Math.round(h*.365), base = h-8
  const half = Math.round(w/2), steps = 320
  const samples = Float64Array.from({length:steps+1},(_,j)=>profile((j/steps-.5)*w/scale))
  const peak = Math.max(...samples)
  ctx.translate(half,0)
  // Along any vertical slice, invert the Gaussian exactly. At the saddle,
  // disjoint intervals split the contour into two separate closed curves.
  function trace(level) {
    let from = -1
    const X = i => (i/steps-.5)*w
    const dy = i => scale*Math.sqrt(Math.max(0,2*variance*Math.log(samples[i]/level)))
    const root = (i,j) => X(i)+(X(j)-X(i))*(level-samples[i])/(samples[j]-samples[i])
    ctx.beginPath()
    for (let i=0;i<=steps+1;i++) {
      if (samples[i]>=level) {
        if (from<0) from=i
      } else if (from>=0) {
        if (from>0) ctx.moveTo(root(from-1,from),high)
        else ctx.moveTo(X(from),high-dy(from))
        for (let j=from;j<i;j++) ctx.lineTo(X(j),high-dy(j))
        if (i<=steps) ctx.lineTo(root(i-1,i),high)
        for (let j=i-1;j>=from;j--) ctx.lineTo(X(j),high+dy(j))
        ctx.closePath()
        from=-1
      }
    }
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(-half,0,w,.73*h)
  ctx.clip()
  for (let j=0;j<21;j++) {
    const r = (21-j)*.126
    trace(peak*Math.exp(-.5*r*r))
    ctx.lineWidth = j%5===0 ? 1.35 : .8
    ctx.strokeStyle = j<11 ? '#d6d7ddaa' : '#ff803e'
    ctx.fillStyle = j<11 ? '#dadbe804' : '#ff681e21'
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
  ctx.strokeStyle='#76777d'
  ctx.lineWidth=1
  ctx.beginPath()
  ctx.moveTo(-half,base)
  ctx.lineTo(half,base)
  ctx.stroke()
  ctx.strokeStyle='#ff681e'
  ctx.lineWidth=1.8
  ctx.beginPath()
  samples.forEach((p,i)=>ctx.lineTo((i/steps-.5)*w,base-h*.205*p/peak))
  ctx.stroke()
  ctx.lineTo(half,base)
  ctx.lineTo(-half,base)
  ctx.fillStyle='#ff681e1a'
  ctx.fill()
  return (split?'Two peaks':'One peak')+'  ·  Merge at t = '+Number(transition.toFixed(4))
}

export const lab = {
  question:'When do two sources start to look like one?',
  intro:'Slide time forward until the reading changes to one peak. The dip fades from view a little earlier. Double the separation and try again.',
  alt:'Contours show equal probability density. The orange curve cuts through both centres. Heights are relative to the highest point in each frame.',
  animated:false,
  controls:[
    {key:'age',label:'Diffusion time',min:0,max:9,step:.05,value:1,unit:''},
    {key:'distance',label:'Source separation',min:1,max:6,step:.1,value:3,unit:''}
  ],
  layers:[
    {title:'Two drops of ink',paragraphs:['Put two drops in still water. Wait long enough and someone walking into the room sees one patch. How many drops would they say you used? Each particle can diffuse independently and still produce that illusion.']},
    {title:'Read the contours',paragraphs:['Follow one silver line. Every point on it has the same probability density. At late times the outer lines run off the plot. A single outer loop can surround two inner peaks, so counting outlines is a poor test. Look at the orange cut. The dip in the middle is the clue.']},
    {title:'Let a distribution move',paragraphs:['Start with two equally likely Gaussian clouds, each with width 0.5 per axis. They spread according to ∂p/∂t = D∇²p on an unbounded plane. With D = ½ their variance per axis grows as s² = ¼ + t. The plot samples that exact solution.']},
    {title:'Find the merger',paragraphs:['The centres sit at x = ±a, half the separation. On the centre line, p(x,0) is proportional to exp(−x²/(2s²)) cosh(ax/s²). The second derivative at zero has the sign of a² − s². The valley closes at t = a² − ¼.']},
    {title:'How much history is left?',paragraphs:['Beyond the merger the peak count has lost a clue. The second moments still remember it. The variance along x is s² + a² and along y it is s². Under these assumptions their difference reveals the original separation.','An unknown anisotropic source could leave a similar signature. The inference depends on what you already know about the preparation.']}
  ],
  challenge:'Can you draw a single contour enclosing both sources while the probability density still has two maxima?',
  sources:[
    {title:'David Tong · Diffusion and the Fokker-Planck equation',url:'https://www.damtp.cam.ac.uk/user/tong/kintheory/'},
    {title:'Reschenhofer · The Bimodality Principle, appendix',url:'https://jse.amstat.org/v9n1/reschenhofer.html'}
  ],
  create:()=>({draw})
}
