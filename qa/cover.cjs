// The entire six-person cast must fit above or beside the title on short phones too.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',ignoreHTTPSErrors:true})
  for(const file of ['index','online']){
   await page.goto((process.argv[2]||'http://127.0.0.1:4180/')+file+'.html')
   await page.waitForSelector('.lid .cast')
   await page.evaluate(()=>Promise.all([document.fonts.ready,document.querySelector('.lid .cast').decode()]))
   for(const [width,height] of [[320,568],[390,720],[390,844],[430,932],[500,680]]){
    await page.setViewportSize({width,height})
    const shot=await page.evaluate(()=>{
     const box=s=>document.querySelector(s).getBoundingClientRect()
     const lid=box('.lid'),cast=box('.lid .cast'),logo=box('.lid .wordmark')
     if(lid.width/lid.height>1.2)return {beside:true,width:cast.width,
      clearance:logo.left-cast.left-.90*cast.width,top:cast.top-lid.top}
     return {width:cast.width,frame:lid.width,clearance:logo.top-cast.top-.67*cast.width,top:cast.top-lid.top}
    })
    console.log(file,width,height,shot)
    assert(shot.width>0&&(shot.beside||Math.abs(shot.width-shot.frame)<1))
    assert(shot.clearance>=-2&&shot.top>=-shot.width*.08)
    if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/'+file+height+'.jpg'})
   }
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
