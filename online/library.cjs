// Only the public review kit goes to static hosting. Portrait references,
// art masters, development tools and game data stay out of the deployment.
const {readFile,writeFile,mkdir,readdir}=require('node:fs/promises')
const {join,dirname}=require('node:path')
const {createHash}=require('node:crypto')
module.exports=async function library(root,dir,allowed,pages){
 const files=new Set([
  'fonts/inter-OFL.txt',
  'about-icon.mjs','about-icon.css','about-history.mjs',
  'archive/54797a7.mjs','archive/b14c4a0.mjs','archive/d052212.mjs','archive/d78d2a2.mjs','archive/icons.mjs','archive/log.mjs','archive/ref.mjs',
  'faces.mjs','about.html','about.css','about.mjs','story/defender.webp','story/blinds.webp',
  'story/references/2048.png','story/references/2048-license.txt','story/references/party-house.png',
  'story/references/jokers.jpg','story/references/scoring.jpg','story/references/catan.jpg',
  'story/references/reinhardt.png','story/references/mercy.png','story/references/tracer.png',
  'playtest.html','jockey.html','playtest.css','playtest.mjs','jockey.mjs','playtest-data.mjs','jockey-data.mjs','playtest-ui.mjs',
  'cards.html','boxes.html','guide.html','backs.html','review.html','report.html','swipe.html',
  'expansion-trailer.mp4','expansion-poster.jpg','testing.css','table.css','lineup.css','deck.css','boxes.css','review.css','deck.mjs','boxes.mjs',
  'lineup-cards.mjs','expansion.mjs','sound.mjs','dream-face.mjs','icons.mjs','packaging/posters/headliner.webp',
  // Preserve direct links to the original two-sided insert.
  'design/lineup/family-guide.pdf','design/lineup/guide-front.png','design/lineup/guide-back.png',
  'design/boxes/manifest.json',
  'print/Des-Minuteman-90-Cards.pdf','print/Des-Minuteman-Tuck-Box.pdf'
 ])
 const {cards}=await import('../lineup-cards.mjs')
 for(const {id} of cards)if(id<20)files.add('dream/'+id+'.webp')
 const boxes=JSON.parse(await readFile(join(root,'design/boxes/manifest.json')))
 for(const box of boxes){
  for(const key of ['glb','front','back','left','right','top','bottom','thumb'])
   files.add('design/boxes/'+box[key])
 }
 for(const face of await readdir(join(root,'design/lineup/faces')))
  if(face.endsWith(' Des.png'))files.add('design/lineup/faces/'+face)
 // Follow only links to public print files in the curated pages.
 for(const file of files){
  if(!file.endsWith('.html'))continue
  const html=await readFile(join(root,file),'utf8')
  for(const [,asset] of html.matchAll(/(?:href|src)="(design\/(?:lineup|backs)\/[\w-]+\.(?:pdf|svg|png))/g))files.add(asset)
 }
 async function publish(file,data){
  if(file.includes('..')||allowed.has(file))throw Error('Invalid gallery path '+file)
  allowed.add(file)
  await mkdir(dirname(join(dir,file)),{recursive:true})
  await writeFile(join(dir,file),data)
 }
 // Older Swipe links should show the current card after a rename.
 await publish('design/lineup/faces/Defender Des.png',await readFile(join(root,'design/lineup/faces/Security Des.png')))
 await publish('design/lineup/faces/Diner Des.png',await readFile(join(root,'design/lineup/faces/Dining Des.png')))
 for(const file of files){
  const data=await readFile(join(root,file))
  if(file==="expansion-trailer.mp4")pages["/"+file]={videoBytes:data.length}
  if(data.length<=25*1024*1024){await publish(file,data);continue}
  if(!file.endsWith('.pdf'))throw Error('Oversized gallery asset '+file)
  const hash=createHash('sha256').update(data).digest('hex').slice(0,24)
  const parts=[]
  for(let i=0;i<data.length;i+=16*1024*1024){
   const name='print/'+hash+'-'+parts.length+'.bin'
   await publish(name,data.subarray(i,i+16*1024*1024))
   parts.push('/'+name)
  }
  pages['/'+file]={parts,hash}
 }
}
