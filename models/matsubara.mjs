// Save as matsubara.mjs. Compare a Fourier sum with the exact answer at τ = β/4.
// node --input-type=module -e "import { exact, reconstruct } from './matsubara.mjs'; console.log(exact(.25, 3), reconstruct(.25, 3, 8))"
// One free fermionic level. u = τ/β, a = β(ε − μ), k_B = ℏ = 1.
// At a discontinuity, exact() returns the limit from the right.
export function exact(u, a) {
  const k = Math.floor(u)
  return (k % 2 ? 1 : -1) * Math.exp(-a * (u - k)) / (1 + Math.exp(-a))
}

// Dimensionless G(iν_n)/β. Frequencies n and -n-1 form a conjugate pair.
export function mode(n, a) {
  const omega = (2*n + 1) * Math.PI
  const d = a*a + omega*omega
  return { omega, re: -a/d, im: -omega/d }
}

function series(a, pairs) {
  const terms = Array.from({length: Math.round(pairs)}, (_, n) => mode(n, a))
  return u => {
    let sum = 0
    for (const {omega, re, im} of terms) {
      sum += re * Math.cos(omega*u) + im * Math.sin(omega*u)
    }
    return 2*sum
  }
}

export function reconstruct(u, a, pairs) {
  return series(a, pairs)(u)
}

