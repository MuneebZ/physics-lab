// Save as phase-space.mjs. Inspect the opening state with Node.js:
// node --input-type=module -e "import {orbit} from './phase-space.mjs'; console.log(orbit(.38,.3).at(.58))"
// Unit mass. The energy E and barrier B are strictly positive.
export const energyAt = (x, p, B) => p*p/2 + B*(x*x - 1)**2

// Factor p² = 2B (R² − x²)(x² − r²). Using an angle removes the
// square-root singularities in dt = dx/p at ordinary turning points.
function contour(E, B) {
  const d = Math.sqrt(E/B), R = Math.sqrt(1+d), r2 = 1-d
  const k = Math.sqrt(2*B)
  if (E > B) return u => {
    const a = 2*Math.PI*u, x = R*Math.cos(a)
    const speed = k*Math.sqrt(x*x-r2)
    return {x, p:-R*Math.sin(a)*speed, dt:2*Math.PI/speed}
  }
  return u => {
    const a = Math.PI*u, c = Math.cos(a), x = Math.sqrt(r2+2*d*c*c)
    return {x, p:-2*d*k*Math.sin(a)*c, dt:Math.PI/(k*x)}
  }
}

export function orbit(E, B) {
  // On the separatrix the return trip takes infinite time.
  if (E === B) return {
    period:Infinity,
    at(t) {
      const k = 2*Math.sqrt(B), x = Math.SQRT2/Math.cosh(k*t)
      return {x, p:-k*x*Math.tanh(k*t)}
    }
  }
  const point = contour(E,B), n = 1024, clock = new Float64Array(n+1)
  const dt = Float64Array.from({length:n+1},(_,i)=>point(i/n).dt)
  for (let i=0; i<n; i++) {
    clock[i+1] = clock[i] + (dt[i]+4*point((i+.5)/n).dt+dt[i+1])/(6*n)
  }
  const period = clock[n]
  function at(t) {
    const time = ((t % period)+period) % period
    let lo = 0, hi = n
    while (hi-lo > 1) {
      const mid = (lo+hi) >> 1
      if (clock[mid] <= time) lo = mid
      else hi = mid
    }
    // Cubic Hermite interpolation keeps the speed continuous at clock ticks.
    const span = clock[hi]-clock[lo], y = (time-clock[lo])/span
    const u = (lo+y*y*(3-2*y))/n + span*y*(1-y)*((1-y)/dt[lo]-y/dt[hi])
    const {x,p} = point(u)
    return {x,p}
  }
  return {period,at}
}

function create() {
  let key, path, levels
  function draw(ctx,w,h,{energy:E,barrier:B},time) {
    if (key !== E+'/'+B) {
      key = E+'/'+B
      path = orbit(E,B)
      levels = []
      function trace(e,side,colour,width) {
        const point = contour(e,B), coords = []
        for (let i=0;i<=256;i++) {
          const {x,p} = point(i/256)
          coords.push([side*x,side*p])
        }
        levels.push({coords,colour,width})
      }
      for (let i=1;i<=12;i++) {
        for (const side of [-1,1]) trace(B*(1-(1-i/12)**1.35),side,i===12?'#c6c6cc':'#787980',.85)
        trace(B+(.88-B)*(i/12)**1.4,1,'#686970',.8)
      }
      trace(E,1,'#ff681e',2)
    }
    const scaleX = (w/2-20)/Math.sqrt(1+Math.sqrt(.88/B))
    const X = x => w/2 + x*scaleX
    const Y = p => h/2 - p*(h/2-17)/Math.sqrt(1.76)
    ctx.strokeStyle = '#343439'
    ctx.beginPath()
    ctx.moveTo(6,h/2)
    ctx.lineTo(w-17,h/2)
    ctx.moveTo(w/2,19)
    ctx.lineTo(w/2,h-6)
    ctx.stroke()
    ctx.font = '12px "JetBrains Mono", monospace'
    ctx.fillStyle = '#dedee1'
    ctx.fillText('p',w/2-4,13)
    ctx.fillText('x',w-11,h/2+4)
    for (const {coords,colour,width} of levels) {
      ctx.strokeStyle = colour
      ctx.lineWidth = width
      ctx.beginPath()
      for (const [x,p] of coords) ctx.lineTo(X(x),Y(p))
      ctx.stroke()
    }
    for (let i=14;i>=0;i--) {
      const {x,p} = path.at(time+.58-i*.025)
      ctx.beginPath()
      ctx.arc(X(x),Y(p),i ? 3-i*.1 : 4.4,0,2*Math.PI)
      ctx.fillStyle = i ? 'rgba(255,135,56,'+(1-i/15)+')' : '#fff8ed'
      ctx.fill()
    }
    return E === B ? 'On the boundary · infinite period' :
      (E>B ? 'Both wells' : 'Right well') + ' · Period '+path.period.toFixed(2)
  }
  return {draw}
}

