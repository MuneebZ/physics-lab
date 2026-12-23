// Save as ising-defect.mjs and reproduce the opening reading with Node.js:
// node --input-type=module -e "import {ising} from './ising-defect.mjs'; console.log(Math.round(30 * (1 + ising(2.27, .2).alignment())))"
// J = kB = 1. Open left and right, periodic vertically. A bond inside the
// cylinder between columns mid-1 and mid has coupling b instead of 1.
const nx = 96, ny = 60, mid = nx / 2
const warmup = 64
export const probability = (h, temperature) => 1 / (1 + Math.exp(-2 * h / temperature))

export function ising(temperature, b, seed = 821) {
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return (seed + .5) / 4294967296
  }
  const spin = Int8Array.from({length:nx * ny}, () => random() < .5 ? -1 : 1)
  // Tabulate the conditional probabilities for a sum of -4 to 4 unit bonds
  // and a single neighbour across the seam with spin -1, 0 (absent) or +1.
  const plus = Float64Array.from({length: 27}, (_, i) =>
    probability(i % 9 - 4 + b * (Math.floor(i / 9) - 1), temperature))

  function sweep() {
    for (let parity = 0; parity < 2; parity++) {
      for (let y = 0; y < ny; y++) {
        const up = ((y + ny - 1) % ny) * nx, down = ((y + 1) % ny) * nx
        for (let x = (y + parity) % 2; x < nx; x += 2) {
          const i = y * nx + x
          let h = spin[up + x] + spin[down + x]
          if (x > 0 && x !== mid) h += spin[i - 1]
          if (x < nx - 1 && x !== mid - 1) h += spin[i + 1]
          const across = x === mid ? spin[i - 1] : x === mid - 1 ? spin[i + 1] : 0
          spin[i] = random() < plus[h + 13 + 9 * across] ? 1 : -1
        }
      }
    }
  }

  function alignment() {
    let pairs = 0
    for (let i = mid; i < spin.length; i += nx) pairs += spin[i - 1] * spin[i]
    return pairs / ny
  }
  for (let i = 0; i < warmup; i++) sweep()
  return { spin, sweep, alignment }
}

function create() {
  let state, key, previous, count
  function draw(ctx, w, h, p, t) {
    const step = Math.floor(t * 6)
    const next = p.temperature + '/' + p.b
    if (!state || key !== next || step < previous) {
      key = next
      previous = step
      count = warmup
      state = ising(p.temperature, p.b)
    }
    while (previous < step) {
      state.sweep()
      previous++
      count++
    }
    const s = Math.min(w * .93 / (nx + 1), h * .89 / ny)
    const left = (w - s * (nx + 1)) / 2, top = (h - s * ny) / 2
    ctx.save()
    // Shape as well as colour distinguishes spins. Bright square tiles form
    // domains in a field of smaller silver discs. The gap only labels bonds.
    ctx.fillStyle = '#ff6c23'
    ctx.beginPath()
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const px = left + (x + (x >= mid ? 1 : 0)) * s, py = top + y * s
        if (state.spin[y * nx + x] === 1) {
          ctx.fillRect(px + s * .08, py + s * .08, s * .84, s * .84)
        } else {
          ctx.moveTo(px + .76*s, py + .5*s)
          ctx.arc(px + .5*s, py + .5*s, .26*s, 0, Math.PI * 2)
        }
      }
    }
    ctx.fillStyle = '#c4cad5'
    ctx.fill()
    // Draw actual bond pairs along the centre. A white stitch means agreement.
    for (let y = 0; y < ny; y++) {
      const i = y * nx + mid
      if (state.spin[i] === state.spin[i-1]) {
        ctx.fillStyle = '#fff7e5'
        ctx.fillRect((w-s)/2, top + (y+.38)*s, s, .24*s)
      }
    }
    ctx.fillStyle = '#f9f8f5'
    for (const side of [1, -1]) {
      const cy = h / 2 - side * (s * ny / 2 + 2)
      ctx.beginPath()
      ctx.moveTo(w/2, cy)
      ctx.lineTo(w/2 - 4, cy - side*6)
      ctx.lineTo(w/2 + 4, cy - side*6)
      ctx.fill()
    }
    ctx.restore()
    const pairs = Math.round(ny * (1 + state.alignment()) / 2)
    return pairs + ' of ' + ny + ' pairs agree   ·   Sweep ' + count
  }
  return { draw }
}

