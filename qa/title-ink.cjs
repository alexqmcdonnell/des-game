// The reveal prompt and card title both contain <small>. Keep their styles independent.
// node qa/title-ink.cjs [local base URL]
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:4180/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage()
  for(const file of ['cards.html','index.html','online.html']){
   await page.goto(new URL(file,base).href)
   if(file==='cards.html')await page.waitForSelector('#deck .topline')
   else await page.evaluate(async()=>{
    const {dreamFace}=await import('./dream-face.mjs')
    const {cards}=await import('./lineup-cards.mjs')
    const reveal=document.createElement('div')
    reveal.className='spotlight teamReveal'
    reveal.innerHTML='<button class="spot"><div class="focusCards">'+
     cards.map(c=>'<div class="zoom">'+dreamFace(c,c.stars,true)+'</div>').join('')+
     '</div><small>Continue</small></button>'
    document.body.append(reveal)
   })
   const selector=(file==='cards.html'?'#deck':'.spotlight')+' .topline span'
   const titles=await page.locator(selector).evaluateAll(list=>list.map(el=>{
    const title=getComputedStyle(el),suffix=getComputedStyle(el.querySelector('small'))
    const points=getComputedStyle(el.parentElement.querySelector('b'))
    return [el.textContent,title.color,suffix.color,points.color,title.textShadow===suffix.textShadow]
   }))
   assert.equal(titles.length,16)
   for(const [name,role,des,points,shadow] of titles){
    assert.equal(role,'rgb(255, 255, 255)',file+' '+name)
    assert.equal(des,'rgb(183, 211, 234)',file+' '+name+' suffix')
    assert.equal(points,'rgb(255, 255, 255)',file+' '+name+' points')
    assert(shadow,file+' '+name+' shadow')
   }
   console.log(file,'all 16 titles have white roles and points with ice-blue suffixes')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
