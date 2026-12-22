// Save as regularisation.mjs. Compare reconstruction errors with Node.js 24:
// node --input-type=module -e "import {solve} from './regularisation.mjs'; for (const s of [0, 6, 80]) { const r = solve(s, 3); console.log(s, r.soft.error, r.hard.error) }"
// Both inputs are percentages. Errors and residuals are relative L2 norms.

const count = 25, turn = 2 * Math.PI
const grid = Array.from({ length: count }, (_, j) => j / count)
const norm = values => Math.hypot(...values)
const discrepancy = (a, b) => norm(a.map((v, j) => v - b[j])) / norm(b)
const peak = (x, centre) => Math.exp(-0.5 * ((x - centre) / 0.042) ** 2)
const initial = grid.map(x => peak(x, 0.39) + 0.79 * peak(x, 0.59))

// 25 real orthonormal Fourier modes. Each sine and cosine pair shares one
// singular value of the symmetric periodic Gaussian blur, width 0.05 turns.
const modes = grid.map((_, j) => {
  const k = Math.ceil(j / 2)
  const wave = j % 2 ? Math.sin : Math.cos
  const value = x => Math.sqrt((k ? 2 : 1) / count) * wave(turn * k * x)
  return { value, row: grid.map(value), sigma: Math.exp(-0.5 * (turn * k * 0.05) ** 2) }
})
const project = data => modes.map(m => m.row.reduce((s, v, j) => s + v * data[j], 0))
const evaluate = (coeff, x) => modes.reduce((s, m, j) => s + m.value(x) * coeff[j], 0)
const sample = coeff => grid.map(x => evaluate(coeff, x))
const forward = coeff => sample(coeff.map((v, i) => v * modes[i].sigma))
const truth = project(initial)
const clean = forward(truth)

// Hold the noise direction fixed so a slider move changes only its size.
let seed = 173
const pattern = grid.map(() => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 2 ** 32 - 0.5
})
const noiseScale = norm(clean) / norm(pattern)

export function solve(strength, noise) {
  const lambda = strength / 100
  const data = clean.map((v, j) => v + noiseScale * noise / 100 * pattern[j])
  const measured = project(data)
  function reconstruct(filter) {
    const coeff = measured.map((d, j) => d * filter(modes[j].sigma))
    const values = sample(coeff)
    return {
      values, at: x => evaluate(coeff, x),
      error: discrepancy(values, initial),
      residual: discrepancy(forward(coeff), data)
    }
  }
  return {
    data, at: x => evaluate(truth, x),
    soft: reconstruct(s => s / (s * s + lambda * lambda)),
    hard: reconstruct(s => s >= lambda ? 1 / s : 0)
  }
}

function draw(ctx, w, h, { strength, noise }) {
  const result = solve(strength, noise)
  const narrow = w < 440, pad = narrow ? 9 : 17
  const left = pad + 23, right = w - pad - 4
  const X = t => left + t * (right - left)
  const steps = Math.max(300, Math.round(right - left))
  const xs = Array.from({ length: steps + 1 }, (_, j) => j / steps)
  const ref = xs.map(result.at), soft = xs.map(result.soft.at), hard = xs.map(result.hard.at)
  // Both scales expand together when amplified noise would leave the plot.
  const hi = 1.05 * Math.max(1, ...ref, ...soft, ...hard, ...result.data)
  const lo = 1.05 * Math.min(-0.25, ...ref, ...soft, ...hard, ...result.data)
  const row = (h - 18) / 2
  const percent = v => (100 * v).toFixed(v < 1 ? 1 : 0) + '%'
  const silver = '#c9cbd0', orange = '#ff681e'
  ctx.font = (narrow ? 11 : 12) + 'px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'
  function label(str, x, y, align = 'left', colour = silver) {
    ctx.fillStyle = colour
    ctx.textAlign = align
    ctx.fillText(str, x, y)
  }
  function panel(offset, title, values, error) {
    const top = offset + 29, bottom = offset + row - 6
    const Y = v => top + (bottom - top) * (hi - v) / (hi - lo)
    label(title, pad, offset + 11, 'left', '#f8f7f4')
    label('Error ' + percent(error), right, offset + 11, 'right', orange)
    for (const y of new Set([Math.floor(hi), 0, Math.ceil(lo)])) {
      if (y < 0 && Y(y) - Y(0) < 14) continue
      ctx.fillStyle = y ? '#262629' : '#49494d'
      ctx.fillRect(left, Y(y), right - left, 1)
      label(y, left - 6, Y(y), 'right')
    }
    function trace(series, colour, thickness) {
      ctx.strokeStyle = colour
      ctx.lineWidth = thickness
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) ctx.lineTo(X(xs[i]), Y(series[i]))
      ctx.stroke()
    }
    trace(values, orange, 2)
    ctx.lineTo(right, Y(0))
    ctx.lineTo(left, Y(0))
    ctx.fillStyle = '#ff681e19'
    ctx.fill()
    ctx.setLineDash([4, 4])
    trace(ref, silver, 1.5)
    ctx.setLineDash([])
    ctx.fillStyle = '#93939b'
    for (let i = 0; i < count; i++) {
      ctx.beginPath()
      ctx.arc(X(grid[i]), Y(result.data[i]), narrow ? 1.6 : 2, 0, turn)
      ctx.fill()
    }
  }
  panel(0, 'Tikhonov', soft, result.soft.error)
  panel(row, 'Truncated SVD', hard, result.hard.error)
  for (const t of [0, 0.5, 1]) label(t, X(t), h - 9, 'center')
  return 'Data misfit · Tikhonov ' + percent(result.soft.residual) + ' · SVD ' + percent(result.hard.residual)
}

