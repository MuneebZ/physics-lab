// Save as maxwells-demon.mjs. Reproduce the opening score with Node.js:
// node --input-type=module -e "import {gas} from './maxwells-demon.mjs'; console.log(gas(100,40).at(1).sorted)"
// Two unit squares. Distance from the partition and vertical position each
// reflect between 0 and 1. No collision changes a particle's speed.
const fold = a => 1-Math.abs(1-((a%2+2)%2))

// A separate counter for every particle and partition encounter. Changing
// the aperture, the launch draw count or the frame rate cannot shift a coin
// toss into a different event. Reserve 8 bits for the 144 particle indices.
export function gateSample(index, visit, seed = 625) {
  let n = ((visit << 8) | index) ^ Math.imul(seed,0x9e3779b9)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0)/4294967296
}

export function gas(accuracy, opening, seed = 625) {
  const count = 144, gateSeed = seed
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return (seed+.5)/4294967296
  }
  const initial = Array.from({length:count},(_,i)=>{
    const fast = i%2===0, speed = fast ? 2 : 1
    const angle = 2.4*(random()-.5)
    return {
      fast, side:i%4<2 ? -1 : 1,
      d:2*random(), y:random(), vx:speed*Math.cos(angle), vy:speed*Math.sin(angle),
      visits:0
    }
  })
  let state, previous = -1, readings
  function at(t) {
    if (!state || t < previous) {
      state = initial.map(p=>({...p}))
      readings = 0
    }
    previous = t
    let sorted = 0, left = 0, leftEnergy = 0, rightEnergy = 0
    const particles = state.map((p,i)=>{
      // Partition hits recur every 2/vx, whether the gate reflects or
      // transmits. Process each event at its own time, even on slow frames.
      const u = p.d + t*p.vx
      while (p.visits < Math.floor(u/2)) {
        p.visits++
        const hitTime = (2*p.visits-p.d)/p.vx
        const height = fold(p.y+hitTime*p.vy)
        if (opening>0 && Math.abs(height-.5)<=opening/200) {
          const correct = gateSample(i,p.visits,gateSeed) < accuracy/100
          p.side = p.fast===correct ? 1 : -1
          readings++
        }
      }
      if ((p.side===1)===p.fast) sorted++
      const kinetic = (p.vx*p.vx+p.vy*p.vy)/2
      if (p.side<0) { left++; leftEnergy+=kinetic }
      else rightEnergy+=kinetic
      return {x:1+p.side*fold(u), y:fold(p.y+t*p.vy), fast:p.fast}
    })
    return {particles,sorted,readings,left,leftEnergy,rightEnergy}
  }
  return {at}
}

function create() {
  let key, system
  function draw(ctx,w,h,{accuracy,opening},t) {
    if (key !== accuracy+'/'+opening) {
      key = accuracy+'/'+opening
      system = gas(accuracy,opening)
    }
    const {particles,sorted,readings,left,leftEnergy,rightEnergy} = system.at(1+.22*t)
    const n = particles.length
    const side = Math.min((w-16)/2,h-47)
    const top = (h-side+24)/2, mid = w/2
    const mean = (energy,n) => n ? (energy/n).toFixed(2) : 'empty'
    const label = w<385 ? 'Mean ' : 'Mean energy '
    ctx.font = (w<385?'11':'12')+'px "JetBrains Mono", monospace'
    ctx.fillStyle = '#d5d5dc'
    ctx.textAlign = 'center'
    ctx.fillText(label+mean(leftEnergy,left),mid-side/2,top-14)
    ctx.fillText(label+mean(rightEnergy,n-left),mid+side/2,top-14)
    ctx.strokeStyle = '#6c6d75'
    ctx.lineWidth = 1
    ctx.strokeRect(mid-side,top,2*side,side)
    const end = side*(.5-opening/200)
    ctx.fillStyle = '#d8d8de'
    ctx.fillRect(mid-1.5,top,3,end)
    ctx.fillRect(mid-1.5,top+side-end,3,end)
    const dot = Math.min(2.6,Math.max(1.35,side*.0095))
    for (const fast of [false,true]) {
      const r = fast ? dot*1.55 : dot
      ctx.fillStyle = fast ? '#ff681e' : '#eeeee9'
      ctx.beginPath()
      for (const p of particles) {
        if (p.fast!==fast) continue
        const x = mid+side*(p.x-1), y = top+p.y*side
        ctx.moveTo(x+r,y)
        ctx.arc(x,y,r,0,2*Math.PI)
      }
      ctx.fill()
    }
    return sorted+' of '+n+' sorted · '+readings+' readings'
  }
  return {draw}
}

