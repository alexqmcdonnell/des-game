// Render the six upright texture faces per edition from approved Des originals.
// node packaging/edition.cjs [destination]   (Playwright and Chromium)
const {chromium}=require('playwright')
const {mkdirSync,existsSync,writeFileSync}=require('node:fs')
const {resolve,join}=require('node:path')

const root=resolve(__dirname,'..')
const output=resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||join(root,'../box-variations'))
const legacy=process.argv.includes('--72')
const press90=process.argv.includes('--print90')
if(press90&&legacy)throw Error('Choose one box size')
const depth=press90?386:310
const count=legacy?72:90
const editions=[
 // Name, ink, paper, highlight, accent and the six roles on the front.
 ['premiere','#081c34','#fff2d6','#71e3e8','#ff785c',[8,1,0,4,13,7]],
 ['shortstack','#40172a','#fff4db','#ffda88','#ff8766',[13,8,6,0,1,4]],
 ['headliner','#1a1240','#fff4df','#84f6fc','#fc91c0',[1,7,0,8,13,6]],
 ['finishline','#081d40','#fff9e7','#ffc76a','#95edff',[6,7,8,1,0,4]],
 ['spotlight','#171c3b','#fff8df','#ffca67','#ff8e71',[7,4,0,1,13,6]],
 ['overtime','#0c2038','#fffae2','#91f3ff','#ff775d',[4,8,6,13,0,7]],
 ['grandstand','#171931','#fff5df','#ffcd70','#8cf7ff',[6,1,4,13,7,8]]
]
const allowed=[0,1,4,6,7,8,13]
if(approvedTeams().size!==7)throw Error('Each permitted role must sit out once')
function approvedTeams(){
 return new Set(editions.map(e=>{
  if(new Set(e[5]).size!==6||!e[5].every(id=>allowed.includes(id)))throw Error(e[0]+' has an invalid team')
  return allowed.find(id=>!e[5].includes(id))
 }))
}
let frame,medal,rosette
// Optical centre, eye line and top of hat on the 265 × 371 proof, then
// preferred magnification. Eye anchors keep the spines and back in register.
const portraits=[
 [144,125,59,1.65], [143,125,63,1.67], [72,92,75,4.45], [181,112,58,1.9],
 [109,137,61,1.50], [84,129,68,1.83], [94,130,63,1.75], [159,143,90,1.83],
 [90,113,75,2.97], [144,115,66,1.55], [128,133,68,2.32], [130,87,24,1.85],
 [150,149,70,1.75], [83,108,38,1.75], [91,144,62,1.68], [132,128,58,1.87],
 [137,130,92,2.3], [146,123,91,1.74], [113,55,22,2.4], [52,107,85,4.1]
]
const assets=new Map()
function source(path){
 const u='http://localhost/'+path
 assets.set(u,join(root,path))
 return u
}
const path=(d,fill,stroke='none',sw=0)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const group=(transform,s)=>`<g transform="${transform}">${s}</g>`
const type=(s,x,y,size,width,fill,font='Bungee')=>`<text font-family="${font}" font-size="${size}" fill="${fill}" x="${x}" y="${y}" text-anchor="middle" ${width?'textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':''}>${s}</text>`
const art=(href,x,y,w,h)=>`<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`
const crop=(id,d,inside)=>`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inside}</g>`
const gradient=(id,c,d,opacity=1)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${d}"/></linearGradient>`
const shaded=(s,ink,w)=>`<g stroke="${ink}" stroke-width="${w}" paint-order="stroke fill">${s}</g>`
function panels([slug,ink,paper,accent,pop,cast]){
 const hero=source('artwork/posters/headliner.png')
 const ensemble=portraits.slice(0,legacy?16:20).map((_,id)=>id).filter(id=>!cast.includes(id))
 if(cast&&(cast.length!==6||ensemble.length!==(legacy?10:14)))throw Error('Invalid cast for '+slug)
 // Clip the remaining roles into angled comic panels. Keep art upright
 // on both spines, even though the spine titles read in opposite directions.
 function cameo(k,x,y,w,h){
  const id=ensemble[k],[centre,eyes,hat,zoom]=portraits[id]
  const eyeLine=h*(id===18 ? .27 : .315)
  // Fill beneath the eyes on the tall side panels. Leave a little sky
  // over each hat, even on the shorter rear panels.
  const fit=Math.max(w/265,(h-eyeLine)/(371-eyes),eyeLine/eyes)
  const scale=Math.max(fit,Math.min(w*zoom/265,(eyeLine-10)/(eyes-hat)))
  const width=265*scale
  const px=x+Math.max(w-width,Math.min(0,w/2-scale*centre))
  const py=y+eyeLine-scale*eyes
  const d=`M${x+19} ${y}h${w-19}v${h-19}l-19 19h${19-w}v${19-h}Z`
  return crop('portrait'+id,d,art(source('dream/'+id+'.webp'),px,py,width,width*1.4))+path(d,'none',accent,4)
 }
 const rim=(x,y,w,h,scale=1)=>group(`translate(${x} ${y})`,frame(w,h,{scale}))
 const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" stroke-linejoin="round">
 <defs>${gradient('fade',ink,ink,0)+gradient('ice',paper,accent)}</defs>${rect(0,0,w,h,ink)+s}</svg>`
 // Match the printed edges, compensating for Bungee's different side bearings.
 const wordmark=(x,y,w,size,sub,gap,colour=accent)=>
   type('DES',x-w*.007,y,size,w*1.055,paper)+
   type('OF ALL TRADES',x-w*.001,y+gap+.74*sub,sub,w*1.013,colour)
 // The supporting covers use the same six illustrations as their cards.
 // Reverse the layout on alternate editions without mirroring a face or prop.
 function comic(){
  const reverse=['shortstack','finishline','grandstand'].includes(slug)
  const panels=[
   [[55,58],[413,58],[353,526],[55,483]],
   [[424,58],[719,58],[719,264],[395,293]],
   [[394,305],[719,276],[719,483],[365,526]],
   [[55,495],[266,525],[237,832],[55,832]],
   [[278,526],[354,538],[487,522],[513,832],[249,832]],
   [[499,521],[719,495],[719,832],[525,832]]
  ]
  const artPanels=panels.map((pts,k)=>{
   const id=cast[k],[center,eyes,hat]=portraits[id]
   const points=pts.map(([x,y])=>[reverse?774-x:x,y])
   const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
   const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
   const d='M'+points.map(p=>p.join(' ')).join('L')+'Z'
   const eyeLine=h*(k===0 ? .37 : k<3 ? .50 : .38)
   const scale=Math.max(w/265,(h-eyeLine)/(371-eyes),eyeLine/eyes,
    Math.min(w*(k===0?1.15:1.45)/265,(eyeLine-44)/(eyes-hat)))
   const left=x+Math.max(w-265*scale,Math.min(0,w/2-scale*center))
   return crop('cast'+id,d,art(source('dream/'+id+'.webp'),left,y+eyeLine-eyes*scale,265*scale,371*scale))+path(d,'none',accent,3)
  }).join('')
  return artPanels+rect(51,712,672,124,'url(#fade)')
 }
 function front(){
   // Keep the art on a smaller, undistorted stage. Darken the edge of the
   // night sky so the narrow engraved border never crosses a face or prop.
   const width=press90?620:slug==='premiere'?662:674
   const margin=(774-width)/2
   const y=press90?158:slug==='premiere'?78:67
   const poster=`<defs>
     <linearGradient id="softedge"><stop stop-color="black"/><stop offset=".032" stop-color="white"/><stop offset=".968" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
     <linearGradient id="horizon" x2="0" y2="1"><stop stop-color="black"/><stop offset=".026" stop-color="white"/><stop offset=".75" stop-color="white"/><stop offset=".91" stop-color="black"/></linearGradient>
     <mask id="stage">${rect(margin,y,width,width*1.4,'url(#softedge)')}</mask><mask id="sky">${rect(margin,y,width,width*1.4,'url(#horizon)')}</mask></defs>
     <g mask="url(#sky)"><g mask="url(#stage)"><image href="${hero}" x="${margin}" y="${y}" width="${width}" height="${width*1.4}" preserveAspectRatio="xMidYMin slice"/></g></g>`
   const mark=wordmark(387,943,350,184,52,15,'url(#ice)')
   // Place the six emblems above the horizontal guide on the 90-card die.
   const icons=cast.map((id,k)=>press90?medal(id,147+96*k,84,32):medal(id,k<3?78+48*k:600+48*(k-3),876,22)).join('')
   return (slug==='headliner'?poster:comic())+shaded(mark,ink,11)+icons+rim(25,25,724,1022,1.04)
 }
 const title=()=>wordmark(387,190,184,80,30,6)+path('M68 173H269M505 173H706','none',accent,2)
 const lead=slug==='headliner'
 const figures=(y)=>type('2–6 Players',lead?233:218,y,36,246,paper)+
    type(count+' Cards',lead?560:551,y,36,207,paper)+(lead?'':rosette(387,y-13,20))
 const lines=[
  'Des is a man of many talents.',
  'But what is the optimal',
  'combination of his skills?',
  'DJ, diagnose, and defend your way',
  'to total Des optimization.'
 ]
 function back(){
  const people=legacy?repeat(4,k=>cameo(k,66+164*k,235,150,253)+medal(ensemble[k],141+164*k,486,42)):
    repeat(6,k=>cameo(k,66+109*k,230,98,250)+medal(ensemble[k],115+109*k,480,36))
  // Share one size, colour and weight across both paragraphs.
  const body=lines.map((s,i)=>type(s,387,588+49*i+(i>=3?21:0),38,0,paper,'Bitter')).join('')
  const div=lead?path('M110 858H664','none',accent,2):
    path('M110 858H349M425 858H664','none',accent,2)+rosette(387,858,24)
  return rim(25,98,724,949)+title()+people+body+div+figures(926)+type('desgame.ca',387,1001,49,0,accent,'Bold')
 }
 function spine(reverse){
  const n=legacy?3:4,offset=(legacy?4:6)+(reverse?0:n)
  const bar=wordmark(0,10,149,62,26,6)+path('M-352 0H-98M98 0H352','none',accent,2)
  const clockwise=press90?reverse:!reverse
  const strip=medal(ensemble[offset+(clockwise?0:n-1)],-413,0,40)+bar+medal(ensemble[offset+(clockwise?n-1:0)],413,0,40)
  return group(`translate(${reverse?depth-83:83} 536) rotate(${clockwise?90:-90})`,strip)+
    repeat(n,k=>cameo(k+offset,reverse?40:126,44+993/n*k,depth-166,993/n-13))+rim(21,21,depth-42,1030,.75)
 }
 function lid(bottom){
  if(bottom&&lead)return '' // Solid ink across the base and tuck flap.
  const cap=bottom?type(slug,387,151,73,447,accent)+type(count+' Cards',387,224,42,236,paper):
    wordmark(387,196,330,175,50,14)
  const contents=cap+medal(cast[bottom?2:0],104,120,48)+medal(cast[bottom?3:1],670,120,48)
  return rim(24,24,726,depth-48)+(press90?group(`translate(0 ${(depth-310)/2})`,contents):contents)
 }
 return {front:svg(774,1072,front()),back:svg(774,1072,back()),left:svg(depth,1072,spine(true)),right:svg(depth,1072,spine(false)),top:svg(774,depth,lid(false)),bottom:svg(774,depth,lid(true))}
}
async function run(){
 ;({frame,medal,rosette}=await import('./lattice-trim.mjs'))
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
 try{
  const page=await browser.newPage({viewport:{width:774,height:1072}})
  await page.route('http://localhost/**',route=>route.fulfill({path:assets.get(route.request().url()),headers:{'Access-Control-Allow-Origin':'*'}}))
  const style='<style>body{margin:0}svg{display:block}'+[['Bungee','title/bungee'],['Bitter','body/bitter'],['Bold','body/bitter-bold']].map(([name,file])=>'@font-face{font-family:'+name+';src:url("'+source('fonts/samples/'+file+'.woff2')+'")}').join('')+'</style>'
  for(const edition of editions){
   if(process.env.EDITION&&process.env.EDITION!==edition[0])continue
   const dir=join(output,edition[0])
   mkdirSync(dir,{recursive:true})
   writeFileSync(join(dir,'count.json'),JSON.stringify(count))
   if(edition[5])writeFileSync(join(dir,'cast.json'),JSON.stringify(edition[5]))
   for(const [name,svg] of Object.entries(panels(edition))){
    await page.setContent(style+svg)
    await page.evaluate(async face=>{
     await Promise.all([...document.querySelectorAll('image')].map(im=>im.decode()))
     await document.fonts.ready
     if([...document.fonts].some(font=>font.status==='error'))throw Error('Missing font')
     if(face==='back'){
      const url=document.querySelector('text[font-family=Bold]').getBBox()
      if(url.y+url.height>1026||url.y<932)throw Error('Website address outside back cover safe area')
      const copy=[...document.querySelectorAll('text[font-family="Bitter"]')]
      if(copy.length!==5||copy.some(node=>{
       const b=node.getBBox()
       return b.x<70||b.x+b.width>704||b.y<530||b.y+b.height>832
      }))throw Error('Check the back description against the trim and artwork')
     }
    },name)
    await page.locator('body > svg').screenshot({path:join(dir,name+'.png')})
   }
  }
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
