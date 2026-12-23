// Save as fredholm.mjs. Reproduce the peak changes in both plots with Node.js 24:
// node --input-type=module -e "import {experiment} from './fredholm.mjs'; console.log(experiment(6, 6).peaks)"
// Width is the standard deviation before wrapping, as a percentage of one turn.
const turn = 2 * Math.PI
const change = 0.6

export function gain(k, width) {
  return Math.exp(-0.5 * (turn * k * width / 100) ** 2)
}

// Gaussian convolution acts separately on each Fourier mode. Evaluate its
// exact integral, including all periodic copies, even below screen resolution.
export function experiment(width, ripples) {
  const k = Math.round(ripples)
  const response = gain(k, width)
  const a = 0.47 * gain(1, width), b = 0.18 * gain(2, width)
  function at(x) {
    const p = turn * x
    const ref = 0.47 * Math.sin(p) - 0.18 * Math.sin(2 * p)
    const out = a * Math.sin(p) - b * Math.sin(2 * p)
    const wave = change * Math.cos(k * p)
    return { weight: ref + wave, output: out + response * wave, ref, out }
  }
  return { at, response, peaks: { weight: change, output: change * response } }
}

function format(x) {
  return x < 0.001 ? x.toExponential(1) : x.toPrecision(3)
}

function draw(ctx, w, h, { width, ripples }) {
  const result = experiment(width, ripples)
  const orange = '#ff681e', silver = '#c9cbd0'
  const narrow = w < 440, pad = narrow ? 9 : 17
  const left = pad + 22, right = w - pad - 4
  const count = Math.round(Math.max(300, right - left))
  const samples = Array.from({ length: count + 1 }, (_, j) => result.at(j / count))
  const X = i => left + (right - left) * i / count
  ctx.font = (narrow ? 11 : 12) + 'px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'
  function label(str, x, y, align = 'left', colour = silver) {
    ctx.fillStyle = colour
    ctx.textAlign = align
    ctx.fillText(str, x, y)
  }
  const row = (h - 18) / 2
  function panel(offset, title, before, after, delta) {
    const top = offset + 27, bottom = offset + row - 5
    const Y = value => (top + bottom) / 2 - (bottom - top) * value / 2.6
    label(title, pad, offset + 11, 'left', '#f8f7f4')
    label('Δ ' + format(delta), right, offset + 11, 'right', orange)
    for (const y of [-1, 0, 1]) {
      ctx.fillStyle = y ? '#262629' : '#49494d'
      ctx.fillRect(left, Y(y), right - left, 1)
      label(y, left - 6, Y(y), 'right')
    }
    // Shade only the gap. The dashes remain visible where the curves coincide.
    ctx.beginPath()
    for (let j = 0; j <= count; j++) ctx.lineTo(X(j), Y(samples[j][after]))
    ctx.strokeStyle = orange
    ctx.lineWidth = 2
    ctx.stroke()
    for (let j = count; j >= 0; j--) ctx.lineTo(X(j), Y(samples[j][before]))
    ctx.fillStyle = '#ff681e30'
    ctx.fill()
    ctx.beginPath()
    for (let j = 0; j <= count; j++) ctx.lineTo(X(j), Y(samples[j][before]))
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = silver
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.setLineDash([])
  }
  panel(0, 'Weights v(η)', 'ref', 'weight', result.peaks.weight)
  panel(row, 'Output f(x)', 'out', 'output', result.peaks.output)
  for (const t of [0, 0.5, 1]) label(t, X(t * count), h - 9, 'center')
  return format(100 * result.response) + '% of the ripple survives'
}

export const lab = {
  title: 'Fredholm equations',
  question: 'How much can the weights change before you notice?',
  intro: 'Slide the feature width from 1% to 10%. Watch the orange ripple in the output. Now check the weights.',
  alt: 'Silver dashes show the original curves. Orange shows a ripple added to the weights above and its effect below. Each plot spans one turn. Δ is the largest gap between the curves.',
  animated: false,
  controls: [
    { key: 'width', label: 'Feature width', min: 1, max: 10, step: 0.1, value: 6, unit: '%' },
    { key: 'ripples', label: 'Ripples per turn', min: 1, max: 12, step: 1, value: 6, unit: '' }
  ],
  layers: [
    { title: 'Where did the ripple go?', paragraphs: [
      'I added six ripples to a smooth curve. Each peak sits 0.6 above the original. At a width of 10%, the Δ on the output plot falls below 0.0005.',
      'Leave the width there and turn the ripple count down to one. The change comes back into view. Its height in the weights was exactly the same all along.'
    ] },
    { title: 'An average around a ring', paragraphs: [
      'Join the two ends of the horizontal axis. At each point on the ring, take a weighted average of nearby values. The closest ones count most. The width sets how far the average reaches.',
      'A wide average takes in both crests and troughs of a fine ripple. They almost cancel. A broad swell survives because neighbouring values tend to agree.'
    ] },
    { title: 'Run the question backwards', paragraphs: [
      'Each position η contributes a bell-shaped feature ψ(x, η) centred on η. Its weight is v(η). Sum over all centres and you get f(x) = ∫₀¹ ψ(x, η) v(η) dη.',
      'We just calculated f from v. Hand me f instead and ask me to recover v. That is a Fredholm integral equation of the first kind. The unknown sits entirely inside the integral.'
    ] },
    { title: 'Which part of a network?', paragraphs: [
      'Imagine a shallow network with one unit per chosen centre. Freeze the centres and widths. Fitting the final weights is then a linear problem. A sum over evenly spaced centres, scaled by their spacing, approximates our integral.',
      'Gelß and colleagues study a related continuous formulation for shallow networks. In end-to-end transformer training the features can change too. This experiment cannot tell us how a whole transformer learns or whether it generalises.'
    ] },
    { title: 'Unique, yet unstable', paragraphs: [
      'The feature is a unit-area Gaussian wrapped around the ring. With standard deviation s in turns (a width of 6% means s = 0.06), a Fourier mode of k cycles gets multiplied by σₖ = exp(−2π²s²k²). The output gap peaks at 0.6σₖ. The plot evaluates this integral analytically.',
      'All σₖ are positive. Exact knowledge of the entire output uniquely determines the weights in L². Yet σₖ tends to zero as k grows, so dividing by it can magnify an arbitrarily small error. The inverse on the range is unbounded. Finitely many point samples cannot identify arbitrary L² weights without further assumptions.'
    ] }
  ],
  challenge: 'If two curves agree to three decimal places, what else would you need to know before trusting the recovered weights?',
  sources: [
    { title: 'Gelß, Issagali & Kornhuber · Fredholm integral equations for function approximation and the training of neural networks', url: 'https://arxiv.org/abs/2303.05262' },
    { title: 'Jordan Bell · The heat kernel on the torus, section 1', url: 'https://jordanbell.info/LaTeX/mathematics/heatkerneltorus/' }
  ],
  create() { return { draw } }
}
