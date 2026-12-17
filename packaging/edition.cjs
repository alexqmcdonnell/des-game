// Render the six upright texture faces per edition from approved Des originals.
// node packaging/edition.cjs [destination]   (Playwright and Chromium)
const {chromium}=require('playwright')
const {mkdirSync,existsSync,writeFileSync}=require('node:fs')
const {resolve,join}=require('node:path')

const root=resolve(__dirname,'..')
const output=resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||join(root,'../box-variations'))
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
// Role index → portrait midpoint and image width as a multiple of frame width.
const portraits=[
 [.54,.345,1.7],[.54,.32,1.62],[.273,.272,4.5],[.70,.315,1.9],
 [.43,.385,1.49],[.30,.33,1.86],[.36,.335,1.87],[.68,.355,1.62],
 [.328,.305,3.03],[.665,.323,1.46],[.487,.30,2.48],[.60,.318,1.69],
 [.595,.37,1.45],[.335,.278,1.64],[.373,.348,1.49],[.51,.326,1.68]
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
 const hero=source('artwork/posters/'+slug+'.png')
 const ensemble=portraits.map((_,id)=>id).filter(id=>!cast.includes(id))
 if(cast&&(cast.length!==6||ensemble.length!==10))throw Error('Invalid cast for '+slug)
 // Clip the remaining ten roles into angled comic panels. Keep art upright
 // on both spines, even though the spine titles read in opposite directions.
 function cameo(k,x,y,w,h){
  const id=ensemble[k],[cx,cy,scale]=portraits[id]
  const width=Math.max(scale*w,h/(2.8*Math.min(cy,1-cy)))
  const px=Math.max(x+w-width,Math.min(x,x+w/2-width*cx))
  const py=Math.max(y+h-width*1.4,Math.min(y,y+h/2-width*1.4*cy))
  const d=`M${x+19} ${y}h${w-19}v${h-19}l-19 19h${19-w}v${19-h}Z`
  return crop('portrait'+id,d,art(source('artwork/tall/'+id+'.png'),px,py,width,width*1.4))+path(d,'none',accent,4)
 }
 const rim=(x,y,w,h,scale=1)=>group(`translate(${x} ${y})`,frame(w,h,{scale}))
 const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" stroke-linejoin="round">
 <defs>${gradient('fade',ink,ink,0)+gradient('ice',paper,accent)}</defs>${rect(0,0,w,h,ink)+s}</svg>`
 function front(){
   // Keep the art on a smaller, undistorted stage. Darken the edge of the
   // night sky so the narrow engraved border never crosses a face or prop.
   const width=slug==='premiere'?662:674
   const margin=(774-width)/2
   const y=slug==='premiere'?78:67
   const poster=`<defs>
     <linearGradient id="softedge"><stop stop-color="black"/><stop offset=".032" stop-color="white"/><stop offset=".968" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
     <linearGradient id="horizon" x2="0" y2="1"><stop stop-color="black"/><stop offset=".026" stop-color="white"/><stop offset=".75" stop-color="white"/><stop offset=".91" stop-color="black"/></linearGradient>
     <mask id="stage">${rect(margin,y,width,width*1.4,'url(#softedge)')}</mask><mask id="sky">${rect(margin,y,width,width*1.4,'url(#horizon)')}</mask></defs>
     <g mask="url(#sky)"><g mask="url(#stage)"><image href="${hero}" x="${margin}" y="${y}" width="${width}" height="${width*1.4}" preserveAspectRatio="xMidYMin slice"/></g></g>`
   const mark=type('Des',387,912,141,323,paper)+type('of All Trades',387,999,89,635,'url(#ice)')
   const icons=cast.map((id,k)=>medal(id,k<3?82+54*k:584+54*(k-3),866,26)).join('')
   return poster+shaded(mark,ink,11)+icons+rim(25,25,724,1022,1.04)
 }
 const title=(y,w=624)=>type('Des of All Trades',387,y,60,w,paper)
 const figures=(y)=>type('2–6 Players',218,y,36,246,paper)+type('72 Cards',551,y,36,207,paper)+rosette(387,y-13,20)
 const lines=[
  'Des is a man of many talents.',
  'But what is the most optimal',
  'combination of his skills?',
  'DJ, diagnose, and defend your way',
  'to total Des optimization.'
 ]
 function back(){
  const people=repeat(4,k=>cameo(k,66+164*k,235,150,253)+medal(ensemble[k],141+164*k,486,42))
  // Share one size, colour and weight across both paragraphs.
  const body=lines.map((s,i)=>type(s,387,588+49*i+(i>=3?21:0),38,0,paper,'Bitter')).join('')
  const div=path('M110 858H349M425 858H664','none',accent,2)+rosette(387,858,24)
  return rim(25,98,724,949)+title(196)+people+body+div+figures(963)
 }
 function spine(reverse){
  const offset=reverse?4:7
  const bar=type('Des of All Trades',0,22,55,707,paper)
  const strip=medal(ensemble[offset+(reverse?2:0)],-413,0,40)+bar+medal(ensemble[offset+(reverse?0:2)],413,0,40)
  return group(`translate(${reverse?227:83} 536) rotate(${reverse?-90:90})`,strip)+
    repeat(3,k=>cameo(k+offset,reverse?40:126,44+331*k,144,318))+rim(21,21,268,1030,.75)
 }
 function lid(bottom){
  const cap=bottom?type(slug,387,151,73,447,accent)+type('72 Cards',387,224,42,236,paper):
    type('Des',387,148,106,241,paper)+type('of All Trades',387,230,69,558,accent)
  return rim(24,24,726,262)+cap+medal(cast[bottom?2:0],104,120,48)+medal(cast[bottom?3:1],670,120,48)
 }
 return {front:svg(774,1072,front()),back:svg(774,1072,back()),left:svg(310,1072,spine(true)),right:svg(310,1072,spine(false)),top:svg(774,310,lid(false)),bottom:svg(774,310,lid(true))}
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
   if(edition[5])writeFileSync(join(dir,'cast.json'),JSON.stringify(edition[5]))
   for(const [name,svg] of Object.entries(panels(edition))){
    await page.setContent(style+svg)
    await page.evaluate(async face=>{
     await Promise.all([...document.querySelectorAll('image')].map(im=>im.decode()))
     await document.fonts.ready
     if([...document.fonts].some(font=>font.status==='error'))throw Error('Missing font')
     if(face==='back'){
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
