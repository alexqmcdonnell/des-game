import {baseId,cards,getCard,SANTA,YOGA,LAWN,DINER} from './lineup-cards.mjs?v=55'
// Public card plays have their own recordings. The quieter table sounds
// are synthesized independently and never touch the game's RNG.
const clipVersions={20:'lock396448',21:'ratchet386208',22:'choir578335',23:'thunder672776-436794',[DINER]:'munch35751',3:'64',13:'38.2',14:'54',17:'60',[YOGA]:'80'}
export const soundFor=baseId

// Render once per context. Each shake scatters the clappers at slightly
// different times. Three inharmonic partials give each bell a metal shell.
function sleighBells(ctx){
 const rate=24000,clip=ctx.createBuffer(1,rate*1.22,rate)
 const data=clip.getChannelData(0)
 let seed=16
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const ring=new Float32Array(rate*.39)
 for(const hz of [760,974,1218,1575,1813,2070]){
  const decay=.05+.046*rand(),pitch=2*Math.PI*hz
  for(let i=0;i<ring.length;i++){
   const t=i/rate,p=pitch*t
   const tone=Math.sin(p)+.73*Math.sin(1.82*p)+.46*Math.sin(2.63*p)
   const rattle=(rand()-.5)*2*Math.exp(-t*95)
   ring[i]=.09*Math.min(1,i/22)*Math.exp(-t/decay)*(tone+rattle)
  }
  for(const [time,accent] of [[0,1],[.135,.63],[.30,.92],[.43,.58],[.65,1],[.79,.55]]){
   const at=Math.floor(rate*(time+.036*rand()))
   for(let i=0;i<ring.length;i++)data[at+i]+=accent*ring[i]
  }
 }
 for(let i=0;i<data.length;i++)data[i]=.68*Math.tanh(data[i]*1.5)*Math.min(1,(data.length-i)/1800)
 return clip
}
export function cardSounds(ctx,bus){
 const clips=new Map()
 let active,serial=0,counting=false
 // Prepare the first jingle between gestures. Older browsers synthesize
 // on demand through the same cache as the gallery and offline game.
 globalThis.requestIdleCallback?.(()=>{if(ctx.state!=='closed')load(SANTA)})
 function load(id){
  if(!clips.has(id)){
   if(id===SANTA){
    const clip=Promise.resolve(sleighBells(ctx))
    clips.set(id,clip)
    return clip
   }
   const path=(id>=20?'/expansion/':'sounds/')+id+'.mp3'
   const version=clipVersions[id]?'?v='+clipVersions[id]:''
   const embedded=window.artURL?.(path)
   // Self-contained HTML builds prohibit fetch, including data URLs.
   const bytes=embedded?Promise.resolve(Uint8Array.from(atob(embedded.split(',')[1]),c=>c.charCodeAt(0)).buffer)
    :fetch(path+version).then(r=>{if(!r.ok)throw Error(path);return r.arrayBuffer()})
   clips.set(id,bytes.then(data=>ctx.decodeAudioData(data)).catch(()=>{clips.delete(id);return null}))
  }
  return clips.get(id)
 }
 // A network update can contain both a mow and the next play. Let the
 // mower start independently of the card reveal, sharing the decoded clip.
 const mowers=new Set()
 let generation=0
 async function mow(){
  const request=generation
  const clip=await load(LAWN)
  if(!clip||document.hidden||request!==generation)return
  const node=ctx.createBufferSource()
  node.buffer=clip
  node.connect(bus)
  mowers.add(node)
  node.onended=()=>mowers.delete(node)
  node.start(ctx.currentTime)
 }
 function stop(){
  generation++
  for(const node of mowers)node.stop()
  mowers.clear()
  stopCard()
 }
 function stopCard(){
  serial++
  counting=false
  if(active){
   const t=ctx.currentTime
   active.volume.gain.cancelScheduledValues(t)
   active.volume.gain.setTargetAtTime(0,t,.012)
   active.node.stop(t+.05)
   active=null
  }
 }
 async function play(id,count=false){
  stopCard()
  counting=count
  const request=serial
  const clip=await load(id)
  if(document.hidden||serial!==request)return
  if(!clip)return false
  const node=ctx.createBufferSource(),volume=ctx.createGain()
  node.buffer=clip
  node.connect(volume).connect(bus)
  active={node,volume}
  node.onended=()=>{if(active?.node===node)active=null}
  const t=ctx.currentTime
  if(count){
   volume.gain.value=.45
   volume.gain.setTargetAtTime(0,t+.46,.035)
  }
  node.start(t)
  if(count)node.stop(t+.62)
  return true
 }
 return {play,stop,mow,stopCount(){if(counting)stopCard()},preload:()=>cards.map(card=>load(card.id))}
}

