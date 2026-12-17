// Short synthesized cues. Nothing to download, and no calls to the game's RNG.
export function audioControls(nav){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 const key='des.dreamTeam.sound'
 let enabled=true,ctx,bus,noise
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
 function unlock(){
  if(!enabled)return
  try{
   if(!ctx){
    ctx=new Audio()
    bus=ctx.createGain()
    bus.gain.value=.62
    bus.connect(ctx.destination)
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.16),ctx.sampleRate)
    const data=noise.getChannelData(0)
    let seed=23
    for(let i=0;i<data.length;i++){
     seed=seed*16807%2147483647
     data[i]=seed/1073741824-1
    }
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{enabled=false;label()}
 }
 document.addEventListener('click',unlock,true)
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
  const when=ctx.currentTime+.005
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
  function brush(){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
   src.buffer=noise;filter.type='bandpass';filter.Q.value=.8
   filter.frequency.setValueAtTime(4500,when)
   filter.frequency.exponentialRampToValueAtTime(720,when+.12)
   src.connect(filter);voice(filter,when,.18,.155);src.start(when)
  }
  switch(effect){
   case 'turn':bell(587.33,0);bell(880,.115);break
   case 'respond':bell(740,0);bell(587.33,.1);break
   case 'card':brush();note(195,.045,.1,.16,77);break
   case 'steal':brush();note(540,0,.21,.1,215,'triangle');break
   case 'block':note(170,0,.14,.18,84);bell(987.77,.018);note(1490,.02,.15,.048);break
   case 'tick':note(770,0,.055,.064);break
   case 'time':bell(659,0);bell(440,.1);break
   case 'rally':note(395,0,.105,.12,222);break
   case 'win':[440,587.33,740,880,1174.66].forEach((f,i)=>bell(f,i*.096));break
   case 'finish':bell(440,0);bell(369.99,.16);bell(293.66,.32);break
  }
 }
 toggle.onclick=()=>{
  enabled=!enabled
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  label()
  if(enabled)unlock()
  if(bus)bus.gain.setTargetAtTime(enabled?.62:0,ctx.currentTime,.008)
  if(enabled)play('turn')
 }
 return {play,action(events){
  const messages=events.map(e=>e.msg)
  if(messages.some(s=>s.startsWith('blocked ')||s.includes(' to block ')))play('block')
  else if(messages.some(s=>/^(stole|removed|replaced) /.test(s)))play('steal')
  else if(messages.some(s=>s.startsWith('threw ')))play('rally')
  else if(events.some(e=>e.card))play('card')
 }}
}
