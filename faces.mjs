// The silhouette belongs to the seat ID. Never reroll it on repaint.
const heads=[
 'M20 1a19 19 0 1 0 .01 0Z',
 'M2 11Q2 2 11 2H29Q38 2 38 11V29Q38 38 29 38H11Q2 38 2 29Z',
 'M2 22C1 13 5 8 12 8C17 -3 33 1 34 12C42 17 39 32 31 33C24 43 10 38 9 33Q2 32 2 22Z',
 'M17 2Q20 0 23 2L35 9Q38 11 38 14V26Q38 29 35 31L23 38Q20 40 17 38L5 31Q2 29 2 26V14Q2 11 5 9Z',
 'M2 27C1 19 8 2 19 2C30 1 39 19 38 28C36 41 4 41 2 27Z',
 'M6 20C-5 3 12 -3 20 6C32 -4 44 6 35 20C45 34 31 44 20 35C7 44 -4 31 6 20Z',
 'M2 27V18A18 17 0 0 1 38 18V27Q38 37 30 37H10Q2 37 2 27Z',
 'M3 18Q0 8 10 6L27 2Q36 0 37 10L38 25Q39 33 31 35L14 38Q5 40 4 31Z',
 'M3 16L4 4Q4 0 8 3L15 8Q20 6 25 8L32 3Q36 0 36 4L37 16C44 45 -4 45 3 16Z',
 'M20 1Q25 1 36 13Q42 20 36 26L26 36Q20 42 14 36L4 26Q-2 20 4 13Q15 1 20 1Z',
 'M1 18C-1 9 10 1 18 6Q20 8 22 6C30 1 41 9 39 18Q37 30 24 37Q20 40 16 37Q3 30 1 18Z',
 'M3 17Q0 2 6 5L13 9L17 3Q20 -1 23 3L27 9L34 5Q40 2 37 17L35 30Q34 37 26 37H14Q6 37 5 30Z'
]
// Draw one eye at (11,16), then mirror it unless this is a wink.
const dot='M11 14v4', arc='M7 17q4-7 8 0', shut='M7 15q4 5 8 0'
const wink='M7 16h8', squeeze='M8 12l6 4-6 4', cross='M8 13l6 6m0-6-6 6'
const heart='M11 21L6 16C2 10 9 8 11 12C13 8 20 10 16 16Z'
const star='M11 8L13 13L18 15L13 17L11 22L9 17L4 15L9 13Z'
const smile='M14 24q6 8 12 0', beam='M11 23q9 13 18 0'
const giggle='M12 23H28Q27 32 20 32T12 23Z', gasp='M20 24a4 4 0 1 0 .01 0Z'
const kitten='M13 25q3 6 7 0q4 6 7 0', smirk='M15 28q8 2 12-4'
const kiss='M18 23q8 1 2 4q6 3-2 4', tiny='M17 25q3 4 6 0'
const ring='M11 12a4 4 0 1 0 .01 0Z',plus='M7 16h8m-4-4v8',wide='M7 18l8-5'
const wave='M14 27q3-6 6-1t6-1',flat='M14 25h12',grin='M12 24h16q-8 12-16 0Z',ooh='M20 22v8'
const eyes=[
 ['Sunny',dot],['Giggles',squeeze],['Smitten',heart],['Wink',dot,wink],
 ['Amazed',star],['Kitten',arc],['Sleepy',shut],['Dizzy',cross],
 ['Chill',wink],['Stunned',ring],['Sparkle',plus],['Curious',wide]
]
const mouths=[beam,giggle,smile,smirk,gasp,kitten,kiss,wave,flat,tiny,grin,ooh]
const shapes=['Circle','Square','Cloud','Hex','Drop','Clover','Dome','Tilt','Cat','Diamond','Heart','Crown']
// Keep the 36 existing wire IDs. Each row rotates heads and mouths in
// opposite directions. Within each group of three eyes, every head pairs
// with every mouth, so even five occupied seats leave choices to cycle.
const styles=[0,4,8].flatMap(offset=>eyes.map(([name,left,right=left],i)=>{
 const head=(i+offset)%heads.length
 return {name:name+' '+shapes[head],head:heads[head],left,right,mouth:mouths[(i+mouths.length-offset)%mouths.length]}
}))
export const faceCount=styles.length
function conflicts(a,b){
 return a.head===b.head||a.mouth===b.mouth||a.left===b.left&&a.right===b.right
}
// The lobby preview and server commit must skip the same occupied features.
export function freeFace(used,start,skip){
 const first=Number.isInteger(start)&&start>=0&&start<faceCount?start:0
 for(let k=0;k<faceCount;k++){
  const id=(first+k)%faceCount
  if(id!==skip&&!used.some(other=>conflicts(styles[id],styles[other])))return id
 }
 throw new Error('No free avatar')
}
export function randomFace(used,random=Math.random()){
 const choices=styles.flatMap((style,id)=>used.some(other=>conflicts(style,styles[other]))?[]:[id])
 return choices[Math.floor(random*choices.length)]
}
function mark(shape,flip=false){
 const solid=[heart,star,giggle,gasp].includes(shape)
 return `<path d="${shape}"${flip?' transform="translate(40 0) scale(-1 1)"':''}${solid?' fill="currentColor" stroke="none"':''}/>`
}
export function face(index){
 const {name,head,left,mouth,right}=styles[index]
 return `<svg viewBox="0 0 40 40" role="img" aria-label="${name}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
 <path class="faceShape" d="${head}" fill="var(--ui-paper,#fffaf1)" stroke="var(--face-edge,none)" stroke-width="2.4"/>
 <g transform="translate(2 2) scale(.9)"><g class="faceEyes">${mark(left)}${mark(right,true)}</g><g class="faceMouth">${mark(mouth)}</g></g></svg>`
}

// Build a repeatable permutation without consuming the game's random stream.
// Reopening a saved AI deal restores the same avatars to the same players.
export function dealFaces(seed,count){
 const ids=[]
 for(let i=0;i<count;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  ids.push(randomFace(ids,seed/4294967296))
 }
 return ids
}

export function playerIcon(id){
 return '<span class="playerIcon" aria-hidden="true">'+face(id)+'</span>'
}
