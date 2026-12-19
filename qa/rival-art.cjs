// Replay a six-seat game while a cold close-up would still be loading.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const names=['Alex','Mia','Tom','Moe','Sam','Max'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const me of [0,1])for(const [width,height,reduce] of [[320,568,false],[390,844,false],[390,844,true],[1200,800,false]]){
   const g=table({seed:5,names})
   const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width,height},isMobile:width<700,hasTouch:width<700,reducedMotion:reduce?'reduce':'no-preference'})
   p.setDefaultTimeout(12000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   let rev=50
   await p.route('**/api/table*',r=>r.fulfill({json:{code,me,game:1,names,status:'playing',rev,snapshot:g.snapshot(me)}}))
   await p.route('**/dream/web/large/19.webp*',async r=>{
    await new Promise(resolve=>setTimeout(resolve,1100))
    await r.continue().catch(()=>{})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.waitForSelector('#board .hand .playing')
   await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/dream/web/19.webp')))
   await p.evaluate(()=>{
    window.framesSeen=[]
    window.crop=img=>{
     const style=getComputedStyle(img),card=img.closest('.fullArt')
     return [style.width,style.height,style.objectPosition,style.objectFit,style.maskImage,style.transform,
      getComputedStyle(card.querySelector('.ability')).display,getComputedStyle(card.querySelector('.topline span')).display,
      getComputedStyle(card.querySelector('.topline b')).fontSize,getComputedStyle(card,'::after').backgroundImage]
    }
    const watch=()=>{
     const face=document.querySelector('.directPlay .art19 .portrait')
     if(face){
      const back=face.closest('.zoom').querySelector('.foldBack')
      framesSeen.push({src:face.src,crop:crop(face),ready:face.naturalWidth>0,shown:!back||+getComputedStyle(back).opacity<.5})
     }
     requestAnimationFrame(watch)
    }
    watch()
   })
   g.advance(g.q.options.findIndex(o=>o.id===19))
   g.advance(0)
   rev++
   const landed=p.locator(me?'.rivals .art19 .portrait':'.pitch .yours .art19 .portrait')
   await landed.waitFor({state:'attached'})
   await p.locator('.directPlay').waitFor({state:'detached'})
   const src=await landed.evaluate(async img=>{await img.decode();return img.src})
   const frames=await p.evaluate(()=>framesSeen)
   const shown=frames.filter(f=>f.shown)
   console.log(me?'rival':'own',width,reduce?'reduced':'animated',new Set(frames.map(f=>f.src)),shown.length,'face-up frames,',shown.filter(f=>!f.ready).length,'missing artwork')
   assert.match(src,/\/dream\/web\/19\.webp\?v=/)
   if(reduce)assert.equal(frames.length,0)
   else{
    assert(shown.length&&shown.every(f=>f.ready&&f.src===src))
    const resting=await landed.evaluate(img=>crop(img))
    for(const frame of shown)assert.deepEqual(frame.crop,resting)
   }
   assert.deepEqual(errors,[])
   await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