export function audioControls(nav){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 const key='des.dreamTeam.sound'
 let enabled=true,ctx,bus,noise,samples
 const lastCue=new Map()
 const spacing={draw:.14,pickup:.09,score:.24}
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 const toggle=document.createElement('button')
 toggle.id='sound'
 toggle.setAttribute('aria-label','Sound effects')
 nav.insertBefore(toggle,nav.querySelector('#reset'))
 function label(){
  toggle.title=enabled?'Mute sounds':'Turn on sounds'
  toggle.setAttribute('aria-pressed',String(enabled))
  toggle.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="'+(enabled?'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>'
 }
 label()
 function build(){
  ctx=new Audio()
  const audio=ctx
  started=audio.state==='running'
  audio.onstatechange=()=>{
   if(ctx!==audio)return
   if(audio.state==='running')started=true
   else if(started&&!away&&!stalled)recover()
  }
  lastCue.clear()
  bus=ctx.createGain()
  bus.gain.value=.62
  bus.connect(ctx.destination)
  samples=cardSounds(ctx,bus)
  // Load only clips the table actually uses. A fast click during the
  // lobby must not start a full deck of downloads ahead of the player's hand.
  noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.16),ctx.sampleRate)
  const data=noise.getChannelData(0)
  let seed=23
  for(let i=0;i<data.length;i++){
   seed=seed*16807%2147483647
   data[i]=seed/1073741824-1
  }
 }
 // Let players retry audio on a fresh gesture without leaving a game.
 const test=document.createElement('button')
 test.id='testSound'
 test.textContent='Test sound'
 test.setAttribute('aria-live','polite')
 toggle.after(test)
 let reset
 test.onclick=()=>{
  if(!enabled){toggle.click();return}
  if(ctx&&ctx.state!=='running')retire()
  unlock()
  play('preview')
  clearTimeout(reset)
  reset=setTimeout(()=>{
   test.textContent=ctx?.state==='running'?'Play again':'Retry sound'
  },450)
 }
 // WebKit can report "running" after a phone interruption while its
 // audio clock is frozen. Test the clock once on return, not every frame.
 let probe,stalled=false,away=false,started=false
 function retire(){
  clearTimeout(probe)
  stalled=false
  ctx.onstatechange=null
  samples?.stop()
  bus?.disconnect()
  if(ctx.state!=='closed')ctx.close().catch(()=>{})
  ctx=bus=samples=noise=null
 }
 function wake(){
  if(!enabled||!ctx||away||document.hidden||ctx.state==='running'||ctx.state==='closed')return
  ctx.resume().catch(()=>{})
 }
 function recover(){
  if(!enabled||!ctx||away||document.hidden)return
  wake()
  const audio=ctx,time=audio.currentTime
  clearTimeout(probe)
  probe=setTimeout(()=>{
   if(!enabled||away||document.hidden||audio!==ctx)return
   stalled=audio.state!=='running'||audio.currentTime<=time
   if(!stalled){started=true;return}
   // A previously unlocked output can die while we are away. Try once
   // without waiting for the player's turn. If autoplay blocks the new
   // graph, the next gesture resumes it instead of starting a retry loop.
   if(started)unlock()
  },350)
 }
 function unlock(){
  if(!enabled||document.hidden)return
  try{
   if(ctx&&(stalled||ctx.state==='interrupted'||ctx.state==='closed'))retire()
   if(!ctx)build()
   wake()
  }catch{
   // An unavailable output is temporary. Keep the user's sound preference.
   if(ctx)retire()
  }
 }
 function background(){
  if(away)return
  away=true
  clearTimeout(probe)
  samples?.stop()
  // An advancing clock does not guarantee an audible route on iOS.
  // Release the route while hidden and reacquire it on return.
  if(ctx?.state==='running'){
   started=true
   ctx.suspend().catch(()=>{})
  }
 }
 function foreground(){
  if(document.hidden)return
  away=false
  recover()
 }
 for(const type of ['click','pointerdown','touchend','keydown'])
  document.addEventListener(type,unlock,{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>document.hidden?background():foreground())
 window.addEventListener('pagehide',background)
 window.addEventListener('pageshow',foreground)
 window.addEventListener('focus',recover)
 function voice(source,t,volume,life){
  const envelope=ctx.createGain()
  envelope.gain.setValueAtTime(0,t)
  envelope.gain.linearRampToValueAtTime(volume,t+.006)
  envelope.gain.exponentialRampToValueAtTime(.0001,t+life)
  source.connect(envelope)
  envelope.connect(bus)
 }
 function play(effect){
  if(!enabled||!ctx||!bus||document.hidden)return
  wake()
  const when=ctx.currentTime+.005
  // Multi-card draws and simultaneous score changes get one cue per burst.
  if(spacing[effect]){
   if(when-lastCue.get(effect)<spacing[effect])return
   lastCue.set(effect,when)
  }
  function note(hz,offset=0,life=.32,volume=.13,end=hz,type='sine'){
   const osc=ctx.createOscillator(),t=when+offset
   osc.type=type
   osc.frequency.setValueAtTime(hz,t)
   osc.frequency.exponentialRampToValueAtTime(end,t+life*.7)
   voice(osc,t,volume,life)
   osc.start(t);osc.stop(t+life+.01)
  }
  function bell(hz,offset){
   note(hz,offset,.43,.13)
   note(hz*2.01,offset,.14,.032)
  }
  function brush(from=4500,to=720,life=.155,level=.18,offset=0){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
   const t=when+offset
   src.buffer=noise;filter.type='bandpass';filter.Q.value=.8
   filter.frequency.setValueAtTime(from,t)
   filter.frequency.exponentialRampToValueAtTime(to,t+life*.78)
   src.connect(filter);voice(filter,t,level,life);src.start(t,0,life)
  }
  switch(effect){
   case 'preview':bell(587.33,0);bell(880,.115);break
   case 'turn':
    // A quick rising pickup with a longer, brighter landing on the octave.
    note(587.33,0,.22,.19)
    note(880,.088,.25,.16)
    note(1174.66,.195,.53,.18)
    note(2349.32,.195,.13,.035)
    break
   case 'respond':bell(740,0);bell(587.33,.1);break
   case 'attacksLive':
    // Quick sword sweep, then a bright two-note strike.
    brush(950,6900,.17,.16)
    note(175,.105,.19,.18,82)
    note(659.25,.11,.32,.12)
    note(1318.51,.11,.48,.082)
    note(987.77,.195,.41,.098)
    break
   case 'optimization':
    // Two drum strokes, a rising fifth, then a broad G major title hit.
    // Double the bass an octave up so the impact carries on phone speakers.
    for(const t of [0,.18]){
     note(188,t,.31,.22,67)
     brush(1300,330,.12,.09,t)
    }
    for(const [k,hz] of [196,293.66,392].entries()){
     brush(1050,6200,.15,.08,k*.115)
     note(hz,k*.115,.42,.095,hz,'triangle')
    }
    brush(6900,1800,.16,.13,.42)
    note(220,.42,.54,.27,61)
    for(const [k,hz] of [98,196,293.66,392,493.88,587.33,783.99].entries()){
     note(hz,.42+k*.014,1.6-k*.08,.145-k*.013,hz,k<3?'triangle':'sine')
    }
    note(1567.98,.56,1.06,.043)
    break
   case 'shuffle':
    for(const t of [0,.065,.128,.194,.255,.32])brush(1950,5400,.07,.08,t)
    break
   case 'draw':brush(1500,6800,.12,.14);brush(4700,2900,.048,.056,.04);break
   case 'pickup':brush(3100,7600,.063,.10);note(295,.008,.06,.052,510);break
   case 'pass':brush(1300,530,.14,.12);note(265,0,.084,.055,178);break
   case 'discard':brush(5900,520,.15,.15);note(142,.086,.085,.125,72);break
   case 'play':
   case 'card':brush();note(195,.045,.1,.16,77);break
   // A muted mallet rising through D major pentatonic. Keep each
   // landing shorter than the fastest 200 ms count interval.
   case 'count0':case 'count1':case 'count2':
   case 'count3':case 'count4':case 'count5':{
    const hz=[293.66,329.63,369.99,440,493.88,587.33][effect[5]]
    brush(2600,850,.046,.035)
    note(hz,0,.175,.061)
    note(hz*2,.002,.077,.016)
    break
   }
   case 'countBonus':
    note(740,0,.135,.072)
    note(880,.045,.205,.075)
    break
   case 'countDouble':
    note(293.66,0,.24,.11)
    note(587.33,0,.18,.082)
    note(880,.034,.2,.077)
    note(1174.66,.07,.24,.075)
    break
   case 'countBank':
    note(146.83,0,.36,.12)
    note(440,0,.245,.085)
    note(740,.045,.27,.077)
    note(1174.66,.095,.37,.084)
    note(2349.32,.095,.116,.015)
    break
   case 'score':
    note(659.25,0,.24,.071)
    note(987.77,.065,.36,.074)
    note(1980,.065,.11,.016)
    break
   case 'steal':brush();note(540,0,.21,.1,215,'triangle');break
   case 'block':note(170,0,.14,.18,84);bell(987.77,.018);note(1490,.02,.15,.048);break
   case 'tick':note(770,0,.055,.064);break
   case 'time':bell(659,0);bell(440,.1);break
   case 'guessHit':note(180,0,.16,.14,85);bell(659.25,.025);bell(987.77,.115);break
   case 'guessMiss':note(270,0,.21,.12,175,'triangle');note(175,.115,.23,.13,95);break
   case 'rally':note(395,0,.105,.12,222);break
   case 'win':[440,587.33,740,880,1174.66].forEach((f,i)=>bell(f,i*.096));break
   case 'finish':bell(440,0);bell(369.99,.16);bell(293.66,.32);break
  }
 }
 toggle.onclick=()=>{
  enabled=!enabled
  if(!enabled)samples?.stop()
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  label()
  if(enabled)unlock()
  if(bus)bus.gain.setTargetAtTime(enabled?.62:0,ctx.currentTime,.008)
  if(enabled)play('preview')
 }
 function countCard(id){
  if(!enabled||!samples||document.hidden||!Number.isInteger(id)||!getCard(id))return
  wake()
  // Stacks and growth states share their base card’s recording.
  return samples.play(soundFor(id),true)
 }
 function mow(){
  if(!enabled||!samples||document.hidden)return
  wake()
  return samples.mow()
 }
 function playCard(id){
  if(!enabled||!samples||document.hidden)return
  wake()
  samples.play(soundFor(id)).then(ok=>{if(ok===false)play('card')})
 }
 return {play,playCard,mow,countCard,stopCount:()=>samples?.stopCount(),action(events){
  // A gift or stolen card never triggers the sound of its play power.
  const played=events.find(e=>e.card&&(e.msg.startsWith('played ')||e.blocked!=null))
  if(events.some(e=>e.eat!=null&&e.meal>0))return playCard(DINER)
  if(played)return soundFor(played.card.id)===DINER?play('card'):playCard(played.card.id)
  const messages=events.map(e=>e.msg)
  if(messages.some(s=>s.startsWith('blocked ')||s.includes(' to block ')))play('block')
  else if(messages.some(s=>/^(stole|removed|detained|replaced) /.test(s)))play('steal')
  else if(messages.some(s=>s.startsWith('threw ')))play('rally')
  else if(events.some(e=>e.old!=null||e.msg.startsWith('discarded ')))play('discard')
  else if(messages.some(s=>/^(recovered |inspected |asked for |received a card )/.test(s)))play('pickup')
  else if(messages.some(s=>/^(passed |skipped |kept the (?:lineup|team))/.test(s)))play('pass')
  else if(events.some(e=>e.swap||e.msg.startsWith('rearranged ')))play('card')
  else if(events.some(e=>e.card))play('card')
 }}
}
