// Exercise the browser's actual Web Audio graph. Simulate a frozen iOS
// rendering clock only after testing ordinary suspension and page restore.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  await p.addInitScript(()=>{
   localStorage.setItem('des.tour.v1','done')
   window.graphs=[]
   const Audio=window.AudioContext
   window.AudioContext=class extends Audio{
    constructor(){super();graphs.push(this)}
    get currentTime(){return this.stuck?1:super.currentTime}
    resume(){return this.blocked?Promise.resolve():super.resume()}
   }
  })
  await p.goto(new URL('index.html?players=4',process.argv[2]||'http://127.0.0.1:4180/').href)
  await p.tap('.qsStart')
  await p.waitForFunction(()=>graphs.at(-1)?.state==='running')
  await p.evaluate(async()=>{
   const a=graphs.at(-1)
   window.dispatchEvent(new Event('pagehide'))
   await a.suspend()
   window.dispatchEvent(new Event('pageshow'))
  })
  await p.waitForFunction(()=>graphs.at(-1).state==='running')
  await p.waitForTimeout(550)
  assert.equal(await p.evaluate(()=>graphs.length),1)
  // A tab can lose its output route without the audio clock stopping.
  // Reopen the route even if the browser left the graph running.
  await p.evaluate(()=>{
   const a=graphs.at(-1),suspend=a.suspend.bind(a)
   window.cycles=0
   a.suspend=()=>{window.cycles++;return suspend()}
   window.dispatchEvent(new Event('pagehide'))
   window.dispatchEvent(new Event('pageshow'))
  })
  await p.waitForTimeout(500)
  assert.deepEqual(await p.evaluate(()=>[cycles,graphs.at(-1).state]),[1,'running'])
  for(const kind of ['stuck','blocked','closed']){
   const n=await p.evaluate(async kind=>{
    const a=graphs.at(-1)
    if(kind==='closed')await a.close()
    else{
     a[kind]=true
     if(kind==='blocked')await a.suspend()
    }
    window.dispatchEvent(new Event('focus'))
    return graphs.length
   },kind)
   // Returning players should hear other players before their next tap.
   await p.waitForFunction(n=>graphs.length===n+1&&graphs.at(-1).state==='running',n)
   await p.keyboard.press('Shift')
   await p.waitForFunction(n=>graphs.length===n+1&&graphs.at(-1).state==='running',n)
   assert.equal(await p.evaluate(()=>graphs.at(-2).state),'closed')
  }
  await p.evaluate(()=>document.querySelector('#sound').click())
  const count=await p.evaluate(async()=>{
   await graphs.at(-1).suspend()
   window.dispatchEvent(new Event('pageshow'))
   return graphs.length
  })
  await p.keyboard.press('Shift')
  await p.waitForTimeout(500)
  assert.deepEqual(await p.evaluate(()=>[graphs.length,graphs.at(-1).state,localStorage.getItem('des.dreamTeam.sound')]),[count,'suspended','off'])
  assert.deepEqual(errors,[])
  console.log('PASS resume, frozen clock, blocked resume, closed output and persistent mute')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
