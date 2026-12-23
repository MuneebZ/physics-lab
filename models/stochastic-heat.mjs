// Save as stochastic-heat.mjs, then run in the same directory:
// node --input-type=module -e "import {initial,measure} from './stochastic-heat.mjs'; console.log(measure(initial().modes,28,1))"
// Real orthonormal sine/cosine basis on a ring of circumference 2π.
// The constant mode is omitted, projecting out the Brownian spatial mean.
const TAU = 2 * Math.PI
const K = 48
const POINTS = 256
const basis = Array.from({length: K * 2}, (_, i) => {
  const wave = i % 2 === 0 ? Math.cos : Math.sin
  const k = 1 + (i >> 1)
  return Float64Array.from({length: POINTS}, (_, j) =>
    wave(TAU * k * j / POINTS) / Math.sqrt(Math.PI))
})

export function transition(k, diffusion, noise, dt) {
  const rate = diffusion * k * k
  return {
    decay: Math.exp(-rate * dt),
    scale: noise * Math.sqrt(-Math.expm1(-2 * rate * dt) / (2 * rate))
  }
}

export function processFor(seed) {
  const modes = new Float64Array(2 * K)
  function uniform() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return (seed + .5) / 4294967296
  }
  function advance(diffusion, noise, dt) {
    // Draw all modes even when only a few are visible. A change of resolution
    // leaves the coarser sample path untouched, down to its random numbers.
    for (let i = 0; i < 2 * K; i += 2) {
      const {decay, scale} = transition(1 + i / 2, diffusion, noise, dt)
      const r = scale * Math.sqrt(-2 * Math.log(uniform()))
      const angle = TAU * uniform()
      modes[i] = decay * modes[i] + r * Math.cos(angle)
      modes[i + 1] = decay * modes[i + 1] + r * Math.sin(angle)
    }
  }
  return {advance, modes}
}

export function sample(modes, cutoff, row) {
  const profile = new Float64Array(POINTS)
  const limit = row ? K : cutoff
  for (let i = 0; i < 2 * limit; i++) {
    const wave = basis[i], a = modes[i]
    for (let j = 0; j < POINTS; j++) profile[j] += wave[j] * a
    if (row && i % 2 === 1) {
      // Fit all possible cutoff settings, so a paused sweep never rescales the plot.
      for (const v of profile) row.peak = Math.max(row.peak, Math.abs(v))
      if (i + 1 === 2 * cutoff) row.profile = profile.slice()
    }
  }
  return row ? row.profile : profile
}

// Orthogonality gives the spatial root mean squares before projection to pixels.
export function measure(modes, cutoff, noise) {
  let square = 0, gradient = 0
  for (let i = 0; i < 2 * cutoff; i++) {
    square += modes[i] ** 2
    gradient += (modes[i] * (1 + (i >> 1))) ** 2
  }
  return {height: noise * Math.sqrt(square / TAU), slope: noise * Math.sqrt(gradient / TAU)}
}

const rows = 64
const delta = .002
const seed = 501

export function initial() {
  const state = processFor(seed)
  state.advance(1, 1, Infinity) // Draw from the exact stationary law.
  for (let i = 1; i < rows; i++) state.advance(1, 1, delta)
  return state
}

function create() {
  const state = processFor(seed)
  const history = []
  let tick = -rows
  let cutoff
  function draw(ctx, w, h, p, t) {
    // Work at unit forcing. Linearity lets us rescale every frame using the
    // same realisation of white noise, even when the animation is paused.
    if (cutoff !== p.cutoff) {
      cutoff = p.cutoff
      for (const row of history) row.profile = sample(row.modes, cutoff)
    }
    while (tick < Math.floor(t * 24)) {
      state.advance(1, 1, tick === -rows ? Infinity : delta)
      tick++
      const row = {modes: state.modes.slice(), peak: 0}
      sample(state.modes, cutoff, row)
      history.push(row)
      if (history.length > rows) history.shift()
    }

    // Scale the view to fit the unit-noise sample even at maximum forcing.
    // The vertical zoom is shared by all rows and independent of noise strength.
    let peak = 1.15
    for (const row of history) peak = Math.max(peak, row.peak)
    const scale = .245 * h * p.noise / (1.25 * peak)
    const x0 = w * .06, span = w * .78
    ctx.save()
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#545459'
    ctx.lineWidth = .7
    ctx.setLineDash([3, 5])
    ctx.beginPath()
    ctx.moveTo(x0, .72*h)
    ctx.lineTo(x0 + span, .72*h)
    ctx.stroke()
    ctx.setLineDash([])

    for (let i = 0; i < rows; i++) {
      const near = i / (rows - 1), live = i === rows - 1
      const width = span * (.84 + .16 * near)
      const left = x0 + .22 * w * (1 - near), base = h * (.28 + .44 * near)
      const profile = history[i].profile
      ctx.beginPath()
      ctx.moveTo(left, base - scale * profile[0])
      for (let j = 1; j <= POINTS; j++) {
        ctx.lineTo(left + j / POINTS * width, base - scale * profile[j % POINTS])
      }
      ctx.lineWidth = live ? 2 : .8
      ctx.strokeStyle = live ? '#ff762b' : 'rgba(224,229,241,' + (.28 + .55 * near) + ')'
      if (live) {
        ctx.shadowBlur = 9
        ctx.shadowColor = '#ff5100b3'
      }
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.lineTo(left + width, h)
      ctx.lineTo(left, h)
      ctx.fillStyle = live ? 'rgba(12,12,14,.75)' : 'rgba(12,12,14,.32)'
      ctx.fill()
    }
    ctx.restore()
    const rms = measure(state.modes, cutoff, p.noise)
    return 'RMS height ' + rms.height.toFixed(3) + '   ·   RMS slope ' + rms.slope.toFixed(3)
  }
  return {draw}
}

