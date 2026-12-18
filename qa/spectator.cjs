// node qa/spectator.cjs [base URL] [viewport width]
// Step through a real Audit and a bot Rally, including the winning point.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {existsSync}=require('node:fs')

async function checkPrivacy(){
 const {spectator}=await import('../spectator.mjs')
 const who=i=>['You','Ruby','Miles','Vera'][i]
 const lastThrow={i:3,msg:'threw Rock against Miles’s Paper. Miles won the point. 0–1.'}
 const q={type:'rps',c:8,i:3,j:2,turn:3,wins:[0,0],lastThrow,lastEvent:{i:3,msg:'played Pickle Des.'}}
 assert(!spectator(q,who).includes('<svg'),'Previous Rally signs carried over')
 assert.equal(spectator({...q,i:0},who),'')
 assert.equal(spectator({...q,j:0},who),'')
 const tied={...q,lastEvent:{i:3,msg:'threw Paper against Miles’s Paper. Tie. 0–0.'}}
 assert.match(spectator(tied,who),/Tie/)
 assert.equal(spectator({...tied,pending:2},who),spectator({...tied,pending:1},who))
 const audit={type:'guess',i:2,target:3,players:4}
 assert.match(spectator(audit,who),/3 of 3/)
 assert.equal(spectator({...audit,i:0},who),'')
}

async function play(browser){
 const width=Number(process.argv[3]||390),touch=width<1000
 const p=await browser.newPage({viewport:{width,height:width===320?568:844},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
 const errors=[],audits=[],scores=[],positions=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(8000)
 await p.addInitScript(()=>{
  const original=Math.random
  Math.random=()=>{Math.random=original;return 10007/4294967296}
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Step');localStorage.setItem('des.qa','1')
 })
 const url=new URL(process.argv[2]||'http://127.0.0.1:4180/')
 url.searchParams.set('players','4')
 await p.goto(url.href)
 const hit=s=>touch?p.tap(s):p.click(s)
 await hit('.qsStart')
 // Finish the peaceful opening. In round two Ruby uses Audit and
 // Vera challenges Miles, leaving the local player a spectator.
 await hit('.hand .art0')
 await hit('dialog[open][data-kind=read] [data-play-card]')
 await hit('.yours [data-slot="0"] button')
 await hit('.spotlight button')
 await p.locator('.spotlight').waitFor({state:'detached'})
 await hit('#jump')
 await hit('.hand .art14')
 await hit('dialog[open][data-kind=read] [data-play-card]')
 await hit('.yours [data-slot="1"] button')
 for(let n=0;n<38;n++){
  if(await p.locator('.spotlight').count()){
   await hit('.spotlight button')
   await p.locator('.spotlight').waitFor({state:'detached'})
  }
  assert.deepEqual(errors,[])
  const board=p.locator('.spectator')
  if(await board.count()){
   const state=await board.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=document.querySelector('.botMoves').getBoundingClientRect()
    return {
     position:b.top-a.top,
     text:el.textContent.replace(/\s+/g,' ').trim(),
     clips:el.scrollWidth>el.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1,
     overlaps:a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top,
     lit:el.querySelectorAll('.watchTrack .lit').length,
     sides:[...el.querySelectorAll('.watchSide')].map(s=>s.textContent.trim()),
     signs:el.querySelectorAll('.watchSign svg').length
    }
   })
   assert(!state.clips&&!state.overlaps,JSON.stringify(state))
   if(state.lit){
    audits.push(state.text)
    assert.equal(state.lit,audits.length)
   }else{
    assert.match(state.sides[0],/^Vera/)
    assert.match(state.sides[1],/^Miles/)
    assert.equal(state.signs,scores.length<2?0:2)
    scores.push(state.text)
    positions.push(state.position)
    if(state.text.includes('wins'))break
   }
  }
  await hit('#step')
 }
 assert.deepEqual(audits,['Ruby’s Audit Checking you 1 of 3','Ruby’s Audit Checking Miles 2 of 3','Ruby’s Audit Checking Vera 3 of 3'])
 assert.equal(scores.length,7)
 assert(Math.max(...positions)-Math.min(...positions)<1,'Controls shifted between throws')
 for(let n=0;n<6;n+=2)assert.equal(scores[n],scores[n+1],'Score shifted before a pair was complete')
 assert.match(scores[2],/Vera 0\s*Rock.*Miles 1\s*Paper/)
 assert.match(scores[4],/Vera 1\s*Rock.*Miles 1\s*Scissors/)
 assert.match(scores[6],/Miles wins.*Vera 1\s*Scissors.*Miles 2\s*Rock/)
 await hit('#jump')
 assert.equal(await p.locator('.spectator').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS',width,'Audit, stable sides, secret throws, final point and handoff')
}
;(async()=>{
 await checkPrivacy()
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{await play(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
