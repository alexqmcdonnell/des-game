// Only eyes and a mouth. Broad shapes have to read in a 16px seat badge.
// Draw one eye at (11,16), then mirror it unless this is a wink.
const dot='M11 14v4', arc='M7 17q4-7 8 0', shut='M7 15q4 5 8 0'
const wink='M7 16h8', squeeze='M8 12l6 4-6 4', cross='M8 13l6 6m0-6-6 6'
const heart='M11 21L6 16C2 10 9 8 11 12C13 8 20 10 16 16Z'
const star='M11 8L13 13L18 15L13 17L11 22L9 17L4 15L9 13Z'
const smile='M14 24q6 8 12 0', beam='M11 23q9 13 18 0'
const giggle='M12 23H28Q27 32 20 32T12 23Z', gasp='M20 24a4 4 0 1 0 .01 0Z'
const kitten='M13 25q3 6 7 0q4 6 7 0', smirk='M15 27q8 2 12-4'
const kiss='M18 23q8 1 2 4q6 3-2 4', tiny='M17 25q3 4 6 0'
const styles=[
 ['Sunny',dot,beam],
 ['Giggles',squeeze,giggle],
 ['Smitten',heart,smile],
 ['Wink',dot,smirk,wink],
 ['Amazed',star,gasp],
 ['Kitten',arc,kitten],
 ['Sleepy',shut,gasp],
 ['Delighted',arc,giggle],
 ['Baffled',dot,'M14 27q3-6 6-1t6-1'],
 ['Kisses',shut,kiss],
 ['Starry',star,giggle],
 ['Mischief',squeeze,kitten,dot],
 ['Oops',cross,gasp],
 ['Dreamy',heart,tiny],
 ['Cheeky',dot,giggle,squeeze],
 ['Bashful',shut,tiny],
 ['Squishy',squeeze,kiss],
 ['Wow',dot,gasp],
 ['Cheshire',wink,beam],
 ['Giddy',heart,giggle],
 ['Curious',arc,tiny,dot],
 ['Dizzy',cross,smirk],
 ['Sparkle',star,kitten],
 ['Chuckle',squeeze,beam]
]
export const faceCount=styles.length
function mark(shape,flip=false){
 const solid=[heart,star,giggle,gasp].includes(shape)
 return `<path d="${shape}"${flip?' transform="translate(40 0) scale(-1 1)"':''}${solid?' fill="currentColor" stroke="none"':''}/>`
}
export function face(index){
 const [name,left,mouth,right=left]=styles[index]
 return `<svg viewBox="0 0 40 40" role="img" aria-label="${name}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
 ${mark(left)}${mark(right,true)}${mark(mouth)}</svg>`
}

// Build a repeatable permutation without consuming the game's random stream.
// Reopening a saved AI deal restores the same avatars to the same players.
export function dealFaces(seed,count){
 const available=Array.from({length:faceCount},(_,i)=>i)
 return Array.from({length:count},()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return available.splice(Math.floor(seed/4294967296*available.length),1)[0]
 })
}

export function playerIcon(id){
 return '<span class="playerIcon" aria-hidden="true">'+face(id)+'</span>'
}
