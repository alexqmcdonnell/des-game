const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
 const p=await browser.newPage({viewport:{width:1600,height:1020},deviceScaleFactor:1.5})
 await p.goto('http://localhost:4175/packaging.html')
 await p.waitForSelector('article:nth-child(6)')
 await p.addStyleTag({content:'nav{display:none}header:after{content:"CARD BACKS  /  BOXES";font:600 15px system-ui;letter-spacing:2px;color:#345551}header h1{font-size:46px}h2{font-size:22px}h2 span{font-size:17px}main{margin-bottom:0}'})
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('image')].map(e=>e.decode()))})
 await p.screenshot({path:process.argv[2]||'../Des-Packaging.png',fullPage:true})
 await p.setViewportSize({width:1160,height:775})
 await p.screenshot({path:'/tmp/proofpack.jpg',scale:'css',fullPage:true})
 }finally{await browser.close()}
})()