export const lab = {
  title:'Phase space',
  question:'Can a particle with exactly enough energy get over the hill?',
  intro:'Match the energy to the barrier. Give the particle another 0.01 and watch the centre.',
  alt:'Position x runs across, momentum p runs up. The dot follows the orange orbit. The pale figure of eight divides paths confined to one well from paths that visit both.',
  controls:[
    {key:'energy',label:'Energy',min:.02,max:.8,step:.01,value:.38,unit:''},
    {key:'barrier',label:'Barrier height',min:.12,max:.6,step:.01,value:.3,unit:''}
  ],
  layers:[
    {title:'A hill between two valleys',paragraphs:[
      'Give a bead a small push in the right valley. It slides back. Push hard enough and it reaches the other valley. I’m interested in the exact push between those two outcomes.',
      'At the threshold it spends longer and longer approaching the hilltop. Even if you had all afternoon, you would never see it cross.'
    ]},
    {title:'Read the loop',paragraphs:[
      'A point tells you two things at once. Its position tells you where the bead is. Its momentum tells you which way it is going and how fast. Above the horizontal axis it moves right, below it moves left.',
      'The silver curves show alternative energies. Each change of a slider starts a comparison at the same elapsed time from the rightmost turn. There is no friction.'
    ]},
    {title:'Where the speed runs out',paragraphs:[
      'Choose units in which the mass is one. The energy is E = p²/2 + B(x² − 1)². The two minima at x = ±1 cost nothing. Reaching x = 0 costs B, the barrier height.',
      'At the centre the speed would be √(2(E − B)). Below the barrier that expression has no real value. Just above it, the speed is small but positive.'
    ]},
    {title:'The separatrix',paragraphs:[
      'At E = B the bright boundary meets itself at a saddle. The left loop, the right loop and the stationary point are separate trajectories. The apparent crossing is a trick of drawing infinite time on a finite page.',
      'From the rightmost turn, x(t) = √2 / cosh(2√B t). As time increases, both x and p approach zero. Neither the saddle nor the left valley is reached in finite time.'
    ]},
    {title:'A clock along the curve',paragraphs:[
      'The period is the integral of dx/p around a closed orbit. Near the saddle p² ≈ 2(E − B) + 4Bx². At the threshold that puts 1/|x| in the time integral, giving a logarithmic divergence.',
      'For finite periods the code changes to an angular coordinate and integrates the clock over 1,024 intervals. It interpolates the angle in time, then evaluates the energy contour directly. The shape is exact up to rounding. The timing is approximate.'
    ]}
  ],
  challenge:'A friend says the dot just takes a shortcut through the middle of the eight. How would you use the period, just above and just below the barrier, to test that?',
  sources:[
    {title:'Feldman · Homoclinic orbits in a double well, p. 29',url:'https://www.math.utah.edu/~feldman/ODE-slides/ODE-slides4v2024.pdf#page=29'},
    {title:'ChaosBook · Hamiltonian dynamics, figure 7.1',url:'https://chaosbk.physics.gatech.edu/version14/chapters/ChaosBook.pdf#page=145'}
  ],
  create
}
