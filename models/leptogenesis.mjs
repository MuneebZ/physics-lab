// Save as leptogenesis.mjs. To reproduce the default result in Node.js:
// node --input-type=module -e "import {run} from './leptogenesis.mjs'; console.log(run(2,6).final)"
// Buchmüller, Di Bari & Plümacher, hep-ph/0401240, eqs. 12 to 21.
// bias = -1e6 * ε₁. We report comoving B−L in millionths.

const start = .02, end = 24

// Kν(z) = integral exp(-z cosh u) cosh(ν u) du, from 0 to infinity.
// At z >= .02, the integrand for ν=2 is below 3e-28 at u=9 and falling.
export function thermal(z) {
  let k1 = 0, k2 = 0
  for (let i = 0; i <= 72; i++) {
    const c = Math.cosh(i / 8)
    const f = Math.exp(-z*c) * ((i === 0 || i === 72) ? .5 : 1) / 8
    k1 += f*c
    k2 += f*(2*c*c-1)
  }
  return {eq: 3/8*z*z*k2, d: z*k1/k2, w: .25*z**3*k1}
}

let table
const initial = thermal(start).eq
export function run(K, bias, steps = 4796) {
  const h = (end-start)/steps
  if (table?.length !== steps) {
    table = Array.from({length:steps}, (_,i) => thermal(start+(i+.5)*h))
  }
  let N = initial, A = 0
  const bins = []
  for (let i = 0; i < steps; i++) {
    const {eq,d,w} = table[i]
    // Symmetric split. Freeze rates at the midpoint, apply half the
    // washout, integrate decay and source together, then half the washout.
    const lost = (N-eq)*(-Math.expm1(-K*d*h))
    const half = Math.exp(-K*w*h/2)
    N -= lost
    A = (A*half + bias*lost)*half
    bins.push({z:start+(i+.5)*h, produced:bias*lost/h, half})
  }
  let survival = 1
  for (let i = steps-1; i >= 0; i--) {
    const b = bins[i]
    b.kept = b.produced*b.half*survival
    survival *= b.half*b.half
  }
  return {bins, h, final:{N, A, produced:bias*(initial-N)}}
}

export function hatchIndex(line, lines, phase, count) {
  // Just before the guide wraps, adding phase to the last line can round up to lines.
  const fraction = (line + phase) / lines
  return Math.min(count - 1, Math.floor(fraction * count))
}

function create() {
  let previous, simulation
  return {
    draw(ctx, w, h, {rate,bias}, time) {
      const key = rate + '/' + bias
      if (key !== previous) {
        previous = key
        simulation = run(rate,bias)
      }
      const {bins, final} = simulation
      const left = w > 440 ? 44 : 29
      const span = w - left - 16
      const base = h - 41, height = base-57
      const x = z => left + span*z/end
      const y = amount => base-height*amount/3.25
      ctx.save()
      ctx.font = '11px "JetBrains Mono", monospace'
      function line(x1,y1,x2,y2,c) {
        ctx.beginPath()
        ctx.moveTo(x1,y1)
        ctx.lineTo(x2,y2)
        ctx.strokeStyle = c
        ctx.lineWidth = 1
        ctx.stroke()
      }
      for (let i=0; i<=24; i+=4) {
        line(x(i),base,x(i),base-height,'#212125')
        ctx.fillStyle = '#bbbcc3'
        ctx.textAlign = 'center'
        ctx.fillText(String(i),x(i),base+15)
      }
      for (let i=0; i<=3; i+=.5) {
        line(left,y(i),x(24),y(i),i ? '#26262a' : '#6e6e76')
        ctx.fillStyle = '#bbbcc3'
        ctx.textAlign = 'right'
        ctx.fillText(String(i),left-6,y(i)+4)
      }
      ctx.textAlign = 'left'
      ctx.fillStyle = '#e5e5e8'
      ctx.fillText('Produced',left,23)
      ctx.fillStyle = '#ff8747'
      ctx.fillText('Survives',left+88,23)
      ctx.textAlign = 'right'
      ctx.fillStyle = '#bbbcc3'
      ctx.fillText('z = M/T   →   cooler',x(end),h-7)
      ctx.fillText('×10⁻⁶ per unit z',x(end),44)

      const stride = Math.max(1, Math.floor(bins.length/span))
      const paths = []
      for (const [key,colour] of [['produced','#e5e5e8'],['kept','#ff681e']]) {
        const curve = new Path2D()
        curve.moveTo(left,base)
        for (let i=0; i<bins.length; i+=stride) curve.lineTo(x(bins[i].z), y(bins[i][key]))
        curve.lineTo(x(end),base)
        const fill = ctx.createLinearGradient(0,y(1.5),0,base)
        fill.addColorStop(0,colour+'49')
        fill.addColorStop(1,colour+'05')
        ctx.fillStyle = fill
        ctx.fill(curve)
        paths.push({curve,colour})
      }
      // Equal-width samples, shaded by eventual fate. The animation is
      // a reading aid and has no role in the reaction kinetics.
      const lines = Math.floor(span/2.7)
      const phase = (time*.6)%1
      for (let i=0; i<lines; i++) {
        const b = bins[hatchIndex(i,lines,phase,bins.length)]
        const px = x(b.z)
        if (b.produced < .003) continue
        line(px,y(b.produced),px,y(b.kept),'#eaebf140')
        line(px,y(b.kept),px,base,'#ff681ea8')
      }
      for (const {curve,colour} of paths) {
        ctx.lineWidth = 1.8
        ctx.strokeStyle = colour
        ctx.stroke(curve)
      }
      // Area ratio. The late production tail fits below this dial.
      if (final.produced > 0) {
        const cx=x(18.6), cy=y(2.06), r=Math.max(4,Math.min(span*.123,height*.23))
        const fraction = final.A/final.produced
        ctx.translate(cx,cy)
        ctx.fillStyle = '#101014'
        ctx.beginPath()
        ctx.arc(0,0,r,0,Math.PI*2)
        ctx.fill()
        for (let j=0; j<80; j++) {
          const a = j*Math.PI/40
          const c = Math.sin(a), s = -Math.cos(a)
          const length = j%10 === 0 ? 8 : 4
          line(c*r,s*r,c*(r+length),s*(r+length),j/80<fraction ? '#ff823b' : '#747479')
        }
        ctx.beginPath()
        ctx.arc(0,0,r-3,-Math.PI/2,(fraction*2-.5)*Math.PI)
        ctx.strokeStyle = '#ff681e'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.textAlign = 'center'
        ctx.fillStyle = '#fff8ee'
        ctx.font = Math.min(20,Math.max(10,r*.36))+'px "JetBrains Mono", monospace'
        ctx.fillText((100*fraction).toFixed(1)+'%',0,4)
        ctx.font = '11px "JetBrains Mono", monospace'
        ctx.fillText('retained',0,r+24)
      }
      ctx.restore()
      const kept = final.produced > 0 ? (100*final.A/final.produced).toFixed(1)+'% retained' : 'zero bias'
      return 'Final B−L = ' + final.A.toFixed(3) + ' × 10⁻⁶   ·   ' + kept
    }
  }
}

