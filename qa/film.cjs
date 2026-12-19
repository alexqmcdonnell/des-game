// Exercise public replay snapshots in the real board styles. These deliberately
// rotate the actor away from the local seat and leave uninvolved rivals visible.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const names=['You','Ruby','Maximilian','Ren','Miles','Vera']
const base=process.argv[2]||'http://127.0.0.1:4180/'

function fixtures(score){
 const make=(actor,card,table,changes,final=false)=>{
  const stages=changes.map(([i,row])=>({i,row,old:table[i],from:score(table[i]),to:score(row)}))
  const swing=stages.reduce((sum,s)=>sum+(s.to-s.from)*(s.i===actor?1:-1),0)
  const targets=stages.slice(1).map(({i,old,row})=>({i,slot:row.findIndex((id,k)=>id!==old[k])}))
  return {actor,card,table,stages,swing,targets,...(final?{}:{slot:5}),kind:final?'swap':'attack',round:6,final}
 }
 return {
  skipper:make(2,10,[
   [15,19,5,7,17,16],[9,15,2,null,8,13],[5,16,7,4,4,null],
   [13,13,3,5,11,1],[18,17,17,1,8,9],[14,20,3,6,11,2]
  ],[[2,[5,16,7,4,4,10]],[0,[null,19,5,7,17,16]]]),
  investor:make(3,12,[
   [10,6,13,null,9,null],[0,8,2,4,1,3],[3,5,8,null,17,null],[15,1,13,null,2,null]
  ],[[3,[15,1,13,null,2,12]],[2,[3,5,null,null,17,null]],[0,[10,6,null,null,9,null]]]),
  swap:make(1,6,[[1,2,9,3,4,7],[1,2,6,3,4,5]],[[1,[6,2,1,3,4,5]]],true)
 }
}

async function layout(film,play){
 const info=await film.evaluate(el=>{
  const stage=el.querySelector('.filmStage')
  const seats=[...stage.querySelectorAll('.filmSeat[data-seat]')]
  const rects=[el,stage,...seats,...el.querySelectorAll('button')].map(n=>n.getBoundingClientRect())
  const boxes=seats.map(n=>n.getBoundingClientRect())
  const outside=[]
  for(const seat of seats){
   const g=seat.querySelector('.filmGrid').getBoundingClientRect()
   for(const cell of seat.querySelectorAll('.filmGrid>div')){
    const r=cell.getBoundingClientRect()
    if(r.width<1||r.height<1||r.left<g.left-1||r.top<g.top-1||r.right>g.right+1||r.bottom>g.bottom+1)
     outside.push(seat.dataset.seat)
   }
  }
  const actor=stage.querySelector('.filmActor')
  return {
   actor:Number((actor.matches('[data-seat]')?actor:actor.querySelector('[data-seat]')).dataset.seat),
   rivals:[...stage.querySelectorAll('.filmRivals .filmSeat')].map(n=>Number(n.dataset.seat)),
   count:seats.length,outside,
   centered:Math.abs(boxes[0].top+boxes.at(-1).bottom-stage.getBoundingClientRect().top-stage.getBoundingClientRect().bottom)<3,
   tall:seats.some(seat=>seat.offsetHeight>seat.offsetWidth+36),
   clipped:rects.filter(r=>r.width<1||r.height<1||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1),
   overlap:boxes.some((b,k)=>boxes.slice(0,k).some(a=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)),
   overflow:[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]
  }
 })
 const n=play.table.length
 assert.equal(info.count,n)
 assert(info.centered,'Keep both teams centered in the shot')
 assert(!info.tall,'Excess space above or below the cards')
 assert.equal(info.actor,play.actor)
 assert.deepEqual(info.rivals,Array.from({length:n-1},(_,k)=>(play.actor+k+1)%n))
 assert.deepEqual(info.clipped,[])
 assert.deepEqual(info.outside,[],'Cards overflow the grid in seats '+info.outside.join(', '))
 assert(!info.overlap,'Team boards overlap')
 assert(info.overflow.every(v=>v<=1),'Replay overflows by '+info.overflow.join(' × '))
}

;(async()=>{
 const {score,RULES,getCard}=await import('../lineup.mjs')
 const examples=fixtures(score)
 assert.deepEqual(Object.values(examples).map(v=>v.swing),[9,6,2])
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,reduce,scenario] of [
   [320,568,true,'skipper'],[390,844,false,'skipper'],[844,390,true,'investor'],
   [390,844,false,'investor'],[375,932,true,'investor'],[1280,800,false,'swap']
  ]){
   const play=examples[scenario],touch=width<1000
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:reduce?'reduce':'no-preference'})
   p.setDefaultTimeout(13000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(new URL('index.html',base).href)
   await p.evaluate(()=>document.fonts.ready)
   const prior=await p.evaluate(async({play,names,rules})=>{
    const {playFilm}=await import('./play-film.mjs')
    const {playerIcon}=await import('./faces.mjs')
    window.motions=0
    const animate=Element.prototype.animate
    Element.prototype.animate=function(...args){
     if(this.closest('.filmStage'))window.motions++
     return animate.apply(this,args)
    }
    playFilm(play,i=>names[i],playerIcon,null,rules)
    const film=document.querySelector('.playFilm')
    window.beats=[]
    const hud=film.querySelector('.filmScore')
    new MutationObserver(()=>{
     const delta=hud.querySelector('strong')
     if(delta)window.beats.push([hud.firstElementChild.textContent,delta.textContent])
    }).observe(hud,{childList:true})
    return [...film.querySelectorAll('.filmSeat')].sort((a,b)=>a.dataset.seat-b.dataset.seat)
     .map(s=>Array.from(s.querySelectorAll('.filmGrid>div'),cell=>cell.querySelector('img')?.alt??null))
   },{play,names,rules:RULES})
   assert.deepEqual(prior,play.table.map(row=>row.map(id=>id==null?null:getCard(id).name.replace(/ Des$/,''))))
   const film=p.locator('.playFilm[open]')
   const checkTotals=async end=>{
    const actual=await film.locator('.filmSeat').evaluateAll(els=>els.map(s=>[+s.dataset.seat,s.querySelector('[data-total]').textContent]).sort(([i],[j])=>i-j))
    assert.deepEqual(actual,play.table.map((r,i)=>[i,score(end?play.stages.find(s=>s.i===i)?.row??r:r)+'★']))
   }
   await checkTotals(false)
   await layout(film,play)
   await p.waitForFunction(()=>document.querySelector('.playFilm .filmScore b')?.textContent==='Point swing')
   await film.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true})
    .filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
   const beats=play.stages.map(s=>[names[s.i],(s.to>s.from?'+':'')+(s.to-s.from)+'★'])
   assert.deepEqual(await p.evaluate(()=>window.beats),[...beats,[names[play.actor],'+'+play.swing+'★']])
   assert.equal(await p.evaluate(()=>window.motions>0),!reduce)
   await checkTotals(true)
   await layout(film,play)
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/film-'+scenario+'-'+width+'.png'})
   const hit=locator=>touch?locator.tap():locator.click()
   await hit(film.getByRole('button',{name:'Replay',exact:true}))
   await checkTotals(false)
   await hit(film.getByRole('button',{name:'Close replay'}))
   await p.waitForSelector('.playFilm',{state:'detached'})
   assert.deepEqual(errors,[])
   console.log('PASS replay',scenario,width,height,reduce?'reduced':'motion')
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
