// Save as fluorescence.mjs and run this from its directory, using Node.js:
// node --input-type=module -e "import { kept } from './fluorescence.mjs'; console.log(kept(1, 1.8))"
// Fraction of photons arriving at or after the gate opens. All times in ns.
export const kept = (gate, tau) => Math.exp(-gate / tau)
const fast = .4
const count = 12000
const silver = '#e1e7f0'
const amber = '#ff812f'
const { PI, cos, sin } = Math

// A synthetic rose window. Geometry is illustrative. The same underlying
// exponential variates are reused so changing a slider isolates its effect.
export function photons(seed, outer) {
  function uniform() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return (seed + .5) / 4294967296
  }
  const x = new Float32Array(count)
  const y = new Float32Array(count)
  const delay = new Float32Array(count)
  for (let j = 0; j < count; j++) {
    const u = uniform()
    const strand = Math.floor(uniform() * 7) / 6
    let angle = (j % 8 + (outer ? .5 : 0)) * PI / 4
    let r
    if (j % 5 === 0) {
      angle = 2 * PI * u
      r = (outer ? .83 : .32) + .046 * cos(16 * angle) + .052 * strand
    } else {
      // Loop each petal through a bundle of engraved curves.
      r = (outer ? .17 : .045) + (outer ? .78 : .68) *
        (1 - .28 * strand) * Math.sin(PI * u)
      angle += (.36 + .105 * strand) * sin(2 * PI * u) + .065 * sin(6 * PI * u)
    }
    const jitter = uniform() < .08 ? .14 : .022
    x[j] = r * cos(angle) + jitter * (uniform() - .5)
    y[j] = r * sin(angle) + jitter * (uniform() - .5)
    delay[j] = -Math.log(uniform())
  }
  return { x, y, delay }
}

function layer(ctx, points, radius, gate, tau, time, colour) {
  const size = Math.max(.67, radius * .0075)
  ctx.fillStyle = colour
  ctx.globalAlpha = .66
  for (let i = 0; i < count; i++) {
    if (points.delay[i] * tau >= gate) {
      ctx.fillRect(points.x[i] * radius, points.y[i] * radius, size, size)
    }
  }
  // Extra bloom at the moving time cursor, for display only.
  ctx.globalAlpha = .24
  for (let i = 0; i < count; i++) {
    const delay = points.delay[i] * tau
    if (delay >= gate && Math.abs(delay - time) < .085) {
      ctx.fillRect(points.x[i] * radius - size, points.y[i] * radius - size, 3 * size, 3 * size)
    }
  }
  ctx.globalAlpha = 1
}

function graph(ctx, x, y, w, h, gate, tau, time) {
  ctx.save()
  ctx.translate(x, y)
  const px = t => t * w / 6
  const py = f => h * (1 - f)
  ctx.font = '11px "JetBrains Mono", monospace'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#b4b4ba'
  for (const f of [0, .5, 1]) {
    ctx.fillText(f * 100 + '%', -8, py(f) + 4)
    ctx.fillStyle = '#303034'
    ctx.fillRect(0, py(f), w, 1)
    ctx.fillStyle = '#b4b4ba'
  }
  ctx.textAlign = 'center'
  for (const t of [0, 2, 4, 6]) ctx.fillText(t === 6 ? '6 ns' : t, px(t), h + 20)
  ctx.textAlign = 'left'
  ctx.fillText('Photons remaining', 0, -20)
  ctx.fillStyle = '#ffffff0c'
  ctx.fillRect(0, 0, px(gate), h)
  ctx.fillStyle = '#77777c'
  ctx.fillRect(px(time), 0, 1, h)
  ctx.fillStyle = '#c2bfb5'
  ctx.fillRect(px(gate), -6, 1, h + 12)
  for (const [life, colour] of [[fast, silver], [tau, amber]]) {
    ctx.beginPath()
    ctx.lineWidth = 2
    ctx.strokeStyle = ctx.fillStyle = colour
    ctx.setLineDash(life === fast ? [4, 3] : [])
    for (let i = 0; i <= 180; i++) ctx.lineTo(px(i / 30), py(kept(i / 30, life)))
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(px(gate), py(kept(gate, life)), 4, 0, 2 * PI)
    ctx.fill()
  }
  ctx.restore()
}

