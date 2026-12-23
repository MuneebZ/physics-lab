// Save as oscillator-bath.mjs. Reproduce the opening energy percentage in Node.js:
// node --input-type=module -e "import {chain} from './oscillator-bath.mjs'; console.log(100*chain(16,1).at(12.6).centre)"
// Unit masses and local spring constants. The end sites have fixed outer neighbours.
export function chain(neighbours, coupling) {
  const m = neighbours, n = 2*m+1, modes = []
  // Only odd sine modes overlap a unit velocity kick at the centre.
  for (let k=1;k<=n;k+=2) {
    const q = Math.PI*k/(n+1)
    const omega = Math.sqrt(1+4*coupling*Math.sin(q/2)**2)
    const weight = 2*Math.sin((m+1)*q)/(n+1)
    const projection = Float64Array.from({length:n},(_,i)=>weight*Math.sin(q*(i+1)))
    modes.push({omega,projection})
  }
  function at(t) {
    const x = new Float64Array(n), v = new Float64Array(n)
    for (const {omega,projection} of modes) {
      const disp = Math.sin(omega*t)/omega, vel = Math.cos(omega*t)
      for (let j=0;j<n;j++) {
        x[j] += projection[j]*disp
        v[j] += projection[j]*vel
      }
    }
    // Give each moving site half the energy in each shared spring and
    // all the energy in any spring joining it to a fixed end.
    const energy = x.map((z,j) => (z*z+v[j]**2)/2 + coupling/4 * (
      (j>0 ? (z-x[j-1])**2 : 2*z*z) + (j<n-1 ? (z-x[j+1])**2 : 2*z*z)
    ))
    const total = energy.reduce((a,b)=>a+b,0)
    return {x,v,energy,total,centre:energy[m]/total}
  }
  return {at}
}

function create() {
  let system, key
  function draw(ctx,w,h,{coupling,neighbours:m},t) {
    if (key !== m+'/'+coupling) {
      key = m+'/'+coupling
      system = chain(m,coupling)
    }
    const time = 2*t
    const {x,energy,total,centre} = system.at(time)
    const peak = Math.max(...energy)
    const pitch = (w-18)/x.length, r = Math.min(4.6,pitch*.3)
    const baseline = h*.37, foot = .735*h, barWidth = Math.min(18,pitch*.66)
    const accent = '#ff681e'
    ctx.lineWidth = 1
    ctx.strokeStyle = '#56565d'
    ctx.setLineDash([2,4])
    ctx.beginPath()
    ctx.moveTo(6,baseline)
    ctx.lineTo(w-6,baseline)
    ctx.stroke()
    ctx.setLineDash([])
    for (let j=0;j<x.length;j++) {
      const cx = 9+(j+.5)*pitch, y = baseline-x[j]*(baseline-16)
      ctx.strokeStyle = j===m ? accent : '#8e8e97'
      ctx.beginPath()
      ctx.moveTo(cx,8)
      ctx.lineTo(cx,y)
      ctx.stroke()
      ctx.fillStyle = j===m ? accent : '#e4e4df'
      ctx.beginPath()
      ctx.arc(cx,y,j===m ? r*1.42 : r,0,2*Math.PI)
      ctx.fill()
      const height = energy[j]/peak
      ctx.fillStyle = j===m ? accent : '#c8c9ce'
      ctx.fillRect(cx-barWidth/2,foot,barWidth,height*(h*.265-25))
    }
    ctx.strokeStyle = '#57575d'
    ctx.beginPath()
    ctx.moveTo(9,foot+.5)
    ctx.lineTo(w-9,foot+.5)
    ctx.stroke()
    ctx.font = '11px "JetBrains Mono", monospace'
    ctx.fillStyle = '#c8c9ce'
    ctx.fillText('Peak '+(100*peak/total).toFixed(1)+'%',9,h-6)
    ctx.textAlign = 'right'
    ctx.fillStyle = accent
    ctx.fillText('Centre '+(centre*100).toFixed(1)+'%',w-9,h-6)
    return x.length+' masses · t = '+time.toFixed(1)+' · Total energy '+total.toFixed(2)
  }
  return {draw}
}

export const lab = {
  title:'Oscillator bath',
  question:'Can one oscillator lose energy if there’s no friction?',
  intro:'Set the coupling to zero. Bring it back to 1 and cut the chain to two neighbours per side.',
  alt:'Each dot moves vertically about the dotted line. Orange marks the mass that received the kick. The bars show energy at each site, scaled to the current peak. The percentages use the total energy.',
  duration:40, startTime:6.3, coverTime:.6,
  controls:[
    {key:'coupling',label:'Coupling',min:0,max:3,step:.05,value:1,unit:''},
    {key:'neighbours',label:'Masses per side',min:2,max:24,step:1,value:16,unit:''}
  ],
  layers:[
    {title:'Follow the kick',paragraphs:[
      'Give the orange mass a kick and leave the rest alone. Watch just that dot and you could make a decent case for friction. Now look at its neighbours.',
      'Every dot has its own spring. Extra springs between neighbours let a disturbance travel outwards. The vertical lines are guides to the dots. The connecting springs are left out of the drawing.'
    ]},
    {title:'Look for the return',paragraphs:[
      'The ends are fixed. A disturbance reflects back from them. Shorten the chain and you can see the centre pick up energy again much sooner.',
      'The plot opens 12.6 time units after the kick. Drag playback to zero to see the kick itself. Each second advances the clock by two units. With 16 masses per side the first echo reaches the centre at about t = 50. Moving a slider replays the new chain from the same kick at the current time.'
    ]},
    {title:'Count the spring energy too',paragraphs:[
      'A unit mass starts at speed one, giving the chain ½ unit of energy. At a turning point a dot can be stationary and still have energy in its stretched spring.',
      'For a displacement xⱼ and speed vⱼ the local energy is (xⱼ² + vⱼ²)/2. Add κ(xⱼ₊₁ − xⱼ)²/2 for each connecting spring. The bars split shared springs equally and assign each end spring to its moving mass.'
    ]},
    {title:'Solve it as standing waves',paragraphs:[
      'For N masses between fixed ends the shapes are sin(jq), with q = kπ/(N + 1) and k from 1 to N. A central kick misses every even k because those waves have a node at the centre.',
      'Each mode evolves independently with ω² = 1 + 4κ sin²(q/2). The 1 comes from each mass’s own spring. Adding the modes gives the positions and velocities at any time, without stepping the equations forward.'
    ]},
    {title:'When does a bath forget?',paragraphs:[
      'Treat the middle mass as the system and all the others as its environment, or bath. At first the waves lose their alignment at the centre. A finite set of frequencies can later line up again.',
      'This chain begins at rest apart from one kick. It has no thermal noise and its independent modes keep their energies. To justify modelling the centre with memoryless friction, you would need to compare the bath’s correlation and return times with the timescale you observe.'
    ]}
  ],
  challenge:'If the orange dot falls still, what would you need to measure before concluding that the chain has lost energy?',
  sources:[
    {title:'Cline · Normal modes of a discrete chain',url:'https://phys.libretexts.org/Bookshelves/Classical_Mechanics/Variational_Principles_in_Classical_Mechanics_%28Cline%29/14%3A_Coupled_Linear_Oscillators/14.10%3A_Discrete_Lattice_Chain'},
    {title:'Oregon State · Coupled one-dimensional oscillators',url:'https://sites.science.oregonstate.edu/~grahamat/COURSES/ph575/Chap1.pdf#page=13'}
  ],
  create
}
