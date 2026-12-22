import { experiments } from './catalogue.mjs'

const $ = selector=>document.querySelector(selector)
const el = (tag,text='')=>Object.assign(document.createElement(tag),{textContent:text})
const chooser = $('#experiment')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const canvas = $('canvas'), ctx = canvas.getContext('2d')
const play = $('#play'), reset = $('#reset')
let lab, model, params, running=false, frame, prev, time, serial=0, visible=false, clock
for (const [slug,name] of experiments) chooser.add(new Option(name,slug))

function draw() {
  if (!model || !ctx) return
  const w=canvas.clientWidth, h=canvas.clientHeight
  if (!w || !h) return
  const dpr=Math.min(devicePixelRatio,2)
  if (canvas.width!==Math.round(w*dpr)) canvas.width=Math.round(w*dpr)
  if (canvas.height!==Math.round(h*dpr)) canvas.height=Math.round(h*dpr)
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  ctx.clearRect(0,0,w,h)
  ctx.save()
  const reading=model.draw(ctx,w,h,params,time)
  ctx.restore()
  if (clock) clock(time)
  if ($('#result').textContent!==reading) $('#result').textContent=reading
}

function tick(now) {
  const dt=prev==null ? 0 : Math.min(now-prev,100)/1000
  const before=time
  time+=dt
  prev=now
  if (time>=lab.duration) {
    time=lab.duration
    running=false
    draw()
    sync()
    return
  }
  const fps=lab.fps ?? 30
  if (Math.floor(before*fps)!==Math.floor(time*fps)) draw()
  frame=requestAnimationFrame(tick)
}
function sync() {
  cancelAnimationFrame(frame)
  prev=null
  play.textContent=running ? 'Pause' : lab?.duration!=null && time===lab.duration ? 'Replay' : 'Play'
  if (model && running && visible && !document.hidden) frame=requestAnimationFrame(tick)
}
function slider({label,min,max,step,value,unit},action) {
  const container=el('label',label)
  const input=Object.assign(el('input'),{type:'range',min,max,step,value})
  input.setAttribute('aria-label',label)
  const output=el('output')
  output.setAttribute('aria-live','off')
  const set=n=>{
    input.value=String(n)
    output.value=input.value+unit
    input.setAttribute('aria-valuetext',output.value)
  }
  set(value)
  input.oninput=()=>{set(input.valueAsNumber);action(input.valueAsNumber);draw()}
  container.append(output,input)
  $('form').append(container)
  return set
}
function start() {
  params=Object.fromEntries(lab.controls.map(d=>[d.key,d.value]))
  time=lab.startTime ?? 0
  clock=null
  model=lab.create()
  $('form').replaceChildren()
  for (const control of lab.controls) slider(control,v=>{params[control.key]=v})
  if (lab.duration) {
    clock=slider({label:'Playback',min:0,max:lab.duration,step:.01,value:time,unit:' s'},
      v=>{running=false;time=v;sync()})
  }
  play.hidden=lab.animated===false
  reset.hidden=false
  draw()
  sync()
}
async function load() {
  const id=++serial
  const [slug,title,topic]=experiments.find(([s])=>s===location.hash.slice(1))??experiments[0]
  chooser.value=slug
  running=false
  model=null
  sync()
  canvas.hidden=play.hidden=reset.hidden=true
  for (const key of ['question','intro','caption','layers','challenge','sources','result']) $('#'+key).replaceChildren()
  $('form').replaceChildren()
  $('#title').textContent=title
  $('#topic').textContent=topic
  document.title=title+' · Physics Lab'
  try {
    const module=await import('./models/'+slug+'.mjs')
    if (id!==serial) return
    lab=module.lab
    for (const key of ['question','intro','challenge']) $('#'+key).textContent=lab[key]
    $('#caption').textContent=lab.alt
    canvas.setAttribute('aria-label',lab.alt)
    lab.layers.forEach(({title,paragraphs},i)=>{
      const details=el('details')
      details.open=i===0
      details.append(el('summary',(i+1)+'. '+title),...paragraphs.map(p=>el('p',p)))
      $('#layers').append(details)
    })
    for (const {url,title} of lab.sources) {
      $('#sources').append(Object.assign(el('a',title+' ↗'),{href:url,target:'_blank',rel:'noopener noreferrer'}))
    }
    if (!ctx) {$('#result').textContent='Canvas is unavailable in this browser.';return}
    canvas.hidden=false
    start()
  } catch (error) {
    if (id!==serial) return
    $('#result').textContent='Unable to display this model. Check the files and reload.'
    console.error(error)
  }
}
play.onclick=()=>{
  if (time===lab.duration) {time=0;draw()}
  running=!running
  sync()
}
reset.onclick=()=>{running=false;start()}
motion.addEventListener('change',()=>{if (motion.matches) {running=false;sync()}})
document.addEventListener('visibilitychange',sync)
new ResizeObserver(draw).observe(canvas)
new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync()}).observe(canvas)
chooser.onchange=()=>{location.hash=chooser.value}
window.addEventListener('hashchange',load)
load()
