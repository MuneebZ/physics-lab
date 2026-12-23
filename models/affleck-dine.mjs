// Save as affleck-dine.mjs. To reproduce a run with Node.js from the same folder:
// node --input-type=module -e "import {solve} from './affleck-dine.mjs'; console.table(solve(22,0.65).filter((_,i)=>i%100===0))"
// Units: mass = initial radius = initial scale factor = charge per field quantum = 1.

function field(t, [x, y, u, v], strength) {
  const e = strength * Math.exp(-t / 4)
  const drag = 1.5 / (8 + t)
  const xx = x*x, yy = y*y
  return [
    u, v,
    -drag*u - x*(1 + xx + yy + e*(xx - 3*yy)),
    -drag*v - y*(1 + xx + yy + e*(yy - 3*xx)),
  ]
}

const end = 36
export function solve(angle, strength, steps = 1800) {
  const theta = angle * Math.PI / 180
  let z = [Math.cos(theta), Math.sin(theta), 0, 0]
  const step = end / steps
  const samples = []
  const advance = (k, h) => z.map((a, i) => a + k[i]*h)
  for (let i = 0; i <= steps; i++) {
    const t = i * step
    const [x, y, u, v] = z
    const n = x*v - y*u
    const volume = (1+t/8)**1.5
    samples.push({t, x, y, n, Q: volume*n})
    if (i === steps) break
    const k1 = field(t, z, strength)
    const k2 = field(t+step/2, advance(k1, step/2), strength)
    const k3 = field(t+step/2, advance(k2, step/2), strength)
    const k4 = field(t+step, advance(k3, step), strength)
    z = z.map((a, j) => a + step/6*(k1[j] + 2*k2[j] + 2*k3[j] + k4[j]))
  }
  return samples
}

const flame = '#ff681e'
const silver = '#d1d2da'
const tau = Math.PI * 2
function marker(ctx, x, y, colour, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fillStyle = colour
  ctx.fill()
}
function stroke(ctx, colour, width = 1) {
  ctx.strokeStyle = colour
  ctx.lineWidth = width
  ctx.stroke()
}

function create() {
  let key, samples, contours
  return {
    draw(ctx, w, h, {angle, strength}, time) {
      if (key !== angle + '/' + strength) {
        key = angle + '/' + strength
        samples = solve(angle, strength)
        // Equal-potential curves at t=0. Solve 4V = 2r² + (1+ε cos 4θ)r⁴.
        contours = Array.from({length: 36}, (_, i) => {
          const s = (i+1)/22
          const fourV = 2*s*s+s**4
          const path = new Path2D()
          for (let j = 0; j <= 180; j++) {
            const a = tau*j/180
            const r = Math.sqrt(fourV/(1 + Math.sqrt(1+(1+strength*Math.cos(4*a))*fourV)))
            path.lineTo(r*Math.cos(a), r*Math.sin(a))
          }
          path.closePath()
          return path
        })
      }
      const wide = w/h > 1.36 && w > 430
      const left = wide ? w*.57 : w
      const top = wide ? h : h*.68
      const cx = left/2, cy = top/2
      const scale = Math.min(left, top)*.44
      const point = samples[Math.floor((time*80+185)%(samples.length-1))]
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, left, top)
      ctx.clip()
      ctx.translate(cx,cy)
      ctx.scale(scale,-scale)
      contours.forEach((path,i) => {
        ctx.lineWidth = (i%5 === 0 ? .95 : .7)/scale
        ctx.strokeStyle = i%5 === 0 ? '#b3bfd245' : '#b3bfd225'
        ctx.stroke(path)
      })
      ctx.beginPath()
      for (let j = 0; j < 8; j++) {
        ctx.moveTo(0,0)
        ctx.lineTo(1.15*Math.cos(tau*j/8),1.15*Math.sin(tau*j/8))
      }
      ctx.setLineDash([2/scale,4/scale])
      stroke(ctx, '#b3bfd276', 1/scale)
      ctx.setLineDash([])
      ctx.beginPath()
      for (const p of samples) ctx.lineTo(p.x,p.y)
      stroke(ctx, '#ff681e19', 7/scale)
      stroke(ctx, '#ff681e39', 3/scale)
      stroke(ctx, flame, 1.5/scale)
      const initial = samples[0]
      marker(ctx, initial.x, initial.y, '#0c0c0e', 4/scale)
      ctx.beginPath()
      ctx.arc(initial.x, initial.y, 4/scale, 0, tau)
      stroke(ctx, silver, 1.2/scale)
      marker(ctx, point.x, point.y, '#ff681e42', 10/scale)
      marker(ctx, point.x, point.y, '#fff5da', 4/scale)
      ctx.restore()

      ctx.save()
      ctx.font = '11px "JetBrains Mono", monospace'
      ctx.fillStyle = silver
      ctx.fillText('FIELD', 13, 20)
      const x = wide ? left + 20 : 16
      const width = w - x - (wide ? 24 : 16)
      const y = wide ? h*.5 : top+(h-top)*.54
      const half = wide ? h*.24 : (h-top)*.27
      const X = p => x + width*p.t/end
      const Y = q => y - q*half/.55
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x+width,y)
      stroke(ctx,'#666673')
      ctx.beginPath()
      for (let j = 0; j <= 6; j++) {
        ctx.moveTo(x+width*j/6,y-half)
        ctx.lineTo(x+width*j/6,y+half)
      }
      stroke(ctx,'#393940')
      for (const [k,c] of [['n',silver],['Q',flame]]) {
        ctx.beginPath()
        for (const p of samples) ctx.lineTo(X(p),Y(p[k]))
        stroke(ctx,c,1.8)
        marker(ctx,X(point),Y(point[k]),c,3.4)
        ctx.fillStyle = c
        ctx.fillText(k === 'n' ? 'n  density' : 'Q  charge',x+(k === 'n' ? 86 : 0), y-half-10)
      }
      ctx.beginPath()
      ctx.moveTo(X(point),y-half)
      ctx.lineTo(X(point),y+half)
      stroke(ctx,'#ffffff60')
      ctx.fillStyle = silver
      ctx.fillText('t = 0',x,y+half+14)
      ctx.fillText('0.5',x+3,Y(.5)+4)
      ctx.fillText('−0.5',x+3,Y(-.5)+4)
      ctx.textAlign = 'right'
      ctx.fillText('t = 36',x+width,y+half+14)
      ctx.restore()
      const fmt = q => (Math.abs(q)<.0005 ? 0 : q).toFixed(3)
      return 't = ' + point.t.toFixed(2) + '   ·   Q = ' + fmt(point.Q) + '   ·   n = ' + fmt(point.n)
    }
  }
}

