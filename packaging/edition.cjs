// Render the six upright texture faces per edition from approved Des originals.
// node packaging/edition.cjs [destination]   (Playwright and Chromium)
const {chromium}=require('playwright')
const {mkdirSync,existsSync}=require('node:fs')
const {resolve,join}=require('node:path')

const root=resolve(__dirname,'..')
const output=resolve(process.argv[2]||join(root,'../box-variations'))
const editions=[
 ['feature','#031637','#fff8e2','#6eeaff','#ff4939'],
 ['passport','#053e35','#fff4d0','#e9b55e','#943622'],
 ['marquee','#1b1522','#ffefd0','#ff4133','#ffd15d']
]
const assets=new Map()
function source(path){
 const u='http://localhost/'+path
 assets.set(u,join(root,path))
 return u
}
const hero=source('artwork/posters/premiere.png')
const faces=[2,3,5,7,8,9,11,12,14,15]
const centers=[[.32,.30],[.71,.31],[.29,.42],[.55,.32],[.36,.37],[.63,.35],[.59,.35],[.55,.35],[.39,.35],[.44,.35]]
const path=(d,fill,stroke='none',sw=0)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const group=(transform,s)=>`<g transform="${transform}">${s}</g>`
const type=(s,x,y,size,width,fill,font='Bungee')=>`<text font-family="${font}" font-size="${size}" fill="${fill}" x="${x}" y="${y}" text-anchor="middle" ${width?'textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':''}>${s}</text>`
const art=(href,x,y,w,h)=>`<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`
const crop=(id,d,inside)=>`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inside}</g>`
const gradient=(id,c,d,opacity=1)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${d}"/></linearGradient>`
const shaded=(s,ink,w)=>`<g stroke="${ink}" stroke-width="${w}" paint-order="stroke fill">${s}</g>`
function panels([slug,ink,paper,accent,pop]){
 const film=slug==='feature',classic=slug==='passport'
 const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" stroke-linejoin="round">
 <defs>${gradient('fade',ink,ink,0)+gradient('ice',paper,accent)}</defs>${rect(0,0,w,h,ink)+s}</svg>`
 function portrait(k,x,y,r){
  const [cx,cy]=centers[k]
  const w=r*(k===0?3.35:k===4?4.5:2.5)
  const frame=classic?`M${x-r} ${y}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0`:
    film?`M${x-r} ${y-r+22}l22 -22h${2*r-22}v${2*r-22}l-22 22h${22-2*r}Z`:
    `M${x-r} ${y-r+16}l${r*2} -32v${r*2}l${-2*r} 32Z`
  return crop('face'+k,frame,art(source('artwork/tall/'+faces[k]+'.png'),x-w*cx,y-w*1.4*cy,w,1.4*w))+path(frame,'none',classic?accent:paper,6)
 }
 const ruled=(w,h)=>repeat(2,i=>{
  const r=17+i*9,t=16
  return path(`M${r+t} ${r}H${w-r-t}l16 16V${h-r-t}l-16 16H${r+t}l-16 -16V${r+t}Z`,'none',accent,i?2:5)
 })
 const ribbon=(x,y,w)=>repeat(3,i=>path(`M${x+i*12} ${y+i*19}h${w-i*12}v11h${12*i-w}Z`,i===2?pop:accent))
 function front(){
  if(film){
   const mark=type('Des',387,905,175,386,paper)+type('of All Trades',387,1026,117,686,'url(#ice)')
   return art(hero,0,0,774,1084)+rect(0,738,774,253,'url(#fade)')+
     ribbon(39,840,129)+group('translate(774 0) scale(-1 1)',ribbon(39,840,129))+
     group('translate(0 11)',shaded(mark,ink,24))+shaded(mark,ink,14)
  }
  if(classic){
   const window='M53 377Q53 318 104 318H670Q721 318 721 377V935Q721 1017 641 1017H133Q53 1017 53 935Z'
   return ruled(774,1072)+crop('view',window,art(hero,53,318,668,935))+path(window,'none',accent,6)+
    type('Des',387,191,183,408,paper)+type('of All Trades',387,278,82,648,accent)+
    repeat(2,i=>group(i?'translate(774 0) scale(-1 1)':'',repeat(4,j=>path(`M${60+j*16} ${83+14*j}H161`,'none',accent,4))))
  }
  const head=group('rotate(-6 387 122)',type('Des',227,181,184,375,paper)+type('of All',587,178,92,282,pop))
  const tail=group('rotate(-6 387 945)',type('Trades',387,998,174,702,paper))
  return rect(0,0,774,1072,accent)+art(hero,0,195,774,1018)+
   path('M0 0H774V150L0 229Z',ink)+path('M0 216L774 135V164L0 245Z',accent)+
   path('M0 908L774 827V1072H0Z',accent)+path('M0 899L774 818V830L0 912Z',pop)+
   group('translate(0 9)',shaded(head,ink,15))+shaded(head,ink,12)+group('translate(2 9)',shaded(tail,ink,19))+shaded(tail,ink,10)
 }
 const title=(y,w=677)=>type('Des of All Trades',387,y,67,w,classic?accent:paper)
 const figures=(y)=>type('2–6 Players',213,y,36,246,paper)+type('72 Cards',562,y,36,207,paper)+path(`M387 ${y-34}v44`,'none',accent,4)
 const lines=[
 'Des is a man of many talents.',
 'But what is the most optimal',
 'combination of his skills?',
 'DJ, diagnose, and defend your',
 'way to Des domination.',
 'Minutes to learn, a lifetime to optimize.'
 ]
 function back(){
  const heading=title(113)
  const rule=path('M63 151H711M63 935H711','none',accent,4)
  const people=repeat(3,k=>portrait(k,159+228*k,324,107))
  const body=lines.map((s,i)=>type(s,387,[534,599,650,748,799,889][i],[42,42,42,42,42,33][i],0,i===0||i===5?classic?accent:film?accent:pop:paper,i===0||i===5?'Bold':'Bitter')).join('')
  return (classic?ruled(774,1072):film?repeat(9,i=>path(`M0 ${200+38*i}L774 ${120+38*i}`,'none','#15427c',5)):path('M0 208L774 133V397L0 508Z',accent))+
    heading+rule+people+body+figures(1014)
 }
 function spine(reverse){
  const bar=type('Des of All Trades',0,18,67,566,classic?accent:paper)
  const deco=classic?ruled(310,1072):film?repeat(2,i=>path(`M${33+244*i} 36V1036`,'none',accent,5)):path('M0 138L310 90V914L0 962Z',accent)
  return deco+group(`translate(155 536) rotate(${reverse?-90:90})`,bar)+portrait(reverse?3:5,155,136,91)+portrait(reverse?4:6,155,936,91)
 }
 function lid(bottom){
  const deco=classic?ruled(774,310):film?path('M38 25H736M38 284H736','none',accent,4):path('M0 76L774 0V228L0 310Z',accent)
  if(bottom)return deco+portrait(8,154,154,96)+portrait(9,620,154,96)+type('2–6 Players',387,139,42,219,paper)+type('72 Cards',387,201,42,191,paper)
  return deco+portrait(7,155,155,99)+type('Des',495,151,113,239,paper)+type('of All Trades',495,220,63,422,classic?accent:film?accent:pop)
 }
 return {front:svg(774,1072,front()),back:svg(774,1072,back()),left:svg(310,1072,spine(true)),right:svg(310,1072,spine(false)),top:svg(774,310,lid(false)),bottom:svg(774,310,lid(true))}
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
 try{
  const page=await browser.newPage({viewport:{width:774,height:1072}})
  await page.route('http://localhost/**',route=>route.fulfill({path:assets.get(route.request().url()),headers:{'Access-Control-Allow-Origin':'*'}}))
  const style='<style>body{margin:0}svg{display:block}'+[['Bungee','title/bungee'],['Bitter','body/bitter'],['Bold','body/bitter-bold']].map(([name,file])=>'@font-face{font-family:'+name+';src:url("'+source('fonts/samples/'+file+'.woff2')+'")}').join('')+'</style>'
  for(const edition of editions){
   const dir=join(output,edition[0])
   mkdirSync(dir,{recursive:true})
   for(const [name,svg] of Object.entries(panels(edition))){
    await page.setContent(style+svg)
    await page.evaluate(async()=>{
     await Promise.all([...document.querySelectorAll('image')].map(im=>im.decode()))
     await document.fonts.ready
     if([...document.fonts].some(font=>font.status==='error'))throw Error('Missing font')
    })
    await page.locator('svg').screenshot({path:join(dir,name+'.png')})
   }
  }
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
