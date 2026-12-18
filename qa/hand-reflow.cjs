// Run against a local site on port 4180. Check all four screen edges of
// each card when a second hand layout interrupts one still in flight.
const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const p=await browser.newPage()
  await p.goto('http://127.0.0.1:4180/index.html')
  const result=await p.evaluate(async()=>{
   const {handPositions,fanHand}=await import('./table-motion.mjs')
   const root=document.createElement('main')
   document.body.replaceChildren(root)
   const hand=[{id:1},{id:1}]
   const show=(x,y,w,a)=>root.innerHTML='<div class="hand">'+hand.map((_,i)=>'<div data-hand="'+i+'" style="position:fixed;left:'+(x+i*w)+'px;top:'+y+'px;width:'+w+'px;height:'+w*1.4+'px;rotate:'+a+'deg;transform-origin:50% 86%"></div>').join('')+'</div>'
   const read=()=>handPositions(root,hand)
   const move=(x,y,w,a)=>{
     const old=read()
     show(x,y,w,a)
     fanHand(root,{hand},old)
     const next=root.getAnimations({subtree:true})
     if(next.length!==hand.length)throw Error('Missing hand flights')
     for(const anim of next){anim.pause();anim.currentTime=0}
     const fresh=read()
     return old.map(({rect},i)=>Math.max(...['left','top','right','bottom'].map(key=>Math.abs(rect[key]-fresh[i].rect[key]))))
   }
   show(200,100,180,6)
   const first=move(20,500,70,-3)
   const prev=root.getAnimations({subtree:true})
   for(const anim of prev)anim.currentTime=63
   const second=move(50,180,140,-8)
   return {first,second,cancel:prev.every(a=>a.playState==='idle')}
  })
  console.log(result);assert([...result.first,...result.second].every(x=>x<1)&&result.cancel)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!document.getAnimations().some(a=>a.id==='hand-reflow'),null,{timeout:3000})
  console.log('PASS reflow continuity, interruption and reduced motion')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
