// Build the two playable pages from their client-side dependency graph.
// No paths supplied by a browser ever reach the filesystem.
import {cards,SANTA} from '../lineup-cards.mjs'
import {library as links} from '../online-host.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {extname,posix} from 'node:path'

const root=new URL('../',import.meta.url)
const types={'.css':'text/css','.mjs':'text/javascript','.html':'text/html',
 '.png':'image/png','.webmanifest':'application/manifest+json',
 '.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2',
 '.ttf':'font/ttf','.mp3':'audio/mpeg'}

export function gameAssets({localLibrary=false}={}){
 const assets=new Map()
 function add(file,source=file){
  if(assets.has('/'+file))return
  const ext=extname(file),type=types[ext]
  if(!type||file.startsWith('../')||file.startsWith('/')||
     (file.startsWith('online/')&&!/^online\/(?:table-ui\.min\.css|lobby\.(css|mjs))$/.test(file)))
   throw Error('Unexpected game asset: '+file)
  const asset={type,body:readFileSync(new URL(source,root))}
  assets.set('/'+file,asset)
  if(!['.css','.mjs','.html'].includes(ext))return
  let text=asset.body.toString('utf8')
  if(!localLibrary)text=text.replace(/href="(cards|guide|review|boxes|about)\.html"/g,
   (_,page)=>'href="'+links+page+'.html"')
  if(file==='index.html')text=text.replace('href="./"','href="index.html"')
  asset.body=Buffer.from(text)
  const imports=ext==='.mjs'?/(?:from\s*|import\(\s*)["'](\.\.?\/[^?"']+)/g:
   ext==='.css'?/url\(["']?([^?"')]+)/g:/(?:href|src)="([^?"]+\.(?:css|mjs))/g
  for(const [,src] of text.matchAll(imports)){
   if(src.startsWith('data:'))continue
   add(src.startsWith('/')?src.slice(1):posix.join(posix.dirname(file),src))
  }
 }
 add('index.html')
 add('online.html')
 add('apple-touch-icon.png')
 add('coach.webp')
 add('des.webmanifest')
 for(const icon of JSON.parse(assets.get('/des.webmanifest').body).icons)add(icon.src)
 add('packaging/posters/headliner.webp')
 for(const {id:i} of cards){
  if(i>=20){
   for(const ext of ['webp','mp3'])add('expansion/'+i+'.'+ext,'test-assets/'+i+'.'+ext)
   continue
  }
  add('dream/'+i+'.webp')
  if(i!==SANTA)add('sounds/'+i+'.mp3')
 }
 if(existsSync(new URL('dream/web/cover.webp',root))){
  add('dream/web/cover.webp')
  for(const {id:i} of cards){
   if(i>=20)continue
   add('dream/web/'+i+'.webp')
   add('dream/web/large/'+i+'.webp')
  }
 }
 return assets
}
