// Save as critical-exponents.mjs. Compare a square grid and weakly coupled rows.
// node --input-type=module -e "import { ising } from './critical-exponents.mjs'; for (const r of [1, 80]) { const m = ising(r); console.log(m.tc, m.slope(.00001)) }"
// Zero-field spontaneous magnetisation of the infinite rectangular Ising lattice.
// Horizontal coupling Jx = 1, vertical coupling Jy = 1/ratio, k_B = 1.
export function ising(ratio) {
  if (!(Number.isFinite(ratio) && ratio > 0)) throw new RangeError('Use a positive finite bond ratio')
  const product = z => Math.sinh(z)*Math.sinh(z/ratio)
  // z = 2/T. The product is strictly increasing for z > 0.
  let lo = 0, hi = 1
  while (product(hi) < 1) hi *= 2
  for (let j = 0; j < 60; ++j) {
    const z = (lo+hi)/2
    if (product(z) < 1) lo = z
    else hi = z
  }
  const tc = 2/hi
  function magnetisation(t) {
    // Reduced distance below the transition, t = 1 − T/Tc.
    if (t <= 0) return 0
    if (t >= 1) return 1
    return (1 - product(hi/(1-t))**-2)**0.125
  }
  function slope(t) {
    return Math.log10(magnetisation(t)/magnetisation(t/10))
  }
  return {tc, magnetisation, slope}
}

const reference = ising(1)
function draw(ctx, w, h, { exponent, ratio }) {
  const model = ising(ratio)
  const silver = '#d6d6da', orange = '#ff681e'
  const small = w < 435
  const left = 36, right = w - 22, top = 33, bottom = h - 50
  const X = d => left + d/6*(right-left)
  const Y = m => bottom - (m-0.6)/1.7*(bottom-top)
  ctx.font = (small ? 11 : 12) + 'px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'
  function label(value, x, y, align = 'left', colour = silver) {
    ctx.textAlign = align
    ctx.fillStyle = colour
    ctx.fillText(value, x, y)
  }
  function line(x, y, a, b, colour) {
    ctx.strokeStyle = colour
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(a,b)
    ctx.stroke()
  }
  label('M / t^b', 6, 13)
  ctx.setLineDash([4,3])
  line(right-169,13,right-146,13,silver)
  ctx.setLineDash([])
  label('Equal',right-140,13)
  line(right-78,13,right-55,13,orange)
  label(ratio+':1',right,13,'right',orange)
  for (const value of [.75,1,1.25,1.5,1.75,2,2.25]) {
    line(left,Y(value),right,Y(value),value===1?'#49494f':'#29292d')
    if (!small || [1,1.5,2].includes(value)) label(value,left-6,Y(value),'right')
  }
  for (let d = 0; d <= 6; ++d) {
    line(X(d),top,X(d),bottom,'#29292d')
    label(d ? '1e-'+d : '1',X(d),bottom+13,'center')
  }
  label('Reduced distance t',(left+right)/2,h-11,'center')
  function curve(system, colour, dash) {
    ctx.beginPath()
    for (let j = 0; j <= 300; ++j) {
      const d = j/50, t = 10**(-d)
      ctx.lineTo(X(d),Y(system.magnetisation(t)/t**exponent))
    }
    ctx.setLineDash(dash)
    ctx.strokeStyle = colour
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(right,Y(system.magnetisation(1e-6)/1e-6**exponent),3,0,2*Math.PI)
    ctx.fillStyle = colour
    ctx.fill()
  }
  curve(reference,silver,[5,4])
  curve(model,orange,[])
  // How much the orange tail still changes over the last factor of ten in t. Exactly 1 means flat.
  const tail = 10**exponent * model.magnetisation(1e-6)/model.magnetisation(1e-5)
  return 'Tail ×' + tail.toFixed(3) + ' per decade  ·  Critical T, equal ' + reference.tc.toFixed(3) + ', ' + ratio + ':1 ' + model.tc.toFixed(3)
}