export const lab = {
  title:'Maxwell’s demon',
  question:'Can you separate fast and slow particles without changing a single speed?',
  intro:'Open the gate fully. Watch the two averages drift apart, then cut accuracy to 50%.',
  alt:'Large orange dots move twice as fast as small silver ones. The gate directs fast particles right and slow particles left. The numbers above each chamber give mean kinetic energy per particle.',
  controls:[
    {key:'accuracy',label:'Gate accuracy',min:50,max:100,step:1,value:100,unit:'%'},
    {key:'opening',label:'Gate opening',min:0,max:100,step:5,value:40,unit:'%'}
  ],
  layers:[
    {title:'Give the door a job',paragraphs:[
      'Start with 36 fast and 36 slow particles in each chamber. Put a doorkeeper at the gap. It can let a particle through or make it bounce back. A fast particle belongs on the right, a slow one on the left.',
      'The score starts at 72. The plot opens one time unit after launch, when the default gate has already reached 91. Each second adds 0.22 time units. Moving a slider replays the same launch up to the same instant with a different door.'
    ]},
    {title:'A coin toss at the door',paragraphs:[
      'At 100% accuracy every decision either improves the score or leaves it alone. With a narrow opening, a particle can hit the partition many times before the doorkeeper gets a look.',
      'At 50% the reading is a coin toss. You can still get a gap between the averages just by chance. Close the gate entirely to recover the initial split.'
    ]},
    {title:'The energy stays put',paragraphs:[
      'With unit mass and speeds 1 and 2, the energies are ½ and 2. Each side starts with a mean of 1.25. The two chambers together always hold 180 units of energy.',
      'Only the walls and partition cause reflections. The particles fly through one another and there are only two speeds. Those averages describe a sorting experiment. Neither chamber is a gas in thermal equilibrium.'
    ]},
    {title:'How much did the gate learn?',paragraphs:[
      'For equally likely speed classes and an independent error probability e, a reading carries 1 − h₂(e) bits about speed. Here h₂(e) = −e log₂ e − (1 − e) log₂(1 − e). A coin toss carries zero bits about the class.',
      'Fast particles meet the gate more often. Equal numbers in the gas needn’t mean equal numbers in the stream of readings. That formula is a useful benchmark for a balanced sample.'
    ]},
    {title:'Where the second law enters',paragraphs:[
      'The drawing gives the gate a perfect mechanism for free. A physical version needs a controller with its own state. To run a cycle, you have to account for what becomes of the information in that state.',
      'Resetting one independent, unbiased bit in a symmetric memory coupled to a bath at temperature T costs at least k_B T ln 2 of heat to the bath on average, a bound approached only in the ideal slow limit. Correlations and available side information matter. Multiplying the reading count by that number would assume far more than this experiment measures.'
    ]}
  ],
  challenge:'The chambers have separated and the gas still has 180 units of energy. What else would you need to inspect to test the second law?',
  sources:[
    {title:'APS Physics · The demon is in the details',url:'https://physics.aps.org/articles/v2/s63'},
    {title:'Kumar et al. · Sorting ultracold atoms in a three-dimensional optical lattice in a realization of Maxwell’s demon',url:'https://www.nature.com/articles/s41586-018-0458-7'},
    {title:'Bérut et al. · Experimental verification of Landauer’s principle linking information and thermodynamics',url:'https://www.nature.com/articles/nature10872'}
  ],
  create
}
