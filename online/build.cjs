// Build the portable release and a lean Cloudflare Worker from the same allowlist.
const {build,transform}=require('esbuild')
const {resolve,dirname,relative}=require('node:path')
const {cp,readFile,mkdir,writeFile,readdir,unlink}=require('node:fs/promises')
const {createHash}=require('node:crypto')
const {gzipSync}=require('node:zlib')
const root=resolve(__dirname,'..')
async function bundle(){
 const dest=resolve(process.argv[2]||'dist')
 const shared={absWorkingDir:root,bundle:true,format:'esm',target:'es2022',charset:'utf8',minify:true}
 const {gameAssets}=await import('./node-assets.mjs')
 const assets=gameAssets({localLibrary:!process.argv[2]})
 const files=Object.create(null)
 function add(path,type,body,manifest=files){
  const tag='"'+createHash('sha256').update(body).digest('hex').slice(0,24)+'"'
  manifest[path]=[type,typeof body==='string'?body:body.toString('base64'),tag]
 }
 // Use the exact same allowlist as the Node server. Exclude print masters.
 for(const [path,{type,body}] of assets){
  if(type.startsWith('text/')||path.startsWith('/packaging/')||/^\/dream\/\d+\.webp$/.test(path))continue
  add(path,type,body)
 }
 const ui=await build({...shared,entryPoints:['arcade.mjs'],write:false,plugins:[{
  name:'browser-files',
  setup(b){
   // The release shares the catalogue, scoring and rendering modules. Cache versions
   // on individual imports must not bundle extra copies of the same rules.
   b.onResolve({filter:/^\.\/[a-z-]+\.mjs\?v=\d+$/},args=>({path:resolve(args.resolveDir,args.path.split('?')[0])}))
   b.onLoad({filter:/\.mjs(\?.*)?$/},args=>{
    const path=args.path.slice(root.length).replaceAll('\\','/')
    if(!assets.has(path))throw Error('Missing client file '+path)
    return {contents:assets.get(path).body,loader:'js',resolveDir:require('node:path').dirname(args.path)}
   })
  }
 }]})
 add('/table.mjs','text/javascript; charset=utf-8',ui.outputFiles[0].text)
 // Each release points at its actual content, even through cached webviews.
 const versioned=path=>path+'?v='+files[path][2].slice(1,13)
 for(const name of ['online','index']){
  const page=assets.get('/'+name+'.html').body.toString()
  const links=[...page.matchAll(/<link rel="stylesheet" href="([^?"]+)[^"]*">/g)]
  if(!links.length)throw Error('Missing styles')
  const css=links.map(([,file])=>assets.get('/'+file).body.toString()).join('\n')
  const {code}=await transform(css,{loader:'css',minify:true,charset:'utf8'})
  add('/'+name+'.css','text/css; charset=utf-8',code)
  const hostedSolo=name==='index'&&!process.argv[2]
  const shell=page.replace('<html ',hostedSolo?'<html data-offline ':'<html ')
    .replace(/<link rel="stylesheet"[^>]+>/g,'')
    .replace('</head>','<link rel="stylesheet" href="'+versioned('/'+name+'.css')+'"></head>')
    .replace(/src="arcade.mjs[^"]*"/,'src="'+versioned('/table.mjs')+'"')
  add('/'+name+'.html','text/html; charset=utf-8',shell)
 }
 const out=resolve(dest,'worker/index.js')
 const render=(outfile,manifest)=>build({...shared,entryPoints:['online/worker.mjs'],outfile,plugins:[{
   name:'manifest',
   setup(b){
    b.onResolve({filter:/^des-assets$/},()=>({path:'des-assets',namespace:'assets'}))
    b.onLoad({filter:/.*/,namespace:'assets'},()=>{
     // Both entry URLs ship the same menu and board. Keep their existing URLs
     // without embedding a second copy of the stylesheet in the portable Worker.
     const copy={...manifest}
     // The standalone Worker has a 3 MiB compressed limit. Keep a single
     // inspection-size portrait per role, with both sizes on the hosted site.
     const aliases={}
     for(const path of Object.keys(copy)){
      if(!/^\/dream\/web\/\d+\.webp$/.test(path))continue
      aliases[path]=path.replace('/web/','/web/large/')
      delete copy[path]
     }
     // Compress fonts before base64 encoding in the portable bundle only.
     for(const path of Object.keys(copy))if(path.endsWith('.ttf')){
      const [type,body,tag]=copy[path]
      if(type==='font/ttf')copy[path]=[type,gzipSync(Buffer.from(body,'base64')).toString('base64'),tag,true]
     }
     if(copy['/index.css']&&copy['/index.css'][2]===copy['/online.css']?.[2]){
      aliases['/online.css']='/index.css'
      delete copy['/online.css']
     }
     return {contents:`const files=${JSON.stringify(copy)}
       for(const [name,target] of Object.entries(${JSON.stringify(aliases)}))files[name]=files[target]
       export default files`,loader:'js'}
    })
   }
  }]})
 const portable={...files}
 for(const path of Object.keys(portable))if(/^\/expansion\/\d+\.webp$/.test(path)){
  const body=await readFile(resolve(root,'test-assets/web',path.split('/').at(-1)))
  add(path,'image/webp',body,portable)
 }
 await render(out,portable)
 if(!process.argv[2]){
  // Only files in this directory are public. Keep HTML in the Worker so
  // / remains multiplayer and /index.html remains solo without a redirect.
  const dir=resolve(dest,'public'),pages={},allowed=new Set(['_headers'])
  await mkdir(dir,{recursive:true})
  for(const [path,[type,body]] of Object.entries(files)){
   if(path.endsWith('.html')){pages[path]=files[path];continue}
   const name=path.slice(1)
   allowed.add(name)
   const file=resolve(dir,name)
   await mkdir(dirname(file),{recursive:true})
   await writeFile(file,body,type.startsWith('text/')?'utf8':'base64')
  }
  // Generate before adding the library so PDFs and review assets never enter
  // the phone download. Changes to any game file invalidate the release.
  const solo=Object.keys(files).filter(path=>!path.startsWith('/online.')).sort()
  const source=await readFile(resolve(__dirname,'solo-sw.js'),'utf8')
  const release=createHash('sha256').update(source).update(JSON.stringify(solo.map(path=>[path,files[path][2]]))).digest('hex').slice(0,24)
  const urls=solo.map(path=>['/table.mjs','/index.css'].includes(path)?versioned(path):path)
  allowed.add('solo-sw.js')
  await writeFile(resolve(dir,'solo-sw.js'),`const RELEASE="${release}", FILES=${JSON.stringify(urls)}\n`+source)
  await writeFile(resolve(dir,'_headers'),`/*
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
/solo-sw.js
  Cache-Control: no-cache
/dream/*
  Cache-Control: public, max-age=86400
/sounds/*
  Cache-Control: public, max-age=86400
`)
  // Social previews are fetched directly from the public domain.
  allowed.add('des-hero.jpg')
  await cp(resolve(root,'des-hero.jpg'),resolve(dir,'des-hero.jpg'))
  await require("./library.cjs")(root,dir,allowed,pages)
  for(const entry of await readdir(dir,{recursive:true,withFileTypes:true})){
   if(entry.isDirectory())continue
   const name=relative(dir,resolve(entry.parentPath,entry.name)).replaceAll('\\','/')
   // A regenerated PDF has a new content hash. Retire only our old parts.
   if(entry.isFile()&&!allowed.has(name)&&/^print\/[a-f0-9]{24}-[0-9]+\.bin$/.test(name)){
    await unlink(resolve(dir,name))
    continue
   }
   if(!entry.isFile()||!allowed.has(name))throw Error('Unexpected public file: '+name)
  }
  const worker=resolve(dest,'cloudflare/index.js')
  await render(worker,pages)
  console.log('Cloudflare Worker gzip bytes:',gzipSync(await readFile(worker)).length)
 }
 await cp(resolve(__dirname,'drizzle'),resolve(dest,'drizzle'),{recursive:true})
 // A new Sites account supplies its own ID. Never copy an old account's ID.
 if(process.env.SITE_PROJECT_ID){
  await mkdir(resolve(dest,'.openai'),{recursive:true})
  await writeFile(resolve(dest,'.openai/hosting.json'),JSON.stringify({project_id:process.env.SITE_PROJECT_ID,d1:'DB'})+'\n')
 }
 await cp(resolve(__dirname,'site-scripts'),resolve(dest,'scripts'),{recursive:true})
 await writeFile(resolve(dest,'package.json'),'{"private":true,"type":"module"}\n')
 await writeFile(resolve(dest,'.gitignore'),'dist/\nnode_modules/\n')
 console.log(Object.keys(files).length,'paths. Compressed worker bytes:',gzipSync(await readFile(out)).byteLength)
}
bundle().catch(e=>{console.error(e);process.exitCode=1})