export const lab = {
  challenge: 'You see thirty matching pairs out of sixty. Does that prove someone cut the magnet? What else would you measure?',
  title: 'The Ising seam',
  question: 'Can a single line divide a magnet?',
  intro: 'Set the seam to +1, then move it to −1. Count the pairs that still agree across the gap.',
  alt: 'Orange squares and silver dots are opposite spins. A white stitch joins matching neighbours across the central line. Each slider change replays the same start for 64 sweeps.',
  controls: [
    {key:'b',label:'Seam coupling',min:-1,max:1.5,step:.1,value:.2,unit:''},
    {key:'temperature',label:'Temperature',min:1,max:5,step:.01,value:2.27,unit:''}
  ],
  layers: [
    {title:'Cut the magnet in half',paragraphs:[
      'Each mark is a tiny magnet with two possible directions. Most neighbours prefer to agree. I’ve given you one line where you can change the rules.',
      'At +1 the line is ordinary. At zero the two halves stop influencing each other. At −1 each pair across the line prefers to point in opposite directions. How many white stitches would you expect at each setting?'
    ]},
    {title:'Can you tell whether it’s cut?',paragraphs:[
      'At zero coupling, even two independent halves can match along a long stretch by chance. Neighbours on each side tend to move together. Sixty pairs give you far fewer than sixty independent clues when large patches form.',
      'Raise the temperature to 5. Randomness makes a pair less reliable as evidence. Compare the extremes again. Can you still tell which way the seam favours?'
    ]},
    {title:'Where the patches come from',paragraphs:[
      'For neighbouring spins s and r, each ±1, the bond energy is −Jsr. We use J = 1 except across the seam, where it equals the coupling you choose. There is no applied field.',
      'The infinite uniform square lattice has a critical temperature 2/ln(1 + √2) ≈ 2.269 in these units. Near it, patches on many scales coexist. A grid of 96 by 60 only gives us a glimpse. The top wraps to the bottom and the outer sides are free.'
    ]},
    {title:'How a spin decides',paragraphs:[
      'Add the four neighbouring spins weighted by their bonds, omitting missing neighbours. Call this local field h. The heat-bath rule sets the spin to +1 with probability 1/(1 + exp(−2h/T)).',
      'Colour the grid like a chessboard. We update one colour, then the other. That’s one Monte Carlo sweep. This procedure preserves the Boltzmann distribution. It can take many sweeps to approach it. Near criticality, large patches evolve slowly. At low temperature the two halves can settle in opposite directions and stay there, so a weak positive seam may show few matches for thousands of sweeps. The counter measures computation, not physical seconds.'
    ]},
    {title:'Fold a defect into a boundary',paragraphs:[
      'Imagine folding the left half over the right. Every point now carries two spins, one from each copy. The modified bonds that used to cross the middle now couple the two copies along a boundary.',
      'At bulk criticality, the continuum theory of one Ising copy has central charge c = ½. Folding gives a c = 1 theory. Oshikawa and Affleck used this description to study how critical exponents along a defect can vary continuously with the coupling.',
      'The stitch count probes adjacent spins. To investigate an exponent, you’d need correlations along the seam at many separations, several lattice sizes and equilibrated samples. What range of distances could you trust before the cylinder wraps around?'
    ]}
  ],
  sources: [
    {title:'Oshikawa & Affleck · Defect Lines in the Ising Model and Boundary States on Orbifolds (1996)',url:'https://doi.org/10.1103/PhysRevLett.77.2604'},
    {title:'Oshikawa & Affleck · Boundary conformal field theory approach to the critical two-dimensional Ising model with a defect line (1997)',url:'https://doi.org/10.1016/S0550-3213(97)00219-8'}
  ],
  create
}
