// Save as quantum-monte-carlo.mjs. Sample the thermal quantum harmonic oscillator.
// node --input-type=module -e "import { sample } from './quantum-monte-carlo.mjs'; const { mean, stderr, finite, exact } = sample(8, 8, 256); console.log({ mean, stderr, finite, exact })"
// m = ℏ = ω = k_B = 1. Primitive action, periodic paths, exact Gaussian sampling
// at fixed slice count. No Markov chain, warm-up or fitted parameters.

export function variances(beta, slices) {
  // q_k / sqrt(P) in a real orthonormal Fourier basis, constant mode first.
  const dt = beta/slices
  return Float64Array.from({length:slices}, (_, k) => {
    const frequency = 2*Math.sin(Math.PI*Math.ceil(k/2)/slices)/dt
    return 1/(beta*(1 + frequency*frequency))
  })
}

function gaussian(seed) {
  // Uniform 32-bit xorshift words, mapped to open (0,1), then Box-Muller.
  let state = seed >>> 0 || 1
  function uniform() {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) + .5)/4294967296
  }
  return () => Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform())
}

function sampler(seed) {
  const normal = gaussian(seed)
  const noise = []
  return (beta, slices, count) => {
    if (!(beta > 0 && Number.isFinite(beta)) || !Number.isInteger(slices) ||
      slices < 2 || slices % 2 || !Number.isInteger(count) || count < 2) {
      throw new RangeError('Use positive β, an even slice count and at least two samples')
    }
    const vari = variances(beta,slices)
    const finite = vari.reduce((a,b)=>a+b,0)
    const exact = .5/Math.tanh(beta/2)
    const running = new Float64Array(count)
    const paths = []
    let mean = 0, scatter = 0
    for (let n = 0; n < count; ++n) {
      // Keep a fixed set of normal draws while moving any slider. The browser
      // reserves 64 draws per path, the largest slice count in the controls.
      const z = noise[n] ??= []
      while (z.length < Math.max(64,slices)) z.push(normal())
      let measure = 0
      for (let k = 0; k < slices; ++k) measure += vari[k]*z[k]*z[k]
      // Welford's recurrence for the sample variance across independent paths.
      const delta = measure - mean
      mean += delta/(n+1)
      scatter += delta*(measure-mean)
      running[n] = mean
      if (n < count-18) continue
      // Parseval gave the observable above. Only invert the displayed paths.
      const path = new Float64Array(slices+1)
      for (let k = 0; k < slices; ++k) {
        const single = k === 0 || k === slices-1
        const a = z[k]*Math.sqrt(vari[k]*(single ? 1 : 2))
        const basis = k % 2 || k === 0 ? Math.cos : Math.sin
        const step = 2*Math.PI*Math.ceil(k/2)/slices
        for (let j = 0; j < slices; ++j) path[j] += a*basis(j*step)
      }
      path[slices] = path[0]
      paths.push(path)
    }
    const stderr = Math.sqrt(scatter/(count*(count-1)))
    return { mean, stderr, finite, exact, running, paths }
  }
}

export function sample(beta, slices, count, seed = 721402) {
  return sampler(seed)(beta, slices, count)
}

function create() {
  const simulate = sampler(721402)
  function draw(ctx, w, h, { beta, slices, count }) {
    const {mean, stderr, finite, exact, running, paths} = simulate(beta,slices,count)
    const orange = '#ff681e', silver = '#dadade'
    const left = 42, right = w - 12, width = right-left
    const top = 26, mid = Math.floor(h*.46), low = mid+35, base = h-23
    ctx.font = (w < 435 ? 11 : 12) + 'px "JetBrains Mono", monospace'
    ctx.textBaseline = 'middle'
    function label(value, x, y, align = 'left', colour = silver) {
      ctx.textAlign = align
      ctx.fillStyle = colour
      ctx.fillText(value, x, y)
    }
    function rule(y, colour, x1 = left, x2 = right) {
      ctx.beginPath()
      ctx.strokeStyle = colour
      ctx.lineWidth = 1
      ctx.moveTo(x1,y)
      ctx.lineTo(x2,y)
      ctx.stroke()
    }
    const extent = Math.max(1, Math.ceil(Math.max(...paths.map(p=>Math.max(...p.map(Math.abs))))))
    const Y = x => (mid+top)/2 - x*(mid-top)/(2*extent)
    label('x(τ)', 5, 11)
    label('0 → β', left+4, 11)
    label('Path ' + count, right, 11, 'right', orange)
    for (const x of [extent,0,-extent]) {
      label(x,left-7,Y(x),'right')
      rule(Y(x), x ? '#26262a':'#515157')
    }
    for (const path of paths) {
      const last = path === paths.at(-1)
      ctx.beginPath()
      path.forEach((x,j) => ctx.lineTo(left+width*j/slices,Y(x)))
      ctx.strokeStyle = last ? orange : '#d5d5db38'
      ctx.lineWidth = last ? 2.1 : 1
      ctx.stroke()
      if (last) {
        ctx.fillStyle = orange
        for (let j = 0; j <= slices; j += slices > 32 ? slices : 1) {
          ctx.beginPath()
          ctx.arc(left+width*j/slices,Y(path[j]),j%slices ? 1.7 : 3,0,2*Math.PI)
          ctx.fill()
        }
      }
    }
    const values = running.subarray(7)
    const min = Math.min(finite,exact,...values)
    const max = Math.max(finite,exact,...values)
    const margin = Math.max(.025, (max-min)*.12)
    const floor = min-margin, ceiling = max+margin
    const A = m => base-(m-floor)/(ceiling-floor)*(base-low)
    label('Mean x²', 5,mid+18,'left',orange)
    rule(mid+18,silver,right-186,right-170)
    label('Exact',right-164,mid+18)
    ctx.setLineDash([4,3])
    rule(mid+18,silver,right-106,right-86)
    label(slices+' slices',right,mid+18,'right')
    rule(A(finite),silver)
    ctx.setLineDash([])
    rule(A(exact),silver)
    for (const m of [floor,ceiling]) {
      label(m.toFixed(2),left-7,A(m),'right')
      rule(A(m),'#313135')
    }
    label('8 paths',left,h-9)
    label(count + ' paths',right,h-9,'right')
    ctx.beginPath()
    values.forEach((value,j) => ctx.lineTo(left+width*j/(values.length-1),A(value)))
    ctx.strokeStyle = orange
    ctx.lineWidth = 1.8
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(right,A(mean),3,0,2*Math.PI)
    ctx.fillStyle = orange
    ctx.fill()
    return '⟨x²⟩ ' + mean.toFixed(3) + ' ± ' + stderr.toFixed(3) +
      '  ·  Sliced ' + finite.toFixed(3) + '  ·  Exact ' + exact.toFixed(3)
  }
  return {draw}
}

