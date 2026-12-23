// Save as greens-functions.mjs. Reproduce the default first sample using Node.js:
// node --input-type=module -e "import { sample } from './greens-functions.mjs'; console.log(sample(0, 0.08, 1.8))"
// All energies in the same arbitrary unit, referenced to the chemical potential.
// k_B = hbar = 1. Width is the half-width at half maximum of either line.
const width = 0.25
const line = x => width / (Math.PI * (x * x + width * width))

export function density(energy, separation) {
  const d = separation / 2
  return (line(energy - d) + line(energy + d)) / 2
}

// Integrate both Lorentzians over the entire real axis analytically.
// For positive imaginary frequency the retarded denominator gains +i*width.
export function sample(n, temperature, separation) {
  const nu = (2 * n + 1) * Math.PI * temperature
  const a = nu + Math.sign(nu) * width
  const imaginary = -a / (a * a + (separation / 2) ** 2)
  return { nu, imaginary, scaled: -nu * imaginary }
}

function draw(ctx, w, h, { separation, temperature, index }) {
  const orange = '#ff681e', silver = '#c9cbd0'
  const narrow = w < 440
  const pad = narrow ? 12 : 24
  const left = pad + 22, right = w - pad - 5
  const span = right - left
  const top = pad + 27
  const floor = Math.round(h * 0.51)
  const base = h - pad - 16
  const mid = floor + (narrow ? 49 : 59)
  const X = e => left + (e + 3) * span / 6
  const Y = a => floor - a * (floor - top) / 1.32
  const SX = n => left + (n + 0.5) * span / 12
  const SY = a => base - (base - mid) * a
  const point = sample(index, temperature, separation)
  const ref = sample(index, temperature, 0)
  ctx.save()
  ctx.font = (narrow ? '11' : '12') + 'px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'
  function text(label, x, y, align = 'left', colour = silver) {
    ctx.textAlign = align
    ctx.fillStyle = colour
    ctx.fillText(label, x, y)
  }
  function rule(x, y, u, v, colour = '#343438', size = 1) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.lineWidth = size
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  function dot(x, y, r, colour, hollow) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fillStyle = hollow ? '#0c0c0e' : colour
    ctx.fill()
    ctx.strokeStyle = colour
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  text(narrow ? 'A(E)' : 'Spectral density  A(E)', pad, pad + 5, 'left', '#f8f7f4')
  text('single', right - 86, pad + 5, 'right')
  dot(right - 138, pad + 5, 3.4, silver, true)
  text('pair', right, pad + 5, 'right', orange)
  dot(right - 40, pad + 5, 2.7, orange, false)
  for (let e = -3; e <= 3; ++e) {
    rule(X(e), top, X(e), floor, e ? '#222225' : '#414145')
    text(e, X(e), floor + 13, 'center')
  }
  for (const a of [0, 0.5, 1]) {
    rule(left, Y(a), right, Y(a))
    text(a, left - 7, Y(a), 'right')
  }
  // A fixed vertical scale makes the conserved area visible as the lines merge.
  const fade = ctx.createLinearGradient(0, top, 0, floor)
  fade.addColorStop(0, '#ff681eb0')
  fade.addColorStop(0.6, '#ff681e6e')
  fade.addColorStop(1, '#ff681e05')
  function curve(split, colour, size) {
    ctx.beginPath()
    for (let j = 0; j <= 480; ++j) {
      const energy = (j - 240) / 80
      ctx.lineTo(X(energy), Y(density(energy, split)))
    }
    ctx.strokeStyle = colour
    ctx.lineWidth = size
    ctx.stroke()
  }
  ctx.setLineDash([4, 4])
  curve(0, silver, 1.4)
  ctx.setLineDash([])
  curve(separation, orange, 2)
  ctx.lineTo(right, floor)
  ctx.lineTo(left, floor)
  ctx.fillStyle = fade
  ctx.fill()
  // Fine vertical rulings follow the actual spectral envelope.
  for (let x = left; x < right; x += 4) {
    const y = Y(density(6 * (x - left) / span - 3, separation))
    rule(x, floor, x, y, '#ff894334')
  }
  text(narrow ? '-ν Im G(iν)' : 'Matsubara samples  -ν Im G(iν)', pad, mid - 16, 'left', '#f8f7f4')
  text('n = ' + index, right, mid - 16, 'right', orange)
  const pitch = span / 12
  ctx.fillStyle = '#ff681e15'
  ctx.fillRect(SX(index) - pitch * 0.45, mid, pitch * 0.9, base - mid)
  for (const a of [0, 0.5, 1]) {
    rule(left, SY(a), right, SY(a))
    text(a, left - 7, SY(a), 'right')
  }
  for (let n = 0; n < 12; ++n) {
    const x = SX(n), y = SY(sample(n, temperature, separation).scaled)
    const refY = SY(sample(n, temperature, 0).scaled)
    const active = n === index
    rule(x, base, x, y, active ? orange : '#70341a', 1.5)
    rule(x, refY, x, y, '#69696f')
    dot(x, refY, active ? 6 : 4.3, silver, true)
    dot(x, y, active ? 3.6 : 2.1, orange, false)
    text(n, x, base + 13, 'center', active ? orange : silver)
  }
  ctx.restore()
  return 'ν = ' + point.nu.toFixed(3) + '  ·  Single ' + ref.scaled.toFixed(4) +
    '  ·  Pair ' + point.scaled.toFixed(4) + '  ·  Gap ' + (ref.scaled - point.scaled).toFixed(4)
}