export const lab = {
  challenge: 'A friend thinks the jagged line is just a low-resolution screen. How would you use the two readings to test that idea?',
  title: 'Stochastic heat',
  question: 'Why does the height settle down as the slope gets rougher?',
  intro: 'Pause the field. Set the frequency limit to 1, then raise it to 48. Which number grows faster?',
  alt: 'The orange line shows temperature relative to the mean around a ring, unrolled from left to right. Silver lines recede into the past. The vertical scale adapts to fit.',
  controls: [
    {key:'cutoff', label:'Frequency limit', min:1, max:K, step:1, value:28, unit:''},
    {key:'noise', label:'Noise strength', min:0, max:1.25, step:.05, value:1, unit:''}
  ],
  layers: [
    {title:'A ring under the rain', paragraphs:[
      'Imagine a thin metal ring. Tiny random taps heat or cool it. Heat flows from a warmer patch to a cooler neighbour. Which effect wins?',
      'Cut the ring at one point and lay it out flat. The two ends of the orange line sit at the same height because they are the same point. A bump is a warm patch. Every silver line is an earlier reading of this same ring.'
    ]},
    {title:'A wrinkle in a wrinkle', paragraphs:[
      'Freeze time. At 1 you see one wave around the ring. At 2 you add a wave that fits twice around it. Keep going. Every new wave adds detail to the same frozen moment.',
      'The two numbers give a typical height and steepness at one instant. RMS means square each value, take the average, then take its square root. That way a downhill slope cannot cancel an uphill one.'
    ]},
    {title:'Why the little waves fade first', paragraphs:[
      'A partial differential equation (PDE) links changes in space and time. Add randomness and you have a stochastic PDE. Our heat equation is ∂ₜu = ∂ₓ²u + σξ. The first term on the right smooths the temperature u. The second adds random forcing, with strength σ. We subtract the spatial mean throughout.',
      'In dimensionless units the ring has length 2π. A wave with k cycles decays like exp(−k²t) when left alone. Double k and it loses its memory four times as fast. The noise keeps replenishing it.'
    ]},
    {title:'The price of a derivative', paragraphs:[
      'Use sine and cosine waves divided by √π. With space-time white noise projected onto these modes, each coefficient obeys da = −k²a dt + σ dW with an independent Brownian motion W. We start in equilibrium and sample exact Gaussian transitions every 0.002 model time units.',
      'Each coefficient has variance σ²/(2k²). A derivative multiplies its amplitude by k. For a cutoff N, the expected squared RMS slope is therefore Nσ²/(2π). The corresponding height sum contains 1/k² and converges. Each new frequency contributes less height but, on average, the same amount of squared slope. Try predicting what quadrupling N does to the typical slope.'
    ]},
    {title:'Where the square breaks', paragraphs:[
      'With infinitely many frequencies and nonzero noise, the field has continuous but spatially rough paths. The derivative only makes sense as a distribution. What happens if the dynamics themselves ask for its square?',
      'The Kardar-Parisi-Zhang (KPZ) equation for growing surfaces asks for exactly this square. Even here, the square of the truncated slope has a mean that diverges linearly with N. Subtracting a diverging constant is a clue to renormalisation. A rigorous limit requires much more.',
      'Martin Hairer developed regularity structures to handle singular stochastic PDEs. The linear heat model here lets us see the obstruction before we introduce the nonlinearity.'
    ]}
  ],
  sources: [
    {title:'Martin Hairer · An Introduction to Stochastic PDEs (2025), §2.3', url:'https://www.hairer.org/notes/SPDEs_Course.pdf'},
    {title:'Martin Hairer · Solving the KPZ equation (2013)', url:'https://annals.math.princeton.edu/2013/178-2/p04'}
  ],
  create
}