export const lab = {
  title:'Quantum Monte Carlo',
  question:'Can more samples make you more certain of the wrong answer?',
  intro:'Keep eight slices. Raise the path count to 1,024. Now increase the slices. Which change closes the gap between the silver lines?',
  alt:'Above, the latest oscillator path in imaginary time sits over earlier samples. Below, the orange running mean starts at eight paths. Dashed silver is the exact mean for the chosen grid. Solid silver is the continuum answer. The ± value is one estimated standard error.',
  animated:false,
  controls:[
    { key:'beta', label:'Inverse temperature β', min:1, max:12, step:0.1, value:8, unit:'' },
    { key:'slices', label:'Time slices', min:4, max:64, step:4, value:8, unit:'' },
    { key:'count', label:'Sampled paths', min:16, max:1024, step:16, value:256, unit:'' }
  ],
  layers:[
    { title:'Two ways to be wrong', paragraphs:[
      'I can give you another thousand samples without changing the distance between the silver lines. Each path helps pin down the dashed line. The solid line answers a slightly different question.',
      'Try four slices and 1,024 paths. Then move to 64 slices. The first setting measures a coarse approximation very precisely. The second gives the oscillator much more room to bend between points.'
    ] },
    { title:'Why the ends meet', paragraphs:[
      'Picture a particle on a spring. We want its mean squared displacement ⟨x²⟩ in thermal equilibrium. Quantum mechanics lets us average over whole paths, with an imaginary-time interval β set by the inverse temperature.',
      'The thermal trace brings each path back to its starting position. Compare the two orange endpoints. The straight links between sampled points are a drawing aid. This picture makes no prediction about the particle’s route in real time.'
    ] },
    { title:'What counts as a sample?', paragraphs:[
      'Square each position on a loop and average over its P slices, counting the repeated endpoint once. That gives one measurement. Average those measurements over N independently sampled paths.',
      'The ± reading is the standard deviation of these measurements divided by √N. Neighbouring points on the same path are correlated. Treating all NP points as independent would typically understate the uncertainty. With only 16 paths at high temperature, the ± is itself a rough estimate.'
    ] },
    { title:'Sampling the action', paragraphs:[
      'Set mass, angular frequency, ℏ and k_B to 1. With δ = β/P, approximate the Euclidean action by S = ½ Σⱼ [(xⱼ₊₁ − xⱼ)²/δ + δ xⱼ²]. The path weight is proportional to exp(−S).',
      'A real Fourier basis diagonalises this quadratic action. Mode k has precision λₖ = δ + 4 sin²(πk/P)/δ. Each Gaussian coefficient qₖ has variance 1/λₖ. The code samples qₖ/√P directly, with variance 1/(Pλₖ). Parseval’s identity lets us evaluate the squared displacement directly in this basis. A fixed seed makes each run reproducible.'
    ] },
    { title:'Separate bias from noise', paragraphs:[
      'The dashed line is Σₖ 1/(Pλₖ). As P increases at fixed β it approaches ½ coth(β/2), with leading error proportional to P⁻². Increasing N alone leaves this bias intact. At low temperatures the continuum value approaches ½, the ground-state variance.',
      'Add a quartic term and the modes interact. Direct Gaussian sampling then ceases to be exact. A Markov chain can sample the interacting weight, but you would also have to estimate correlations between successive paths.'
    ] }
  ],
  challenge:'You have enough time to double either the path count or the slice count. Which two gaps on the graph would you check first?',
  sources:[
    { title:'Moustafa & Schultz · Harmonic oscillator staging coordinates for efficient path integral simulations of quantum oscillators and crystals (2024)', url:'https://arxiv.org/abs/2404.12551' },
    { title:'Chin · Analytical evaluations of the path integral Monte Carlo thermodynamic and Hamiltonian energies for the harmonic oscillator (2024)', url:'https://arxiv.org/abs/2406.20039' }
  ],
  create
}
