// One lens, reflected across the bridge. Leave the lenses transparent.
// The frame and beard silhouette are the only two marks in a player icon.
const styles=[
 ['Round glasses, full beard','M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0','M6 23Q24 36 42 23Q41 44 24 45Q7 44 6 23'],
 ['Square glasses, pointed beard','M4 6H20V20H4Z','M7 23L24 30L41 23L37 36L24 46L11 36Z'],
 ['Aviators, short beard','M5 7Q2 18 8 21Q16 23 20 8Q14 5 5 7','M5 23Q12 32 24 31Q36 32 43 23L39 35Q24 45 9 35Z'],
 ['Octagonal glasses, forked beard','M4 9L8 5H16L20 9V17L16 21H8L4 17Z','M7 23Q24 34 41 23Q39 41 26 45L24 38L22 45Q9 41 7 23'],
 ['Half frames, goatee','M3 10H20Q20 22 11 21Q4 21 3 10','M13 25Q24 31 35 25L32 40L24 46L16 40Z'],
 ['Oval glasses, boxed beard','M20 14a8 6 0 1 1-16 0 8 6 0 1 1 16 0','M6 23L15 29H33L42 23L38 42H10Z'],
 ['Winged glasses, tapered beard','M2 6L20 10Q20 22 10 20Q5 19 2 6','M6 22Q24 35 42 22L37 33L24 46L11 33Z'],
 ['Round glasses, long beard','M20 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0','M7 22Q24 34 41 22Q41 37 24 46Q7 37 7 22'],
 ['Wide glasses, chin strap','M4 7H20L19 19H5Z','M5 22Q24 46 43 22Q42 43 24 44Q6 43 5 22'],
 ['Hexagonal glasses, spade beard','M3 13L7 6H16L20 13L16 20H7Z','M7 23Q24 32 41 23L38 37L31 36L24 46L17 36L10 37Z'],
 ['Clubmaster glasses, trimmed beard','M3 7H20V12Q20 21 12 21Q4 21 3 7','M7 23L15 30H33L41 23L38 34L31 41H17L10 34Z'],
 ['Soft square glasses, broad beard','M8 6H16Q20 6 20 10V16Q20 20 16 20H8Q4 20 4 16V10Q4 6 8 6','M5 23Q24 35 43 23V33Q42 44 24 44Q6 44 5 33Z']
]
export const faceCount=styles.length
export function face(index){
 const [name,lens,beard]=styles[index]
 return `<svg viewBox="0 0 48 48" role="img" aria-label="${name}">
 <g fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
 <path d="${lens}Z"/><path transform="translate(48 0) scale(-1 1)" d="${lens}Z"/>
 <path d="M20 12Q24 9 28 12"/></g>
 <path fill="currentColor" d="${beard}Z"/></svg>`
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