export const lab = {
  challenge: 'Your friend wants a larger matter excess, so they suggest faster decays. Which two effects would you draw for them?',
  title:'Leptogenesis',
  question:'How much of a tiny imbalance survives the early Universe?',
  intro:'Raise the decay parameter from 2 to 10 and watch what happens to the orange area.',
  alt:'Silver traces the production rate of net B−L per unit z. Orange shows how much of each slice survives to z = 24. Read the areas under the curves as totals.',
  controls:[
    {key:'rate', label:'Decay parameter K',min:.1,max:20,step:.1,value:2,unit:''},
    {key:'bias', label:'Decay bias',min:0,max:10,step:.1,value:6,unit:' ppm'}
  ],
  layers:[
    {title:'When does a mark last?',paragraphs:[
      'Write your name in the sand as the tide goes out. The next wave erases it. Try again a little later and the letters stay. Which matters more, how hard you press or when you write?',
      'The silver line traces all the writing. Orange picks out the marks still visible at the end. Watch which side of the peak survives.'
    ]},
    {title:'Count the difference',paragraphs:[
      'Imagine heavy neutrinos decaying along two paths. One produces a lepton, the other an antilepton. In this model the default bias gives six extra antileptons per million net decays before washout.',
      'B counts net baryons and L counts net leptons. An excess of antileptons makes B−L positive. Early Universe reactions called sphalerons can turn part of this imbalance into a baryon excess. This graph stops at B−L.'
    ]},
    {title:'Turn the reaction round',paragraphs:[
      'Read left to right as the Universe cools. The horizontal coordinate z divides the heavy neutrino mass M by temperature T in energy units. The decay parameter K compares the resting decay width with the expansion rate at T = M.',
      'Faster decays also mean faster inverse reactions. These rebuild heavy neutrinos and tend to erase any lepton imbalance, a process called washout. Late contributions face less washout. Turn the bias down by half and the areas halve together.'
    ]},
    {title:'Follow two abundances',paragraphs:[
      'Track the number N of heavy neutrinos and the asymmetry A = B−L in a growing volume that initially held one photon. At z = 0.02 we set N to thermal equilibrium and A to zero. Primes denote derivatives with respect to z.',
      'N′ = −D(N − Nₑq). The silver curve is S = −bN′, where b is the signed decay bias in our convention. A′ = S − WA. The orange curve at z is S(z) times exp[−∫ W(u) du], integrated in the exponent from z to 24.',
      'That orange area gives the final A. Its height tells you when the surviving imbalance was made.'
    ]},
    {title:'Reconstruct the rates',paragraphs:[
      'For modified Bessel functions K₁ and K₂ we take Nₑq = 3z²K₂(z)/8, D = KzK₁(z)/K₂(z) and W = Kz³K₁(z)/4. Our b is −ε₁ in the convention of Buchmüller and colleagues.',
      'We integrate the Bessel representation numerically, freeze rates at each midpoint and split washout into two half steps around the exact frozen decay update. Halve Δz from 0.005 and compare the final abundance with the area from the survival integral.',
      'This one-flavour illustration assumes a thermal starting population even at weak coupling. It omits additional scattering, thermal corrections and the dynamics that produce the bias. The result is model dependent.'
    ]}
  ],
  sources:[
    {title:'Buchmüller, Di Bari & Plümacher · Leptogenesis for pedestrians (2005)',url:'https://arxiv.org/abs/hep-ph/0401240'},
    {title:'Davidson, Nardi & Nir · Leptogenesis (2008)',url:'https://arxiv.org/abs/0802.2962'}
  ],
  create
}
