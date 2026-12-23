// node --input-type=module -e "import {echo} from './time-reversal.mjs'; console.log(echo(10, 0, 4).miss)"
// Circular billiard, radius 1. Propagate to each impact analytically.
export function fly([x,y,u,v], t) {
  const vv=u*u+v*v
  while (t>0 && vv>0) {
    const b=x*u+y*v, c=Math.max(0,1-x*x-y*y)
    const root=Math.sqrt(b*b+vv*c)
    if (!root) break
    const hit=b>0 ? c/(root+b) : (root-b)/vv
    const dt=Math.min(hit,t)
    x+=u*dt
    y+=v*dt
    t-=dt
    if (dt<hit) break
    const impulse=2*(u*x+v*y)/(x*x+y*y)
    u-=impulse*x
    v-=impulse*y
  }
  return [x,y,u,v]
}
function prepare() {
  let seed=411
  function random() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return (seed+.5)/4294967296
  }
  const dots=[]
  for (let row=-14;row<=14;row++) for (let col=-12;col<=12;col++) {
    const x=.037*(col+.5*(row%2)), y=.037*row*Math.sqrt(.75)
    const r=Math.hypot(x,y)
    if (r>.435) continue
    const angle=random()*2*Math.PI, speed=.24+.62*random()
    const start=[x,y,speed*Math.cos(angle),speed*Math.sin(angle)]
    dots.push({start, tilt:2*random()-1, core:r<.15})
  }
  return dots
}
const ensemble=prepare()
export function echo(t,error,flight) {
  let sum=0
  const points=ensemble.map(({start,tilt,core})=>{
    let state=fly(start,flight*Math.min(1,t/5))
    if (t>5) {
      // A direction error at the reversal changes no particle's speed.
      const [x,y,u,v]=state, a=tilt*error*Math.PI/180
      state=fly([x,y,-u*Math.cos(a)+v*Math.sin(a),-u*Math.sin(a)-v*Math.cos(a)],flight*(t-5)/5)
    }
    sum+=(state[0]-start[0])**2+(state[1]-start[1])**2
    return {state,core}
  })
  return {points,miss:Math.sqrt(sum/points.length)}
}
function draw(ctx,w,h,{error,flight},t) {
  const scale=Math.min(w,h)*.475
  ctx.translate(w/2,h/2)
  const {points,miss}=echo(t,error,flight)
  ctx.strokeStyle='#5c5c64'
  ctx.lineWidth=1
  ctx.beginPath()
  ctx.arc(0,0,scale,0,Math.PI*2)
  ctx.stroke()
  const trail=Math.min(.09,Math.abs(t-5),t)*flight/5
  ctx.lineCap='round'
  for (const accent of [false,true]) {
    ctx.strokeStyle=accent?'#ff681ede':'#ebeef56b'
    ctx.fillStyle=accent?'#ff681e':'#efeeeb'
    ctx.lineWidth=accent?1.7:1.1
    ctx.beginPath()
    for (const {state:[x,y,u,v],core} of points) if (core===accent) {
      const [a,b]=fly([x,y,-u,-v],trail)
      ctx.moveTo(x*scale,y*scale)
      ctx.lineTo(a*scale,b*scale)
    }
    ctx.stroke()
    ctx.beginPath()
    const size=Math.max(1.1,scale*.0105)*(accent?1.28:1)
    for (const {state:[x,y],core} of points) if (core===accent) {
      ctx.moveTo(x*scale+size,y*scale)
      ctx.arc(x*scale,y*scale,size,0,Math.PI*2)
    }
    ctx.fill()
  }
  const stage=t===10?'Returned':t===5?'Turn':t>5?'Return leg':'First leg'
  return stage+'  ·  RMS displacement '+miss.toFixed(4)
}
export const lab = {
  question:'How well do you have to reverse motion to get the past back?',
  intro:'Let the dots return. At the end, add one degree of error. Then try 12° with the longest flight. How much of the pattern survives?',
  alt:'The orange dots began at the centre. At five seconds every velocity reverses, each with its own random error up to the limit you set. The ring is the wall. The final reading compares each dot with its own starting point in units of the wall radius.',
  duration:10, startTime:0, coverTime:1.2,
  controls:[
    {key:'error',label:'Maximum error',min:0,max:12,step:.1,value:0,unit:'°'},
    {key:'flight',label:'Flight time per leg',min:1,max:12,step:.5,value:4,unit:''}
  ],
  layers:[
    {title:'Play the film forwards',paragraphs:['I love how much this looks like running a recording backwards. At halfway the particles get one instruction. Turn round. From there the same laws carry them forwards for exactly as long as they travelled out.']},
    {title:'Whose old place?',paragraphs:['A tidy shape could come back with all the dots in the wrong places. For each one, measure its distance from its own starting point. The root mean square of those distances is the number below the plot. It reaches zero only if every dot comes home.']},
    {title:'Make one imperfect turn',paragraphs:['At halfway each particle turns through 180° plus a fixed random offset bounded by your error setting. It keeps its speed. A longer flight gives the direction error more room to grow. The error need not grow monotonically. Even the average can fall for some longer flights.']},
    {title:'Find the collision',paragraphs:['Between impacts, r(t) = r₀ + vt. Solve |r(t)|² = 1 for the next wall contact. At the wall reflect the normal component with v′ = v − 2(v·n)n and use the time left. Particles pass through each other.','With exact velocity reversal R and free evolution F, time reversibility means F(t) R F(t) = R. Positions return and velocities end opposite their initial values. Round-off limits the numerical echo.']},
    {title:'What Loschmidt was asking',paragraphs:['If the microscopic laws allow a return, why do we so rarely see it? The carefully reversed velocities carry information about where the particles came from. A gas prepared only to have the same density and energy would almost never have those correlations.','A circular billiard is integrable. Angular momentum about its centre is conserved along each leg. This example isolates preparation error. It cannot measure a positive Lyapunov exponent or prove the second law.']}
  ],
  challenge:'A camera shows the same orange patch twice. What would you measure to tell a true return from a lucky rearrangement?',
  sources:[
    {title:'UCL · Advanced topics in statistical mechanics',url:'https://www.homepages.ucl.ac.uk/~ucapijf/PHASMG228.html'},
    {title:'Integrable billiards and caustics · Lecture notes',url:'https://legacy-www.math.harvard.edu/archive/118r_spring_05/handouts/billiard.pdf'},
    {title:'Scholarpedia · Loschmidt echo, the quantum counterpart',url:'https://www.scholarpedia.org/article/Loschmidt_echo'}
  ],
  create:()=>({draw})
}