export const lab = {
  title: 'Numerical regularisation',
  question: 'Can a perfect fit give you the wrong answer?',
  intro: 'Set the strength to zero. Compare the error above each curve with the data misfit below. Now try 6%.',
  alt: 'Grey dots are noisy measurements of a blurred signal around a ring. Orange curves try to recover the dashed silver original. The vertical scales adjust together. Error measures distance from the original.',
  animated: false,
  controls: [
    { key: 'strength', label: 'Strength λ', min: 0, max: 100, step: 0.5, value: 6, unit: '%' },
    { key: 'noise', label: 'Noise', min: 0, max: 10, step: 0.5, value: 3, unit: '%' }
  ],
  layers: [
    { title: 'Two hot spots', paragraphs: [
      'I heated two spots on a ring and let the heat spread. I gave you 25 temperature readings afterwards. Can you tell me how hot each spot was at the start?',
      'I made the readings here, so I can show you the original as a dashed line. In an experiment that line would be the very thing we were trying to find.'
    ] },
    { title: 'Two ways to be wrong', paragraphs: [
      'Error compares your reconstruction with the starting temperatures. To get the data misfit, let heat spread from your reconstruction and compare the result with the readings. Both numbers use relative distances.',
      'At zero strength, the reconstruction explains every reading, including the noise. With 3% noise the error can exceed 700%. Switch the noise off and the original returns.'
    ] },
    { title: 'Why the wiggles grow', paragraphs: [
      'Heat irons out small ripples very quickly. A ripple that shrank by a factor of a thousand has to be multiplied by a thousand to run the calculation backwards. Any measurement error in that ripple gets the same treatment.',
      'Regularisation limits that amplification. Push the strength to 100% and look at the lower plot. Even the difference between the two hot spots has gone.'
    ] },
    { title: 'A dial and a switch', paragraphs: [
      'Split the blur into independent directions using a singular value decomposition (SVD). Each direction has a gain σ. Truncated SVD divides its measured component by σ when σ ≥ λ and discards it otherwise. This is why the lower curve moves in jumps.',
      'Tikhonov multiplies each measurement component by σ/(σ² + λ²). This solves minᵤ ‖Au − d‖² + λ²‖u‖² for blur A and readings d. The penalty limits the size of u. Smoothness here comes from how the blur treats fine detail.'
    ] },
    { title: 'What the percentage means', paragraphs: [
      'I model temperature differences from a background on a ring of unit length. I restrict them to 12 sine and cosine pairs plus a constant. Only within this band limit do 25 evenly spaced measurements suffice. Even after blurring, sin(2π × 25x) vanishes at every sensor x = j/25. The heat kernel has width 0.05 turns and gains σₖ = exp(−2π² × 0.05² × k²). The largest is 1, so 6% sets λ = 0.06 for both filters.',
      'The noise pattern stays fixed as its Euclidean norm changes relative to the clean data. Error is ‖u − u₀‖/‖u₀‖. Misfit is ‖Au − d‖/‖d‖. Both use the 25 grid values. The curves interpolate those grid values with Fourier modes.',
      'Real measurements rarely come with u₀. If you can estimate the noise norm, a useful starting point is to seek a residual of about that size. The same λ need not suit both methods.'
    ] }
  ],
  challenge: 'You have a second set of readings from an independent sensor. How could you use them to check whether a small peak is real?',
  sources: [
    { title: 'Hansen, Nagy & O’Leary · Regularisation by spectral filtering', url: 'https://epubs.siam.org/doi/10.1137/1.9780898718874.ch6' },
    { title: 'Hanke & Hansen · Regularisation methods for large-scale problems (PDF)', url: 'https://www.numerik.mathematik.uni-mainz.de/files/2015/12/survey.pdf' }
  ],
  create() { return { draw } }
}