function draw(ctx, w, h, { level, pairs }) {
  const orange = '#ff681e', silver = '#d6d6da'
  const count = Math.round(pairs)
  const sum = series(level, count)
  const left = 40, right = w - 15, centre = (left+right)/2
  const top = 31, bottom = h - 34
  const X = u => centre + u*(right-left)/2
  const Y = g => (top+bottom)/2 - g*(bottom-top)/2.35
  ctx.font = (w < 435 ? 11 : 12) + 'px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'
  function label(value, x, y, align = 'left', colour = silver) {
    ctx.textAlign = align
    ctx.fillStyle = colour
    ctx.fillText(value, x, y)
  }
  function line(x, y, endX, endY, colour) {
    ctx.strokeStyle = colour
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(endX, endY)
    ctx.stroke()
  }
  label('G(τ)', 5, 13)
  label('Exact', right-110, 13, 'right')
  label(count + (count === 1 ? ' pair' : ' pairs'), right, 13, 'right', orange)
  line(right-176, 13, right-156, 13, silver)
  line(right-86, 13, right-66, 13, orange)
  for (const g of [-1, -.5, 0, .5, 1]) {
    line(left,Y(g),right,Y(g),g ? '#2b2b30' : '#55555a')
    label(String(g),left-6,Y(g),'right')
  }
  for (const u of [-1,-.5,0,.5,1]) {
    line(X(u),top,X(u),bottom,u ? '#242428' : '#626268')
    label(['-β','-β/2','0','β/2','β'][2*u+2],X(u),bottom+14,'center')
  }
  // Draw the exact limits separately, without a false vertical segment at zero.
  const segments = Math.max(256, Math.ceil(right-left))
  for (const start of [-1, 0]) {
    ctx.beginPath()
    for (let j = 0; j <= segments; ++j) {
      const y = exact(start, level) * Math.exp(-level*j/segments)
      ctx.lineTo(X(start+j/segments),Y(y))
    }
    ctx.strokeStyle = silver
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
  ctx.beginPath()
  for (let j = -segments; j <= segments; ++j) {
    const u = j/segments
    ctx.lineTo(X(u),Y(sum(u)))
  }
  ctx.lineWidth = 2
  ctx.strokeStyle = orange
  ctx.stroke()
  const zero = sum(0)
  for (const [y, active] of [[1/(1+Math.exp(level)), false], [exact(0,level), false], [zero, true]]) {
    ctx.beginPath()
    ctx.arc(centre, Y(y), 3.5, 0, 2*Math.PI)
    ctx.fillStyle = active ? orange : '#101013'
    ctx.fill()
    ctx.strokeStyle = active ? orange : silver
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
  return 'Highest |ν| = ' + (count === 1 ? '' : 2*count-1) + 'π/β  ·  Sum at 0 = ' + zero.toFixed(3)
}

export const lab = {
  title: 'Matsubara Green’s functions',
  question: 'Can a sum of smooth waves reproduce a jump?',
  intro: 'Move the level to zero. Add frequency pairs. Watch the little ripples either side of the jump.',
  alt: 'The silver curve is the exact correlation over two thermal intervals. Hollow rings mark its limits at zero. Orange shows the finite Fourier sum.',
  animated: false,
  controls: [
    { key: 'level', label: 'Level (ε − μ) / T', min: -6, max: 6, step: 0.1, value: 3, unit: '' },
    { key: 'pairs', label: 'Frequency pairs', min: 1, max: 32, step: 1, value: 5, unit: '' }
  ],
  layers: [
    {title:'One step, two answers', paragraphs:[
      'At level zero, trace the silver line from the left. Just before zero it sits at +½. Immediately afterwards it sits at −½. How close can you get with smooth waves?',
      'One pair gives a sine wave. At 32 pairs the middle of each plateau looks almost flat, but a thin spike still hugs the jump. The orange dot at zero hasn’t moved an inch.'
    ]},
    {title:'A seat for one', paragraphs:[
      'One fermion can occupy this state. Just before zero we ask how likely it is that we can remove one. Just after zero we ask whether there is space to add one. The convention for the second answer gives it a minus sign.',
      'A level far above the chemical potential μ is almost empty. Raise the slider to 6. The two rings shift together, always one unit apart.'
    ]},
    {title:'Why the sign flips', paragraphs:[
      'Imaginary time τ is a way of organising thermal correlations. The thermal interval has length β = 1/T in units with ℏ = k_B = 1. Moving by β flips the sign. The ordinary period is 2β.',
      'For this level, a = β(ε − μ) and the occupation is f = 1/(1 + eᵃ). For 0 < τ < β, G(τ) = −(1 − f) exp(−aτ/β). For −β < τ < 0, fermionic time ordering swaps the operators, giving G(τ) = f exp(−aτ/β). Since (1 − f) exp(−a) = f, G(τ + β) = −G(τ). The jump G(0⁺) − G(0⁻) = −1 follows from the fermion anticommutator.'
    ]},
    {title:'Build the frequency ladder', paragraphs:[
      'For a wave to flip sign, exp(−iνβ) must equal −1. This selects the fermionic Matsubara frequencies νₙ = (2n + 1)π/β. Even the lowest pair sits away from zero.',
      'Integrate exp(iνₙτ) G(τ) from 0 to β. The answer is G(iνₙ) = 1/[iνₙ − (ε − μ)]. Multiply each coefficient by exp(−iνₙτ)/β and sum. Pairing n with −n−1 cancels the imaginary part.'
    ]},
    {title:'What the tail knows', paragraphs:[
      'At high frequency the coefficient behaves as 1/(iνₙ). That slowly decaying tail carries the jump. A symmetric Fourier sum tends to the midpoint f − ½ at zero. Near the jump the overshoot narrows but its peak survives. That is the Gibbs phenomenon.',
      'For a better numerical transform, subtract 1/(iνₙ), sum the remainder and restore its known missing piece, −½ on 0 < τ < β. The remaining coefficients fall as 1/νₙ². Try it with the downloaded code.'
    ]}
  ],
  challenge:'If the orange dot lands halfway between the rings, which value would you use to infer the occupation? Why?',
  sources:[
    { title:'Matsubara · A New Approach to Quantum-Statistical Mechanics (1955)', url:'https://doi.org/10.1143/PTP.14.351' },
    { title:'KIT · Thermal Green functions and the equal-time jump', url:'https://www.tfp.kit.edu/downloads/lehre_2012_ss/TKM2_Anderson_and_RPA.pdf#page=3' }
  ],
  create() { return { draw } }
}
