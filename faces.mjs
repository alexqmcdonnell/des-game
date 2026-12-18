// The silhouette belongs to the seat ID. Never reroll it on repaint.
const heads=[
 'M20 1a19 19 0 1 0 .01 0Z',
 'M2 11Q2 2 11 2H29Q38 2 38 11V29Q38 38 29 38H11Q2 38 2 29Z',
 'M2 22C1 13 5 8 12 8C17 -3 33 1 34 12C42 17 39 32 31 33C24 43 10 38 9 33Q2 32 2 22Z',
 'M17 2Q20 0 23 2L35 9Q38 11 38 14V26Q38 29 35 31L23 38Q20 40 17 38L5 31Q2 29 2 26V14Q2 11 5 9Z',
 'M2 27C1 19 8 2 19 2C30 1 39 19 38 28C36 41 4 41 2 27Z',
 'M6 20C-5 3 12 -3 20 6C32 -4 44 6 35 20C45 34 31 44 20 35C7 44 -4 31 6 20Z',
 'M1 22C1 7 12 4 23 4C35 4 39 13 39 22C39 32 30 37 20 37S1 34 1 22Z',
 'M3 18Q0 8 10 6L27 2Q36 0 37 10L38 25Q39 33 31 35L14 38Q5 40 4 31Z',
 'M2 19C2 10 9 3 17 4C24 -2 36 4 35 13C42 18 39 30 32 31C30 40 17 41 12 35C3 36 -1 26 2 19Z'
]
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
 ['Chuckle',squeeze,beam],
 ['Peppy',dot,beam,arc],
 ['Stunned','M11 12a4 4 0 1 0 .01 0Z',tiny],
 ['Bubbles',arc,gasp],
 ['Squint',squeeze,smirk],
 ['Doodle',dot,kitten,shut],
 ['Bliss',shut,beam],
 ['Goofy',cross,giggle],
 ['Lucky',star,smile,wink],
 ['Twinkle',wink,smirk,arc],
 ['Mochi',dot,'M14 25h12'],
 ['Jelly',heart,kitten],
 ['Whistle',dot,kiss,wink]
]
export const faceCount=styles.length
function mark(shape,flip=false){
 const solid=[heart,star,giggle,gasp].includes(shape)
 return `<path d="${shape}"${flip?' transform="translate(40 0) scale(-1 1)"':''}${solid?' fill="currentColor" stroke="none"':''}/>`
}
export function face(index){
 const [name,left,mouth,right=left]=styles[index]
 return `<svg viewBox="0 0 40 40" role="img" aria-label="${name}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
 <path class="faceShape" d="${heads[index%heads.length]}" fill="var(--ui-paper,#fffaf1)" stroke="var(--face-edge,none)" stroke-width="2.4"/>
 <g transform="translate(2 2) scale(.9)"><g class="faceEyes">${mark(left)}${mark(right,true)}</g><g class="faceMouth">${mark(mouth)}</g></g></svg>`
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