export const lab = {
  challenge: 'Two areas of a painting look equally bright after a flash. How could you tell them apart, and when would your trick fail?',
  title: 'After the flash',
  question: 'Can you see a pattern by throwing light away?',
  intro: 'Set the gate delay to zero, then move it to one nanosecond and watch which petals disappear first.',
  alt: 'At the initial settings, silver inner petals in this synthetic rose fade faster than orange outer petals. The graph shows the expected percentage of photons still to arrive against time after a pulse. Dots mark the gate on each curve.',
  controls: [
    { key: 'gate', label: 'Gate delay', min: 0, max: 3, step: .05, value: .25, unit: ' ns' },
    { key: 'tau', label: 'Orange lifetime', min: .4, max: 3, step: .1, value: 1.8, unit: ' ns' }
  ],
  layers: [
    { title: 'Give the camera a blind spot', paragraphs: [
      'At zero delay the two patterns each have 12,000 photons. Imagine closing your eyes for the first billionth of a second after each flash. By the time you look, most of the silver light has gone.',
      'Each speck represents a simulated detection. The moving line highlights arrivals in the first six nanoseconds. Later arrivals still count. I’ve coloured the patterns so you can tell them apart.'
    ] },
    { title: 'Make the trick fail', paragraphs: [
      'Set the orange lifetime to 0.4 ns, the lifetime of the silver petals. Now move the gate. Both patterns lose roughly the same fraction of their light. Timing has stopped helping you separate them.',
      'A lifetime is an average wait. Some photons from the shorter decay will still arrive surprisingly late.'
    ] },
    { title: 'From algae to The Last Supper', paragraphs: [
      'I worked on chlorophyll fluorescence in living algae at King’s. One of the lovelier places I’ve seen fluorescence lifetimes turn up is a late eighteenth-century painting of The Last Supper.',
      'Christine Wilda and colleagues mapped traces of varnish as the painting was cleaned. They timed individual photons to estimate fluorescence lifetimes across the surface. Look at Figure 2 in their paper. Our rose is an invented test pattern with illustrative lifetimes.'
    ] },
    { title: 'Count the tail', paragraphs: [
      'For a single exponential decay with lifetime τ, the probability density of a photon arriving at time t ≥ 0 is exp(−t/τ) / τ. Integrate from the gate delay g to infinity and the fraction kept is exp(−g/τ).',
      'At g = 1 ns the silver pattern keeps 8.2% on average. With τ = 1.8 ns the orange one keeps 57.4%. The graph gives those expectations. The rose is one random draw.'
    ] },
    { title: 'When can you infer a lifetime?', paragraphs: [
      'A single gated count confounds brightness with lifetime. Suppose the ungated count N is known and the photons are independent. The gated count is then binomial with p = exp(−g/τ). For g > 0 and 0 < k < N, the maximum likelihood estimate is τ̂ = −g / log(k/N).',
      'The Fisher information per original photon is g²p / [τ⁴(1 − p)]. As g approaches zero or infinity, that information vanishes. A late gate gives wonderful contrast right up until you run out of photons.',
      'A real pixel can mix several decays. You’d also need to account for the instrument response, background and finite recording window before interpreting an estimated lifetime.'
    ] }
  ],
  sources: [
    { title: 'Wilda et al. · Visualising varnish removal for conservation of paintings by fluorescence lifetime imaging (2023)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10276100/#Fig2' },
    { title: 'Privat et al. · Data-Driven Analysis of Fluorescence Lifetime Imaging Experiments: Unraveling the Signal/Stress Relationship of Polluted Microalgae Cells with Machine Learning (2025)', url: 'https://doi.org/10.1021/acsomega.5c04304' }
  ],
  create() {
    const inner = photons(1639, false)
    const outer = photons(8703, true)
    return {
      draw(ctx, w, h, { gate, tau }, t) {
        const stacked = w < 460
        const side = stacked ? Math.min(h * .56,h - 110,w) : Math.min(w * .52, h)
        const time = (t + .75) % 6
        ctx.save()
        ctx.translate(stacked ? w / 2 : w * .265, stacked ? side / 2 : h / 2)
        ctx.globalCompositeOperation = 'lighter'
        layer(ctx, inner, side * .48, gate, fast, time, silver)
        layer(ctx, outer, side * .48, gate, tau, time, amber)
        ctx.restore()
        if (stacked) graph(ctx, 52, side + 36, w - 78, h - side - 65, gate, tau, time)
        else graph(ctx, w * .6, h * .23, w * .352, h * .54, gate, tau, time)
        const percent = life => { const p = 100 * kept(gate, life); return (p < 1 ? p.toPrecision(2) : p.toFixed(1)) + '%' }
        return 'Expected after gate · Silver ' + percent(fast) + ' · Orange ' + percent(tau)
      }
    }
  }
}