export const lab = {
  challenge: 'If every starting angle had an equally likely mirror image, how much charge would be left on average? What would a theory of baryogenesis still have to explain?',
  title: 'Affleck-Dine',
  question: 'Can a field pick up a charge just by turning?',
  intro: 'Flip the starting angle from +22° to −22° and watch the charge change sign.',
  alt: 'The orange orbit traces the field components x and y against the initial potential contours. The graph tracks charge Q in orange and density n in silver against time.',
  controls: [
    {key:'angle', label:'Starting angle', min:-45, max:45, step:1, value:22, unit:'°'},
    {key:'strength', label:'Symmetry breaking', min:0, max:1, step:.01, value:.65, unit:''}
  ],
  layers: [
    {title:'Give the field a push', paragraphs:[
      'Drop a marble into a round bowl. Released from rest, it rolls through the bottom and up the opposite side. Give the bowl four shallow grooves and it can turn as it falls.',
      'Try setting symmetry breaking to zero. The orange path collapses onto a line. The field still moves, yet it carries no net charge.'
    ]},
    {title:'Read the loop', paragraphs:[
      'The two axes are the real and imaginary components of one field. Each point describes the whole patch of space we are modelling. The hollow ring marks the release point. The silver contours show the initial bowl, which gradually rounds out.',
      'A line from the centre to the moving dot sweeps out area. Twice the signed area swept per unit time gives the charge density n in our units. An anticlockwise sweep counts as positive.'
    ]},
    {title:'Follow a growing patch', paragraphs:[
      'Imagine marking out a cube that expands with the Universe. The orange curve gives the charge Q inside it. The silver curve gives the charge per unit volume n. Once the turning force fades, Q barely changes even as the density falls.',
      'Baryogenesis asks where the excess of baryons over antibaryons came from. In an Affleck-Dine scenario a rotating field can carry that imbalance. It can also carry a lepton imbalance first. In leptogenesis, electroweak processes called sphalerons can convert part of that imbalance into a baryon excess.'
    ]},
    {title:'Where symmetry enters', paragraphs:[
      'Write the homogeneous field as Φ = (x + iy)/√2, with x = r cos θ and y = r sin θ. We use V = r²/2 + r⁴[1 + ε(t) cos(4θ)]/4. The slider sets ε(0), which decays as exp(−t/4).',
      'For ε = 0 every angle is equivalent. Noether’s theorem gives a conserved charge for this continuous rotation symmetry. The fourfold term breaks it. Set the angle to 45° and even this term gives zero torque along that symmetry line.'
    ]},
    {title:'Audit the source term', paragraphs:[
      'The scale factor a = √(1 + t/8) mimics radiation domination. With H = ȧ/a, each component obeys ẍ + 3Hẋ = −∂V/∂x and likewise for y. We integrate from rest at r = 1 with fourth-order Runge-Kutta and Δt = 0.02.',
      'Since n = xẏ − yẋ, the expansion terms cancel in d(a³n)/dt = −a³∂V/∂θ = a³εr⁴ sin(4θ). Integrate the right-hand side and compare it with the final Q.',
      'Try +8° at full strength. The first turn gives positive charge, then the torque reverses it. Reflect the starting angle and the entire charge history flips sign. Equally weighted mirror phases cancel. This toy model leaves the origin of a preferred phase, decay into particles and washout unresolved. It cannot predict the cosmic baryon abundance.'
    ]}
  ],
  sources:[
    {title:'Bettoni & Rubio · Quintessential Affleck-Dine baryogenesis with non-minimal couplings (2018)',url:'https://arxiv.org/abs/1805.02669'},
    {title:'Davidson, Nardi & Nir · Leptogenesis (2008)',url:'https://arxiv.org/abs/0802.2962'}
  ],
  create
}