export const lab = {
  title: 'Critical exponents',
  question: 'Can two magnets lose their order at different temperatures and still obey the same power law?',
  intro: 'Tune the trial exponent until both tails lie flat. Then set the ratio to 1 and raise it slowly.',
  alt: 'Each step right takes you ten times closer to each magnet’s own transition. The dashed curve has equal bonds. Orange has stronger bonds along the rows. The height is magnetisation divided by a trial power of the distance.',
  animated: false,
  controls: [
    { key:'exponent', label:'Trial exponent b', min:0.09, max:0.16, step:0.001, value:0.149, unit:'' },
    { key:'ratio', label:'Bond ratio', min:1, max:100, step:1, value:60, unit:':1' }
  ],
  layers:[
    { title:'What stays the same?', paragraphs:[
      'I can make these magnets order at very different temperatures. Read the two critical temperatures under the sliders. Then try to flatten the far ends of the curves with a single value of b.',
      'Too large and both tip up. Too small and both fall away. At 0.125 they level off together, at different heights. That shared exponent is a glimpse of universality.'
    ] },
    { title:'Make rows of tiny magnets', paragraphs:[
      'Put a spin at each point of a square grid. Each spin can point up or down. Neighbours prefer to agree. In the silver magnet the preference is equally strong in both directions.',
      'At a ratio of 60 to 1 the orange magnet has much weaker links between rows. It takes less heat to break long-range order. Keep those links finite and, sufficiently close to the transition, the rows still act together.'
    ] },
    { title:'Measure from each transition', paragraphs:[
      'Let Tc be each magnet’s critical temperature. Below it the reduced distance t = 1 − T/Tc falls from 1 at absolute zero to 0 at the transition. We approach from the ordered side.',
      'Near the transition the spontaneous magnetisation per spin follows M ≈ A t^β. So M / t^b approaches a non-zero constant only when b = β. Its limiting height A depends on the bonds. Here β names a critical exponent.'
    ] },
    { title:'An exact test for the slider', paragraphs:[
      'Use units with k_B = 1. The two couplings are Jₓ = 1 and Jᵧ = 1/ratio. Define S(T) = sinh(2Jₓ/T) sinh(2Jᵧ/T). The code finds S(Tc) = 1 by bisection.',
      'For the infinite lattice below Tc, M = [1 − S(T)⁻²]^(1/8). We select the positive ordered phase by taking an infinitesimal positive field to zero after the infinite-volume limit. These curves evaluate the exact solution, so no random spin sampling is needed.'
    ] },
    { title:'Where the eighth comes from', paragraphs:[
      'For any two positive finite bonds, S crosses 1 with a finite, non-zero derivative. Write S = 1 + c t + O(t²). Substitution gives M ≈ (2c)^(1/8) t^(1/8). The amplitude carries the microscopic detail.',
      'In the language of the renormalisation group, the two systems flow to the same critical behaviour after rescaling length differently along the two axes. Set the vertical bond to zero exactly and the system decomposes into one-dimensional chains. There is no longer a positive critical temperature.'
    ] }
  ],
  challenge:'If a measurement gave you the exponent alone, could you infer how strongly the rows are coupled? What else would you measure?',
  sources:[
    { title:'Potts · Spontaneous Magnetization of a Triangular Ising Lattice, including the rectangular case (1952)', url:'https://doi.org/10.1103/PhysRev.88.352' },
    { title:'Chang · The Spontaneous Magnetization of a Two-Dimensional Rectangular Ising Model (1952)', url:'https://doi.org/10.1103/PhysRev.88.1422' },
    { title:'McCoy and Maillard · The importance of the Ising model, equations 14 to 17', url:'https://www.lptmc.jussieu.fr/files/maillard/PUB2/The_Importance_Ising.pdf#page=4' }
  ],
  create() { return { draw } }
}
