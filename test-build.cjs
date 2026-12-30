const {build,transform}=require('esbuild'),{readFileSync:read,writeFileSync:save,mkdirSync:mkdir}=require('fs'),{resolve}=require('path'),{gzipSync:gzip}=require('zlib')
const file=f=>read(f,'utf8')
const out=resolve('dist/testing')+'/'
mkdir(out,{recursive:true})
const media={}
for(const id of [20,21,22,23]){
 for(const ext of ['webp','mp3']){
  const key=id+'.'+ext
  media[key]=read('test-assets/'+key).toString('base64')
 }
}
save(out+'media.json',JSON.stringify(media))
const common={bundle:true,format:'esm',target:'es2022',charset:'utf8',minify:true,write:false,plugins:[{name:'unique',setup(b){b.onResolve({filter:/^\.\.?\/.*\.mjs\?v=/},args=>({path:resolve(args.resolveDir,args.path.split('?')[0])}))}}]}
;(async()=>{
 const assets={}
 function add(name,data,type){assets[name]=[type,gzip(data).toString('base64')]}
 async function bundle(entry){return (await build({...common,entryPoints:[entry],define:{localStorage:'testStorage',sessionStorage:'testSession'},banner:{js:`const scoped=storage=>({getItem:k=>storage.getItem('testing.'+k),setItem:(k,v)=>storage.setItem('testing.'+k,v),removeItem:k=>storage.removeItem('testing.'+k)}),testStorage=scoped(localStorage),testSession=scoped(sessionStorage);
if (window===window.top) { const u=new URL(location.href); u.searchParams.delete('inside');location.replace(u.href);throw new Error("Opening testing shell") }
const syncAddress=()=>{if(parent!==top)return;const url=new URL(location.href);url.searchParams.delete('inside');if(url.pathname==='/testing/index.html')url.pathname='/testing';parent.history.replaceState(parent.history.state,'',url.href)}
for (const key of ['replaceState','pushState']){const original=history[key].bind(history);history[key]=(...args)=>{original(...args);syncAddress()}}
addEventListener('hashchange',syncAddress);addEventListener('popstate',syncAddress);syncAddress();`}})).outputFiles[0].text.replaceAll('/expansion-trailer.mp4','/testing/expansion-trailer.mp4').replaceAll('/expansion-poster.jpg','/testing/expansion-poster.jpg').replaceAll('/expansion/', '/testing/').replaceAll('href="cards.html"', 'href="index.html?cards"').replaceAll('href="about.html"', 'href="/testing/about.html"').replaceAll('/index.html?leaderboard=', '/testing/index.html?inside=1&leaderboard=').replaceAll('/api/','/testing/api/').replaceAll('"/testing/api/', '"/testing/api/').replaceAll('"dream/','"/dream/').replaceAll('"sounds/','"/sounds/').replaceAll('"coach.webp','"/coach.webp').replaceAll('src="dream/', 'src="/dream/')
 }
 const js=await bundle('arcade.mjs')
 add('gallery.js',await bundle('deck.mjs'),'text/javascript')
 if(js.includes('/testing/testing/'))throw Error('testing twice')
 save(out+'client.js',js)
 add('client.js',js,'text/javascript')
 for(const page of ['online','index','cards']){
  let html=file(page+'.html')
  const links=[...html.matchAll(/<link rel="stylesheet" href="([^?"]+)[^"]*">/g)]
  const css=(await transform(links.map(m=>file(m[1])).join('\n'),{loader:'css',minify:true,charset:'utf8'})).code.replace(/url\((["']?)(?!["']|[a-z]+:|\/|#)/gi,'url($1/')
  if(css.includes('url(/"')||css.includes("url(/'"))throw Error('invalid CSS asset URL')
  if(page==='cards')add('gallery.css',css,'text/css')
  else if(page==='online')add('game.css',css,'text/css')
  else if(assets['game.css'][1]!==gzip(css).toString('base64'))throw Error('styles differ')
  html=html.replace(/<link rel="stylesheet"[^>]+>/g,'').replace(/<link rel="manifest".*>/g,'').replace('href="dream/','href="/dream/').replaceAll('href="apple','href="/apple').replace('</head>','<link rel="stylesheet" href="/testing/game.css"></head>').replace(/src="arcade.mjs[^"]+"/,'src="/testing/client.js"').replace(/<a class="nav" href="review.html".*?<\/a>/,'')
  if(page==='cards')html=html.replace('/testing/game.css','/testing/gallery.css').replace(/src="deck.mjs[^"]+"/,'src="/testing/gallery.js"').replaceAll('href="./"','href="index.html"').replace(/<a id="proofPDF"[^]*?<\/a>/,'')
  add(page+'.html',html,'text/html')
 }
 // The article shares the public story assets. Keep chapter links inside the preview.
 const about=file('about.html').replace('<head>','<head><base href="/">')
  .replace('href="index.html"','href="/testing/"')
  .replace('</body>',`<script type="module">
   for(const link of document.querySelectorAll('a[href^="#"]')) link.href=location.pathname+link.hash
  </script></body>`)
 add('about.html',about,'text/html')
 save(out+'assets.json',JSON.stringify(assets))
 const server=(await build({...common,loader:{'.html':'text'},entryPoints:['test-worker.mjs'],alias:{'test-media':out+'media.json','test-assets':out+'assets.json'}})).outputFiles[0].text
 save(out+'worker.js',server)
 console.log('Worker bytes',server.length)
})()