export const lab = {
  challenge: 'Your colleague sees two almost identical sets of dots. Why would you hesitate to say the two materials have the same spectrum?',
  title: 'Green’s functions',
  question: 'Can two peaks pass for one?',
  intro: 'At n = 0, compare the gap at temperatures 0.08, 0.12 and 1. Does it shrink all the way?',
  alt: 'The upper plot shows spectral density against energy for one line (dashed silver) and a pair (orange). Below, each column compares their scaled Green’s functions at the same Matsubara index n.',
  animated: false,
  controls: [
    { key: 'separation', label: 'Line separation', min: 0, max: 4, step: 0.05, value: 1.8, unit: '' },
    { key: 'temperature', label: 'Temperature', min: 0.02, max: 1, step: 0.01, value: 0.08, unit: '' },
    { key: 'index', label: 'Sample index n', min: 0, max: 11, step: 1, value: 0, unit: '' }
  ],
  layers: [
    { title: 'What would you bet on?', paragraphs: [
      'Cover the top half of the plot. Set the separation to 1.8, the temperature to 1 and pick sample 11. If I rounded the two readings to two decimal places, could you tell which came from a pair of peaks?',
      'Both round to 1.00. Now uncover the top and turn the temperature down to 0.08. Pick sample 0. Suddenly the readings are miles apart. The peaks stayed put. You changed where you asked the question.'
    ] },
    { title: 'Where can an electron go?', paragraphs: [
      'Imagine adding or removing one electron in a material. Several different energies might be available. The spectral density A(E) tells us how much weight each energy carries for a chosen electronic state.',
      'Slide the separation to zero. Each orange line carries half the weight of the silver one, so the pair now traces it exactly. Both spectra have unit area when you include the tails beyond the plot.'
    ] },
    { title: 'Ask at imaginary frequencies', paragraphs: [
      'A single-particle Green’s function describes how adding and removing an electron at different times are correlated. At thermal equilibrium we can calculate it in imaginary time. A fermion’s Green’s function changes sign when we shift by one thermal period 1/T.',
      'Only odd multiples of πT fit that sign change. We sample G at iν, where ν = (2n + 1)πT. We use units in which Boltzmann’s constant and ℏ both equal 1. The plot shows the first twelve positive frequencies. We hold the spectra fixed to isolate the effect of moving the sampling points.'
    ] },
    { title: 'Each dot weighs the entire spectrum', paragraphs: [
      'The spectral representation gives G(iν) = ∫ A(E)/(iν − E) dE over all real energies. Our spectra are symmetric about the chemical potential E = 0, so the real part cancels.',
      'We plot -ν Im G(iν) = ∫ A(E) ν²/(ν² + E²) dE. When ν is small, weight near zero counts most. At large ν the weighting flattens and both readings approach the total area, 1. The gap is the difference between those scaled readings.'
    ] },
    { title: 'Can you invert the measurement?', paragraphs: [
      'Take two Lorentzians centred at ±d, each with half-width γ = 0.25. For ν > 0, integrating gives −Im G(iν) = (ν + γ)/[(ν + γ)² + d²]. The slider sets 2d. The single line is the case d = 0.',
      'Here one exact reading determines d ≥ 0 because I gave you the line shape, weights and width. Drop those assumptions and twelve samples impose only twelve real constraints on an even spectrum. Many spectra can fit. Even a small uncertainty can disguise a peak.',
      'This is the difficulty of numerical analytic continuation. We know A(E) = −Im G(E + i0⁺)/π, yet recovering that boundary value from finite, noisy imaginary-frequency data requires additional assumptions. Which feature would survive changing those assumptions?'
    ] }
  ],
  sources: [
    { title: 'Schött et al. · Analytic continuation by averaging Padé approximants, section II (2016)', url: 'https://arxiv.org/abs/1511.03496' },
    { title: 'Zhang & Gull · Minimal pole representation and controlled analytic continuation of Matsubara response functions (2024)', url: 'https://arxiv.org/abs/2312.10576' }
  ],
  create() { return { draw } }
}
